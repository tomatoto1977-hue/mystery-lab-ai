'use strict';
import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { normalizePayload, safeUrl, MAX_REPORT_BYTES } = require('../csp-reporting');

test('normalizes legacy CSP reports to origins only', () => {
  const [r] = normalizePayload({ 'csp-report': {
    'document-uri': 'https://example.test/private/case-123/app?private=1#secret',
    'blocked-uri': 'https://cdn.test/private/customer-456/lib.js?token=secret',
    'source-file': 'https://example.test/private/source-789.js',
    'effective-directive': 'script-src',
    'line-number': 12
  }});
  assert.equal(r.document, 'https://example.test');
  assert.equal(r.blocked, 'https://cdn.test');
  assert.equal(r.source, 'https://example.test');
  assert.equal(r.directive, 'script-src');
  assert.equal(r.line, 12);
  const serialized = JSON.stringify(r);
  for (const sensitive of ['private', 'case-123', 'customer-456', 'source-789', 'secret', 'token', '/app', '/lib.js']) {
    assert.equal(serialized.includes(sensitive), false, 'report output should omit URL path data: ' + sensitive);
  }
});


test('safeUrl retains only the HTTP origin and removes every URL path component', () => {
  assert.equal(safeUrl('https://user:pass@example.test/private/case-123?token=secret#fragment'), 'https://example.test');
  assert.equal(safeUrl('http://cdn.test:8080/customer/456/script.js'), 'http://cdn.test:8080');
});

test('normalizes Reporting API arrays and caps report count', () => {
  const rows = normalizePayload(Array.from({ length: 30 }, () => ({
    type: 'csp-violation',
    body: { documentURL: 'https://example.test/', blockedURL: 'inline', effectiveDirective: 'style-src' }
  })));
  assert.equal(rows.length, 20);
  assert.equal(rows[0].directive, 'style-src');
  assert.equal(rows[0].blocked, '');
});

test('rejects non-http URLs and bounds oversized URL strings', () => {
  assert.equal(safeUrl('javascript:alert(1)'), '');
  assert.equal(safeUrl('data:text/plain,secret'), '');
  assert.equal(safeUrl('x'.repeat(5000)), '');
});

test('defines a bounded request body size', () => {
  assert.equal(MAX_REPORT_BYTES, 16 * 1024);
});

test('reads and normalizes a streamed JSON report', async () => {
  const req = new EventEmitter();
  const pending = require('../csp-reporting').readReport(req);
  req.emit('data', Buffer.from(JSON.stringify({ 'csp-report': { 'effective-directive': 'img-src', 'document-uri': 'https://example.test/' } })));
  req.emit('end');
  const rows = await pending;
  assert.equal(rows.length, 1);
  assert.equal(rows[0].directive, 'img-src');
});

test('rejects an oversized streamed report', async () => {
  const req = new EventEmitter();
  req.resume = () => {};
  const pending = require('../csp-reporting').readReport(req);
  req.emit('data', Buffer.alloc(MAX_REPORT_BYTES + 1, 65));
  await assert.rejects(pending, error => error.statusCode === 413);
});

test('global report limiter is bounded and resets after its window', () => {
  const { createWindowLimiter } = require('../csp-reporting');
  let now = 1000;
  const allow = createWindowLimiter(2, 1000, () => now);
  assert.equal(allow().allowed, true);
  assert.equal(allow().allowed, true);
  assert.deepEqual(allow(), { allowed: false, retryAfterSeconds: 1 });
  now = 2000;
  assert.equal(allow().allowed, true);
});
