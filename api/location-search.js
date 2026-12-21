const { attach } = require('./_http.cjs');
const { corsHeaders } = require('./_cors.js');

const JSON_TYPE = 'application/json; charset=utf-8';
const USER_AGENT = 'AsmaClock/1.31 (+https://asmaulhusnal.vercel.app)';

function response(event, statusCode, body, cache) {
  return {
    statusCode,
    headers: corsHeaders(event, {
      'Content-Type': JSON_TYPE,
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Cache-Control': cache || 'no-store'
    }),
    body: body == null ? '' : JSON.stringify(body)
  };
}

async function handler(event = {}, { fetchImpl = fetch } = {}) {
  const method = String(event.httpMethod || event.method || 'GET').toUpperCase();
  if (method === 'OPTIONS') return response(event, 204, null);
  if (method !== 'GET') return response(event, 405, { error: 'Method not allowed' });

  const query = event.queryStringParameters || {};
  const q = String(query.q || '').trim().slice(0, 120);
  const latRaw = query.lat;
  const lonRaw = query.lon;
  const reverse = latRaw != null || lonRaw != null;
  const lang = ['en', 'fr', 'ar'].includes(String(query.lang || 'en').toLowerCase())
    ? String(query.lang || 'en').toLowerCase() : 'en';

  let upstream;
  if (reverse) {
    const lat = Number(latRaw), lon = Number(lonRaw);
    if (latRaw == null || lonRaw == null || !Number.isFinite(lat) || !Number.isFinite(lon) ||
        lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      return response(event, 400, { error: 'Invalid coordinates' });
    }
    upstream = new URL('https://photon.komoot.io/reverse');
    upstream.searchParams.set('lat', String(lat));
    upstream.searchParams.set('lon', String(lon));
    upstream.searchParams.set('lang', lang);
  } else {
    if (q.length < 2) return response(event, 400, { error: 'Enter at least two characters' });
    upstream = new URL('https://photon.komoot.io/api/');
    upstream.searchParams.set('q', q);
    upstream.searchParams.set('limit', '5');
    upstream.searchParams.set('lang', lang);
  }

  try {
    const result = await fetchImpl(upstream.toString(), {
      method: 'GET',
      headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(10000)
    });
    if (!result || !result.ok) return response(event, 502, { error: 'Location search is temporarily unavailable' });
    const data = await result.json();
    if (!data || !Array.isArray(data.features)) return response(event, 502, { error: 'Location provider returned an invalid response' });
    return response(event, 200, data, 'public, max-age=300, s-maxage=600, stale-while-revalidate=3600');
  } catch (_) {
    return response(event, 502, { error: 'Location search is temporarily unavailable' });
  }
}

module.exports = attach(handler);
