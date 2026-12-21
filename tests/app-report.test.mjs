import test from 'node:test';
import assert from 'node:assert/strict';
import { handleAppReport } from '../api/_app-report.mjs';

function restoreDatabaseUrl(previous) {
  if (previous === undefined) {
    delete process.env.DATABASE_URL;
  } else {
    process.env.DATABASE_URL = previous;
  }
}

test('POST stores a report when Neon accepts the insert', async () => {
  const previous = process.env.DATABASE_URL;
  process.env.DATABASE_URL = 'postgresql://example.invalid/db';
  try {
    const sqlFactory = () => {
      return async () => [{ id: '11111111-1111-1111-1111-111111111111' }];
    };
    const result = await handleAppReport({
      httpMethod: 'POST',
      headers: { origin: 'https://localhost' },
      body: JSON.stringify({
        kind: 'bug',
        details: 'The prayer page compass does not turn.',
        appBuild: 21,
        appName: '1.17',
        platform: 'android'
      })
    }, { sqlFactory });
    assert.equal(result.statusCode, 200);
    assert.equal(result.headers['Access-Control-Allow-Origin'], 'https://localhost');
    const body = JSON.parse(result.body);
    assert.equal(body.ok, true);
    assert.equal(body.id, '11111111-1111-1111-1111-111111111111');
  } finally {
    restoreDatabaseUrl(previous);
  }
});

test('POST stores bounded device diagnostics for the admin report queue', async () => {
  const previous = process.env.DATABASE_URL;
  process.env.DATABASE_URL = 'postgresql://example.invalid/db';
  try {
    let values = [];
    const sqlFactory = () => async (strings, ...params) => {
      values = params;
      return [{ id: '33333333-3333-3333-3333-333333333333' }];
    };
    const result = await handleAppReport({
      httpMethod: 'POST',
      body: JSON.stringify({
        kind: 'bug',
        details: 'The Android prayer alert did not play.',
        platform: 'android',
        deviceInfo: {
          manufacturer: 'Google',
          model: 'Pixel 8',
          os: 'Android',
          osVersion: '15',
          userAgent: 'Android WebView test',
          screenWidth: 1080,
          screenHeight: 2400,
          timeZone: 'Africa/Abidjan',
          accessToken: 'must-not-be-stored'
        }
      })
    }, { sqlFactory });
    assert.equal(result.statusCode, 200);
    const stored = JSON.parse(values[6]);
    assert.equal(stored.manufacturer, 'Google');
    assert.equal(stored.model, 'Pixel 8');
    assert.equal(stored.osVersion, '15');
    assert.equal(stored.screenWidth, 1080);
    assert.equal(stored.accessToken, undefined);
  } finally { restoreDatabaseUrl(previous); }
});

test('POST rejects short details without calling the database', async () => {
  const previous = process.env.DATABASE_URL;
  process.env.DATABASE_URL = 'postgresql://example.invalid/db';
  try {
    let called = false;
    const sqlFactory = () => {
      called = true;
      return async () => [{ id: 'x' }];
    };
    const result = await handleAppReport({
      httpMethod: 'POST',
      body: JSON.stringify({ details: 'short' })
    }, { sqlFactory });
    assert.equal(result.statusCode, 400);
    assert.equal(called, false);
  } finally {
    restoreDatabaseUrl(previous);
  }
});

test('POST returns 503 when DATABASE_URL is missing', async () => {
  const previous = process.env.DATABASE_URL;
  delete process.env.DATABASE_URL;
  try {
    const result = await handleAppReport({
      httpMethod: 'POST',
      body: JSON.stringify({ details: 'A long enough bug description.' })
    });
    assert.equal(result.statusCode, 503);
  } finally {
    restoreDatabaseUrl(previous);
  }
});

test('POST supports the exact Capacitor Android WebView origin', async () => {
  const previous = process.env.DATABASE_URL;
  process.env.DATABASE_URL = 'postgresql://example.invalid/db';
  try {
    const sqlFactory = () => async () => [{ id: '22222222-2222-2222-2222-222222222222' }];
    const result = await handleAppReport({
      httpMethod: 'POST',
      headers: { origin: 'capacitor://localhost' },
      body: JSON.stringify({ kind: 'bug', details: 'Android WebView report submission test.', platform: 'android' })
    }, { sqlFactory });
    assert.equal(result.statusCode, 200);
    assert.equal(result.headers['Access-Control-Allow-Origin'], 'capacitor://localhost');
  } finally { restoreDatabaseUrl(previous); }
});

test('OPTIONS preflight accepts the Capacitor Android WebView origin', async () => {
  const result = await handleAppReport({ httpMethod: 'OPTIONS', headers: { origin: 'capacitor://localhost' } });
  assert.equal(result.statusCode, 204);
  assert.equal(result.headers['Access-Control-Allow-Origin'], 'capacitor://localhost');
  assert.match(result.headers['Access-Control-Allow-Methods'], /POST/);
});
