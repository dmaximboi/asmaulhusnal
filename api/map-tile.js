// Same-origin OSM tiles with a real User-Agent. Direct Carto/OSM <img> loads
// fail in the APK (API key wall / 403). Leaflet uses this as image URLs.
const { attach } = require('./_http.cjs');
const { corsHeaders } = require('./_cors.js');

const OSM = 'https://tile.openstreetmap.org';
const UA = 'AsmaClock/1.29 (https://asmaulhusnal.vercel.app; civic-map)';

function tileParts(event) {
  const q = event.queryStringParameters || {};
  const path = String(event.path || event.rawUrl || '');
  const fromPath = path.match(/\/(\d+)\/(\d+)\/(\d+)(?:\.png)?(?:\?|$)/i);
  const z = Number(q.z != null ? q.z : fromPath && fromPath[1]);
  const x = Number(q.x != null ? q.x : fromPath && fromPath[2]);
  const y = Number(q.y != null ? q.y : fromPath && fromPath[3]);
  return { z, x, y };
}

function validTile(z, x, y) {
  if (!Number.isInteger(z) || z < 0 || z > 19) return false;
  const max = 2 ** z;
  if (!Number.isInteger(x) || x < 0 || x >= max) return false;
  if (!Number.isInteger(y) || y < 0 || y >= max) return false;
  return true;
}

async function handler(event) {
  const headers = corsHeaders(event, {
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers, body: '' };
  if (event.httpMethod !== 'GET') return { statusCode: 405, headers, body: '' };

  const { z, x, y } = tileParts(event);
  if (!validTile(z, x, y)) {
    return { statusCode: 400, headers: { ...headers, 'Content-Type': 'text/plain' }, body: 'bad tile' };
  }

  try {
    const requestHeaders = event.headers || {};
    const query = event.queryStringParameters || {};
    const incomingReferer = String(requestHeaders.referer || requestHeaders.Referer || '');
    const isAsmaWebReferer = /^https:\/\/(?:asmaulhusnal\.vercel\.app|asmaulhusnal\.app)(?:\/|$)/i.test(incomingReferer);
    const upstreamHeaders = {
      'User-Agent': UA,
      Accept: 'image/png,image/*;q=0.8'
    };
    // OSM requires a Referer for websites, but native apps must not send one.
    if (query.client !== 'native' && isAsmaWebReferer) upstreamHeaders.Referer = incomingReferer;
    const response = await fetch(OSM + '/' + z + '/' + x + '/' + y + '.png', { headers: upstreamHeaders });
    if (!response.ok) {
      return { statusCode: 502, headers: { ...headers, 'Content-Type': 'text/plain' }, body: 'tile unavailable' };
    }
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length < 8 || bytes[0] !== 0x89 || bytes[1] !== 0x50) {
      return { statusCode: 502, headers: { ...headers, 'Content-Type': 'text/plain' }, body: 'tile unavailable' };
    }
    // Honour the upstream tile cache policy. If the upstream omits one, retain
    // tiles for at least seven days as required by the OSM tile usage policy.
    const cacheControl = response.headers.get('cache-control') || 'public, max-age=604800, s-maxage=604800';
    const forwarded = {};
    ['etag', 'last-modified', 'expires'].forEach(name => {
      const value = response.headers.get(name);
      if (value) forwarded[name.replace(/(^|-)([a-z])/g, (_, dash, letter) => dash + letter.toUpperCase())] = value;
    });
    return {
      statusCode: 200,
      headers: {
        ...headers,
        ...forwarded,
        'Content-Type': 'image/png',
        'Cache-Control': cacheControl
      },
      body: bytes.toString('base64'),
      isBase64Encoded: true
    };
  } catch (_) {
    return { statusCode: 502, headers: { ...headers, 'Content-Type': 'text/plain' }, body: 'tile unavailable' };
  }
}

module.exports = attach(handler);
