import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { generateKeyPairSync, sign } from 'node:crypto';

const require = createRequire(import.meta.url);
const civicConfig = require('../api/civic-config.js');
const civicUpload = require('../api/civic-image-upload.js');
const bachsWebhook = require('../api/civic-bachs-webhook.js');
const civicBilling = require('../api/civic-billing.js');
assert.equal(typeof civicBilling.handler,'function','Civic billing API must expose a testable handler');
const { createHmac } = require('node:crypto');
const webhookBody = '{"id":"evt_test","type":"customer.subscription.created"}';
const webhookSecret = 'test-webhook-secret';
const webhookTimestamp = Math.floor(Date.now()/1000);
const webhookSignature = createHmac('sha256',webhookSecret).update(String(webhookTimestamp)+'.'+webhookBody,'utf8').digest('hex');
assert.equal(bachsWebhook.verifySignature({'x-bachs-signature-v2':`t=${webhookTimestamp},v1=${webhookSignature}`},webhookBody,webhookSecret),true,'Bachs V2 webhook signatures must verify');
assert.equal(bachsWebhook.verifySignature({'x-bachs-signature-v2':`t=${webhookTimestamp-600},v1=${webhookSignature}`},webhookBody,webhookSecret),false,'Stale Bachs webhook deliveries must be rejected');
assert.equal(bachsWebhook.verifySignature({'x-bachs-signature-v2':`t=${webhookTimestamp},v1=${'0'.repeat(64)}`},webhookBody,webhookSecret),false,'Invalid Bachs signatures must be rejected');


const envKeys = [
  'NEON_AUTH_BASE_URL', 'NEON_AUTH_JWKS_URL', 'NEON_DATA_API_URL', 'DATABASE_URL',
  'NEON_PREVIEW_AUTH_BASE_URL', 'NEON_PREVIEW_AUTH_JWKS_URL', 'NEON_PREVIEW_DATA_API_URL', 'NEON_PREVIEW_DATABASE_URL',
  'IMAGEKIT_PRIVATE_KEY', 'IMAGEKIT_URL_ENDPOINT', 'BACHS_WEBHOOK_SECRET', 'BACHS_CIVIC_MONTHLY_PRODUCT_ID'
];
const savedEnv = Object.fromEntries(envKeys.map(key => [key, process.env[key]]));
const originalFetch = globalThis.fetch;

