const SITE_ORIGIN = 'https://asmaulhusnal.netlify.app';
const PREVIEW_ORIGIN = /^https:\/\/[a-z0-9-]+--asmaulhusnal\.netlify\.app$/;
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

function originAllowed(origin) {
  if (!origin) return false;
  try {
    const url = new URL(origin);
    const host = url.hostname.toLowerCase();
    if (url.origin === SITE_ORIGIN) return true;
    if (PREVIEW_ORIGIN.test(url.origin)) return true;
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
