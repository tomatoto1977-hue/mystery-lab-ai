import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const swPath = path.join(here, '../app/sw.js');

function setup(fetchImpl = async () => { throw new Error('offline'); }) {
  const scope = 'https://example.test/preview/';
  const listeners = {};
  const store = new Map();
  const cache = {
    async addAll(urls) { for (const url of urls) store.set(url, { kind: 'shell', url }); },
    async put(url, response) { store.set(url, response); }
  };
  const caches = {
    async open() { return cache; },
    async match(url) { return store.get(typeof url === 'string' ? url : url.url) || null; },
    async keys() { return ['mystery-lab-research-shell-v2']; },
    async delete() { return true; }
  };
  const self = {
    registration: { scope }, location: { origin: new URL(scope).origin },
    clients: { async claim() {} },
    addEventListener(name, fn) { listeners[name] = fn; },
    async skipWaiting() {}
  };
  const context = { self, caches, URL, Map, Promise, fetch: fetchImpl };
  vm.runInNewContext(fs.readFileSync(swPath, 'utf8'), context, { filename: 'app/sw.js' });
  return { listeners, store, scope };
}

async function install(h) {
  let pending;
  h.listeners.install({ waitUntil(p) { pending = p; } });
  await pending;
}

async function dispatch(h, request) {
  let responsePromise;
  h.listeners.fetch({ request, respondWith(p) { responsePromise = p; } });
  return responsePromise;
}

test('precaches only non-sensitive shell assets, never authenticated Research HTML', async () => {
  const h = setup();
  await install(h);
  assert.equal(h.store.has(h.scope + 'offline.html'), true);
  assert.equal(h.store.has(h.scope + 'research-intelligence.html'), false);
});

test('serves a safe offline landing page for offline scope-root navigation', async () => {
  const h = setup();
  await install(h);
  const response = await dispatch(h, { method: 'GET', mode: 'navigate', url: h.scope });
  assert.deepEqual(response, { kind: 'shell', url: h.scope + 'offline.html' });
});

test('does not cache authenticated Research HTML navigation responses', async () => {
  const online = { kind: 'authenticated-research', ok: true, clone() { return this; } };
  const h = setup(async () => online);
  await install(h);
  const response = await dispatch(h, { method: 'GET', mode: 'navigate', url: h.scope + 'research-intelligence.html' });
  assert.equal(response.kind, 'authenticated-research');
  assert.equal(h.store.has(h.scope + 'research-intelligence.html'), false);
});

test('does not intercept same-origin API, cross-origin, or non-GET requests', async () => {
  const h = setup();
  await install(h);
  assert.equal(await dispatch(h, { method: 'GET', mode: 'navigate', url: h.scope + 'api/results' }), undefined);
  assert.equal(await dispatch(h, { method: 'GET', mode: 'navigate', url: 'https://other.test/preview/' }), undefined);
  assert.equal(await dispatch(h, { method: 'POST', mode: 'navigate', url: h.scope }), undefined);
});

test('serves a precached public shell asset without a network request', async () => {
  let fetchCalls = 0;
  const h = setup(async () => { fetchCalls++; throw new Error('should not fetch'); });
  await install(h);
  const response = await dispatch(h, { method: 'GET', mode: 'no-cors', url: h.scope + 'manifest.json' });
  assert.equal(response.kind, 'shell');
  assert.equal(fetchCalls, 0);
});
