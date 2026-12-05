// Resolve public Civic endpoints and server-only credentials by Netlify deploy host.
// Preview deploys must never inherit production Neon endpoints or database credentials.
function isPreviewHost(host) {
  const value = String(host || '').toLowerCase().split(':')[0];
  return value.endsWith('--asmaulhusnal.netlify.app') && value !== 'asmaulhusnal.netlify.app';
}

function safeNeonUrl(value) {
  if (!value) return '';
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') return '';
    if (!url.hostname.endsWith('.neon.tech') && !url.hostname.endsWith('.neon.build')) return '';
    return url.toString().replace(/\/$/, '');
  } catch (_) {
    return '';
  }
}

function getCivicEnvironment(event) {
  const headers = event && event.headers ? event.headers : {};
  const host = headers.host || headers.Host || '';
  const preview = isPreviewHost(host);
  const prefix = preview ? 'NEON_PREVIEW_' : 'NEON_';
  const databaseKey = preview ? 'NEON_PREVIEW_DATABASE_URL' : 'DATABASE_URL';
  return {
    environment: preview ? 'preview' : 'production',
    authUrl: safeNeonUrl(process.env[prefix + 'AUTH_BASE_URL']),
    dataApiUrl: safeNeonUrl(process.env[prefix + 'DATA_API_URL']),
    jwksUrl: safeNeonUrl(process.env[prefix + 'AUTH_JWKS_URL']),
    databaseUrl: process.env[databaseKey] || ''
  };
}

module.exports = { getCivicEnvironment, isPreviewHost, safeNeonUrl };
