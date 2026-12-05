const { createPublicKey, verify, randomUUID, createHash } = require('node:crypto');
const { corsHeaders } = require('./_cors.js');
const { getCivicEnvironment } = require('./_civic-env.js');

const jwksCache = new Map();
async function getJwks(url) {
  const cached = jwksCache.get(url);
  if (cached && Date.now() - cached.fetchedAt < 5 * 60 * 1000) return cached.value;
  if (!url) throw new Error('Neon Auth JWKS URL is not configured');
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error('Could not load Neon Auth signing keys');
  const body = await response.json();
  if (!body || !Array.isArray(body.keys)) throw new Error('Neon Auth JWKS response is invalid');
  if (jwksCache.size >= 4 && !jwksCache.has(url)) jwksCache.delete(jwksCache.keys().next().value);
  jwksCache.set(url, { value: body, fetchedAt: Date.now() });
  return body;
}

async function verifyUserToken(event, env) {
  const headers = event.headers || {};
  const header = headers.authorization || headers.Authorization || '';
  const match = /^Bearer\\s+([A-Za-z0-9._~-]+)$/i.exec(header);
  if (!match || !env.authUrl || !env.jwksUrl) return null;
  const parts = match[1].split('.');
  if (parts.length !== 3) return null;

  let tokenHeader, payload, issuer;
  try {
    tokenHeader = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    issuer = new URL(env.authUrl).origin;
  } catch (_) { return null; }

  const now = Math.floor(Date.now() / 1000);
  if (
    tokenHeader.alg !== 'EdDSA' ||
    typeof tokenHeader.kid !== 'string' ||
    !tokenHeader.kid ||
    !payload.sub ||
    payload.role !== 'authenticated' ||
    payload.iss !== issuer ||
    payload.aud !== issuer ||
    !Number.isFinite(payload.exp) ||
    payload.exp <= now ||
    (payload.nbf != null && (!Number.isFinite(payload.nbf) || payload.nbf > now))
  ) return null;

  const jwks = await getJwks(env.jwksUrl);
  const jwk = jwks.keys.find(key =>
    key.kid === tokenHeader.kid &&
    key.kty === 'OKP' &&
    key.crv === 'Ed25519' &&
    (!key.use || key.use === 'sig') &&
    (!key.alg || key.alg === 'EdDSA') &&
    (!Array.isArray(key.key_ops) || key.key_ops.includes('verify'))
  );
  if (!jwk) return null;

  try {
    const publicKey = createPublicKey({ key: jwk, format: 'jwk' });
    if (publicKey.asymmetricKeyType !== 'ed25519') return null;
    const input = Buffer.from(parts[0] + '.' + parts[1]);
    const signature = Buffer.from(parts[2], 'base64url');
    return verify(null, input, publicKey, signature) ? payload : null;
  } catch (_) { return null; }
}

// Only trust Netlify's client-connection header, never a caller-supplied X-Forwarded-For value.
function clientIp(event) {
  const headers = event.headers || {};
  return String(
    headers['x-nf-client-connection-ip'] ||
    headers['X-Nf-Client-Connection-Ip'] ||
    headers['client-ip'] ||
    headers['Client-Ip'] ||
    'unknown'
  ).trim().slice(0, 80) || 'unknown';
}

function hashQuotaKey(databaseUrl, value) {
  return createHash('sha256').update(databaseUrl).update('\\0').update(String(value)).digest('hex');
}

// A database-backed quota is shared by all serverless instances. Fail closed if
// the migration or database connection is unavailable; do not silently fall
// back to an instance-local Map.
async function consumeUploadQuota(databaseUrl, userId, ip) {
  if (!databaseUrl) throw new Error('Civic upload database is not configured');
  const { neon } = await import('@neondatabase/serverless');
  const sql = neon(databaseUrl);
  const userHash = hashQuotaKey(databaseUrl, 'user:' + userId);
  const ipHash = hashQuotaKey(databaseUrl, 'ip:' + ip);
  const rows = await sql`SELECT public.civic_consume_upload_quota(${userHash}, ${ipHash}) AS allowed`;
  return Boolean(rows && rows[0] && rows[0].allowed === true);
}

