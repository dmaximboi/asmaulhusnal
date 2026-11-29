// Public Civic configuration only. Never return database credentials or private keys.
exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8'
  };
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers, body: '' };
  if (event.httpMethod !== 'GET') return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) };
  const authUrl = process.env.NEON_AUTH_BASE_URL || '';
  const dataApiUrl = process.env.NEON_DATA_API_URL || '';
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
      ready: Boolean(authUrl && dataApiUrl)
    })
  };
};
