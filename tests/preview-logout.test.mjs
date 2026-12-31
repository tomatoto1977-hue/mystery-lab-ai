import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { runInNewContext } from 'node:vm';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const serverFile = path.join(root, 'server.js');
const origin = 'https://mystery-lab-ai-secure-preview.onrender.com';
const username = 'preview-test-user';
const password = 'preview-test-password-with-more-than-20-chars';

async function freePort() {
  const server = createServer();
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return port;
}

async function startPreview(t) {
  const port = await freePort();
  const child = spawn(process.execPath, [serverFile], {
    cwd: root,
    env: { ...process.env, PORT: String(port), PREVIEW_AUTH_USER: username, PREVIEW_AUTH_PASSWORD: password },
    stdio: ['ignore', 'ignore', 'pipe']
  });
  t.after(() => { child.kill('SIGTERM'); });
  const base = `http://127.0.0.1:${port}`;
  let ready = false;
  for (let i = 0; i < 50; i++) {
    if (child.exitCode !== null) throw new Error('preview server exited during startup');
    try { const response = await fetch(base + '/healthz'); if (response.ok) { ready = true; break; } } catch {}
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  assert.equal(ready, true, 'preview server should start');
  return base;
}

async function login(base) {
  const response = await fetch(base + '/login', {
    method: 'POST',
    redirect: 'manual',
    headers: { 'content-type': 'application/x-www-form-urlencoded', 'x-forwarded-proto': 'https', origin },
    body: new URLSearchParams({ username, password })
  });
  assert.equal(response.status, 303);
  const cookie = response.headers.get('set-cookie');
  assert.match(cookie || '', /^ml_preview_session=v1\./);
  return cookie.split(';')[0];
}

test('logout expires session and serves a no-store cleanup page', async t => {
  const base = await startPreview(t);
  const cookie = await login(base);
  const response = await fetch(base + '/logout', {
    method: 'POST',
    redirect: 'manual',
    headers: { cookie, 'x-forwarded-proto': 'https', origin }
  });
  assert.equal(response.status, 200);
  assert.match(response.headers.get('cache-control') || '', /no-store/i);
  assert.match(response.headers.get('set-cookie') || '', /Max-Age=0/);
  const html = await response.text();
  assert.match(html, /serviceWorker\\.getRegistrations/);
  assert.match(html, /reg\\.unregister\\(\\)/);
  assert.match(html, /mystery-lab-research-shell-/);
  assert.match(html, /caches\\.delete\\(k\\)/);
  assert.match(html, /location\\.replace\\("\\/login"\\)/);
});

test('logout rejects missing session and cross-origin requests', async t => {
  const base = await startPreview(t);
  const missing = await fetch(base + '/logout', {
    method: 'POST', redirect: 'manual',
    headers: { 'x-forwarded-proto': 'https', origin }
  });
  assert.equal(missing.status, 401);
  const cookie = await login(base);
  const crossOrigin = await fetch(base + '/logout', {
    method: 'POST', redirect: 'manual',
    headers: { cookie, 'x-forwarded-proto': 'https', origin: 'https://attacker.invalid' }
  });
  assert.equal(crossOrigin.status, 403);
});

async function runCleanup(source, overrides = {}) {
  const match = source.match(/<script>([\\s\\S]*?)<\\/script>/);
  assert.ok(match, 'logout cleanup script should exist');
  const state = {
    status: { textContent: '' },
    redirects: [],
    unregistered: [],
    deleted: [],
    registrations: [],
    cacheKeys: [],
    ...overrides
  };
  const context = {
    document: { getElementById: () => state.status },
    location: {
      origin,
      replace: value => state.redirects.push(value)
    },
    navigator: {
      serviceWorker: {
        getRegistrations: async () => state.registrations
      }
    },
    caches: {
      keys: async () => state.cacheKeys,
      delete: async key => { state.deleted.push(key); return true; }
    },
    window: { caches: {} },
    console: { error: () => {} }
  };
  context.navigator.serviceWorker.getRegistrations = async () => state.registrations;
  for (const registration of state.registrations) {
    registration.unregister = async () => { state.unregistered.push(registration.scope); return true; };
  }
  const task = runInNewContext(match[1], context);
  await task;
  return state;
}

test('cleanup unregisters only the root /sw.js worker and deletes only app-owned caches', async () => {
  const source = await readFile(serverFile, 'utf8');
  const ownWorker = { scope: origin + '/', active: { scriptURL: origin + '/sw.js' } };
  const nestedWorker = { scope: origin + '/other/', active: { scriptURL: origin + '/other/sw.js' } };
  const otherRootWorker = { scope: origin + '/', active: { scriptURL: origin + '/other-worker.js' } };
  const state = await runCleanup(source, {
    registrations: [ownWorker, nestedWorker, otherRootWorker],
    cacheKeys: ['mystery-lab-research-shell-v1', 'unrelated-cache', 'mystery-lab-research-shell-v2']
  });
  assert.deepEqual(state.unregistered, [origin + '/']);
  assert.deepEqual(state.deleted.sort(), ['mystery-lab-research-shell-v1', 'mystery-lab-research-shell-v2']);
  assert.deepEqual(state.redirects, ['/login']);
  assert.match(state.status.textContent, /解除しました/);
});

test('cleanup does not redirect when cache deletion fails', async () => {
  const source = await readFile(serverFile, 'utf8');
  const state = await runCleanup(source, {
    cacheKeys: ['mystery-lab-research-shell-v1']
  });
  state.deleted = [];
  const match = source.match(/<script>([\\s\\S]*?)<\\/script>/);
  assert.ok(match);
  const context = {
    document: { getElementById: () => state.status },
    location: { origin, replace: value => state.redirects.push(value) },
    navigator: { serviceWorker: { getRegistrations: async () => [] } },
    caches: { keys: async () => ['mystery-lab-research-shell-v1'], delete: async () => { throw new Error('blocked'); } },
    window: { caches: {} },
    console: { error: () => {} }
  };
  await runInNewContext(match[1], context);
  assert.deepEqual(state.redirects, []);
  assert.match(state.status.textContent, /解除を確認できませんでした/);
});
