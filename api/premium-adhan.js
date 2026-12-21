const { createHmac, createPublicKey, verify } = require('node:crypto');
const { Readable } = require('node:stream');
const { neon } = require('@neondatabase/serverless');
const { getCivicEnvironment } = require('./_civic-env.js');

const BUCKET = 'asma-premium-adhan';
const PREVIEW_BYTES = 640 * 1024;
const CATALOGUE = [
  { id: 1, label: 'Adhan 1', key: 'a1.mp3', type: 'audio/mpeg', size: 3418938 },
  { id: 2, label: 'Adhan 2', key: '33937_ejaz215_call-to-prayer-from-the-prophet-s-mo.ogg', type: 'audio/ogg', size: 2974689 },
  { id: 3, label: 'Adhan 3', key: 'Ahmed_al_Imadi_Adhan.ogg', type: 'audio/ogg', size: 2018966 },
  { id: 4, label: 'Adhan 4', key: 'Majed_al_Hamathani_Adhan.ogg', type: 'audio/ogg', size: 1856505 },
  { id: 5, label: 'Adhan 5', key: 'Mishary_Rashid_al_Afasy_Fajr_Adhan.ogg', type: 'audio/ogg', size: 1558188 },
  { id: 6, label: 'Adhan 6', key: 'Mokhtar_Hadj_Slimane_Adhan.ogg', type: 'audio/ogg', size: 1024392 },
  { id: 7, label: 'Adhan 7', key: 'Nasser_al_Qatami_Adhan.ogg', type: 'audio/ogg', size: 823274 },
  { id: 8, label: 'Adhan 8', key: 'a4.mp3', type: 'audio/mpeg', size: 5375044 }
];
let jwksCache = { body: null, at: 0 };
function headers(res, type = 'application/json; charset=utf-8') {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Content-Type', type);
}
function json(res, status, value) {
  headers(res);
  return res.status(status).json(value);
}
function enc(value) {
  return encodeURIComponent(String(value)).replace(/[!'()*]/g, ch => '%' + ch.charCodeAt(0).toString(16).toUpperCase());
}
function hmac(key, value, encoding) {
  return createHmac('sha256', key).update(value, 'utf8').digest(encoding);
}
function presignGet(key, expires = 900) {
  const accessKey = process.env.AWS_ACCESS_KEY_ID;
  const secret = process.env.AWS_SECRET_ACCESS_KEY;
  const endpointRaw = process.env.AWS_ENDPOINT_URL_S3;
  const region = process.env.AWS_REGION || 'eu-central-1';
  if (!accessKey || !secret || !endpointRaw) throw new Error('Premium audio storage is not configured');
  const endpoint = new URL(endpointRaw);
  const stamp = new Date().toISOString().replace(/[:-]|\.\d{3}/g, '');
  const day = stamp.slice(0, 8);
  const scope = day + '/' + region + '/s3/aws4_request';
  const objectPath = key.split('/').map(enc).join('/');
  const canonicalUri = (endpoint.pathname.replace(/\/$/, '') + '/' + BUCKET + '/' + objectPath).replace(/\/+/g, '/');
  const query = {
    'X-Amz-Algorithm': 'AWS4-HMAC-SHA256',
    'X-Amz-Credential': accessKey + '/' + scope,
    'X-Amz-Date': stamp,
    'X-Amz-Expires': String(expires),
    'X-Amz-SignedHeaders': 'host'
  };
  const canonicalQuery = Object.keys(query).sort().map(k => enc(k) + '=' + enc(query[k])).join('&');
  const canonicalRequest = ['GET', canonicalUri, canonicalQuery, 'host:' + endpoint.host + '\n', 'host', 'UNSIGNED-PAYLOAD'].join('\n');
  const stringToSign = ['AWS4-HMAC-SHA256', stamp, scope, createHmac('sha256').update(canonicalRequest).digest('hex')].join('\n');
  const kDate = hmac('AWS4' + secret, day);
  const kRegion = hmac(kDate, region);
  const kService = hmac(kRegion, 's3');
  const kSigning = hmac(kService, 'aws4_request');
  const signature = hmac(kSigning, stringToSign, 'hex');
  return endpoint.origin + canonicalUri + '?' + canonicalQuery + '&X-Amz-Signature=' + signature;
}
async function verifyBearer(token, env) {
  if (!token || !env.jwksUrl) return null;
  const parts = String(token).split('.');
  if (parts.length !== 3) return null;
  let header, payload;
  try {
    header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
  } catch (_) { return null; }
  if (header.alg !== 'EdDSA' || !header.kid || !payload.sub || (payload.exp && payload.exp * 1000 <= Date.now())) return null;
  if (!jwksCache.body || Date.now() - jwksCache.at > 5 * 60 * 1000) {
    const response = await fetch(env.jwksUrl, { headers: { Accept: 'application/json' } });
    if (!response.ok) return null;
    const body = await response.json();
    if (!Array.isArray(body.keys)) return null;
    jwksCache = { body, at: Date.now() };
  }
  const jwk = jwksCache.body.keys.find(key => key.kid === header.kid && key.kty === 'OKP' && key.crv === 'Ed25519' && (!key.use || key.use === 'sig') && (!key.alg || key.alg === 'EdDSA') && (!Array.isArray(key.key_ops) || key.key_ops.includes('verify')));
  if (!jwk) return null;
  try {
    const publicKey = createPublicKey({ key: jwk, format: 'jwk' });
    if (publicKey.asymmetricKeyType !== 'ed25519') return null;
    return verify(null, Buffer.from(parts[0] + '.' + parts[1]), publicKey, Buffer.from(parts[2], 'base64url')) ? payload : null;
  } catch (_) { return null; }
}
async function hasDownloadEntitlement(req, id, email) {
  const env = getCivicEnvironment({ headers: req.headers || {} });
  if (!env.databaseUrl || !env.jwksUrl) return { ok: false, unavailable: true };
  const authorization = String((req.headers && (req.headers.authorization || req.headers.Authorization)) || '');
  const token = authorization.replace(/^Bearer\s+/i, '');
  const user = await verifyBearer(token, env);
  if (!user || !user.sub || !email || typeof email !== 'string') return { ok: false };
  const sql = neon(env.databaseUrl);
  const rows = await sql`
    select u.email, u."emailVerified" as email_verified, u.banned, s.status,
      s.current_period_end, s.past_due_since,
      exists(select 1 from public.directory_profiles p where p.user_id=u.id and p.moderation_status <> 'suspended') as civic_registered
    from neon_auth."user" u
    left join public.civic_subscriptions s on s.user_id=u.id
    where u.id=${String(user.sub)} limit 1
  `;
  const row = rows && rows[0];
  if (!row || row.email_verified !== true || row.banned === true || !row.civic_registered ||
      String(row.email || '').trim().toLowerCase() !== email.trim().toLowerCase()) return { ok: false };
  const status = String(row.status || '').toLowerCase();
  const end = row.current_period_end ? new Date(row.current_period_end).getTime() : 0;
  const pastDue = row.past_due_since ? new Date(row.past_due_since).getTime() : 0;
  const active = ['active','trialing'].includes(status) && end > Date.now();
  const grace = status === 'past_due' && pastDue > 0 && pastDue <= Date.now() && Date.now() - pastDue <= 3 * 24 * 60 * 60 * 1000;
  return { ok: active || grace };
}
async function streamAudio(res, item, preview) {
  const upstream = await fetch(presignGet(item.key, 900));
  if (!upstream.ok || !upstream.body) throw new Error('Private audio storage returned an error');
  const source = Readable.fromWeb(upstream.body);
  headers(res, item.type);
  const length = preview ? Math.min(item.size, PREVIEW_BYTES) : item.size;
  res.setHeader('Content-Length', String(length));
  res.setHeader('Content-Disposition', 'inline; filename="adhan-' + item.id + (item.type === 'audio/ogg' ? '.ogg' : '.mp3') + '"');
  if (preview) {
    res.setHeader('X-Preview-Duration', '40');
    const limited = Readable.from((async function* () {
      let remaining = PREVIEW_BYTES;
      for await (const chunk of source) {
        if (remaining <= 0) break;
        const part = chunk.subarray(0, remaining);
        remaining -= part.length;
        yield part;
        if (remaining <= 0) break;
      }
    })());
    limited.pipe(res);
  } else {
    source.pipe(res);
  }
}
module.exports = async function premiumAdhan(req, res) {
  const method = String(req.method || 'GET').toUpperCase();
  if (method === 'OPTIONS') { headers(res); return res.status(204).end(); }
  const query = req.query || {};
  const rawId = Array.isArray(query.id) ? query.id[0] : query.id;
  if (method === 'GET') {
    if (rawId == null || rawId === '') return json(res, 200, { recordings: CATALOGUE.map(({id,label,size,type}) => ({id,label,size,type})) });
    const item = CATALOGUE.find(entry => entry.id === Number(rawId));
    if (!item) return json(res, 404, { error: 'Recording not found.' });
    if (query.preview === '1' || query.preview === 'true') {
      try { await streamAudio(res, item, true); return; }
      catch (error) { try { console.error('[premium-adhan preview]', String(error.message || error).slice(0,120)); } catch (_) {} return json(res, 503, { error: 'Preview is temporarily unavailable.' }); }
    }
    return json(res, 200, { id:item.id,label:item.label,size:item.size,type:item.type });
  }
  if (method !== 'POST') return json(res, 405, { error: 'Method not allowed' });
  let body = req.body || {};
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (_) { body = {}; } }
  const id = Number(body.id);
  const item = CATALOGUE.find(entry => entry.id === id);
  if (!item) return json(res, 403, { error: 'email rejected' });
  try {
    const access = await hasDownloadEntitlement(req, id, body.email);
    if (!access.ok) return json(res, access.unavailable ? 503 : 403, { error: access.unavailable ? 'Premium access check is temporarily unavailable.' : 'email rejected' });
    await streamAudio(res, item, false);
  } catch (error) {
    try { console.error('[premium-adhan download]', String(error && error.message || error).slice(0, 160)); } catch (_) {}
    return json(res, 503, { error: 'Premium Adhan downloads are temporarily unavailable.' });
  }
};
