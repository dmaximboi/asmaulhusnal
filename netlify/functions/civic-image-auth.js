const { createHmac, randomUUID, createPublicKey, verify } = require('node:crypto');

let jwksCache = null;
let jwksFetchedAt = 0;

async function getJwks() {
  const now = Date.now();
  if (jwksCache && now - jwksFetchedAt < 5 * 60 * 1000) return jwksCache;
  const url = process.env.NEON_AUTH_JWKS_URL;
  if (!url) throw new Error('Neon Auth JWKS URL is not configured');
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error('Could not load Neon Auth signing keys');
  jwksCache = await response.json();
  jwksFetchedAt = now;
  return jwksCache;
}

async function verifyUserToken(event) {
  const header = event.headers.authorization || event.headers.Authorization || '';
  const match = /^Bearer\s+([A-Za-z0-9._~-]+)$/i.exec(header);
  if (!match) return false;
  const parts = match[1].split('.');
  if (parts.length !== 3) return false;
  let tokenHeader, payload;
  try {
    tokenHeader = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
  } catch (_) { return false; }
  if (!payload.sub || payload.role !== 'authenticated' || !payload.exp || payload.exp <= Math.floor(Date.now() / 1000)) return false;
  if (payload.nbf && payload.nbf > Math.floor(Date.now() / 1000)) return false;
  const alg = tokenHeader.alg;
  if (!['EdDSA', 'ES256', 'RS256'].includes(alg)) return false;
  const jwks = await getJwks();
  const keys = Array.isArray(jwks.keys) ? jwks.keys : [];
  const jwk = keys.find(key => key.kid === tokenHeader.kid && (!key.alg || key.alg === alg));
  if (!jwk) return false;
  try {
    const publicKey = createPublicKey({ key: jwk, format: 'jwk' });
    const input = Buffer.from(parts[0] + '.' + parts[1]);
    const signature = Buffer.from(parts[2], 'base64url');
    const algorithm = alg === 'EdDSA' ? null : 'sha256';
    const options = alg === 'ES256' ? { key: publicKey, dsaEncoding: 'ieee-p1363' } : publicKey;
    return verify(algorithm, input, options, signature);
  } catch (_) { return false; }
}

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8'
  };
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers, body: '' };
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) };
  const publicKey = process.env.IMAGEKIT_PUBLIC_KEY;
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
  const urlEndpoint = process.env.IMAGEKIT_URL_ENDPOINT;
  if (!publicKey || !privateKey || !urlEndpoint) {
    return { statusCode: 503, headers, body: JSON.stringify({ error: 'Profile image upload is not configured yet.' }) };
  }
  try {
    if (!await verifyUserToken(event)) {
      return { statusCode: 401, headers, body: JSON.stringify({ error: 'A valid signed-in Civic account is required.' }) };
    }
  } catch (_) {
    return { statusCode: 503, headers, body: JSON.stringify({ error: 'Could not verify the Civic account.' }) };
  }
  const token = randomUUID();
  const expire = Math.floor(Date.now() / 1000) + 5 * 60;
  const signature = createHmac('sha1', privateKey).update(token + expire).digest('hex');
  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({ publicKey, urlEndpoint, token, expire, signature })
  };
};
