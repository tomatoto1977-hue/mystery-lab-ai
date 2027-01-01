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
    method: 'POST', redirect: 'manual',
    headers: { cookie, 'x-forwarded-proto': 'https', origin }
  });
  assert.equal(response.status, 200);
  assert.match(response.headers.get('cache-control') || '', /no-store/i);
  assert.match(response.headers.get('set-cookie') || '', /Max-Age=0/);
  const html = await response.text();
  for (const marker of ['serviceWorker.getRegistrations', 'reg.unregister()', 'mystery-lab-research-shell-', 'caches.delete(k)', 'location.replace("/login")']) {
    assert.ok(html.includes(marker), `cleanup page should include ${marker}`);
  }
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

function extractCleanupScript(source) {
  const start = source.indexOf('<script>');
  const end = source.indexOf('</script>', start);
  assert.ok(start >= 0 && end > start, 'logout cleanup script should exist');
  return source.slice(start + 8, end);
}

async function simulateCleanup(script, registrations, cacheKeys, options = {}) {
  const state = { status: { textContent: '' }, redirects: [], unregistered: [], deleted: [] };
  let currentRegistrations = [...registrations];
  let currentCacheKeys = [...cacheKeys];
  const context = {
    document: { getElementById: () => state.status },
    location: { origin, replace: value => state.redirects.push(value) },
    navigator: { serviceWorker: { getRegistrations: async () => currentRegistrations } },
    caches: {
      keys: async () => currentCacheKeys,
      delete: async key => {
        state.deleted.push(key);
        const ok = options.deleteCache ? await options.deleteCache(key) : true;
        if (ok && !options.keepCache) currentCacheKeys = currentCacheKeys.filter(value => value !== key);
        return ok;
      }
    },
    window: { caches: {} },
    URL,
    console: { error: () => {} }
  };
  for (const registration of registrations) {
    registration.unregister = async () => {
      state.unregistered.push(registration.scope);
      const ok = options.unregister ? await options.unregister(registration) : true;
      if (ok && !options.keepRegistration) currentRegistrations = currentRegistrations.filter(value => value !== registration);
      return ok;
    };
  }
  await runInNewContext(script, context);
  return state;
}

test('authenticated Research page visibly exposes exactly one logout control', async t => {
  const base = await startPreview(t);
  const cookie = await login(base);
  const response = await fetch(base + '/research-intelligence.html', {
    headers: { cookie, 'x-forwarded-proto': 'https' }
  });
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /<form[^>]*method="post"[^>]*action="\/logout"[^>]*aria-label="ログアウト"/);
  assert.match(html, /<button type="submit">ログアウト<\/button>/);
  assert.equal((html.match(/action="\/logout"/g) || []).length, 1, 'page should expose exactly one logout form');
});

test('cleanup unregisters only root /sw.js and deletes only app-owned caches', async () => {
  const source = await readFile(serverFile, 'utf8');
  const own = { scope: origin + '/', active: { scriptURL: origin + '/sw.js' } };
  const nested = { scope: origin + '/other/', active: { scriptURL: origin + '/other/sw.js' } };
  const unrelated = { scope: origin + '/', active: { scriptURL: origin + '/other-worker.js' } };
  const state = await simulateCleanup(extractCleanupScript(source), [own, nested, unrelated], [
    'mystery-lab-research-shell-v1', 'unrelated-cache', 'mystery-lab-research-shell-v2'
  ]);
  assert.deepEqual(state.unregistered, [origin + '/']);
  assert.deepEqual(state.deleted.sort(), ['mystery-lab-research-shell-v1', 'mystery-lab-research-shell-v2']);
  assert.deepEqual(state.redirects, ['/login']);
  assert.match(state.status.textContent, /解除しました/);
});

test('cleanup does not redirect when cache deletion fails', async () => {
  const source = await readFile(serverFile, 'utf8');
  const state = await simulateCleanup(
    extractCleanupScript(source), [], ['mystery-lab-research-shell-v1'], {
      deleteCache: async () => { throw new Error('blocked'); }
    }
  );
  assert.deepEqual(state.redirects, []);
  assert.match(state.status.textContent, /解除を確認できませんでした/);
});


test('cleanup refuses success when Service Worker unregister returns false', async () => {
  const source = await readFile(serverFile, 'utf8');
  const own = { scope: origin + '/', active: { scriptURL: origin + '/sw.js' } };
  const state = await simulateCleanup(extractCleanupScript(source), [own], [], {
    unregister: async () => false
  });
  assert.deepEqual(state.redirects, []);
  assert.match(state.status.textContent, /解除を確認できませんでした/);
});

test('cleanup refuses success when CacheStorage delete returns false', async () => {
  const source = await readFile(serverFile, 'utf8');
  const state = await simulateCleanup(
    extractCleanupScript(source), [], ['mystery-lab-research-shell-v2'], {
      deleteCache: async () => false
    }
  );
  assert.deepEqual(state.redirects, []);
  assert.match(state.status.textContent, /解除を確認できませんでした/);
});

test('cleanup refuses success when an owned cache remains after deletion', async () => {
  const source = await readFile(serverFile, 'utf8');
  const state = await simulateCleanup(
    extractCleanupScript(source), [], ['mystery-lab-research-shell-v2'], {
      deleteCache: async () => true,
      keepCache: true
    }
  );
  assert.deepEqual(state.redirects, []);
  assert.match(state.status.textContent, /解除を確認できませんでした/);
});


test('cleanup refuses success when an owned Service Worker remains registered', async () => {
  const source = await readFile(serverFile, 'utf8');
  const own = { scope: origin + '/', active: { scriptURL: origin + '/sw.js' } };
  const state = await simulateCleanup(extractCleanupScript(source), [own], [], {
    unregister: async () => true,
    keepRegistration: true
  });
  assert.deepEqual(state.redirects, []);
  assert.match(state.status.textContent, /解除を確認できませんでした/);
});
