import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
function declaration(source, name) {
  const start = source.indexOf('function ' + name + '(');
  assert.notEqual(start, -1, 'missing function ' + name);
  let brace = source.indexOf('{', start), depth = 0, quote = null, escaped = false, template = false;
  for (let i = brace; i < source.length; i++) {
    const c = source[i], n = source[i + 1];
    if (quote) {
      if (escaped) escaped = false;
      else if (c === '\\') escaped = true;
      else if (c === quote) quote = null;
      continue;
    }
    if (template) {
      if (escaped) escaped = false;
      else if (c === '\\') escaped = true;
      else if (c === '`') template = false;
      continue;
    }
    if (c === '"' || c === "'") { quote = c; continue; }
    if (c === '`') { template = true; continue; }
    if (c === '/' && n === '/') { while (i < source.length && source[i] !== '\n') i++; continue; }
    if (c === '/' && n === '*') { i += 2; while (i < source.length && !(source[i] === '*' && source[i + 1] === '/')) i++; i++; continue; }
    if (c === '{') depth++;
    if (c === '}' && --depth === 0) return source.slice(start, i + 1);
  }
  throw new Error('unterminated function ' + name);
}
function runFunction(source, name, args, extra = '') {
  return vm.runInNewContext('(' + declaration(source, name) + ')', extra ? vm.createContext(extra) : {}) (...args);
}
const office = read('../app/index.html');
const research = read('../app/research-intelligence.html');
const creator = read('../app/creator-intelligence.html');

test('Office HTML escaping neutralizes text and attribute-breaking payloads', () => {
  const escapeHtml = runFunction(office, 'escapeHtml', ['<img src=x onerror=alert(1)> " \' &']);
  assert.equal(escapeHtml, '&lt;img src=x onerror=alert(1)&gt; &quot; &#39; &amp;');
});

test('Office avatar URL accepts only canonical JPEG base64 data URLs', () => {
  const fn = vm.runInNewContext('(' + declaration(office, 'safeAvatarUrl') + ')', { CEO_AVATAR: 'data:image/jpeg;base64,QUJD' });
  assert.equal(fn('data:image/jpeg;base64,QUJD'), 'data:image/jpeg;base64,QUJD');
  assert.equal(fn('javascript:alert(1)'), 'data:image/jpeg;base64,QUJD');
  assert.equal(fn('data:image/svg+xml,<svg onload=alert(1)>'), 'data:image/jpeg;base64,QUJD');
  assert.equal(fn('data:image/jpeg;base64,QUJD!'), 'data:image/jpeg;base64,QUJD');
});

test('Research Intelligence escapes HTML metacharacters from imported records', () => {
  const match = research.match(/function esc\(s\)\{[^\n]+\}/);
  assert.ok(match, 'research esc helper found');
  const esc = vm.runInNewContext('(' + match[0].replace(/^function esc/, 'function') + ')');
  assert.equal(esc('<svg onload="x"> & \'x\''), '&lt;svg onload=&quot;x&quot;&gt; &amp; &#39;x&#39;');
});

test('Creator Intelligence escapes HTML and rejects non-HTTPS links', () => {
  const escMatch = creator.match(/const esc=s=>[^;]+;/);
  assert.ok(escMatch, 'creator esc helper found');
  const esc = vm.runInNewContext('(' + escMatch[0].replace(/^const esc=/, '') .slice(0,-1) + ')');
  assert.equal(esc('<img src=x onerror=1>'), '&lt;img src=x onerror=1&gt;');
  const validTextMatch = creator.match(/function validText\(v,max=5000,required=false\)\{[^\n]+\}/);
  const urlMatch = creator.match(/function validHttpsUrl\(v,optional=false\)\{[^\n]+\}/);
  assert.ok(validTextMatch && urlMatch, 'URL validation helpers found');
  const validText = vm.runInNewContext('(' + validTextMatch[0] + ')');
  const validHttpsUrl = vm.runInNewContext('(' + urlMatch[0] + ')', { validText, URL });
  assert.equal(validHttpsUrl('https://example.com/video'), true);
  assert.equal(validHttpsUrl('javascript:alert(1)'), false);
  assert.equal(validHttpsUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(validHttpsUrl('https://user:pass@example.com/'), false);
});


test('Research import validation accepts legacy-shaped records and rejects unsafe structures', () => {
  const safeRecordValue = declaration(research, 'safeRecordValue');
  const safeRecordCollection = declaration(research, 'safeRecordCollection');
  const valid = declaration(research, 'valid');
  const context = vm.createContext({});
  vm.runInContext([safeRecordValue, safeRecordCollection, valid].join(String.fromCharCode(10)), context);
  const check = context.valid;
  const base = { schema_version: 1, cases: [{ id: 'CASE-1', title: 'Example' }], sources: [], claims: [] };
  assert.equal(check(base), true);
  assert.equal(check({ ...base, cases: [null] }), false);
  assert.equal(check({ ...base, sources: ['not-a-record'] }), false);
  assert.equal(check({ ...base, market_observations: {} }), false);
  assert.equal(check({ ...base, cases: [{ id: 'CASE-1', nested: { deeper: { bad: 1 } } }] }), true);
  const polluted = JSON.parse('{"schema_version":1,"cases":[{"id":"x","__proto__":{"polluted":true}}],"sources":[],"claims":[]}');
  assert.equal(check(polluted), false);
  assert.equal(check({ ...base, cases: [{ id: 'x', value: 'x'.repeat(100001) }] }), false);
  assert.equal(check({ ...base, cases: [{ id: 'x', nested: { a: { b: { c: { d: { e: { f: { g: { h: { i: 1 } } } } } } } } }] }), false);
});


test('Research import validation enforces required collections and inclusive collection limits', () => {
  const research = read('../app/research-intelligence.html');
  const safeRecordValue = declaration(research, 'safeRecordValue');
  const safeRecordCollection = declaration(research, 'safeRecordCollection');
  const valid = declaration(research, 'valid');
  const context = vm.createContext({});
  vm.runInContext([safeRecordValue, safeRecordCollection, valid].join(String.fromCharCode(10)), context);
  const check = context.valid;
  const base = { schema_version: 1, cases: [], sources: [], claims: [] };
  assert.equal(check({ schema_version: 1, sources: [], claims: [] }), false);
  assert.equal(check({ schema_version: 1, cases: [], claims: [] }), false);
  assert.equal(check({ schema_version: 1, cases: [], sources: [] }), false);
  assert.equal(check({ ...base, sources: [null] }), false);
  assert.equal(check({ ...base, claims: [['nested array row']] }), false);
  assert.equal(check({ ...base, learning_records: [{ id: 'LR-1', tags: ['a', 'b'] }] }), true);
  assert.equal(check({ ...base, sources: Array.from({ length: 10000 }, () => ({})) }), true);
  assert.equal(check({ ...base, sources: Array.from({ length: 10001 }, () => ({})) }), false);
});
