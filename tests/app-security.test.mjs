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


test('Research backup restore validates record IDs, case ownership, and optional cross-record references', () => {
  const research = read('../app/research-intelligence.html');
  const validate = declaration(research, 'validateWorkspaceReferences');
  const context = vm.createContext({});
  vm.runInContext(validate, context);
  const check = context.validateWorkspaceReferences;
  const base = {
    cases: [{ id: 'C1' }],
    sources: [{ id: 'S1', case_id: 'C1' }],
    claims: [{ id: 'CL1', case_id: 'C1', evidence_for: 'S1' }],
    market_observations: [{ id: 'M1', case_id: 'C1', source_ids: 'S1' }],
    customer_insights: [{ id: 'I1', case_id: 'C1', source_ids: 'S1' }],
    strategy_items: [{ id: 'ST1', case_id: 'C1', source_ids: 'S1', insight_ids: 'I1', market_ids: 'M1' }],
    kpi_results: [{ id: 'K1', case_id: 'C1', strategy_id: 'ST1', source_id: 'S1' }],
    handoffs: [{ id: 'H1', case_id: 'C1', strategy_id: 'ST1' }],
    learning_records: [{ id: 'L1', case_id: 'C1', kpi_result_id: 'K1', strategy_id: 'ST1', kpi_source_id: 'S1' }]
  };
  assert.equal(check(base), true);
  assert.equal(check({ ...base, kpi_results: [{ id: 'K1', case_id: 'C1' }] }), true, 'legacy rows may omit optional links');
  assert.throws(() => check({ ...base, claims: [{ id: 'CL1', case_id: 'C1', evidence_for: 'MISSING' }] }), /Invalid claim evidence link/);
  assert.throws(() => check({ ...base, sources: [{ id: 'S1', case_id: 'MISSING' }] }), /has missing case/);
  assert.throws(() => check({ ...base, cases: [{ id: 'C1' }, { id: 'C2' }], sources: [{ id: 'S1', case_id: 'C2' }] }), /Invalid claim evidence link/);
  assert.throws(() => check({ ...base, sources: [{ id: 'S1', case_id: 'C1' }, { id: 'S1', case_id: 'C1' }] }), /Duplicate record ID/);
  assert.throws(() => check({ ...base, handoffs: [{ id: 'H1', case_id: 'C1', strategy_id: 'ST-MISSING' }] }), /Invalid handoff strategy link/);
  assert.throws(() => check({ ...base, customer_insights: [{ id: 'I1', case_id: 'C1', source_ids: ['S1'] }] }), /Invalid customer insight source link format/);
});

test('Research backup restore rejects learning records inconsistent with their KPI result', () => {
  const research = read('../app/research-intelligence.html');
  const validate = declaration(research, 'validateWorkspaceReferences');
  const context = vm.createContext({});
  vm.runInContext(validate, context);
  const check = context.validateWorkspaceReferences;
  const base = {
    cases: [{ id: 'C1' }],
    sources: [{ id: 'S1', case_id: 'C1' }, { id: 'S2', case_id: 'C1' }],
    claims: [],
    strategy_items: [{ id: 'ST1', case_id: 'C1' }, { id: 'ST2', case_id: 'C1' }],
    kpi_results: [{ id: 'K1', case_id: 'C1', strategy_id: 'ST1', source_id: 'S1' }],
    learning_records: [{ id: 'L1', case_id: 'C1', kpi_result_id: 'K1', strategy_id: 'ST1', kpi_source_id: 'S1' }]
  };
  assert.equal(check(base), true);
  assert.throws(() => check({ ...base, learning_records: [{ ...base.learning_records[0], strategy_id: 'ST2' }] }), /Learning strategy does not match KPI result/);
  assert.throws(() => check({ ...base, learning_records: [{ ...base.learning_records[0], kpi_source_id: 'S2' }] }), /Learning source does not match KPI result/);
  assert.equal(check({ ...base, learning_records: [{ id: 'L1', case_id: 'C1', kpi_result_id: 'K1' }] }), true, 'legacy optional learning fields remain optional');
});


