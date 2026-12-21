function isPreviewHost(host) {
  const value = String(host || '').toLowerCase().split(':')[0];
  if (value === 'asmaulhusnal.vercel.app') return false;
  return value.endsWith('.vercel.app') && value.startsWith('asmaulhusnal');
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
  // Vercel selects environment-variable values by deployment target (production/preview)
  // and optional Git-branch scope. Keep the key names identical across targets so the
  // same code reads the correct isolated credentials in each deployment.
  return {
    environment: preview ? 'preview' : 'production',
    authUrl: safeNeonUrl(process.env.NEON_AUTH_BASE_URL),
    dataApiUrl: safeNeonUrl(process.env.NEON_DATA_API_URL),
    jwksUrl: safeNeonUrl(process.env.NEON_AUTH_JWKS_URL),
    databaseUrl: process.env.DATABASE_URL || ''
  };
}

module.exports = { getCivicEnvironment, isPreviewHost, safeNeonUrl };
