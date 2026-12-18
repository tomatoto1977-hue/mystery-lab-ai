import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, mkdir, writeFile, rm, copyFile, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import net from 'node:net';

let child, root, base, port;
const username = 'preview-test-user';
const password = 'test-only-password-that-is-long-enough';
const auth = 'Basic ' + Buffer.from(`${username}:${password}`).toString('base64');

async function freePort() {
  const s = net.createServer(); s.listen(0, '127.0.0.1');
  await once(s, 'listening'); const p = s.address().port; await new Promise(r => s.close(r)); return p;
}

before(async () => {
  root = await mkdtemp(path.join(tmpdir(), 'mystery-preview-'));
  await mkdir(path.join(root, 'app'));
  await copyFile(new URL('../server.js', import.meta.url), path.join(root, 'server.js'));
  await writeFile(path.join(root, 'app', 'index.html'), '<!doctype html><title>preview-test</title>');
  await writeFile(path.join(root, 'app', 'asset.css'), 'body{}');
  await writeFile(path.join(root, 'outside-secret.txt'), 'must-not-leak');
  await symlink(path.join(root, 'outside-secret.txt'), path.join(root, 'app', 'leak.txt'));
  port = await freePort(); base = `http://127.0.0.1:${port}`;
  child = spawn(process.execPath, [path.join(root, 'server.js')], {
    cwd: root, env: { ...process.env, PORT: String(port), PREVIEW_AUTH_USER: username, PREVIEW_AUTH_PASSWORD: password },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('server startup timeout')), 5000);
    child.stdout.once('data', () => { clearTimeout(timer); resolve(); });
    child.once('error', reject);
    child.once('exit', code => reject(new Error(`server exited ${code}`)));
  });
});

after(async () => {
  if (child && child.exitCode === null) { child.kill('SIGTERM'); await once(child, 'exit'); }
  if (root) await rm(root, { recursive: true, force: true });
});

test('health check is public for GET and HEAD and returns only ok', async () => {
  const r = await fetch(`${base}/healthz`); assert.equal(r.status, 200); assert.equal(await r.text(), 'ok');
  const head = await fetch(`${base}/healthz`, { method: 'HEAD' }); assert.equal(head.status, 200); assert.equal(await head.text(), '');
});

test('health check rejects methods other than GET and HEAD', async () => {
  const r = await fetch(`${base}/healthz`, { method: 'POST' });
  assert.equal(r.status, 405); assert.equal(r.headers.get('allow'), 'GET, HEAD');
});

test('app content requires Basic Auth', async () => {
  const r = await fetch(base); assert.equal(r.status, 401); assert.match(r.headers.get('www-authenticate'), /^Basic /);
});

test('valid credentials serve index with no-store and hardening headers', async () => {
  const r = await fetch(base, { headers: { Authorization: auth, 'x-forwarded-proto': 'https' } });
  assert.equal(r.status, 200); assert.match(await r.text(), /preview-test/);
  assert.equal(r.headers.get('cache-control'), 'no-store');
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(r.headers.get('x-frame-options'), 'DENY');
  assert.equal(r.headers.get('cross-origin-resource-policy'), 'same-origin');
  const csp = r.headers.get('content-security-policy-report-only');
  assert.ok(csp, 'CSP report-only baseline must be present');
  for (const directive of ["default-src 'self'", "script-src 'self'", "style-src 'self'", "object-src 'none'", "base-uri 'self'", "frame-ancestors 'none'"]) assert.ok(csp.includes(directive), `missing CSP directive: ${directive}`);
  assert.equal(r.headers.get('strict-transport-security'), 'max-age=31536000; includeSubDomains');
});

test('wrong credentials and malformed Basic Auth encodings are rejected', async () => {
  const wrong = await fetch(base, { headers: { Authorization: 'Basic ' + Buffer.from('bad:bad').toString('base64') } });
  assert.equal(wrong.status, 401);
  for (const encoded of [auth.slice(6) + '%%%', auth.slice(6) + 'garbage', ' ' + auth.slice(6)]) {
    const r = await fetch(base, { headers: { Authorization: 'Basic ' + encoded } });
    assert.equal(r.status, 401, `malformed encoding accepted: ${encoded}`);
  }
});

test('only GET and HEAD are allowed after authentication', async () => {
  const r = await fetch(base, { method: 'POST', headers: { Authorization: auth } });
  assert.equal(r.status, 405); assert.equal(r.headers.get('allow'), 'GET, HEAD');
});

test('dotfiles, traversal paths, and symlink escapes are not served', async () => {
  const hidden = await fetch(`${base}/.env`, { headers: { Authorization: auth } }); assert.equal(hidden.status, 404);
  const traversal = await fetch(`${base}/%2e%2e/server.js`, { headers: { Authorization: auth } }); assert.equal(traversal.status, 404);
  const backslashTraversal = await fetch(`${base}/%5c..%5cserver.js`, { headers: { Authorization: auth } }); assert.equal(backslashTraversal.status, 404);
  const symlinkEscape = await fetch(`${base}/leak.txt`, { headers: { Authorization: auth } });
  assert.equal(symlinkEscape.status, 404);
  assert.doesNotMatch(await symlinkEscape.text(), /must-not-leak/);
});

test('static assets receive their expected MIME type', async () => {
  const r = await fetch(`${base}/asset.css`, { headers: { Authorization: auth } });
  assert.equal(r.status, 200); assert.match(r.headers.get('content-type'), /^text\\/css/);
  assert.ok(r.headers.get('content-security-policy-report-only'), 'static assets must receive CSP report-only');
});

test('malformed percent-encoding is rejected without serving a file', async () => {
  const r = await fetch(`${base}/%E0%A4%A`, { headers: { Authorization: auth } });
  assert.equal(r.status, 400);
  assert.match(await r.text(), /Bad request/);
});

test('authenticated HEAD requests return headers without a response body', async () => {
  const r = await fetch(base, { method: 'HEAD', headers: { Authorization: auth } });
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type'), /^text\\/html/);
  assert.equal(await r.text(), '');
});