exports.handler = async (event, dependencies = {}) => {
  const env = getCivicEnvironment(event);
  const headers = corsHeaders(event, {
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8'
  });
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers, body: '' };
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) };

  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
  if (!privateKey || !process.env.IMAGEKIT_URL_ENDPOINT) {
    return { statusCode: 503, headers, body: JSON.stringify({ error: 'Profile photo upload is not configured.' }) };
  }
  let user;
  try { user = await verifyUserToken(event, env); }
  catch (_) { return { statusCode: 503, headers, body: JSON.stringify({ error: 'Could not verify the signed-in account.' }) }; }
  if (!user) return { statusCode: 401, headers, body: JSON.stringify({ error: 'A valid signed-in Civic account is required.' }) };

  let input;
  try { input = JSON.parse(event.body || '{}'); }
  catch (_) { return { statusCode: 400, headers, body: JSON.stringify({ error: 'Invalid upload request.' }) }; }
  const allowed = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
  if (!allowed[input.mimeType] || typeof input.fileBase64 !== 'string') {
    return { statusCode: 415, headers, body: JSON.stringify({ error: 'Only JPG, PNG and WebP images are accepted.' }) };
  }
  if (input.fileBase64.length > 1_400_000) {
    return { statusCode: 413, headers, body: JSON.stringify({ error: 'Profile images must be 1 MB or smaller.' }) };
  }
  const bytes = Buffer.from(input.fileBase64, 'base64');
  if (!bytes.length || bytes.length > 1024 * 1024 || bytes.toString('base64') !== input.fileBase64) {
    return { statusCode: 413, headers, body: JSON.stringify({ error: 'Invalid image or image exceeds 1 MB.' }) };
  }
  const isJpeg = input.mimeType === 'image/jpeg' && bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isPng = input.mimeType === 'image/png' && bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]));
  const isWebp = input.mimeType === 'image/webp' && bytes.length >= 12 && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
  if (!isJpeg && !isPng && !isWebp) {
    return { statusCode: 415, headers, body: JSON.stringify({ error: 'The uploaded file is not a valid JPEG, PNG or WebP image.' }) };
  }

  try {
    const quota = dependencies.consumeQuota || consumeUploadQuota;
    if (!await quota(env.databaseUrl, user.sub, clientIp(event))) {
      return { statusCode: 429, headers, body: JSON.stringify({ error: 'Too many photo uploads. Try again later.' }) };
    }
  } catch (_) {
    return { statusCode: 503, headers, body: JSON.stringify({ error: 'Photo uploads are temporarily unavailable. Please try again later.' }) };
  }

  const filename = 'civic-' + String(user.sub).slice(0, 10) + '-' + randomUUID() + '.' + allowed[input.mimeType];
  const form = new FormData();
  form.append('file', new Blob([bytes], { type: input.mimeType }), filename);
  form.append('fileName', filename);
  form.append('folder', '/civic-profiles');
  try {
    const response = await fetch('https://upload.imagekit.io/api/v1/files/upload', {
      method: 'POST',
      headers: { Authorization: 'Basic ' + Buffer.from(privateKey + ':').toString('base64') },
      body: form
    });
    const result = await response.json();
    const endpoint = String(process.env.IMAGEKIT_URL_ENDPOINT || '').replace(/\\/$/, '');
    const stored = result && typeof result.url === 'string' ? result.url : '';
    if (
      !response.ok ||
      !stored.startsWith('https://') ||
      !endpoint ||
      !stored.startsWith(endpoint + '/') ||
      !stored.includes('/civic-profiles/')
    ) {
      return { statusCode: 502, headers, body: JSON.stringify({ error: 'ImageKit could not store this image.' }) };
    }
    return { statusCode: 200, headers, body: JSON.stringify({ url: stored }) };
  } catch (_) {
    return { statusCode: 502, headers, body: JSON.stringify({ error: 'ImageKit upload failed.' }) };
  }
};
