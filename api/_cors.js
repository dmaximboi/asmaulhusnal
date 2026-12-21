const SITE_ORIGIN = 'https://asmaulhusnal.vercel.app';
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

function vercelHostAllowed(host) {
  return host === 'asmaulhusnal.vercel.app' || (host.endsWith('.vercel.app') && host.startsWith('asmaulhusnal'));
}

function originAllowed(origin) {
  if (!origin) return false;
  try {
    const url = new URL(origin);
    const host = url.hostname.toLowerCase();
    if (url.origin === SITE_ORIGIN) return true;
    // Capacitor Android WebViews send this exact opaque app origin.
    // Allow it explicitly so native bug reports and Civic requests can pass preflight.
    if (url.protocol === 'capacitor:' && host === 'localhost') return true;
    if (url.protocol === 'https:' && vercelHostAllowed(host)) return true;
    if (url.origin === 'https://localhost') return true;
    if (LOCAL_HOSTS.has(host) && (url.protocol === 'http:' || url.protocol === 'https:')) {
      return true;
    }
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
