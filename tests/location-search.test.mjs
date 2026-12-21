import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const locationSearch = require('../api/location-search.js');
assert.equal(typeof locationSearch.handler, 'function');

test('search returns a bounded Photon result set through the server proxy', async () => {
  let requestedUrl = '';
  let requestedHeaders = {};
  const result = await locationSearch.handler({
    httpMethod: 'GET',
    headers: { origin: 'capacitor://localhost' },
    queryStringParameters: { q: 'Yopougon Siporex', lang: 'fr' }
  }, {
    fetchImpl: async (url, options) => {
      requestedUrl = String(url);
      requestedHeaders = options.headers;
      return { ok: true, json: async () => ({ features: [{ geometry: { coordinates: [-4.05, 5.35] }, properties: { name: 'Siporex' } }] }) };
    }
  });
  assert.equal(result.statusCode, 200);
  assert.equal(result.headers['Access-Control-Allow-Origin'], 'capacitor://localhost');
  assert.match(requestedUrl, /q=Yopougon\+Siporex/);
  assert.match(requestedUrl, /limit=5/);
  assert.match(requestedUrl, /lang=fr/);
  assert.match(requestedHeaders['User-Agent'], /AsmaClock/);
  assert.equal(JSON.parse(result.body).features.length, 1);
});

test('reverse geocoding validates coordinates and uses the reverse endpoint', async () => {
  let requestedUrl = '';
  const result = await locationSearch.handler({
    httpMethod: 'GET',
    queryStringParameters: { lat: '5.36', lon: '-4.0083', lang: 'en' }
  }, {
    fetchImpl: async url => {
      requestedUrl = String(url);
      return { ok: true, json: async () => ({ features: [{ properties: { city: 'Abidjan' } }] }) };
    }
  });
  assert.equal(result.statusCode, 200);
  assert.match(requestedUrl, /photon\.komoot\.io\/reverse/);
  assert.match(requestedUrl, /lat=5\.36/);
  assert.match(requestedUrl, /lon=-4\.0083/);
});

test('invalid searches and coordinates are rejected before calling Photon', async () => {
  let called = false;
  const fetchImpl = async () => { called = true; throw new Error('must not run'); };
  const short = await locationSearch.handler({ httpMethod: 'GET', queryStringParameters: { q: 'x' } }, { fetchImpl });
  const bad = await locationSearch.handler({ httpMethod: 'GET', queryStringParameters: { lat: '500', lon: '0' } }, { fetchImpl });
  assert.equal(short.statusCode, 400);
  assert.equal(bad.statusCode, 400);
  assert.equal(called, false);
});

test('Capacitor OPTIONS preflight is accepted', async () => {
  const result = await locationSearch.handler({ httpMethod: 'OPTIONS', headers: { origin: 'capacitor://localhost' } });
  assert.equal(result.statusCode, 204);
  assert.equal(result.headers['Access-Control-Allow-Origin'], 'capacitor://localhost');
});