test('Video Studio project import validates all fields before accepting a project', () => {
  const video = read('../app/video-studio.html');
  const validate = declaration(video, 'validateProjectData');
  const context = vm.createContext({});
  vm.runInContext(validate, context);
  const check = context.validateProjectData;
  const scene = { title: 'Opening', subtitle: 'Text', duration: 4, bg: '#243044', imageData: null, imageName: '' };
  const base = { app: 'Mystery Lab AI Video Studio', version: 1, title: 'Demo', fps: 30, scenes: [scene] };
  assert.deepEqual(JSON.parse(JSON.stringify(check(base))), { title: 'Demo', fps: 30, scenes: [scene] });
  assert.equal(check({ ...base, scenes: [null] }), null);
  assert.equal(check({ ...base, scenes: [{ ...scene, duration: 0 }] }), null);
  assert.equal(check({ ...base, scenes: [{ ...scene, duration: 1.5 }] }), null);
  assert.equal(check({ ...base, scenes: [{ ...scene, bg: 'url(javascript:alert(1))' }] }), null);
  assert.equal(check({ ...base, scenes: [{ ...scene, imageData: 'data:text/html;base64,PHNjcmlwdD4=' }] }), null);
  assert.equal(check({ ...base, scenes: [{ ...scene, imageData: 'data:image/png;base64,@@@' }] }), null);
  assert.equal(check({ ...base, scenes: [{ ...scene, imageData: 'data:image/png;base64,QUJD' }] }).scenes[0].imageData, 'data:image/png;base64,QUJD');
  assert.equal(check({ ...base, fps: 60 }), null);
  assert.equal(check({ ...base, scenes: Array.from({ length: 21 }, () => scene) }), null);
});


test('Office demo batch runner stops on first failed step and restores controls', async () => {
  const office = read('../app/index.html');
  const source = declaration(office, 'runAutoPilot');
  const status = { textContent: '' }, auto = { disabled: false }, batch = { disabled: false }, topic = { value: '' }, region = { value: '' };
  const elements = { autoPilotStatusText: status, autoPilotBtn: auto, autoBatchBtn: batch, topicInput: topic, regionSelect: region };
  let calls = 0, rendered = 0, archived = 0, toast = '';
  const context = vm.createContext({
    state: { isRunning: false, archive: [], departments: [{ id: 'a' }, { id: 'b' }], stepResults: {}, selectedRoom: '' },
    AUTO_TOPICS: [{ topic: 'Sample', region: 'Region' }],
    document: { getElementById: (id) => elements[id] },
    runSingleStep: async () => { calls++; return false; },
    renderAllViews: () => { rendered++; }, renderArchive: () => { archived++; }, showToast: (message) => { toast = message; }
  });
  const run = vm.runInContext('(' + source + ')', context);
  await run(true, 3);
  assert.equal(calls, 1, 'must stop at the first failed step and not start another batch');
  assert.equal(context.state.isRunning, false);
  assert.equal(auto.disabled, false);
  assert.equal(batch.disabled, false);
  assert.match(status.textContent, /処理停止/);
  assert.match(toast, /エラー/);
  assert.equal(rendered, 1);
  assert.equal(archived, 1);
});

test('Office demo runner clamps batch count and unlocks its control after an unexpected error', async () => {
  const office = read('../app/index.html');
  const source = declaration(office, 'runAutoPilot');
  const status = { textContent: '' }, auto = { disabled: false }, batch = { disabled: false }, topic = { value: '' }, region = { value: '' };
  const elements = { autoPilotStatusText: status, autoPilotBtn: auto, autoBatchBtn: batch, topicInput: topic, regionSelect: region };
  let calls = 0;
  const context = vm.createContext({
    state: { isRunning: false, archive: [], departments: [{ id: 'a' }], stepResults: {}, selectedRoom: '' },
    AUTO_TOPICS: [{ topic: 'Sample', region: 'Region' }],
    document: { getElementById: (id) => elements[id] },
    runSingleStep: async () => { calls++; throw new Error('simulated'); },
    renderAllViews: () => {}, renderArchive: () => {}, showToast: () => {}
  });
  await vm.runInContext('(' + source + ')', context)(true, 999);
  assert.equal(calls, 1);
  assert.equal(context.state.isRunning, false);
  assert.equal(auto.disabled, false);
  assert.equal(batch.disabled, false);
  assert.match(status.textContent, /予期しないエラー/);
});
