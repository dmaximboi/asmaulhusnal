import test from 'node:test';
import assert from 'node:assert/strict';
import { handleHealth, handler } from '../netlify/functions/health.mjs';

const JSON_TYPE = 'application/json';
const NO_STORE = 'no-store';

function restoreDatabaseUrl(previous) {
  if (previous === undefined) {
    delete process.env.DATABASE_URL;
  } else {
    process.env.DATABASE_URL = previous;
  }
}

function assertSafeJson(result) {
  assert.equal(result.headers['Content-Type'], JSON_TYPE);
  assert.equal(result.headers['Cache-Control'], NO_STORE);
  assert.equal(result.headers['Access-Control-Allow-Origin'], undefined);
  const body = JSON.parse(result.body);
  const text = result.body.toLowerCase();
  assert.equal(text.includes('postgres'), false);
  assert.equal(text.includes('neon'), false);
  assert.equal(text.includes('stack'), false);
  assert.equal(text.includes('sqlstate'), false);
  return body;
}

test('GET returns 200 when Neon answers SELECT 1', async () => {
  const previous = process.env.DATABASE_URL;
  process.env.DATABASE_URL = 'postgresql://example.invalid/db';
  try {
    const sqlFactory = () => {
      return async () => [{ allowed: true, ok: 1 }];
    };
    const result = await handleHealth({ httpMethod: 'GET' }, { sqlFactory });
    const body = assertSafeJson(result);
    assert.equal(result.statusCode, 200);
    assert.deepEqual(body, { ok: true });
  } finally {
    restoreDatabaseUrl(previous);
  }
});

test('GET returns 503 when DATABASE_URL is missing', async () => {
  const previous = process.env.DATABASE_URL;
  delete process.env.DATABASE_URL;
  try {
    let called = false;
    const sqlFactory = () => {
      called = true;
      return async () => [{ ok: 1 }];
    };
    const result = await handleHealth({ httpMethod: 'GET' }, { sqlFactory });
    const body = assertSafeJson(result);
    assert.equal(result.statusCode, 503);
    assert.equal(body.ok, false);
    assert.equal(body.error, 'Service unavailable');
    assert.equal(called, false);
  } finally {
    restoreDatabaseUrl(previous);
  }
});

test('GET returns 503 when the database connection fails', async () => {
  const previous = process.env.DATABASE_URL;
  process.env.DATABASE_URL = 'postgresql://example.invalid/db';
  try {
    const sqlFactory = () => {
      return async () => {
        throw new Error('ECONNREFUSED secret-host.internal');
      };
    };
    const result = await handleHealth({ httpMethod: 'GET' }, { sqlFactory });
    const body = assertSafeJson(result);
    assert.equal(result.statusCode, 503);
    assert.equal(body.ok, false);
    assert.equal(body.error, 'Service unavailable');
    assert.equal(result.body.includes('ECONNREFUSED'), false);
    assert.equal(result.body.includes('secret-host'), false);
  } finally {
    restoreDatabaseUrl(previous);
  }
});

test('health quota uses a hashed trusted client IP and returns 429 when shared quota is exhausted', async () => {
  const previous = process.env.DATABASE_URL;
  process.env.DATABASE_URL = 'postgresql://example.invalid/db';
  try {
    let receivedHash = '';
    const sqlFactory = () => async (strings, keyHash) => {
      receivedHash = keyHash;
      return [{ allowed: false, ok: 1 }];
    };
    const result = await handleHealth({
      httpMethod: 'GET',
      headers: {
        'x-nf-client-connection-ip': '203.0.113.9',
        'x-forwarded-for': '198.51.100.44'
      }
    }, { sqlFactory });
    const body = assertSafeJson(result);
    assert.equal(result.statusCode, 429);
    assert.equal(body.ok, false);
    assert.match(receivedHash, /^[a-f0-9]{64}$/);
    assert.equal(receivedHash.includes('203.0.113.9'), false);
    assert.equal(receivedHash.includes('198.51.100.44'), false);
  } finally {
    restoreDatabaseUrl(previous);
  }
});

test('health endpoint fails closed when shared quota migration is unavailable', async () => {
  const previous = process.env.DATABASE_URL;
  process.env.DATABASE_URL = 'postgresql://example.invalid/db';
  try {
    const sqlFactory = () => async () => {
      throw new Error('function asma_consume_health_quota does not exist');
    };
    const result = await handleHealth({ httpMethod: 'GET' }, { sqlFactory });
    const body = assertSafeJson(result);
    assert.equal(result.statusCode, 503);
    assert.deepEqual(body, { ok: false, error: 'Service unavailable' });
  } finally {
    restoreDatabaseUrl(previous);
  }
});

test('unsupported HTTP methods return 405', async () => {
  const previous = process.env.DATABASE_URL;
  process.env.DATABASE_URL = 'postgresql://example.invalid/db';
  try {
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']) {
      const result = await handler({ httpMethod: method });
      const body = assertSafeJson(result);
      assert.equal(result.statusCode, 405, method);
      assert.equal(body.ok, false);
      assert.equal(body.error, 'Method not allowed');
    }
  } finally {
    restoreDatabaseUrl(previous);
  }
});
