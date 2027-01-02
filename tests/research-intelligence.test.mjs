import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const html = fs.readFileSync(path.join(here, '../app/research-intelligence.html'), 'utf8');
const script = (html.match(/<script\b(?![^>]*\bsrc\s*=)[^>]*>([\s\S]*?)<\/script>/i) || [])[1];
if (!script) throw new Error('Research Intelligence inline script not found');

function extractFunction(name) {
  const match = new RegExp('(?:async\\s+)?function\\s+' + name + '\\s*\\(').exec(script);
  if (!match) throw new Error('Function not found: ' + name);
  const start = script.indexOf('{', match.index);
  let depth = 0, quote = null, escaped = false, lineComment = false, blockComment = false;
  for (let i = start; i < script.length; i++) {
    const c = script[i], next = script[i + 1];
    if (lineComment) { if (c === '\n') lineComment = false; continue; }
    if (blockComment) { if (c === '*' && next === '/') { blockComment = false; i++; } continue; }
    if (quote) {
      if (escaped) escaped = false;
      else if (c === '\\') escaped = true;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === '/' && next === '/') { lineComment = true; i++; continue; }
    if (c === '/' && next === '*') { blockComment = true; i++; continue; }
    if (c === "'" || c === '"' || c === '\`') { quote = c; continue; }
    if (c === '{') depth++;
    if (c === '}' && --depth === 0) return script.slice(match.index, i + 1);
  }
  throw new Error('Unclosed function: ' + name);
}

function load(name, globals = {}) {
  const context = vm.createContext(globals);
  if (name === 'mergeWorkspace') {
    const helpers = vm.createContext({});
    context.normalizeCollections = vm.runInContext('(' + extractFunction('normalizeCollections') + ')', helpers);
    context.stableJson = vm.runInContext('(' + extractFunction('stableJson') + ')', helpers);
  }
  if (name === 'prepareHandoffDraft') {
    context.linkedHandoffSourceIds = vm.runInContext('(' + extractFunction('linkedHandoffSourceIds') + ')', vm.createContext({}));
  }
  return { fn: vm.runInContext('(' + extractFunction(name) + ')', context), context };
}

test('Research source URLs allow blank or credential-free HTTPS only', () => {
  const { fn: validSourceUrl } = load('validSourceUrl', { URL });
  assert.equal(validSourceUrl(''), true);
  assert.equal(validSourceUrl('   '), true);
  assert.equal(validSourceUrl('https://example.com/report?id=1'), true);
  assert.equal(validSourceUrl('http://example.com/report'), false);
  assert.equal(validSourceUrl('javascript:alert(1)'), false);
  assert.equal(validSourceUrl('data:text/html,hello'), false);
  assert.equal(validSourceUrl('https://user:pass@example.com/'), false);
  assert.equal(validSourceUrl('not a URL'), false);
});

test('Research source form validates HTTPS before saving', () => {
  const start = html.indexOf("$('sourceForm').addEventListener('submit'");
  const end = html.indexOf("$('marketForm').addEventListener('submit'", start);
  assert.ok(start >= 0 && end > start, 'source form submit handler exists');
  const handler = html.slice(start, end);
  assert.match(handler, /validSourceUrl\(s\.url\)/);
  assert.match(handler, /出典URLは認証情報を含まないHTTPS URL/);
  assert.ok(handler.indexOf('validSourceUrl(s.url)') < handler.indexOf('data.sources.push(s)'));
});

test('schema-v1 accepts a valid minimal backup and rejects malformed core collections', () => {
  const { fn: valid } = load('valid');
  assert.equal(valid({ schema_version: 1, cases: [], sources: [], claims: [] }), true);
  assert.equal(valid({ schema_version: 2, cases: [], sources: [], claims: [] }), false);
  assert.equal(valid({ schema_version: 1, cases: [], sources: [], claims: 'bad' }), false);
});

test('schema-v1 rejects malformed or oversized optional collections before rendering', () => {
  const { fn: valid } = load('valid');
  const base = { schema_version: 1, cases: [], sources: [], claims: [] };
  assert.equal(valid({ ...base, market_observations: {} }), false);
  assert.equal(valid({ ...base, handoffs: [null] }), false);
  assert.equal(valid({ ...base, learning_records: ['not-an-object'] }), false);
  assert.equal(valid({ ...base, kpi_results: Array.from({ length: 10001 }, () => ({})) }), false);
  assert.equal(valid({ ...base, cases: Array.from({ length: 3001 }, () => ({})) }), false);
  assert.equal(valid({ ...base, handoffs: [{ id: 'legacy-handoff' }] }), true);
});

test('legacy optional collections are added without overwriting existing arrays', () => {
  const { fn: normalize } = load('normalizeCollections');
  const out = normalize({ schema_version: 1, cases: [], sources: [], claims: [], strategy_items: [{ id: 'ST-1' }] });
  assert.deepEqual(Array.from(out.handoffs), []);
  assert.equal(out.strategy_items.length, 1);
  assert.throws(() => normalize({ cases: [], sources: [], claims: [], handoffs: {} }), /Invalid collection/);
});

test('priority score is explainable and hidden when any rating is missing', () => {
  const { fn: score } = load('priorityScore');
  assert.equal(score({ priority_value: 3, priority_evidence: 3, priority_feasibility: 3, priority_fit: 3, priority_risk: 3 }), 60);
  assert.equal(score({ priority_value: 5, priority_evidence: 5, priority_feasibility: 5, priority_fit: 5, priority_risk: 1 }), 100);
  assert.equal(score({ priority_value: 5, priority_evidence: 5, priority_feasibility: 5, priority_fit: 5 }), null);
});

test('claim evidence IDs are split, trimmed and empty values removed', () => {
  const { fn: ids } = load('evidenceIds');
  assert.deepEqual(Array.from(ids({ evidence_for: ' SRC-1, ,SRC-2 ' }, 'evidence_for')), ['SRC-1', 'SRC-2']);
});


test('evidence links accept only existing sources from the same case', () => {
  const alerts = [];
  const data = { sources: [{ id: 'SRC-1', case_id: 'CASE-A' }, { id: 'SRC-2', case_id: 'CASE-B' }] };
  const validate = load('validateEvidence', { data, alert: message => alerts.push(message) }).fn;
  assert.equal(validate('CASE-A', { 'support': ['SRC-1'] }), true);
  assert.equal(validate('CASE-A', { 'support': ['SRC-2'] }), false);
  assert.match(alerts[0], /別案件/);
  assert.equal(validate('CASE-A', { 'support': ['SRC-MISSING'] }), false);
});

test('evidence audit reports broken cross-case links and unlinked claims', () => {
  const data = {
    claims: [
      { id: 'CLM-1', case_id: 'CASE-A', evidence_for: 'SRC-1' },
      { id: 'CLM-2', case_id: 'CASE-A', evidence_for: '' }
    ],
    sources: [{ id: 'SRC-1', case_id: 'CASE-B', verification: 'unverified' }]
  };
  const output = { innerHTML: '' };
  const globals = {
    data,
    evidenceIds: load('evidenceIds').fn,
    esc: value => String(value),
    $: () => output
  };
  load('auditEvidence', globals).fn();
  assert.match(output.innerHTML, /参照エラー 1 件/);
  assert.match(output.innerHTML, /根拠未登録 1 件/);
});

test('ledger IDs remain unique and follow the expected prefixes', () => {
  const data = { sources: [], claims: [] };
  const makeId = load('makeLedgerId', { data }).fn;
  const first = makeId('SRC');
  data.sources.push({ id: first });
  const second = makeId('SRC');
  assert.match(first, /^SRC-\d{8}-\d{4}$/);
  assert.notEqual(first, second);
  assert.match(second, /^SRC-\d{8}-\d{4}$/);
});

test('CSV export quotes cells and neutralizes spreadsheet formulas', () => {
  const csvStart = script.indexOf('function csv(rows,cols){');
  const csvEnd = script.indexOf("\n$('exportCsv')", csvStart);
  assert.ok(csvStart >= 0 && csvEnd > csvStart, 'CSV helper source exists');
  const csv = vm.runInNewContext('(' + script.slice(csvStart, csvEnd) + ')');
  const out = csv([{ title: '=1+1', note: 'a,"b"' }], ['title', 'note']);
  assert.match(out, /"'=1\+1"/);
  assert.match(out, /"a,""b"""/);
});


