// Public Civic configuration only. Never return database credentials or private keys.
const ENDPOINTS = {
  production: {
    authUrl: 'https://ep-frosty-poetry-bhy1c2x8.neonauth.c-10.eu-central-1.aws.neon.tech/neondb/auth',
    dataApiUrl: 'https://ep-frosty-poetry-bhy1c2x8.apirest.c-10.eu-central-1.aws.neon.tech/neondb/rest/v1'
  },
  preview: {
    authUrl: 'https://ep-silent-bread-bhkkvr8b.neonauth.c-10.eu-central-1.aws.neon.tech/neondb/auth',
    dataApiUrl: 'https://ep-silent-bread-bhkkvr8b.apirest.c-10.eu-central-1.aws.neon.tech/neondb/rest/v1'
  }
};

const { corsHeaders } = require('./_cors.js');

exports.handler = async (event) => {
  const headers = corsHeaders(event, {
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8'
  });
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers, body: '' };
  if (event.httpMethod !== 'GET') return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) };

  const host = String((event.headers && (event.headers.host || event.headers.Host)) || '').toLowerCase();
  const isPreview = host.startsWith('deploy-preview-') || host.startsWith('branch-deploy-');
  const defaults = isPreview ? ENDPOINTS.preview : ENDPOINTS.production;

  // These URLs are public client configuration, not secrets. Environment values
  // take precedence; defaults prevent a missing Netlify Functions variable from
  // making an otherwise configured Neon branch appear disconnected.
  const authUrl = process.env.NEON_AUTH_BASE_URL || defaults.authUrl;
  const dataApiUrl = process.env.NEON_DATA_API_URL || defaults.dataApiUrl;
  const imageReady = Boolean(
    process.env.IMAGEKIT_PRIVATE_KEY &&
    process.env.IMAGEKIT_URL_ENDPOINT &&
    process.env.NEON_AUTH_BASE_URL &&
    process.env.NEON_AUTH_JWKS_URL
  );

  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({
      authUrl,
      dataApiUrl,
      imageUploadReady: imageReady,
      ready: Boolean(authUrl && dataApiUrl),
      environment: isPreview ? 'preview' : 'production'
    })
  };
};
