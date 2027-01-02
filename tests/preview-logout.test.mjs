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
const serverLogs = new Map();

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
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let stdout = '';
  child.stdout.setEncoding('utf8');
  child.stdout.on('data', chunk => { stdout += chunk; });
  serverLogs.set(String(port), () => stdout);
  t.after(() => { child.kill('SIGTERM'); serverLogs.delete(String(port)); });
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
  const marker = "const nonce=crypto.randomBytes(18).toString('base64');const cleanupPage='";
  const cleanupStart = source.indexOf(marker);
  assert.notEqual(cleanupStart, -1, 'logout cleanup page should exist');
  const tagStart = source.indexOf('<script nonce="', cleanupStart);
  assert.notEqual(tagStart, -1, 'logout cleanup script tag should exist');
  const scriptStart = source.indexOf('>', tagStart) + 1;
  const scriptEnd = source.indexOf('</script>', scriptStart);
  assert.ok(scriptStart > tagStart && scriptEnd > scriptStart, 'logout cleanup script should be extractable');
  return source.slice(scriptStart, scriptEnd);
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
  assert.equal((html.match(/\sstyle\s*=/gi) || []).length, 0, 'Research page should not use inline style attributes');
  assert.match(html, /class="logout-form"/);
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

test('CSP Report-Only headers include report destinations and a fresh nonce for inline code', async t => {
  const base = await startPreview(t);
  const cookie = await login(base);
  const response = await fetch(base + '/research-intelligence.html', {
    headers: { cookie, 'x-forwarded-proto': 'https' }
  });
  assert.equal(response.status, 200);
  const policy = response.headers.get('content-security-policy-report-only') || '';
  assert.match(policy, /report-uri \/csp-report/);
  assert.match(response.headers.get('reporting-endpoints') || '', /csp-endpoint="\/csp-report"/);
  assert.equal(Number(response.headers.get('content-length')), Buffer.byteLength(await response.clone().text()));
  const nonce = /'nonce-([^']+)'/.exec(policy)?.[1];
  assert.ok(nonce, 'response policy should include a nonce');
  const html = await response.text();
  assert.ok(html.includes('<script nonce="' + nonce + '">') || /<script[^>]*nonce="/.test(html));
  assert.ok(html.includes('<style nonce="' + nonce + '">') || /<style[^>]*nonce="/.test(html));
  const second = await fetch(base + '/research-intelligence.html', {
    headers: { cookie, 'x-forwarded-proto': 'https' }
  });
  const secondNonce = /'nonce-([^']+)'/.exec(second.headers.get('content-security-policy-report-only') || '')?.[1];
  assert.ok(secondNonce);
  assert.notEqual(secondNonce, nonce, 'nonce must rotate per HTML response');
});

test('CSP report endpoint validates methods, content types, malformed and oversized bodies', async t => {
  const base = await startPreview(t);
  let response = await fetch(base + '/csp-report', { method: 'GET' });
  assert.equal(response.status, 405);
  response = await fetch(base + '/csp-report', {
    method: 'POST', headers: { 'content-type': 'text/plain' }, body: '{}'
  });
  assert.equal(response.status, 415);
  response = await fetch(base + '/csp-report', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: '{'
  });
  assert.equal(response.status, 400);
  response = await fetch(base + '/csp-report', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: '"' + 'x'.repeat(16 * 1024) + '"'
  });
  assert.equal(response.status, 413);
});

test('CSP report endpoint accepts privacy-normalized reports and caps request volume', async t => {
  const base = await startPreview(t);
  const accepted = await fetch(base + '/csp-report', {
    method: 'POST',
    headers: { 'content-type': 'application/csp-report' },
    body: JSON.stringify({ 'csp-report': {
      'document-uri': 'https://example.test/page?private=1#secret',
      'blocked-uri': 'https://cdn.test/a.js?token=hidden',
      'effective-directive': 'script-src'
    } })
  });
  assert.equal(accepted.status, 204);
  const secondBase = await startPreview(t);
  for (let i = 0; i < 120; i++) {
    const response = await fetch(secondBase + '/csp-report', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}'
    });
    assert.equal(response.status, 204);
  }
  const limited = await fetch(secondBase + '/csp-report', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}'
  });
  assert.equal(limited.status, 429);
  assert.ok(Number(limited.headers.get('retry-after')) >= 1);
});

