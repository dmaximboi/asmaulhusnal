import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../web/sw.js', import.meta.url), 'utf8');

test('every declared offline asset exists in the web bundle', () => {
  for (const name of ['CORE_ASSETS', 'OPTIONAL_ASSETS']) {
    const match = new RegExp('const ' + name + ' = \\[([\\s\\S]*?)\\];').exec(source);
    assert.ok(match, name + ' must be declared');
    const assets = [...match[1].matchAll(/'([^']+)'/g)].map(item => item[1]);
    assert.ok(assets.length > 0, name + ' must not be empty');
    for (const asset of assets) {
      if (asset.startsWith('http://') || asset.startsWith('https://')) continue;
      assert.ok(existsSync(new URL('../web/' + asset, import.meta.url)), 'Missing offline asset: ' + asset);
    }
  }
});

function makeResponse(body, status = 200) {
  return {
    body,
    status,
    ok: status >= 200 && status < 300,
    clone() { return makeResponse(body, status); }
  };
}

test('service worker precaches core pages and serves the exact page offline', async () => {
  const listeners = new Map();
  const stores = new Map([
    ['asma-v60', new Map([['old.html', makeResponse('old')]])],
    ['another-app-cache', new Map([['keep.html', makeResponse('keep')]])]
  ]);

  const cacheFor = name => {
    if (!stores.has(name)) stores.set(name, new Map());
    const store = stores.get(name);
    return {
      async addAll(assets) {
        for (const asset of assets) store.set(asset, makeResponse('cached:' + asset));
      },
      async add(asset) {
        store.set(asset, makeResponse('cached:' + asset));
      },
      async put(key, response) {
        const name = typeof key === 'string' ? key : new URL(key.url).pathname.split('/').pop();
        store.set(name, response);
      }
    };
  };

  const caches = {
    async open(name) { return cacheFor(name); },
    async keys() { return [...stores.keys()]; },
    async delete(name) { return stores.delete(name); },
    async match(key) {
      const name = typeof key === 'string' ? key : new URL(key.url).pathname.split('/').pop();
      for (const store of stores.values()) {
        if (store.has(name)) return store.get(name);
      }
      return undefined;
    }
  };

  const self = {
    location: { origin: 'https://asma.example' },
    registration: { scope: 'https://asma.example/' },
    addEventListener(type, callback) { listeners.set(type, callback); },
    async skipWaiting() {},
    clients: { async claim() {} }
  };

  vm.runInNewContext(source, {
    self,
    caches,
    URL,
    Promise,
    Response: { error: () => makeResponse('error', 500) },
    fetch: async () => { throw new Error('offline'); }
  });

  let installPromise;
  listeners.get('install')({ waitUntil(promise) { installPromise = promise; } });
  await installPromise;

  const currentCache = stores.get('asma-v117');
  assert.ok(currentCache.has('app.html'), 'the main clock page must be precached');
  assert.ok(currentCache.has('island.html'), 'the Island page must be precached');
  assert.ok(currentCache.has('island.js'), 'the Island script must be precached');
  assert.ok(currentCache.has('adhkar.js'), 'the adhkar collection must be precached');
  assert.ok(currentCache.has('civic.html'), 'the Civic page must be included in optional offline assets');
  assert.ok(currentCache.has('civic-settings.html'), 'the Civic settings page must be included in optional offline assets');

  let activatePromise;
  listeners.get('activate')({ waitUntil(promise) { activatePromise = promise; } });
  await activatePromise;
  assert.equal(stores.has('asma-v60'), false, 'old Asma cache should be removed');
  assert.equal(stores.has('another-app-cache'), true, 'unrelated origin caches must be preserved');

  for (const [page, expected] of [['civic.html','civic.html'], ['civic','civic.html'], ['civic/','civic.html'], ['island.html','island.html']]) {
    let responsePromise;
    listeners.get('fetch')({
      request: {
        method: 'GET',
        mode: 'navigate',
        url: 'https://asma.example/' + page
      },
      respondWith(promise) { responsePromise = promise; }
    });
    const response = await responsePromise;
    assert.equal(response.body, 'cached:' + expected, page + ' should return its own cached shell while offline');
  }
});
