const { createPublicKey, verify, randomUUID } = require('node:crypto');
const { corsHeaders } = require('./_cors.js');

const uploadHits = new Map();
function allowUpload(key, max, windowMs) {
  const now = Date.now();
  const list = (uploadHits.get(key) || []).filter(stamp => now - stamp < windowMs);
  if (list.length >= max) {
    uploadHits.set(key, list);
    return false;
  }
  list.push(now);
  uploadHits.set(key, list);
  return true;
}
function clientIp(event) {
  const headers = event.headers || {};
  const forwarded = headers['x-forwarded-for'] || headers['X-Forwarded-For'] || '';
  const first = String(forwarded).split(',')[0].trim();
  return first || headers['x-nf-client-connection-ip'] || headers['client-ip'] || 'unknown';
}

let jwksCache = null;
let jwksFetchedAt = 0;
async function getJwks() {
  if (jwksCache && Date.now() - jwksFetchedAt < 5 * 60 * 1000) return jwksCache;
  const url = process.env.NEON_AUTH_JWKS_URL;
  if (!url) throw new Error('Neon Auth JWKS URL is not configured');
  let parsed;
  try { parsed = new URL(url); } catch (_) { throw new Error('Neon Auth JWKS URL is invalid'); }
  if (parsed.protocol !== 'https:') throw new Error('Neon Auth JWKS URL must use HTTPS');
  const response = await fetch(parsed, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error('Could not load Neon Auth signing keys');
  const body = await response.json();
  if (!body || !Array.isArray(body.keys)) throw new Error('Neon Auth JWKS response is invalid');
  jwksCache = body;
  jwksFetchedAt = Date.now();
  return jwksCache;
}

async function verifyUserToken(event) {
  const headers = event.headers || {};
  const header = headers.authorization || headers.Authorization || '';
  const match = /^Bearer\s+([A-Za-z0-9._~-]+)$/i.exec(header);
  if (!match) return null;
  const parts = match[1].split('.');
  if (parts.length !== 3) return null;

  let tokenHeader, payload, issuer;
  try {
    tokenHeader = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    issuer = new URL(process.env.NEON_AUTH_BASE_URL || '').origin;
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

  const jwks = await getJwks();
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
exports.handler = async (event) => {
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
  try { user = await verifyUserToken(event); }
  catch (_) { return { statusCode: 503, headers, body: JSON.stringify({ error: 'Could not verify the signed-in account.' }) }; }
  if (!user) return { statusCode: 401, headers, body: JSON.stringify({ error: 'A valid signed-in Civic account is required.' }) };
  if (!allowUpload('sub:' + user.sub, 8, 10 * 60 * 1000) || !allowUpload('ip:' + clientIp(event), 20, 10 * 60 * 1000)) {
    return { statusCode: 429, headers, body: JSON.stringify({ error: 'Too many photo uploads. Try again later.' }) };
  }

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
  if (bytes.includes(0) && input.mimeType !== 'image/png' && input.mimeType !== 'image/jpeg' && input.mimeType !== 'image/webp') {
    return { statusCode: 415, headers, body: JSON.stringify({ error: 'The uploaded file is not a valid JPEG, PNG or WebP image.' }) };
  }
  const isJpeg = input.mimeType === 'image/jpeg' && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isPng = input.mimeType === 'image/png' && bytes.subarray(0, 8).equals(Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]));
  const isWebp = input.mimeType === 'image/webp' && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
  if (!isJpeg && !isPng && !isWebp) {
    return { statusCode: 415, headers, body: JSON.stringify({ error: 'The uploaded file is not a valid JPEG, PNG or WebP image.' }) };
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
    const endpoint = String(process.env.IMAGEKIT_URL_ENDPOINT || '').replace(/\/$/, '');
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