try {
  process.env.NEON_AUTH_BASE_URL = 'https://auth.example.neon.tech/neondb/auth';
  process.env.NEON_DATA_API_URL = 'https://data.example.neon.tech/rest/v1';
  process.env.DATABASE_URL = 'postgres://test:test@localhost/test';
  process.env.IMAGEKIT_PRIVATE_KEY = 'test-private-key';
  process.env.IMAGEKIT_URL_ENDPOINT = 'https://ik.imagekit.io/test';
  process.env.BACHS_WEBHOOK_SECRET = webhookSecret;
  process.env.BACHS_CIVIC_MONTHLY_PRODUCT_ID = 'prod_civic_monthly_test';

  const invoiceSqlCalls = [];
  const invoiceSql = async (strings, ...values) => {
    invoiceSqlCalls.push({ query: strings.join('?'), values });
    return [{ subscription_found: true, event_accepted: true, updated: true }];
  };
  function signedBachsEvent(type, data, id) {
    const body = JSON.stringify({ id, type, created_at: new Date().toISOString(), data });
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = createHmac('sha256', webhookSecret).update(String(timestamp) + '.' + body, 'utf8').digest('hex');
    return { httpMethod: 'POST', headers: { 'x-bachs-signature-v2': `t=${timestamp},v1=${signature}` }, body };
  }
  const paidInvoice = await bachsWebhook.handler(signedBachsEvent('invoice.paid', {
    invoice_id: 'inv_paid_test',
    subscription: { subscription_id: 'sub_civic_test' },
    status: 'paid',
    period_start: '2026-12-20T00:00:00Z',
    period_end: '2027-01-20T00:00:00Z'
  }, 'evt_invoice_paid_test'), { sql: invoiceSql });
  assert.equal(paidInvoice.statusCode, 200, 'A signed invoice.paid event should be accepted');
  assert.equal(JSON.parse(paidInvoice.body).updated, true);
  assert.ok(invoiceSqlCalls[0].query.includes('update public.civic_subscriptions'));
  assert.ok(invoiceSqlCalls[0].values.includes('active'), 'A paid invoice should restore active entitlement');

  const failedInvoice = await bachsWebhook.handler(signedBachsEvent('invoice.payment_failed', {
    invoice_id: 'inv_failed_test',
    subscription: { subscription_id: 'sub_civic_test' },
    status: 'open',
    period_start: '2026-12-20T00:00:00Z',
    period_end: '2027-01-20T00:00:00Z'
  }, 'evt_invoice_failed_test'), { sql: invoiceSql });
  assert.equal(failedInvoice.statusCode, 200, 'A signed invoice.payment_failed event should be accepted');
  assert.ok(invoiceSqlCalls[1].values.includes('past_due'), 'A failed invoice should mark the subscription past_due');

  delete process.env.NEON_AUTH_JWKS_URL;
  let configResponse = await civicConfig.handler({ httpMethod: 'GET', headers: {} });
  let config = JSON.parse(configResponse.body);
  assert.equal(config.ready, true, 'Civic auth and Data API can be ready without photo uploads');
  assert.equal(config.imageUploadReady, false, 'Photo uploads must remain disabled until JWT verification is configured');

  // Missing environment-specific values must fail closed rather than fall back to production.
  delete process.env.NEON_AUTH_BASE_URL;
  delete process.env.NEON_DATA_API_URL;
  configResponse = await civicConfig.handler({ httpMethod: 'GET', headers: { host: 'asmaulhusnal.vercel.app' } });
  config = JSON.parse(configResponse.body);
  assert.equal(config.ready, false, 'Production Civic must not silently use hard-coded database endpoints');
  configResponse = await civicConfig.handler({ httpMethod: 'GET', headers: { host: 'asmaulhusnal-git-main-team.vercel.app' } });
  config = JSON.parse(configResponse.body);
  assert.equal(config.environment, 'preview');
  assert.equal(config.ready, false, 'Preview Civic must not inherit production configuration');
  process.env.NEON_PREVIEW_AUTH_BASE_URL = 'https://preview-auth.example.neon.tech/neondb/auth';
  process.env.NEON_PREVIEW_AUTH_JWKS_URL = 'https://preview-auth.example.neon.tech/.well-known/jwks.json';
  process.env.NEON_PREVIEW_DATA_API_URL = 'https://preview-data.example.neon.tech/rest/v1';
  process.env.NEON_PREVIEW_DATABASE_URL = 'postgres://preview:test@localhost/preview';
  configResponse = await civicConfig.handler({ httpMethod: 'GET', headers: { host: 'asmaulhusnal-git-main-team.vercel.app' } });
  config = JSON.parse(configResponse.body);
  assert.equal(config.ready, true);
  assert.match(config.authUrl, /preview-auth/);
  assert.match(config.dataApiUrl, /preview-data/);

  process.env.NEON_AUTH_BASE_URL = 'https://auth.example.neon.tech/neondb/auth';
  process.env.NEON_DATA_API_URL = 'https://data.example.neon.tech/rest/v1';

  const jwksUrl = 'https://auth.example.neon.tech/.well-known/jwks.json';
  process.env.NEON_AUTH_JWKS_URL = jwksUrl;
  configResponse = await civicConfig.handler({ httpMethod: 'GET', headers: {} });
  config = JSON.parse(configResponse.body);
  assert.equal(config.imageUploadReady, true, 'Photo upload readiness requires ImageKit and both Neon JWT settings');

  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'civic-test-key', alg: 'EdDSA', use: 'sig', key_ops: ['verify'] };
  let imageUploads = 0;
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    if (url === jwksUrl) return { ok: true, json: async () => ({ keys: [jwk] }) };
    if (url === 'https://upload.imagekit.io/api/v1/files/upload') {
      imageUploads++;
      assert.ok(init.headers && init.headers.Authorization.startsWith('Basic '), 'ImageKit credentials must be sent server-side');
      return { ok: true, json: async () => ({ url: 'https://ik.imagekit.io/test/civic-profiles/civic-profile.png' }) };
    }
    throw new Error('Unexpected outbound request: ' + url);
  };

  function token(overrides = {}, headerOverrides = {}) {
    const header = { alg: 'EdDSA', typ: 'JWT', kid: 'civic-test-key', ...headerOverrides };
    const payload = {
      sub: 'civic-user-123',
      role: 'authenticated',
      iss: 'https://auth.example.neon.tech',
      aud: 'https://auth.example.neon.tech',
      exp: Math.floor(Date.now() / 1000) + 300,
      ...overrides
    };
    const first = Buffer.from(JSON.stringify(header)).toString('base64url');
    const second = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const input = first + '.' + second;
    return input + '.' + sign(null, Buffer.from(input), privateKey).toString('base64url');
  }

  const png = Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]).toString('base64');
  async function upload(jwt, dependencies = { consumeQuota: async () => true }) {
    return civicUpload.handler({
      httpMethod: 'POST',
      headers: { authorization: 'Bearer ' + jwt },
      body: JSON.stringify({ mimeType: 'image/png', fileBase64: png })
    }, dependencies);
  }

  const accepted = await upload(token());
  assert.equal(accepted.statusCode, 200, 'A correctly signed, current Neon Auth JWT should permit an image upload; got ' + accepted.statusCode + ': ' + accepted.body);
  assert.equal(JSON.parse(accepted.body).url, 'https://ik.imagekit.io/test/civic-profiles/civic-profile.png');
  assert.equal(imageUploads, 1);

  const quotaUnavailable = await upload(token(), { consumeQuota: async () => { throw new Error('database unavailable'); } });
  assert.equal(quotaUnavailable.statusCode, 503, 'Upload quota failures must fail closed');
  assert.equal(imageUploads, 1, 'A quota failure must not reach ImageKit');

  const wrongIssuer = await upload(token({ iss: 'https://attacker.example' }));
  assert.equal(wrongIssuer.statusCode, 401, 'A valid signature from the wrong issuer must be rejected');
  assert.equal(imageUploads, 1, 'Rejected tokens must never reach ImageKit');

  const wrongAudience = await upload(token({ aud: 'https://attacker.example' }));
  assert.equal(wrongAudience.statusCode, 401, 'A valid signature for the wrong audience must be rejected');
  assert.equal(imageUploads, 1, 'Wrong-audience tokens must never reach ImageKit');

  const expired = await upload(token({ exp: Math.floor(Date.now() / 1000) - 1 }));
  assert.equal(expired.statusCode, 401, 'Expired tokens must be rejected');

  const notYetValid = await upload(token({ nbf: Math.floor(Date.now() / 1000) + 60 }));
  assert.equal(notYetValid.statusCode, 401, 'Tokens that are not yet valid must be rejected');

  const wrongAlgorithm = await upload(token({}, { alg: 'HS256' }));
  assert.equal(wrongAlgorithm.statusCode, 401, 'Unexpected JWT algorithms must be rejected');

  const noToken = await civicUpload.handler({ httpMethod: 'POST', headers: {}, body: '{}' });
  assert.equal(noToken.statusCode, 401, 'Anonymous image uploads must be rejected');

  const allowedOrigin = 'https://asmaulhusnal.vercel.app';
  const allowed = await civicUpload.handler({
    httpMethod: 'POST',
    headers: { authorization: 'Bearer ' + token(), origin: allowedOrigin },
    body: JSON.stringify({ mimeType: 'image/png', fileBase64: png })
  }, { consumeQuota: async () => true });
  assert.equal(allowed.statusCode, 200, 'Uploads from the production origin must succeed');
  assert.equal(allowed.headers['Access-Control-Allow-Origin'], allowedOrigin);

  const blocked = await civicUpload.handler({
    httpMethod: 'OPTIONS',
    headers: { origin: 'https://evil.example' }
  });
  assert.equal(blocked.headers['Access-Control-Allow-Origin'], undefined, 'Upload CORS must not reflect unknown origins');

  const siteConfig = await civicConfig.handler({ httpMethod: 'GET', headers: { origin: allowedOrigin } });
  assert.equal(siteConfig.headers['Access-Control-Allow-Origin'], allowedOrigin, 'Config CORS must allow the production origin');
  const foreignConfig = await civicConfig.handler({ httpMethod: 'GET', headers: { origin: 'https://evil.example' } });
  assert.equal(foreignConfig.headers['Access-Control-Allow-Origin'], undefined, 'Config CORS must not use a wildcard');
  const cors = require('../api/_cors.js');
  assert.equal(cors.originAllowed('https://asmaulhusnal.vercel.app'), true);
  assert.equal(cors.originAllowed('https://asmaulhusnal-git-main-team.vercel.app'), true);
  assert.equal(cors.originAllowed('https://localhost'), true);
  assert.equal(cors.originAllowed('http://127.0.0.1:8765'), true);
  assert.equal(cors.originAllowed('https://evil.vercel.app'), false);
  const civicEnv = require('../api/_civic-env.js');
  assert.equal(civicEnv.isPreviewHost('asmaulhusnal.vercel.app'), false);
  assert.equal(civicEnv.isPreviewHost('asmaulhusnal-git-main-team.vercel.app'), true);
  const http = require('../api/_http.cjs');
  const bridged = http.toEvent({
    method: 'GET',
    url: '/api/map-tile?z=2&x=1&y=1',
    headers: { host: 'asmaulhusnal.vercel.app', 'x-real-ip': '203.0.113.9' }
  });
  assert.equal(bridged.queryStringParameters.z, '2');
  assert.equal(bridged.headers['x-asma-client-ip'], '203.0.113.9');

  let limited = 0;
  let quotaCalls = 0;
  for (let i = 0; i < 12; i++) {
    const response = await upload(token(), { consumeQuota: async () => ++quotaCalls <= 8 });
    if (response.statusCode === 429) limited++;
  }
  assert.ok(limited > 0, 'Repeated authenticated uploads must be rate-limited');

  const mapTile = require('../api/map-tile.js');
  let osmUrl = '';
  let osmUa = '';
  let osmReferer = '';
  globalThis.fetch = async (url, options) => {
    osmUrl = String(url);
    osmUa = options && options.headers && options.headers['User-Agent'];
    osmReferer = options && options.headers && options.headers.Referer;
    return {
      ok: true,
      headers: { get: name => name.toLowerCase() === 'cache-control' ? 'public, max-age=604800' : null },
      arrayBuffer: async () => Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]).buffer
    };
  };
  const tile = await mapTile.handler({
    httpMethod: 'GET',
    path: '/api/map-tile',
    queryStringParameters: { z: '2', x: '1', y: '1', client: 'web' },
    headers: { origin: 'https://localhost', referer: 'https://asmaulhusnal.vercel.app/civic' }
  });
  assert.equal(tile.statusCode, 200);
  assert.equal(tile.isBase64Encoded, true);
  assert.equal(osmUrl, 'https://tile.openstreetmap.org/2/1/1.png');
  assert.ok(/AsmaClock/.test(osmUa), 'OSM tiles must send a real User-Agent');
  assert.equal(osmReferer, 'https://asmaulhusnal.vercel.app/civic');
  const nativeTile = await mapTile.handler({ httpMethod: 'GET', path: '/api/map-tile', queryStringParameters: { z: '2', x: '1', y: '1', client: 'native' }, headers: {} });
  assert.equal(nativeTile.statusCode, 200);
  assert.equal(osmReferer, undefined, 'Native app tile requests must not send a Referer to OSM');
  assert.equal(tile.headers['Cache-Control'], 'public, max-age=604800', 'The proxy must preserve the upstream cache policy');
  const badTile = await mapTile.handler({
    httpMethod: 'GET',
    queryStringParameters: { z: '99', x: '1', y: '1' },
    headers: {}
  });
  assert.equal(badTile.statusCode, 400);

  console.log('Civic config readiness and Neon JWT upload verification tests passed.');
} finally {
  globalThis.fetch = originalFetch;
  for (const key of envKeys) {
    if (savedEnv[key] === undefined) delete process.env[key];
    else process.env[key] = savedEnv[key];
  }
}
