const { createHmac } = require('node:crypto');
const { Readable } = require('node:stream');

const BUCKET = 'asma-premium-adhan';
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

function headers(res, type = 'application/json; charset=utf-8') {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Content-Type', type);
}
function json(res, status, value) {
  headers(res);
  res.status(status).json(value);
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

module.exports = async function premiumAdhan(req, res) {
  const method = String(req.method || 'GET').toUpperCase();
  if (method === 'OPTIONS') { headers(res); return res.status(204).end(); }
  if (method !== 'GET') return json(res, 405, { error: 'Method not allowed' });
  const query = req.query || {};
  const rawId = Array.isArray(query.id) ? query.id[0] : query.id;
  if (rawId == null || rawId === '') {
    return json(res, 200, { recordings: CATALOGUE.map(({id,label,size,type}) => ({id,label,size,type})) });
  }
  const item = CATALOGUE.find(entry => entry.id === Number(rawId));
  if (!item) return json(res, 404, { error: 'Recording not found.' });
  const download = query.download === '1' || query.download === 'true';
  if (!download) return json(res, 200, { id:item.id,label:item.label,size:item.size,type:item.type });
  try {
    const upstream = await fetch(presignGet(item.key, 900));
    if (!upstream.ok || !upstream.body) {
      try { console.error('[premium-adhan] storage read failed', upstream.status); } catch (_) {}
      return json(res, 502, { error: 'The recording could not be retrieved from private storage.' });
    }
    headers(res, item.type);
    res.setHeader('Content-Length', String(item.size));
    res.setHeader('Content-Disposition', 'attachment; filename="adhan-' + item.id + (item.type === 'audio/ogg' ? '.ogg' : '.mp3') + '"');
    res.statusCode = 200;
    Readable.fromWeb(upstream.body).pipe(res);
  } catch (error) {
    try { console.error('[premium-adhan]', String(error && error.message || error).slice(0, 160)); } catch (_) {}
    return json(res, 503, { error: 'Premium Adhan downloads are temporarily unavailable.' });
  }
};
