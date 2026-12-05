// Public Civic configuration only. Never return database credentials or private keys.
const { corsHeaders } = require('./_cors.js');
const { getCivicEnvironment } = require('./_civic-env.js');

exports.handler = async (event) => {
  const headers = corsHeaders(event, {
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8'
  });
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers, body: '' };
  if (event.httpMethod !== 'GET') return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) };

  const env = getCivicEnvironment(event);
  const imageReady = Boolean(
    env.authUrl && env.jwksUrl && env.databaseUrl &&
    process.env.IMAGEKIT_PRIVATE_KEY &&
    process.env.IMAGEKIT_URL_ENDPOINT
  );

  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({
      authUrl: env.authUrl,
      dataApiUrl: env.dataApiUrl,
      imageUploadReady: imageReady,
      ready: Boolean(env.authUrl && env.dataApiUrl),
      environment: env.environment
    })
  };
};