test('logout cleanup page carries the nonce authorized by its Report-Only policy', async t => {
  const base = await startPreview(t);
  const cookie = await login(base);
  const response = await fetch(base + '/logout', {
    method: 'POST', redirect: 'manual',
    headers: { cookie, 'x-forwarded-proto': 'https', origin }
  });
  assert.equal(response.status, 200);
  const policy = response.headers.get('content-security-policy-report-only') || '';
  const nonce = /'nonce-([^']+)'/.exec(policy)?.[1];
  assert.ok(nonce, 'logout response policy should include a nonce');
  const html = await response.text();
  assert.ok(html.includes('<script nonce="' + nonce + '">'), 'logout cleanup script should use the authorized nonce');
});

test('CSP report endpoint accepts at most twenty reports from one request', async t => {
  const base = await startPreview(t);
  const reports = Array.from({ length: 25 }, (_, index) => ({
    'csp-report': {
      'document-uri': 'https://example.test/page-' + index + '?private=1',
      'effective-directive': 'script-src'
    }
  }));
  const response = await fetch(base + '/csp-report', {
    method: 'POST',
    headers: { 'content-type': 'application/csp-report' },
    body: JSON.stringify(reports)
  });
  assert.equal(response.status, 204);
});

test('CSP endpoint emits at most twenty privacy-normalized log records', async t => {
  const base = await startPreview(t);
  const reports = Array.from({ length: 25 }, (_, index) => ({
    'csp-report': {
      'document-uri': 'https://example.test/private/customer-' + index + '/page?private=1#secret',
      'blocked-uri': 'https://cdn.test/private/account-456/script.js?token=hidden',
      'effective-directive': 'script-src'
    }
  }));
  const response = await fetch(base + '/csp-report', {
    method: 'POST',
    headers: { 'content-type': 'application/csp-report' },
    body: JSON.stringify(reports)
  });
  assert.equal(response.status, 204);
  const port = new URL(base).port;
  let output = '';
  const deadline = Date.now() + 1000;
  while (Date.now() < deadline) {
    output = serverLogs.get(port)?.() || '';
    if (output.split('\n').filter(line => line.startsWith('[csp-report] ')).length >= 20) break;
    await new Promise(resolve => setTimeout(resolve, 10));
  }
  const records = output.split('\n').filter(line => line.startsWith('[csp-report] '));
  assert.equal(records.length, 20, 'only twenty normalized records should be emitted');
  assert.equal(output.includes('?private=1'), false);
  assert.equal(output.includes('?token=hidden'), false);
  assert.equal(output.includes('#secret'), false);
  assert.equal(output.includes('/private/'), false);
  assert.equal(output.includes('customer-'), false);
  assert.equal(output.includes('account-456'), false);
  assert.equal(output.includes('/page'), false);
  assert.equal(output.includes('/script.js'), false);
   assert.ok(output.includes('"document":"https://example.test"'));
   assert.ok(output.includes('"blocked":"https://cdn.test"'));
});

test('login page carries a matching per-response CSP nonce and byte length', async t => {
  const base = await startPreview(t);
  const response = await fetch(base + '/login');
  assert.equal(response.status, 200);
  const policy = response.headers.get('content-security-policy-report-only') || '';
  const nonce = /'nonce-([^']+)'/.exec(policy)?.[1];
  assert.ok(nonce);
  assert.match(response.headers.get('reporting-endpoints') || '', /csp-endpoint="\/csp-report"/);
  const html = await response.text();
  assert.ok(html.includes('<style nonce="' + nonce + '">'));
  assert.equal(Number(response.headers.get('content-length')), Buffer.byteLength(html));
});

test('unauthenticated protected-page login fallback carries a matching CSP nonce', async t => {
  const base = await startPreview(t);
  const response = await fetch(base + '/research-intelligence.html');
  assert.equal(response.status, 200);
  const policy = response.headers.get('content-security-policy-report-only') || '';
  const nonce = /'nonce-([^']+)'/.exec(policy)?.[1];
  assert.ok(nonce);
  assert.match(response.headers.get('reporting-endpoints') || '', /csp-endpoint="\/csp-report"/);
  const html = await response.text();
  assert.ok(html.includes('<style nonce="' + nonce + '">'));
  assert.equal(Number(response.headers.get('content-length')), Buffer.byteLength(html));
});
