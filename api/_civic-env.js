function isPreviewHost(host) {
  const value = String(host || '').toLowerCase().split(':')[0];
  if (value === 'asmaulhusnal.vercel.app') return false;
  return value.endsWith('.vercel.app') && value.startsWith('asmaulhusnal');
}

function safeNeonUrl(value) {
  if (!value) return '';
  try {
    const url = new URL(String(value).trim());
    if (url.protocol !== 'https:') return '';
    if (!url.hostname.endsWith('.neon.tech') && !url.hostname.endsWith('.neon.build')) return '';
    return url.toString().replace(/\\/$/, '');
  } catch (_) {
    return '';
  }
}

// Neon expects the raw PostgreSQL URI, not the shell command copied by some
// dashboard clients (for example: psql 'postgresql://...'). Accept both forms
// so a harmless copy/paste prefix cannot take every Civic database endpoint down.
function safeDatabaseUrl(value) {
  if (!value) return '';
  let raw = String(value).trim();
  const wrapped = /^psql\\s+(['"])([\\s\\S]*)\\1\\s*;?$/.exec(raw);
  if (wrapped) raw = wrapped[2].trim();
  try {
    const url = new URL(raw);
    if (!['postgres:', 'postgresql:'].includes(url.protocol)) return '';
    if (!url.hostname) return '';
    return raw;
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
    databaseUrl: safeDatabaseUrl(process.env[databaseKey])
  };
}

module.exports = { getCivicEnvironment, isPreviewHost, safeNeonUrl, safeDatabaseUrl };
