const SITE_HOST = 'asmaulhusnal.netlify.app';

function originAllowed(origin) {
  if (!origin) return false;
  try {
    const url = new URL(origin);
    const host = url.hostname.toLowerCase();
    if (url.protocol !== 'https:' && url.protocol !== 'http:' && url.protocol !== 'capacitor:') {
      return false;
    }
    if (host === 'localhost' || host === '127.0.0.1') return true;
    if (host === SITE_HOST) return true;
    if (host.endsWith('.netlify.app') && host.includes('asmaulhusnal')) return true;
    return false;
  } catch (_) {
    return false;
  }
}

function corsHeaders(event, extra) {
  const headers = Object.assign({}, extra);
  const raw = event && event.headers ? (event.headers.origin || event.headers.Origin || '') : '';
  if (originAllowed(raw)) {
    headers['Access-Control-Allow-Origin'] = raw;
    headers.Vary = 'Origin';
  }
  return headers;
}

module.exports = { corsHeaders, originAllowed };
