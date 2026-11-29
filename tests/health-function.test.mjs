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
      return async () => [{ ok: 1 }];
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
