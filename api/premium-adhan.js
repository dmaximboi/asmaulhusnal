const { attach } = require('./_http.cjs');
const { corsHeaders } = require('./_cors.js');
const { createHmac } = require('node:crypto');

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

function json(event, statusCode, body) {
  return { statusCode, headers: corsHeaders(event, {
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8'
  }), body: JSON.stringify(body) };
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
  const now = new Date();
  const stamp = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const day = stamp.slice(0, 8);
  const scope = day + '/' + region + '/s3/aws4_request';
  const basePath = endpoint.pathname.replace(/\/$/, '');
  const objectPath = key.split('/').map(enc).join('/');
  const canonicalUri = (basePath + '/' + BUCKET + '/' + objectPath).replace(/\/+/g, '/');
  const query = {
    'X-Amz-Algorithm': 'AWS4-HMAC-SHA256',
    'X-Amz-Credential': accessKey + '/' + scope,
    'X-Amz-Date': stamp,
    'X-Amz-Expires': String(expires),
    'X-Amz-SignedHeaders': 'host'
  };
  const canonicalQuery = Object.keys(query).sort().map(k => enc(k) + '=' + enc(query[k])).join('&');
  const canonicalHeaders = 'host:' + endpoint.host + '\n';
  const canonicalRequest = ['GET', canonicalUri, canonicalQuery, canonicalHeaders, 'host', 'UNSIGNED-PAYLOAD'].join('\n');
  const stringToSign = ['AWS4-HMAC-SHA256', stamp, scope, createHmac('sha256').update(canonicalRequest).digest('hex')].join('\n');
  const kDate = hmac('AWS4' + secret, day);
  const kRegion = hmac(kDate, region);
  const kService = hmac(kRegion, 's3');
  const kSigning = hmac(kService, 'aws4_request');
  const signature = hmac(kSigning, stringToSign, 'hex');
  return endpoint.origin + canonicalUri + '?' + canonicalQuery + '&X-Amz-Signature=' + signature;
}

async function handler(event) {
  if (event.httpMethod === 'OPTIONS') return json(event, 204, {});
  if (event.httpMethod !== 'GET') return json(event, 405, { error: 'Method not allowed' });
  const params = new URLSearchParams(event.rawQuery || event.queryStringParameters || {});
  const rawId = params.get('id');
  if (!rawId) return json(event, 200, { recordings: CATALOGUE.map(({id,label,size,type}) => ({id,label,size,type})) });
  const id = Number(rawId);
  const item = CATALOGUE.find(entry => entry.id === id);
  if (!item) return json(event, 404, { error: 'Recording not found.' });
  try {
    const url = presignGet(item.key, 900);
    return json(event, 200, { id: item.id, label: item.label, type: item.type, size: item.size, url, expiresIn: 900 });
  } catch (error) {
    try { console.error('[premium-adhan]', String(error && error.message || error).slice(0, 160)); } catch (_) {}
    return json(event, 503, { error: 'Premium Adhan downloads are temporarily unavailable.' });
  }
}
module.exports = attach(handler);