test('backup import confirms IndexedDB write and readback before reporting success', async () => {
  const candidate = { schema_version: 1, cases: [], sources: [], claims: [] };
  let request;
  const tx = {
    objectStore() {
      return {
        put() {},
        get() { request = {}; return request; }
      };
    }
  };
  const db = { transaction() {
    setTimeout(() => {
      request.result = candidate;
      request.onsuccess?.();
      tx.oncomplete?.();
    }, 0);
    return tx;
  } };
  const { fn: persist } = load('persistImportedWorkspace', { db, localStorage: {}, fallbackSave: () => false });
  assert.equal(await persist(candidate), 'IndexedDB');
});

test('backup import uses verified localStorage fallback when IndexedDB is unavailable', async () => {
  const values = new Map();
  const localStorage = { setItem(k, v) { values.set(k, String(v)); }, getItem(k) { return values.get(k) ?? null; } };
  const fallbackSave = raw => {
    try {
      localStorage.setItem('mystery-lab-research-v1', raw);
      if (localStorage.getItem('mystery-lab-research-v1') !== raw) return false;
      localStorage.setItem('mystery-lab-research-storage-mode', 'localStorage');
      return localStorage.getItem('mystery-lab-research-storage-mode') === 'localStorage';
    } catch { return false; }
  };
  const { fn: persist } = load('persistImportedWorkspace', { db: null, localStorage, fallbackSave });
  const candidate = { schema_version: 1, cases: [], sources: [], claims: [] };
  assert.equal(await persist(candidate), 'localStorage');
  assert.equal(values.get('mystery-lab-research-v1'), JSON.stringify(candidate));
  assert.equal(values.get('mystery-lab-research-storage-mode'), 'localStorage');
});


test('backup import falls back to verified localStorage when IndexedDB transaction fails', async () => {
  const values = new Map();
  const localStorage = { setItem(k, v) { values.set(k, String(v)); }, getItem(k) { return values.get(k) ?? null; } };
  const fallbackSave = raw => {
    try {
      localStorage.setItem('mystery-lab-research-v1', raw);
      if (localStorage.getItem('mystery-lab-research-v1') !== raw) return false;
      localStorage.setItem('mystery-lab-research-storage-mode', 'localStorage');
      return localStorage.getItem('mystery-lab-research-storage-mode') === 'localStorage';
    } catch { return false; }
  };
  const tx = { objectStore() { return { put() {}, get() { return {}; } }; }, abort() {} };
  const db = { transaction() { setTimeout(() => tx.onerror?.(), 0); return tx; } };
  const { fn: persist } = load('persistImportedWorkspace', { db, localStorage, fallbackSave });
  const candidate = { schema_version: 1, cases: [], sources: [], claims: [] };
  assert.equal(await persist(candidate), 'localStorage (IndexedDB fallback)');
  assert.equal(values.get('mystery-lab-research-v1'), JSON.stringify(candidate));
});

test('backup import refuses to switch when localStorage write/readback fails', async () => {
  const localStorage = { setItem() { throw new Error('quota'); }, getItem() { return null; } };
  const fallbackSave = () => false;
  const { fn: persist } = load('persistImportedWorkspace', { db: null, localStorage, fallbackSave });
  await assert.rejects(() => persist({ schema_version: 1, cases: [], sources: [], claims: [] }), /localStorage import write\/readback failed/);
});


test('comparison warnings escape user-controlled condition values before HTML rendering', () => {
  const elements = {
    runCompare: {},
    compareCase: { value: 'CASE-A' },
    compareOutput: { innerHTML: '' }
  };
  const data = {
    market_observations: [{
      case_id: 'CASE-A',
      geography: '<img src=x onerror=alert(1)>',
      segment: 'Segment A',
      price_currency: 'USD',
      price_period: 'monthly',
      competitor: 'Fixture competitor',
      offering: 'Fixture offer',
      price_value: '10',
      observed_at: '2026-12-15',
      source_ids: 'SRC-1'
    }, {
      case_id: 'CASE-A',
      geography: 'Tokyo',
      segment: 'Segment A',
      price_currency: 'USD',
      price_period: 'monthly',
      competitor: 'Second fixture competitor',
      offering: 'Second fixture offer',
      price_value: '12',
      observed_at: '2026-12-15',
      source_ids: 'SRC-2'
    }]
  };
  const start = script.indexOf("$('runCompare').onclick=");
  const end = script.indexOf(";$('insightForm').addEventListener", start);
  assert.ok(start >= 0 && end > start, 'comparison handler source exists');
  const handler = script.slice(start, end);
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  vm.runInNewContext(handler, { data, esc: escape, $: id => elements[id] });
  elements.runCompare.onclick();
  assert.doesNotMatch(elements.compareOutput.innerHTML, /<img src=x onerror=alert\(1\)>/);
  assert.match(elements.compareOutput.innerHTML, /&lt;img src=x onerror=alert\(1\)&gt;/);
});

test('all eight Research navigation tabs have matching content sections', () => {
  const tabs = [...html.matchAll(/data-tab="([^"]+)"/g)].map(m => m[1]);
  const sections = [...html.matchAll(/<section id="tab-([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(tabs, ['cases','sources','claims','market','insights','strategy','handoff','report']);
  assert.deepEqual(sections, tabs);
});

test('all nine Research workflow forms have submit handlers', () => {
  const forms = [...html.matchAll(/<form[^>]*id="([^"]+)"/g)].map(m => m[1]).sort();
  const handlers = [...script.matchAll(/\$\('([^']+)'\)\.addEventListener\('submit'/g)].map(m => m[1]).sort();
  assert.deepEqual(forms, ['caseForm','claimForm','handoffForm','insightForm','kpiResultForm','learningForm','marketForm','sourceForm','strategyForm']);
  assert.deepEqual(handlers, forms);
});

test('Marketing brief filters same-case same-segment records and preserves source IDs', () => {
  const start = script.indexOf('function createMarketingBrief()');
  const end = script.indexOf("$('marketingBriefCase').addEventListener", start);
  assert.ok(start >= 0 && end > start);
  const body = script.slice(start, end);
  assert.ok(body.includes('x.case_id===cid&&norm(x.segment)===norm(seg)'));
  assert.ok(body.includes("x.source_ids||''"));
  assert.ok(body.includes('## 8. 既存の施策・検証仮説'));
  assert.ok(body.includes('## 9. 根拠出典ID'));
  assert.ok(body.includes('## 10. 未解決事項・次の確認'));
  assert.ok(body.includes('## 11. 人間レビュー'));
  assert.ok(body.includes('施策実施・公開・予算使用は別途人間承認が必要'));
});

test('KPI, handoff and learning records preserve their parent strategy and case links', () => {
  const kpi = script.slice(script.indexOf("$('kpiResultForm').addEventListener('submit'"), script.indexOf("document.addEventListener('click',async e=>{", script.indexOf("$('kpiResultForm').addEventListener('submit'")));
  const handoff = script.slice(script.indexOf("$('handoffForm').addEventListener('submit'"), script.indexOf("$('resetHandoff').addEventListener", script.indexOf("$('handoffForm').addEventListener('submit'")));
  const learning = script.slice(script.indexOf("$('learningForm').addEventListener('submit'"), script.indexOf("$('prepareLearning').addEventListener", script.indexOf("$('learningForm').addEventListener('submit'")));
  assert.ok(kpi.includes('case_id:item.case_id'));
  assert.ok(kpi.includes('sameCaseEvidence(src.case_id,item.case_id)'));
  assert.ok(handoff.includes('strategy_id:st.id,case_id:st.case_id'));
  assert.ok(handoff.includes("if(!st){alert('施策・企画を選択してください');return}"));
  assert.ok(learning.includes('kpi_result_id:r.id,strategy_id:r.strategy_id,case_id:r.case_id'));
});

test('case Markdown report includes KPI, handoff and learning with sequential section numbering', () => {
  const start = script.indexOf("$('makeReport').onclick=");
  const end = script.indexOf("$('downloadReport').onclick=", start);
  assert.ok(start >= 0 && end > start);
  const report = script.slice(start, end);
  const headings = [...report.matchAll(/## (\d+)\./g)].map(m => Number(m[1]));
  assert.deepEqual(headings, Array.from({length:13}, (_,i) => i + 1));
  assert.ok(report.includes("data.kpi_results.filter(r=>r.case_id===id)"));
  assert.ok(report.includes("data.handoffs.filter(x=>x.case_id===id)"));
  assert.ok(report.includes("data.learning_records.filter(x=>x.case_id===id)"));
  assert.ok(report.includes('## 13. Review Gate'));
});


test('Marketing brief runtime filters the selected case and normalized segment while retaining source IDs', () => {
  const elements = {
    marketingBriefCase: { value: 'CASE-A' },
    marketingBriefSegment: { value: 'Segment A' },
    marketingBriefOutput: { innerHTML: '' },
    downloadMarketingBrief: { disabled: true }
  };
  const data = {
    customer_insights: [
      { id: 'INS-1', case_id: 'CASE-A', segment: '  Ｓｅｇｍｅｎｔ A  ', insight_problem: 'SELECTED_INSIGHT', insight_type: 'observed', insight_confidence: 'high', observed_at: '2026-12-12', source_ids: 'SRC-INS-1', notes: '' },
      { id: 'INS-2', case_id: 'CASE-A', segment: 'Segment B', insight_problem: 'EXCLUDED_SEGMENT_INSIGHT', insight_type: 'hypothesis', insight_confidence: 'low', observed_at: '2026-12-12', source_ids: 'SRC-INS-2', notes: '' },
      { id: 'INS-3', case_id: 'CASE-B', segment: 'Segment A', insight_problem: 'EXCLUDED_CASE_INSIGHT', insight_type: 'observed', insight_confidence: 'high', observed_at: '2026-12-12', source_ids: 'SRC-INS-3', notes: '' }
    ],
    market_observations: [
      { id: 'MKT-1', case_id: 'CASE-A', segment: 'segment a', competitor: 'SELECTED_MARKET', offering: 'Offer A', price_value: '100', price_currency: 'JPY', channels: 'web', observed_at: '2026-12-12', source_ids: 'SRC-MKT-1' },
      { id: 'MKT-2', case_id: 'CASE-A', segment: 'Segment B', competitor: 'EXCLUDED_SEGMENT_MARKET', offering: 'Offer B', source_ids: 'SRC-MKT-2' }
    ],
    strategy_items: [
      { id: 'STR-1', case_id: 'CASE-A', segment: 'SEGMENT A', title: 'SELECTED_STRATEGY', card_type: 'experiment', promise: 'Promise A', channel: 'web', kpi: 'conversion', status: 'draft', source_ids: 'SRC-STR-1' },
      { id: 'STR-2', case_id: 'CASE-A', segment: 'Segment B', title: 'EXCLUDED_SEGMENT_STRATEGY', card_type: 'campaign', source_ids: 'SRC-STR-2' }
    ]
  };
  const { fn: build } = load('createMarketingBrief', {
    data,
    $: id => elements[id],
    caseName: id => 'Case ' + id,
    esc: value => String(value),
    alert: message => { throw new Error(message); },
    window: { DOMPurify: { sanitize: value => value } }
  });
  build();
  const output = elements.marketingBriefOutput.innerHTML;
  assert.ok(output.includes('SELECTED_INSIGHT'));
  assert.ok(output.includes('SELECTED_MARKET'));
  assert.ok(output.includes('SELECTED_STRATEGY'));
  assert.ok(output.includes('SRC-INS-1'));
  assert.ok(output.includes('SRC-MKT-1'));
  assert.ok(output.includes('SRC-STR-1'));
  assert.ok(!output.includes('EXCLUDED_SEGMENT_INSIGHT'));
  assert.ok(!output.includes('EXCLUDED_CASE_INSIGHT'));
  assert.ok(!output.includes('EXCLUDED_SEGMENT_MARKET'));
  assert.ok(!output.includes('EXCLUDED_SEGMENT_STRATEGY'));
  assert.equal(elements.downloadMarketingBrief.disabled, false);
});


test('Research DOM IDs are unique and every static script selector resolves', () => {
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length, 'duplicate HTML id detected');
  const selectors = [...new Set([...script.matchAll(/\$\('([^']+)'\)/g)].map(m => m[1]))];
  const missing = selectors.filter(id => !ids.includes(id));
  assert.deepEqual(missing, []);
});


test('all nine Research save forms retain their input when persistence fails', () => {
  const forms = [
    "$('caseForm').addEventListener('submit',async e=>",
    "$('sourceForm').addEventListener('submit',async e=>",
    "$('marketForm').addEventListener('submit',async e=>",
    "$('insightForm').addEventListener('submit',async e=>",
    "$('claimForm').addEventListener('submit',async e=>",
    "$('strategyForm').addEventListener('submit',async e=>",
    "$('kpiResultForm').addEventListener('submit',async e=>",
    "$('handoffForm').addEventListener('submit',async e=>",
    "$('learningForm').addEventListener('submit',async e=>"
  ];
  const starts = forms.map(form => script.indexOf(form));
  assert.ok(starts.every(start => start >= 0), 'all nine submit handlers must exist');
  for (let i = 0; i < starts.length; i++) {
    const end = starts.slice(i + 1).find(start => start > starts[i]) ?? script.length;
    const body = script.slice(starts[i], end);
    assert.ok(body.includes('if(!await persist())return;'), 'missing persistence-failure guard: ' + forms[i]);
  }
});


test('storage diagnostics verify that the temporary localStorage probe was deleted', async () => {
  const runWith = async deleteWorks => {
    const values = new Map();
    const localStorage = {
      setItem(k, v) { values.set(k, String(v)); },
      getItem(k) { return values.get(k) ?? null; },
      removeItem(k) { if (deleteWorks) values.delete(k); }
    };
    const output = { innerHTML: '' };
    const data = { schema_version: 1, cases: [], sources: [], claims: [], market_observations: [], customer_insights: [], strategy_items: [], kpi_results: [], handoffs: [], learning_records: [] };
    const { fn: run } = load('runStorageDiagnostics', {
      data, db: null, localStorage, valid: load('valid').fn,
      normalizeCollections: load('normalizeCollections').fn,
      $: () => output, esc: value => String(value)
    });
    await run();
    return { output: output.innerHTML, values };
  };
  const pass = await runWith(true);
  assert.match(pass.output, /PASS — localStorage一時保存・読戻し・削除/);
  assert.equal(pass.values.size, 0);
  const fail = await runWith(false);
  assert.match(fail.output, /FAIL — localStorage一時保存・読戻し・削除/);
});

test('storage diagnostics verify that the temporary IndexedDB probe was deleted', async () => {
  const runWith = async deleteWorks => {
    const values = new Map();
    let complete;
    const store = {
      put(value, key) { values.set(key, value); },
      get(key) {
        const request = {};
        queueMicrotask(() => { request.result = values.get(key); request.onsuccess?.(); });
        return request;
      },
      delete(key) { if (deleteWorks) values.delete(key); }
    };
    const tx = { objectStore: () => store, abort() {} };
    Object.defineProperty(tx, 'oncomplete', {
      set(fn) { complete = fn; setTimeout(() => complete?.(), 10); }
    });
    const db = { transaction: () => tx };
    const localValues = new Map();
    const localStorage = { setItem(key, value) { localValues.set(key, String(value)); }, getItem(key) { return localValues.get(key) ?? null; }, removeItem(key) { localValues.delete(key); } };
    const output = { innerHTML: '' };
    const data = { schema_version: 1, cases: [], sources: [], claims: [], market_observations: [], customer_insights: [], strategy_items: [], kpi_results: [], handoffs: [], learning_records: [] };
    const { fn: run } = load('runStorageDiagnostics', {
      data, db, localStorage, valid: load('valid').fn,
      normalizeCollections: load('normalizeCollections').fn,
      $: () => output, esc: value => String(value)
    });
    await run();
    return output.innerHTML;
  };
  assert.match(await runWith(true), /PASS — IndexedDB一時保存・読戻し・削除/);
  assert.match(await runWith(false), /FAIL — IndexedDB一時保存・読戻し・削除/);
});


test('non-destructive merge appends new records and keeps existing records', () => {
  const { fn: merge } = load('mergeWorkspace');
  const existing = { schema_version: 1, cases: [{ id: 'CASE-OLD', title: 'Keep me' }], sources: [], claims: [] };
  const incoming = { schema_version: 1, cases: [{ id: 'CASE-NEW', title: 'Add me' }], sources: [], claims: [] };
  const result = merge(existing, incoming);
  assert.deepEqual(Array.from(result.workspace.cases, x => x.id), ['CASE-OLD', 'CASE-NEW']);
  assert.equal(result.counts.added, 1);
  assert.equal(result.counts.identical, 0);
});

test('non-destructive merge is idempotent for identical records', () => {
  const { fn: merge } = load('mergeWorkspace');
  const existing = { schema_version: 1, cases: [{ id: 'CASE-A', title: 'Same' }], sources: [], claims: [] };
  const result = merge(existing, existing);
  assert.equal(result.workspace.cases.length, 1);
  assert.equal(result.counts.added, 0);
  assert.equal(result.counts.identical, 1);
});

test('non-destructive merge rejects conflicting IDs without mutating input', () => {
  const { fn: merge } = load('mergeWorkspace');
  const existing = { schema_version: 1, cases: [{ id: 'CASE-A', title: 'Original' }], sources: [], claims: [] };
  const incoming = { schema_version: 1, cases: [{ id: 'CASE-A', title: 'Changed' }], sources: [], claims: [] };
  assert.throws(() => merge(existing, incoming), /ID conflict/);
  assert.equal(existing.cases[0].title, 'Original');
});

test('non-destructive merge rejects broken claim evidence links', () => {
  const { fn: merge } = load('mergeWorkspace');
  const existing = { schema_version: 1, cases: [{ id: 'CASE-A' }], sources: [], claims: [] };
  const incoming = {
    schema_version: 1,
    cases: [],
    sources: [{ id: 'SRC-B', case_id: 'CASE-A' }],
    claims: [{ id: 'CLM-A', case_id: 'CASE-A', evidence_context: 'SRC-MISSING' }]
  };
  assert.throws(() => merge(existing, incoming), /Invalid claim evidence link/);
});

test('non-destructive merge preview does not mutate existing or incoming arrays', () => {
  const { fn: merge } = load('mergeWorkspace');
  const existing = { schema_version: 1, cases: [{ id: 'CASE-OLD', title: 'Keep me' }], sources: [], claims: [] };
  const incoming = { schema_version: 1, cases: [{ id: 'CASE-NEW', title: 'Add me' }], sources: [], claims: [] };
  merge(existing, incoming);
  assert.deepEqual(Array.from(existing.cases, x => x.id), ['CASE-OLD']);
  assert.deepEqual(Array.from(incoming.cases, x => x.id), ['CASE-NEW']);
});


test('non-destructive merge treats object key order as identical content', () => {
  const { fn: merge } = load('mergeWorkspace');
  const existing = { schema_version: 1, cases: [{ id: 'CASE-A', title: 'Same', meta: { first: 1, second: 2 } }], sources: [], claims: [] };
  const incoming = { schema_version: 1, cases: [{ meta: { second: 2, first: 1 }, title: 'Same', id: 'CASE-A' }], sources: [], claims: [] };
  const result = merge(existing, incoming);
  assert.equal(result.counts.added, 0);
  assert.equal(result.counts.identical, 1);
});

test('non-destructive merge rejects duplicate IDs already present in workspace', () => {
  const { fn: merge } = load('mergeWorkspace');
  const existing = { schema_version: 1, cases: [{ id: 'CASE-A' }, { id: 'CASE-A' }], sources: [], claims: [] };
  assert.throws(() => merge(existing, { schema_version: 1, cases: [], sources: [], claims: [] }), /Duplicate existing ID/);
});

test('non-destructive merge rejects duplicate IDs inside incoming backup', () => {
  const { fn: merge } = load('mergeWorkspace');
  const existing = { schema_version: 1, cases: [], sources: [], claims: [] };
  const incoming = { schema_version: 1, cases: [{ id: 'CASE-A' }, { id: 'CASE-A' }], sources: [], claims: [] };
  assert.throws(() => merge(existing, incoming), /Duplicate incoming ID/);
});


test('backup import falls back when IndexedDB readback does not match the candidate', async () => {
  const values = new Map();
  const localStorage = { setItem(k, v) { values.set(k, String(v)); }, getItem(k) { return values.get(k) ?? null; } };
  const fallbackSave = raw => {
    localStorage.setItem('mystery-lab-research-v1', raw);
    if (localStorage.getItem('mystery-lab-research-v1') !== raw) return false;
    localStorage.setItem('mystery-lab-research-storage-mode', 'localStorage');
    return localStorage.getItem('mystery-lab-research-storage-mode') === 'localStorage';
  };
  const tx = {
    objectStore() {
      return {
        put() {},
        get() {
          const request = {};
          queueMicrotask(() => {
            request.result = { schema_version: 1, cases: [{ id: 'WRONG' }], sources: [], claims: [] };
            request.onsuccess?.();
          });
          return request;
        }
      };
    },
    abort() { queueMicrotask(() => this.onabort?.()); }
  };
  const db = { transaction() { return tx; } };
  const { fn: persist } = load('persistImportedWorkspace', { db, localStorage, fallbackSave });
  const candidate = { schema_version: 1, cases: [{ id: 'EXPECTED' }], sources: [], claims: [] };
  assert.equal(await persist(candidate), 'localStorage (IndexedDB fallback)');
  assert.equal(values.get('mystery-lab-research-v1'), JSON.stringify(candidate));
});

test('backup import rejects when IndexedDB and verified localStorage fallback both fail', async () => {
  const tx = {
    objectStore() {
      return {
        put() {},
        get() {
          const request = {};
          queueMicrotask(() => {
            request.result = { schema_version: 1, cases: [{ id: 'WRONG' }], sources: [], claims: [] };
            request.onsuccess?.();
          });
          return request;
        }
      };
    },
    abort() { queueMicrotask(() => this.onabort?.()); }
  };
  const db = { transaction() { return tx; } };
  const { fn: persist } = load('persistImportedWorkspace', { db, fallbackSave: () => false });
  const candidate = { schema_version: 1, cases: [{ id: 'EXPECTED' }], sources: [], claims: [] };
  await assert.rejects(persist(candidate), /localStorage fallback was not verified/);
});

test('non-destructive merge rejects orphaned case references in every record collection', () => {
  const { fn: merge } = load('mergeWorkspace');
  const base = { schema_version: 1, cases: [{ id: 'CASE-A' }], sources: [], claims: [] };
  const invalid = [
    ['market_observations', { id: 'MKT-1', case_id: 'CASE-MISSING' }],
    ['customer_insights', { id: 'INS-1', case_id: 'CASE-MISSING' }],
    ['strategy_items', { id: 'STR-1', case_id: 'CASE-MISSING' }],
    ['kpi_results', { id: 'KPI-1', case_id: 'CASE-MISSING' }],
    ['handoffs', { id: 'HAND-1', case_id: 'CASE-MISSING' }],
    ['learning_records', { id: 'LRN-1', case_id: 'CASE-MISSING' }]
  ];
  for (const [collection, row] of invalid) {
    const incoming = { schema_version: 1, cases: [], sources: [], claims: [], [collection]: [row] };
    assert.throws(() => merge(base, incoming), /has missing case/);
  }
});

test('non-destructive merge rejects cross-case and missing linked records', () => {
  const { fn: merge } = load('mergeWorkspace');
  const base = {
    schema_version: 1,
    cases: [{ id: 'CASE-A' }, { id: 'CASE-B' }],
    sources: [{ id: 'SRC-B', case_id: 'CASE-B' }],
    claims: [],
    market_observations: [{ id: 'MKT-A', case_id: 'CASE-A' }],
    strategy_items: [{ id: 'STR-A', case_id: 'CASE-A' }]
  };
  const bad = [
    { customer_insights: [{ id: 'INS-A', case_id: 'CASE-A', source_ids: 'SRC-MISSING' }] },
    { strategy_items: [{ id: 'STR-NEW', case_id: 'CASE-A', source_ids: 'SRC-B' }] },
    { strategy_items: [{ id: 'STR-NEW', case_id: 'CASE-A', insight_ids: 'INS-MISSING' }] },
    { strategy_items: [{ id: 'STR-NEW', case_id: 'CASE-A', market_ids: 'MKT-A,MKT-MISSING' }] },
    { kpi_results: [{ id: 'KPI-A', case_id: 'CASE-A', strategy_id: 'STR-MISSING' }] },
    { kpi_results: [{ id: 'KPI-A', case_id: 'CASE-A', strategy_id: 'STR-A', source_id: 'SRC-B' }] },
    { handoffs: [{ id: 'HAND-A', case_id: 'CASE-A', strategy_id: 'STR-MISSING' }] },
    { learning_records: [{ id: 'LRN-A', case_id: 'CASE-A', kpi_result_id: 'KPI-MISSING', strategy_id: 'STR-A' }] }
  ];
  for (const addition of bad) {
    const incoming = { schema_version: 1, cases: [], sources: [], claims: [], ...addition };
    assert.throws(() => merge(base, incoming), /Invalid .* link/);
  }
});

test('non-destructive merge accepts a fully linked graph contained entirely in the incoming backup', () => {
  const { fn: merge } = load('mergeWorkspace');
  const existing = {
    schema_version: 1,
    cases: [{ id: 'CASE-A' }],
    sources: [],
    claims: []
  };
  const incoming = {
    schema_version: 1,
    cases: [],
    sources: [{ id: 'SRC-A', case_id: 'CASE-A' }],
    claims: [],
    customer_insights: [{ id: 'INS-A', case_id: 'CASE-A', source_ids: 'SRC-A' }],
    market_observations: [{ id: 'MKT-A', case_id: 'CASE-A', source_ids: 'SRC-A' }],
    strategy_items: [{ id: 'STR-A', case_id: 'CASE-A', source_ids: 'SRC-A', insight_ids: 'INS-A', market_ids: 'MKT-A' }],
    kpi_results: [{ id: 'KPI-A', case_id: 'CASE-A', strategy_id: 'STR-A', source_id: 'SRC-A' }],
    handoffs: [{ id: 'HAND-A', case_id: 'CASE-A', strategy_id: 'STR-A' }],
    learning_records: [{ id: 'LRN-A', case_id: 'CASE-A', kpi_result_id: 'KPI-A', strategy_id: 'STR-A', kpi_source_id: 'SRC-A' }]
  };
  const result = merge(existing, incoming);
  assert.equal(result.counts.added, 7);
  assert.equal(result.counts.identical, 0);
  assert.equal(result.workspace.learning_records[0].kpi_result_id, 'KPI-A');
});


test('non-destructive merge rejects learning records that disagree with their KPI result', () => {
  const { fn: merge } = load('mergeWorkspace');
  const base = {
    schema_version: 1,
    cases: [{ id: 'CASE-A' }],
    sources: [{ id: 'SRC-A', case_id: 'CASE-A' }, { id: 'SRC-B', case_id: 'CASE-A' }],
    claims: [],
    strategy_items: [{ id: 'STR-A', case_id: 'CASE-A' }, { id: 'STR-B', case_id: 'CASE-A' }],
    kpi_results: [{ id: 'KPI-A', case_id: 'CASE-A', strategy_id: 'STR-A', source_id: 'SRC-A' }]
  };
  const mismatchStrategy = {
    schema_version: 1, cases: [], sources: [], claims: [],
    learning_records: [{ id: 'LRN-A', case_id: 'CASE-A', kpi_result_id: 'KPI-A', strategy_id: 'STR-B', kpi_source_id: 'SRC-A' }]
  };
  const mismatchSource = {
    schema_version: 1, cases: [], sources: [], claims: [],
    learning_records: [{ id: 'LRN-B', case_id: 'CASE-A', kpi_result_id: 'KPI-A', strategy_id: 'STR-A', kpi_source_id: 'SRC-B' }]
  };
  assert.throws(() => merge(base, mismatchStrategy), /does not match KPI result/);
  assert.throws(() => merge(base, mismatchSource), /does not match KPI result/);
});


test('non-destructive merge rejects a newly imported KPI result without a strategy link', () => {
  const { fn: merge } = load('mergeWorkspace');
  const existing = {
    schema_version: 1,
    cases: [{ id: 'CASE-A' }],
    sources: [],
    claims: [],
    strategy_items: [{ id: 'STR-A', case_id: 'CASE-A' }]
  };
  const incoming = {
    schema_version: 1, cases: [], sources: [], claims: [],
    kpi_results: [{ id: 'KPI-NEW', case_id: 'CASE-A', strategy_id: '' }]
  };
  assert.throws(() => merge(existing, incoming), /Missing KPI strategy link/);
});

test('non-destructive merge rejects a newly imported learning record without a KPI result link', () => {
  const { fn: merge } = load('mergeWorkspace');
  const existing = {
    schema_version: 1,
    cases: [{ id: 'CASE-A' }],
    sources: [],
    claims: [],
    strategy_items: [{ id: 'STR-A', case_id: 'CASE-A' }]
  };
  const incoming = {
    schema_version: 1, cases: [], sources: [], claims: [],
    learning_records: [{ id: 'LRN-NEW', case_id: 'CASE-A', strategy_id: 'STR-A', kpi_result_id: '' }]
  };
  assert.throws(() => merge(existing, incoming), /Missing learning KPI result link/);
});

test('non-destructive merge rejects a newly imported learning record without a strategy link', () => {
  const { fn: merge } = load('mergeWorkspace');
  const existing = {
    schema_version: 1,
    cases: [{ id: 'CASE-A' }],
    sources: [],
    claims: [],
    strategy_items: [{ id: 'STR-A', case_id: 'CASE-A' }],
    kpi_results: [{ id: 'KPI-A', case_id: 'CASE-A', strategy_id: 'STR-A', source_id: '' }]
  };
  const incoming = {
    schema_version: 1, cases: [], sources: [], claims: [],
    learning_records: [{ id: 'LRN-NEW', case_id: 'CASE-A', kpi_result_id: 'KPI-A', strategy_id: '' }]
  };
  assert.throws(() => merge(existing, incoming), /Missing learning strategy link/);
});

test('non-destructive merge rejects a newly imported learning record when its KPI source link is missing', () => {
  const { fn: merge } = load('mergeWorkspace');
  const existing = {
    schema_version: 1,
    cases: [{ id: 'CASE-A' }],
    sources: [{ id: 'SRC-A', case_id: 'CASE-A' }],
    claims: [],
    strategy_items: [{ id: 'STR-A', case_id: 'CASE-A' }],
    kpi_results: [{ id: 'KPI-A', case_id: 'CASE-A', strategy_id: 'STR-A', source_id: 'SRC-A' }]
  };
  const incoming = {
    schema_version: 1, cases: [], sources: [], claims: [],
    learning_records: [{ id: 'LRN-NEW', case_id: 'CASE-A', kpi_result_id: 'KPI-A', strategy_id: 'STR-A', kpi_source_id: '' }]
  };
  assert.throws(() => merge(existing, incoming), /Learning source does not match KPI result/);
});

test('non-destructive merge preserves legacy handoffs but requires strategy links on new handoffs', () => {
  const { fn: merge } = load('mergeWorkspace');
  const existing = {
    schema_version: 1,
    cases: [{ id: 'CASE-A' }],
    sources: [],
    claims: [],
    handoffs: [{ id: 'HOF-LEGACY', case_id: 'CASE-A' }]
  };
  const unrelatedIncoming = {
    schema_version: 1,
    cases: [{ id: 'CASE-B' }],
    sources: [],
    claims: []
  };
  const result = merge(existing, unrelatedIncoming);
  assert.deepEqual(Array.from(result.workspace.handoffs, x => x.id), ['HOF-LEGACY']);
  assert.equal(result.counts.added, 1);
  assert.equal(result.counts.identical, 0);

  const newHandoffWithoutStrategy = {
    schema_version: 1,
    cases: [],
    sources: [],
    claims: [],
    handoffs: [{ id: 'HOF-NEW', case_id: 'CASE-A' }]
  };
  assert.throws(() => merge(existing, newHandoffWithoutStrategy), /Missing handoff strategy link/);

  const invalidExistingStrategy = {
    ...existing,
    handoffs: [{ id: 'HOF-LEGACY', case_id: 'CASE-A', strategy_id: 'STR-MISSING' }]
  };
  assert.throws(() => merge(invalidExistingStrategy, unrelatedIncoming), /Invalid handoff strategy link/);
});

test('non-destructive merge preserves compatibility with existing legacy learning records', () => {
  const { fn: merge } = load('mergeWorkspace');
  const existing = {
    schema_version: 1,
    cases: [{ id: 'CASE-A' }],
    sources: [],
    claims: [],
    learning_records: [{ id: 'LRN-LEGACY', case_id: 'CASE-A' }]
  };
  const incoming = {
    schema_version: 1,
    cases: [{ id: 'CASE-B' }],
    sources: [],
    claims: []
  };
  const result = merge(existing, incoming);
  assert.deepEqual(Array.from(result.workspace.learning_records, x => x.id), ['LRN-LEGACY']);
  assert.deepEqual(Array.from(result.workspace.cases, x => x.id), ['CASE-A', 'CASE-B']);
});

test('PR #25 disposable fixtures validate successful merge, idempotency, and rejection paths', () => {
  const { fn: merge } = load('mergeWorkspace');
  const { fn: valid } = load('valid');
  const readFixture = name => JSON.parse(fs.readFileSync(path.join(here, 'fixtures', name), 'utf8'));
  const good = readFixture('research-merge-valid.json');
  const conflict = readFixture('research-merge-id-conflict.json');
  const broken = readFixture('research-merge-broken-reference.json');
  assert.equal(valid(good), true);
  const first = merge({ schema_version: 1, cases: [], sources: [], claims: [] }, good);
  assert.equal(first.counts.added, 9);
  assert.equal(first.counts.identical, 0);
  const second = merge(first.workspace, good);
  assert.equal(second.counts.added, 0);
  assert.equal(second.counts.identical, 9);
  assert.throws(() => merge(first.workspace, conflict), /ID conflict/);
  assert.throws(() => merge(first.workspace, broken), /Invalid claim evidence link/);
});


test('legacy Handoff fixture survives an unrelated valid additive merge', () => {
  const { fn: merge } = load('mergeWorkspace');
  const { fn: valid } = load('valid');
  const readFixture = name => JSON.parse(fs.readFileSync(path.join(here, 'fixtures', name), 'utf8'));
  const legacy = readFixture('research-merge-legacy-handoff.json');
  const unrelated = readFixture('research-merge-valid.json');
  assert.equal(valid(legacy), true);
  assert.equal(Object.hasOwn(legacy.handoffs[0], 'strategy_id'), false);

  // Replacement import is used only to seed an empty disposable workspace.
  const result = merge(legacy, unrelated);
  assert.equal(result.counts.added, 9);
  assert.equal(result.counts.identical, 0);
  assert.deepEqual(Array.from(result.workspace.handoffs, row => row.id), ['ML-PR25-LEGACY-HANDOFF-20261215', 'ML-PR25-FIXTURE-HANDOFF-20261214-A']);
  assert.equal(Object.hasOwn(result.workspace.handoffs[0], 'strategy_id'), false);
});

test('JSON import mode is captured before asynchronous file reading', () => {
  const start = script.indexOf("$('fileInput').onchange=async e=>{");
  const end = script.indexOf("\n};", start);
  assert.ok(start >= 0 && end > start, 'JSON file input handler exists');
  const handler = script.slice(start, end);
  assert.match(handler, /const selectedImportMode=importMode;/);
  assert.ok(handler.indexOf('const selectedImportMode=importMode;') < handler.indexOf('await f.text()'));
  assert.match(handler, /if\(selectedImportMode==='merge'\)/);
  assert.match(handler, /selectedImportMode==='merge'\?'JSONを追加統合しました'/);
  assert.match(handler, /const storageMode=await persistImportedWorkspace\(candidate\)/);
  assert.ok(!handler.includes("importMode==='"), 'handler must not reread mutable import mode');
});


test('merge import reports ID conflicts as validation rejections without implying storage failure', () => {
  const { fn: message } = load('importFailureMessage');
  const result = message(new Error('ID conflict: cases / CASE-A'), 'merge');
  assert.match(result, /追加統合を中止しました/);
  assert.match(result, /ID conflict/);
  assert.match(result, /既存データは変更していません/);
  assert.ok(!result.includes('保存確認に失敗'));
});

test('merge import reports broken references as validation rejections', () => {
  const { fn: message } = load('importFailureMessage');
  const result = message(new Error('Invalid claim evidence link: CLM-A → SRC-MISSING'), 'merge');
  assert.match(result, /追加統合を中止しました/);
  assert.match(result, /Invalid claim evidence link/);
  assert.match(result, /既存データは変更していません/);
});

test('import reports persistence failures separately from merge validation failures', () => {
  const { fn: message } = load('importFailureMessage');
  const result = message(new Error('localStorage import write/readback failed'), 'merge');
  assert.match(result, /保存確認に失敗しました/);
  assert.match(result, /既存データは切り替えていません/);
});

test('import reports malformed JSON separately from storage failures', () => {
  const { fn: message } = load('importFailureMessage');
  const result = message(new SyntaxError('Unexpected token'), 'merge');
  assert.match(result, /JSONの読み込みに失敗しました/);
  assert.match(result, /ファイル形式を確認/);
  assert.ok(!result.includes('保存確認に失敗'));
});


test('CSV export ZIP contains all nine UTF-8 CSV files in one valid store-only archive', async () => {
  const { fn: crc32 } = load('crc32', { Uint8Array });
  const { fn: zipStore } = load('zipStore', { TextEncoder, Uint8Array, DataView, Blob, crc32 });
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926);

  const names = [
    'cases.csv', 'sources.csv', 'customer-insights.csv',
    'market-observations.csv', 'strategy-items.csv',
    'kpi-actual-results.csv', 'production-handoffs.csv',
    'learning-records.csv', 'claims.csv'
  ];
  const blob = zipStore(names.map(name => ({ name, content: '\uFEFFid,title\r\n1,test' })));
  assert.equal(blob.type, 'application/zip');
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const view = new DataView(bytes.buffer);
  const u16 = (offset) => view.getUint16(offset, true);
  const u32 = (offset) => view.getUint32(offset, true);
  assert.equal(u32(0), 0x04034b50, 'local file header signature');
  const end = bytes.length - 22;
  assert.equal(u32(end), 0x06054b50, 'end of central directory signature');
  assert.equal(u16(end + 8), 9, 'nine files in archive');
  assert.equal(u16(end + 10), 9, 'nine entries in central directory');

  let cursor = u32(end + 16);
  const found = [];
  for (let i = 0; i < 9; i++) {
    assert.equal(u32(cursor), 0x02014b50, 'central directory signature');
    const nameLength = u16(cursor + 28);
    const extraLength = u16(cursor + 30);
    const commentLength = u16(cursor + 32);
    const name = new TextDecoder().decode(bytes.slice(cursor + 46, cursor + 46 + nameLength));
    const localOffset = u32(cursor + 42);
    assert.equal(u32(localOffset), 0x04034b50, 'matching local file header');
    assert.equal(u16(localOffset + 6), 0x0800, 'UTF-8 flag');
    assert.equal(u16(localOffset + 8), 0, 'store method');
    assert.equal(u16(localOffset + 12), 0x0021, 'valid DOS date');
    const localNameLength = u16(localOffset + 26);
    const localExtraLength = u16(localOffset + 28);
    const bodyStart = localOffset + 30 + localNameLength + localExtraLength;
    const bodySize = u32(cursor + 24);
    const body = bytes.slice(bodyStart, bodyStart + bodySize);
    assert.equal(crc32(body), u32(cursor + 16), name + ' CRC-32');
    assert.deepEqual(Array.from(body.slice(0, 3)), [0xef, 0xbb, 0xbf], name + ' UTF-8 BOM');
    assert.match(new TextDecoder().decode(body), /id,title/);
    found.push(name);
    cursor += 46 + nameLength + extraLength + commentLength;
  }
  assert.deepEqual(found, names);
});


test('initiative insight selector escapes user-controlled problem text before HTML rendering', () => {
  const output = { value: '', innerHTML: '' };
  const data = {
    customer_insights: [{
      id: 'INS-1',
      case_id: 'CASE-A',
      segment: 'test segment',
      insight_problem: '<img src=x onerror=alert(1)>'
    }]
  };
  const render = load('renderInitiativeOptions', {
    data,
    caseName: id => id === 'CASE-A' ? 'Fixture case' : '案件不明',
    $: () => output,
    esc: value => String(value ?? '').replace(/[&<>"']/g, char => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char])
  }).fn;
  render();
  assert.ok(output.innerHTML.includes('&lt;img src=x onerror=alert(1)&gt;'));
  assert.ok(!output.innerHTML.includes('<img src=x onerror=alert(1)>'));
});


test('handoff learning KPI selector escapes user-controlled measurement fields', () => {
  const elements = {
    handoffStrategy: { value: '', innerHTML: '' },
    learningResult: { value: '', innerHTML: '' },
    handoffList: { innerHTML: '' },
    learningList: { innerHTML: '' }
  };
  const data = {
    strategy_items: [],
    kpi_results: [{
      id: 'KPI-1', strategy_id: 'ST-1',
      value: '<img src=x onerror=alert(1)>',
      unit: '<svg onload=alert(2)>', period_start: '2026-12-01', period_end: '2026-12-16'
    }],
    handoffs: [], learning_records: []
  };
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  load('renderHandoffLearning', { data, $: id => elements[id], esc }).fn();
  assert.ok(elements.learningResult.innerHTML.includes('&lt;img src=x onerror=alert(1)&gt;'));
  assert.ok(elements.learningResult.innerHTML.includes('&lt;svg onload=alert(2)&gt;'));
  assert.ok(!elements.learningResult.innerHTML.includes('<img src=x onerror=alert(1)>'));
  assert.ok(!elements.learningResult.innerHTML.includes('<svg onload=alert(2)>'));
});


test('initiative insight options escape hostile imported segment and problem text', () => {
  const output = { value: '', innerHTML: '' };
  const payload = '<img src=x onerror=alert(1)>';
  const data = {
    cases: [{ id: 'CASE-A', title: 'Fixture case' }],
    customer_insights: [{
      id: 'INS-XSS', case_id: 'CASE-A', segment: payload,
      insight_problem: payload
    }]
  };
  const esc = value => String(value ?? '').replace(/[&<>]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[char]);
  const render = load('renderInitiativeOptions', {
    data, $: () => output, esc,
    caseName: id => id === 'CASE-A' ? 'Fixture case' : '案件不明'
  }).fn;
  render();
  assert.ok(output.innerHTML.includes('&lt;img src=x onerror=alert(1)&gt;'));
  assert.ok(!output.innerHTML.includes(payload));
});


test('Creator handoff JSON export carries only linked same-case evidence and KPI learning chain', () => {
  assert.match(html, /data-export-handoff-json=/);
  const start = script.indexOf('if(b.dataset.exportHandoffJson){');
  const end = script.indexOf('if(b.dataset.exportHandoff){', start);
  assert.ok(start >= 0 && end > start, 'Creator handoff JSON export handler exists');
  const handler = script.slice(start, end);
  assert.match(handler, /y\.case_id===x\.case_id&&insightIds\.includes\(y\.id\)/);
  assert.match(handler, /y\.case_id===x\.case_id&&sourceIds\.has\(y\.id\)/);
  assert.match(handler, /y\.case_id===x\.case_id&&y\.strategy_id===st\.id/);
  assert.match(handler, /kpiIds\.has\(y\.kpi_result_id\)/);
  assert.match(handler, /kpis\.forEach\(y=>\{if\(y\.source_id\)sourceIds\.add\(y\.source_id\)\}\)/);
  assert.ok(handler.indexOf('kpis.forEach') < handler.indexOf('const sources='), 'KPI evidence IDs are added before same-case source filtering');
  assert.match(handler, /type:'mystery-lab-research-handoff'/);
  assert.match(handler, /String\(x\.id\)\.replace\(\/\[\^a-zA-Z0-9_-\]\/g,'_'\)/);
  assert.match(handler, /sources,customer_insights:insights,market_observations:markets,kpi_results:kpis,learning_records:learning/);
});


test('KPI readiness guidance flags missing setup fields without blocking draft entry', () => {
  const values = {
    strategyKpi: { value: '' },
    strategyKpiDef: { value: '' },
    strategyBaseline: { value: '' },
    strategyTarget: { value: '' },
    strategyWindow: { value: '' },
    strategyKpiReadiness: {
      textContent: '',
      attributes: {},
      setAttribute(key, value) { this.attributes[key] = value; },
      addEventListener() {}
    }
  };
  const update = load('updateStrategyKpiReadiness', { $: id => values[id] }).fn;
  update();
  assert.match(values.strategyKpiReadiness.textContent, /主KPI/);
  assert.match(values.strategyKpiReadiness.textContent, /KPI定義/);
  assert.match(values.strategyKpiReadiness.textContent, /このまま下書き保存できます/);
  assert.equal(values.strategyKpiReadiness.attributes['data-readiness'], 'incomplete');

  values.strategyKpi.value = '3秒視聴維持率';
  values.strategyKpiDef.value = '3秒時点視聴者数 ÷ 動画開始数 × 100。公式定義を確認';
  values.strategyBaseline.value = '未計測';
  values.strategyTarget.value = '基準値取得後に設定';
  values.strategyWindow.value = '公開日から終了日まで';
  update();
  assert.match(values.strategyKpiReadiness.textContent, /人間が確認/);
  assert.equal(values.strategyKpiReadiness.attributes['data-readiness'], 'entered');
});


test('saved KPI result editor loads the existing record without changing its identity', () => {
  const row = {
    id: 'KPI-EDIT-1', strategy_id: 'ST-1', case_id: 'CASE-1',
    value: '4.6%', unit: 'CTR', period_start: '2026-12-01',
    period_end: '2026-12-07', source_id: 'SRC-1',
    decision: 'mixed', notes: 'small sample', created_at: '2026-12-08T00:00:00Z'
  };
  const elements = Object.fromEntries([
    'resultRecordId','resultStrategy','resultValue','resultUnit',
    'resultStart','resultEnd','resultSource','resultDecision','resultNotes','kpiResultForm'
  ].map(id => [id, { value: '', scrollIntoView() {} }]));
  const { fn: edit } = load('beginKpiEdit', {
    data: { kpi_results: [row] },
    $: id => elements[id],
    renderKpiResults() {}
  });
  assert.equal(edit('KPI-EDIT-1'), true);
  assert.equal(elements.resultRecordId.value, 'KPI-EDIT-1');
  assert.equal(elements.resultStrategy.value, 'ST-1');
  assert.equal(elements.resultValue.value, '4.6%');
  assert.equal(elements.resultUnit.value, 'CTR');
  assert.equal(elements.resultStart.value, '2026-12-01');
  assert.equal(elements.resultEnd.value, '2026-12-07');
  assert.equal(elements.resultSource.value, 'SRC-1');
  assert.equal(elements.resultDecision.value, 'mixed');
  assert.equal(elements.resultNotes.value, 'small sample');
  assert.equal(edit('MISSING'), false);
});

test('KPI result save updates the selected record and preserves its original creation timestamp', () => {
  const start = script.indexOf("$('kpiResultForm').addEventListener('submit'");
  const end = script.indexOf("function renderHandoffLearning", start);
  assert.ok(start >= 0 && end > start, 'KPI result submit handler exists');
  const handler = script.slice(start, end);
  assert.match(handler, /const editingId=\$\('resultRecordId'\)\.value/);
  assert.match(handler, /created_at:old\?\.created_at\|\|now\(\)/);
  assert.match(handler, /if\(old\)data\.kpi_results=data\.kpi_results\.map/);
  assert.match(handler, /else data\.kpi_results\.push\(row\)/);
  assert.match(script, /data-edit-kpi=/);
  assert.match(script, /if\(b\.dataset\.editKpi\)\{beginKpiEdit/);
});


test('dynamic KPI and insight selector labels are HTML-escaped', () => {
  const learningOption = script.match(/\$\('learningResult'\)\.innerHTML[\s\S]*?;if\(data\.kpi_results\.some/);
  assert.ok(learningOption, 'learning result selector renderer exists');
  assert.ok(learningOption[0].includes("esc((st?.title||'施策不明')+' · '+x.value+' '+x.unit+' · '+x.period_start+'〜'+x.period_end)"), 'the complete KPI label is escaped once');

  const insightOption = script.match(/sel\.innerHTML='<option value="">顧客インサイトを選択<\/option>'[\s\S]*?\.join\(''\);/);
  assert.ok(insightOption, 'insight selector renderer exists');
  assert.ok(insightOption[0].includes("esc(caseName(x.case_id)+' / '+(x.segment||'セグメント未設定')+' / '+x.id+' / '+x.insight_problem)"), 'the complete user-controlled insight label is escaped once');
});

test('initiative insight option escapes stored customer text before HTML rendering', () => {
  const select = { value: '', innerHTML: '' };
  const data = { customer_insights: [{
    id: 'INS-1',
    case_id: 'CASE-A',
    segment: 'Segment A',
    insight_problem: '<img src=x onerror=alert(1)>'
  }] };
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const { fn } = load('renderInitiativeOptions', {
    data,
    $: () => select,
    caseName: () => 'Fixture case',
    esc: escape
  });
  fn();
  assert.doesNotMatch(select.innerHTML, /<img src=x onerror=alert\(1\)>/);
  assert.match(select.innerHTML, /&lt;img src=x onerror=alert\(1\)&gt;/);
});


test('handoff draft source trace includes sources linked from selected customer insights without duplicates', () => {
  const { fn: linkedHandoffSourceIds } = load('linkedHandoffSourceIds');
  assert.deepEqual(Array.from(linkedHandoffSourceIds({ source_ids: 'SRC-1, SRC-2' }, [
    { source_ids: 'SRC-2, SRC-3' },
    { source_ids: 'SRC-4' },
  ])), ['SRC-1', 'SRC-2', 'SRC-3', 'SRC-4']);
  assert.deepEqual(Array.from(linkedHandoffSourceIds({}, [{ source_ids: '' }])), []);
});

test('Production Handoff click-path draft carries insight-only source IDs through save and Markdown wiring', () => {
  const elements = Object.fromEntries([
    'handoffStrategy','handoffId','handoffTitle','handoffFormat','handoffHook',
    'handoffOutline','handoffScenes','handoffAssets','handoffNarration',
    'handoffCaptions','handoffCTA','handoffMetadata','handoffQA','handoffStatus',
    'handoffEvidence'
  ].map(id => [id, { value: id === 'handoffStrategy' ? 'STR-1' : '', textContent: '' }]));
  elements.handoffForm = { scrollIntoView() {} };
  const data = {
    strategy_items: [{
      id: 'STR-1', case_id: 'CASE-A', title: 'Selected strategy',
      insight_ids: 'INS-1, INS-OTHER', source_ids: '', promise: 'Test promise', differentiator: 'Differentiation evidence'
    }],
    customer_insights: [{
      id: 'INS-1', case_id: 'CASE-A', insight_problem: 'Observed customer problem',
      insight_type: 'observed', insight_confidence: 'high', source_ids: 'SRC-INSIGHT-ONLY'
    }, {
      id: 'INS-OTHER', case_id: 'CASE-B', insight_problem: 'Other case must not leak',
      insight_type: 'observed', insight_confidence: 'high', source_ids: 'SRC-OTHER-CASE'
    }]
  };
  const { fn: prepareHandoffDraft } = load('prepareHandoffDraft', {
    data,
    $: id => elements[id],
    alert: message => { throw new Error(message); }
  });
  prepareHandoffDraft();
  assert.match(elements.handoffOutline.value, /SRC-INSIGHT-ONLY/);
  assert.match(elements.handoffOutline.value, /INS-1/);
  assert.match(elements.handoffOutline.value, /Differentiation evidence/);
  assert.doesNotMatch(elements.handoffOutline.value, /INS-OTHER|SRC-OTHER-CASE|Other case must not leak/);
  assert.match(elements.handoffEvidence.textContent, /顧客記録 1件 \/ 出典ID 1件/);

  const submitStart = script.indexOf("$('handoffForm').addEventListener('submit'");
  const submitEnd = script.indexOf("$('resetHandoff').addEventListener", submitStart);
  assert.ok(submitStart >= 0 && submitEnd > submitStart, 'handoff save handler is present');
  const submitHandler = script.slice(submitStart, submitEnd);
  assert.match(submitHandler, /outline:\$\('handoffOutline'\)\.value\.trim\(\)/);
  assert.ok(submitHandler.indexOf('if(!await persist())return') > submitHandler.indexOf('outline:$('));

  const exportStart = script.indexOf('if(b.dataset.exportHandoff){');
  const exportEnd = script.indexOf('if(b.dataset.delHandoff&&confirm(', exportStart);
  assert.ok(exportStart >= 0 && exportEnd > exportStart, 'Markdown handoff export handler is present');
  const exportHandler = script.slice(exportStart, exportEnd);
  assert.match(exportHandler, /'## Outline \/ Script',block\(x\.outline\)/);
});


test('Production Handoff Markdown export includes case-scoped structured provenance', () => {
  const start = html.indexOf("if(b.dataset.exportHandoff){");
  const end = html.indexOf("if(b.dataset.delHandoff", start);
  assert.ok(start >= 0 && end > start, 'Markdown export handler exists');
  const handler = html.slice(start, end);
  assert.ok(handler.includes('## Provenance / 根拠記録'));
  for (const section of ['Sources', 'Customer insights', 'Market observations', 'KPI results', 'Learning records']) {
    assert.ok(handler.includes("rows('" + section + "',"), 'missing provenance rows: ' + section);
  }
  assert.match(handler, /y\.case_id===caseId/);
  assert.match(handler, /sourceIds\.has\(y\.id\)/);
  assert.match(handler, /kpiIds\.has\(y\.kpi_result_id\)/);
  assert.match(handler, /source_id: '\+\(y\.source_id\|\|''\)/);
  assert.match(handler, /Provenance records are filtered to this case and selected strategy/);
});

test('Markdown provenance cells escape pipes, backslashes and line breaks', () => {
  const { fn: markdownCell } = load('markdownCell');
  assert.equal(markdownCell('A|B'), 'A\\|B');
  assert.equal(markdownCell('A\\B'), 'A\\\\B');
  assert.equal(markdownCell('A\nB'), 'A B');
});

test('market observation source IDs are collected before source records are selected in both exports', () => {
  const jsonStart = script.indexOf("if(b.dataset.exportHandoffJson){");
  const mdStart = script.indexOf("if(b.dataset.exportHandoff){");
  assert.ok(jsonStart >= 0 && mdStart > jsonStart);
  const jsonHandler = script.slice(jsonStart, mdStart);
  const mdEnd = script.indexOf("if(b.dataset.delHandoff", mdStart);
  const mdHandler = script.slice(mdStart, mdEnd);
  assert.match(jsonHandler, /markets\.forEach\(y=>splitIds\(y\.source_ids\)\.forEach\(id=>sourceIds\.add\(id\)\)\)/);
  assert.match(mdHandler, /markets\.forEach\(y=>splitIds\(y\.source_ids\)\.forEach\(id=>sourceIds\.add\(id\)\)\)/);
});

test('Markdown learning records include the JSON learning fields', () => {
  const start = script.indexOf("if(b.dataset.exportHandoff){");
  const end = script.indexOf("if(b.dataset.delHandoff", start);
  const handler = script.slice(start, end);
  for (const field of ['y.interpretation','y.alternatives','y.next_action','y.next_question','y.next_metric','y.next_comparison','y.next_window','y.next_stop_rule','y.review_date']) {
    assert.ok(handler.includes(field), 'missing learning field: ' + field);
  }
});


test('Markdown handoff export runs one guarded exporter without a dangling legacy expression', () => {
  const start = script.indexOf("if(b.dataset.exportHandoff){");
  const end = script.indexOf("if(b.dataset.delHandoff", start);
  assert.ok(start >= 0 && end > start, 'Markdown export handler is bounded');
  const handler = script.slice(start, end);
  assert.equal((handler.match(/download\('production-handoff-/g) || []).length, 1);
  assert.doesNotMatch(handler, /\}\s*\['# Production Handoff/);
});

test('Markdown handoff body fields are escaped before insertion into exported document', () => {
  const start = script.indexOf("if(b.dataset.exportHandoff){");
  const end = script.indexOf("if(b.dataset.delHandoff", start);
  const handler = script.slice(start, end);
  for (const field of ['x.title','x.hook','x.outline','x.scenes','x.assets','x.narration','x.captions','x.cta','x.metadata','x.qa']) {
    assert.ok(handler.includes('block(' + field + ')'), 'unescaped Markdown body field: ' + field);
  }
  assert.match(script, /function markdownBlock\(value\)/);
});

test('Markdown body escaping covers remaining CommonMark punctuation and lone carriage returns', () => {
  const { fn: markdownBlock } = load('markdownBlock');
  assert.equal(markdownBlock('~~strike~~'), '\\~\\~strike\\~\\~');
  assert.equal(markdownBlock('A' + String.fromCharCode(13) + 'B'), 'A B');
  assert.equal(markdownBlock('[link](https://example.test/a?x=1&y=2)'), '\\[link\\]\\(https\\:\\/\\/example\\.test\\/a\\?x\\=1\\&y\\=2\\)');
});


test('KPI actual result metric requires exact normalized metric identity before optional unit/definition', () => {
  const { fn: matches } = load('kpiMetricMatches');
  assert.equal(matches('チェックリスト利用率', 'チェックリスト利用率（%／利用者÷対象者）'), true);
  assert.equal(matches('CTR', 'CTR（クリック÷表示）'), true);
  assert.equal(matches('CTR', 'CTR (clicks / impressions)'), true);
  assert.equal(matches(' CTR ', ' CTR '), true);
  assert.equal(matches('CTR', 'C T R'), false);
  assert.equal(matches('チェックリスト利用率', '保存済み制作ブリーフ件数'), false);
  assert.equal(matches('CTR', 'C（count）'), false);
  assert.equal(matches('CTR', 'CTR率（クリック÷表示）'), false);
  assert.equal(matches('CTR', 'CTR・視聴維持率'), false);
  assert.equal(matches('チェックリスト利用率', ''), false);
  assert.equal(matches('', 'チェックリスト利用率'), false);
});

test('KPI evidence is accepted only when its source belongs to the selected case', () => {
  const { fn: sameCaseEvidence } = load('sameCaseEvidence');
  assert.equal(sameCaseEvidence('case-a', 'case-a'), true);
  assert.equal(sameCaseEvidence('case-a', 'case-b'), false);
  assert.equal(sameCaseEvidence('', 'case-a'), false);
  assert.equal(sameCaseEvidence('case-a', ''), false);
  assert.equal(sameCaseEvidence(null, 'case-a'), false);
});

test('KPI actual result save requires aligned metric name and same-case source', () => {
  const start = html.indexOf("$('kpiResultForm').addEventListener('submit'");
  const end = html.indexOf("document.addEventListener('click'", start);
  assert.ok(start >= 0 && end > start, 'KPI result submit handler exists');
  const handler = html.slice(start, end);
  assert.match(handler, /kpiMetricMatches\(item\.kpi,\$\('resultUnit'\)\.value\)/);
  assert.match(handler, /実測KPIには同一案件の根拠出典が必要です/);
  assert.match(handler, /sameCaseEvidence\(src\.case_id,item\.case_id\)/);
  assert.match(handler, /case_id:item\.case_id/);
  assert.match(handler, /source_id:sourceId/);
  assert.ok(handler.indexOf('kpiMetricMatches') < handler.indexOf('data.kpi_results.push(row)'));
  assert.ok(handler.indexOf('if(!sourceId)') < handler.indexOf('data.kpi_results.push(row)'));
});
