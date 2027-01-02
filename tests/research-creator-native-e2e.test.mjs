import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');

test('Research native JSON export flows through Creator additive import with same-case provenance and idempotency', async () => {
  const researchHtml = fs.readFileSync(path.join(root, 'app/research-intelligence.html'), 'utf8');
  const researchStart = researchHtml.indexOf('if(b.dataset.exportHandoffJson){');
  const researchEnd = researchHtml.indexOf('if(b.dataset.exportHandoff){', researchStart);
  assert.ok(researchStart >= 0 && researchEnd > researchStart, 'Research native JSON exporter exists');

  const data = {
    cases: [{ id: 'CASE-E2E', title: 'Same-case integration fixture' }],
    handoffs: [{
      id: 'HOF-E2E', strategy_id: 'STR-E2E', case_id: 'CASE-E2E',
      title: 'Evidence-led creator handoff', status: 'draft', format: 'Shorts',
      hook: 'Question', outline: 'Question → evidence → answer',
      scenes: 'Original visual', assets: 'Rights-cleared', narration: 'Original',
      captions: 'Japanese', cta: 'Review', metadata: 'Fixture', qa: 'Human review'
    }],
    strategy_items: [{
      id: 'STR-E2E', case_id: 'CASE-E2E', title: 'Test strategy', status: 'draft',
      segment: 'Audience', problem: 'Problem', alternative: 'Alternative',
      promise: 'Value', differentiator: 'Evidence', channel: 'YouTube',
      kpi: 'Completion rate', kpi_definition: 'Percent', baseline: 'unknown',
      target: 'test', measurement_window: '7d', stop_rule: 'safety',
      falsification: 'counter evidence', experiment_question: 'does it help?',
      experiment_variable: 'hook', experiment_comparison: 'A/B',
      experiment_sample: 'small', source_ids: 'SRC-E2E',
      insight_ids: 'INS-E2E', market_ids: 'MKT-E2E'
    }],
    sources: [
      { id: 'SRC-E2E', case_id: 'CASE-E2E', title: 'Primary source', publisher: 'Publisher', type: 'report', tier: 'primary', url: 'https://example.test/source', verification: 'content_checked' },
      { id: 'SRC-OTHER', case_id: 'CASE-OTHER', title: 'Excluded source' }
    ],
    customer_insights: [
      { id: 'INS-E2E', case_id: 'CASE-E2E', segment: 'Audience', insight_type: 'observed', insight_problem: 'Observed issue', insight_confidence: 'high', source_ids: 'SRC-E2E' },
      { id: 'INS-OTHER', case_id: 'CASE-OTHER', insight_problem: 'Excluded' }
    ],
    market_observations: [
      { id: 'MKT-E2E', case_id: 'CASE-E2E', competitor: 'Competitor', offering: 'Offer', source_ids: 'SRC-E2E' },
      { id: 'MKT-OTHER', case_id: 'CASE-OTHER', competitor: 'Excluded' }
    ],
    kpi_results: [
      { id: 'KPI-E2E', case_id: 'CASE-E2E', strategy_id: 'STR-E2E', value: '12', unit: '%', period_start: '2027-01-01', period_end: '2027-01-02', decision: 'unassessed', source_id: 'SRC-E2E' },
      { id: 'KPI-OTHER', case_id: 'CASE-E2E', strategy_id: 'STR-OTHER', value: '999', unit: '%' }
    ],
    learning_records: [
      { id: 'LRN-E2E', case_id: 'CASE-E2E', kpi_result_id: 'KPI-E2E', observation: 'Observed', interpretation: 'Not causal', alternatives: 'Other factors', next_action: 'Retest', decision: 'continue' },
      { id: 'LRN-OTHER', case_id: 'CASE-E2E', kpi_result_id: 'KPI-OTHER', observation: 'Excluded' }
    ]
  };

  let exported;
  const exporter = researchHtml.slice(researchStart, researchEnd);
  vm.runInNewContext('(function(){' + exporter + '})()', {
    data,
    b: { dataset: { exportHandoffJson: 'HOF-E2E' } },
    now: () => '2027-01-02T00:00:00.000Z',
    download: (name, content, type) => { exported = { name, content, type }; },
    alert: message => { throw new Error(String(message)); }
  });
  assert.ok(exported, 'Research exporter creates the native handoff JSON');
  const payload = JSON.parse(exported.content);

  const window = { location: { search: '' } };
  vm.runInNewContext(
    fs.readFileSync(path.join(root, 'app/creator-research-handoffs.js'), 'utf8'),
    { window, globalThis: window, module: undefined }
  );
  assert.ok(window.CreatorResearchHandoffs, 'Creator handoff module loads');

  const creatorHtml = fs.readFileSync(path.join(root, 'app/creator-intelligence.html'), 'utf8');
  const creatorStart = creatorHtml.indexOf("$('researchHandoffFile').addEventListener('change',async e=>{");
  const creatorEnd = creatorHtml.indexOf("\n});\n$('exportResearchHandoffs')", creatorStart);
  assert.ok(creatorStart >= 0 && creatorEnd > creatorStart, 'Creator native JSON file-change handler exists');
  const prefix = "$('researchHandoffFile').addEventListener('change',async e=>{";
  const handlerBody = creatorHtml.slice(creatorStart + prefix.length, creatorEnd);

  const records = new Map();
  const localStorage = {
    getItem: key => records.has(key) ? records.get(key) : null,
    setItem: (key, value) => records.set(key, value),
    removeItem: key => records.delete(key)
  };
  const status = { textContent: '' };
  window.__status = status;
  const getElement = id => id === 'researchHandoffStatus' ? status : { value: '' };

  async function importPayload(json) {
    const file = { size: Buffer.byteLength(json, 'utf8'), async text() { return json; } };
    const event = { target: { files: [file], value: 'selected' } };
    const handler = vm.runInNewContext(
      '(async function(e){' +
      'const api=window.CreatorResearchHandoffs;' +
      'const KEY="mystery-lab-creator-research-handoffs-v1";' +
      'let rows=[];const $=getElement;' +
      'function refresh(){rows=api.read(localStorage,KEY)};refresh();' +
      handlerBody +
      ';return {status:window.__status.textContent,rows:api.read(localStorage,KEY)};})',
      { window, localStorage, getElement }
    );
    return handler(event);
  }

  const first = await importPayload(exported.content);
  assert.equal(first.rows.length, 1);
  assert.equal(first.rows[0].handoff.id, 'HOF-E2E');
  assert.match(first.status, /読戻しを確認しました/);

  const research = first.rows[0].research;
  assert.deepEqual(Array.from(research.sources, row => row.id), ['SRC-E2E']);
  assert.deepEqual(Array.from(research.customer_insights, row => row.id), ['INS-E2E']);
  assert.deepEqual(Array.from(research.market_observations, row => row.id), ['MKT-E2E']);
  assert.deepEqual(Array.from(research.kpi_results, row => row.id), ['KPI-E2E']);
  assert.deepEqual(Array.from(research.learning_records, row => row.id), ['LRN-E2E']);
  assert.equal(first.rows[0].provenance.case_id, 'CASE-E2E');
  assert.equal(first.rows[0].strategy.id, 'STR-E2E');

  const duplicate = await importPayload(exported.content);
  assert.equal(duplicate.rows.length, 1);
  assert.match(duplicate.status, /同一ID・同一内容/);

  const conflict = JSON.parse(exported.content);
  conflict.handoff.title = 'Conflicting title';
  const rejected = await importPayload(JSON.stringify(conflict));
  assert.equal(rejected.rows.length, 1);
  assert.match(rejected.status, /同じIDの別内容/);
});


test('Research KPI result form saves a sourced metric and Learning form preserves its KPI, strategy and case links', async () => {
  const html = fs.readFileSync(path.join(root, 'app/research-intelligence.html'), 'utf8');
  const fields = {
    resultStrategy: { value: 'STR-KPI' }, resultStart: { value: '2027-01-01' },
    resultEnd: { value: '2027-01-02' }, resultSource: { value: 'SRC-KPI' },
    resultValue: { value: '4.6' }, resultUnit: { value: 'Checklist use rate (% / users ÷ eligible)' },
    resultDecision: { value: 'continue' }, resultNotes: { value: 'synthetic QA fixture' },
    resultRecordId: { value: '' }, learningId: { value: '' }, learningResult: { value: '' },
    learningObservation: { value: 'Observed measured value 4.6' },
    learningInterpretation: { value: 'Hypothesis only' },
    learningAlternatives: { value: 'Seasonality and channel mix' },
    learningNext: { value: 'Retest' }, learningQuestion: { value: 'Does variant B improve rate?' },
    learningMetric: { value: 'Checklist use rate (%)' }, learningComparison: { value: 'Variant A' },
    learningWindow: { value: '7 days' }, learningStopRule: { value: 'Stop if complaint rate rises' },
    learningDecision: { value: 'iterate' }, learningReview: { value: '2027-01-09' },
    kpiResultForm: { reset() {} }, learningForm: { reset() {} }
  };
  const data = {
    strategy_items: [{ id: 'STR-KPI', case_id: 'CASE-KPI', title: 'Measured test', kpi: 'Checklist use rate' }],
    sources: [{ id: 'SRC-KPI', case_id: 'CASE-KPI' }],
    kpi_results: [], learning_records: []
  };
  const $ = id => fields[id] || (fields[id] = { value: '', textContent: '', setAttribute() {}, reset() {} });
  const extract = (start, end) => {
    const a = html.indexOf(start);
    const b = html.indexOf(end, a);
    assert.ok(a >= 0 && b > a, `source handler exists: ${start}`);
    return html.slice(a, b);
  };
  const helpers = extract('function kpiMetricMatches(strategyKpi,resultMetric){', 'function updateKpiMetricReadiness(){');
  const kpi = extract("$('kpiResultForm').addEventListener('submit',async e=>{", '\ndocument.addEventListener(\'click\',async e=>{');
  const learning = extract("$('learningForm').addEventListener('submit',async e=>{", "$('prepareLearning').addEventListener('click'");
  const registered = {};
  const eventCapableDollar = id => {
    const target = $(id);
    return new Proxy(target, {
      get(object, key) {
        if (key === 'addEventListener') return (type, callback) => { registered[`${id}:${type}`] = callback; };
        return object[key];
      },
      set(object, key, value) { object[key] = value; return true; }
    });
  };
  vm.runInNewContext(`(function(){${helpers}${kpi}${learning}})()`, {
    data, $: eventCapableDollar, now: () => '2027-01-02T00:00:00.000Z',
    uid: prefix => `${prefix}-1`, persist: async () => true, render() {},
    alert: message => { throw new Error(String(message)); }
  });

  await registered['kpiResultForm:submit']({ preventDefault() {} });
  assert.equal(data.kpi_results.length, 1);
  const result = data.kpi_results[0];
  assert.equal(result.strategy_id, 'STR-KPI');
  assert.equal(result.case_id, 'CASE-KPI');
  assert.equal(result.source_id, 'SRC-KPI');
  assert.equal(result.value, '4.6');

  fields.learningResult.value = result.id;
  await registered['learningForm:submit']({ preventDefault() {} });
  assert.equal(data.learning_records.length, 1);
  const learningRecord = data.learning_records[0];
  assert.equal(learningRecord.kpi_result_id, result.id);
  assert.equal(learningRecord.strategy_id, result.strategy_id);
  assert.equal(learningRecord.case_id, result.case_id);
  assert.equal(learningRecord.kpi_value, result.value);
  assert.equal(learningRecord.kpi_source_id, result.source_id);
});


test('Research JSON replacement restore validates IDs, case links and evidence references before persistence', () => {
  const html = fs.readFileSync(path.join(root, 'app/research-intelligence.html'), 'utf8');
  const normalizeStart = html.indexOf('function normalizeCollections(v){');
  const normalizeEnd = html.indexOf('\nfunction esc(', normalizeStart);
  const helpersStart = html.indexOf('function stableJson(value){');
  const helpersEnd = html.indexOf('\nfunction importFailureMessage', helpersStart);
  assert.ok(normalizeStart >= 0 && normalizeEnd > normalizeStart, 'collection normalizer exists');
  assert.ok(helpersStart >= 0 && helpersEnd > helpersStart, 'merge and restore validators exist');
  const helpers = html.slice(normalizeStart, normalizeEnd) + html.slice(helpersStart, helpersEnd);
  const api = vm.runInNewContext('(function(){' + helpers + ';return {validateWorkspaceRestore};})()');
  const backup = () => ({
    schema_version: 1,
    cases: [{ id: 'CASE-RESTORE', title: 'Restore fixture' }],
    sources: [{ id: 'SRC-RESTORE', case_id: 'CASE-RESTORE', title: 'Source' }],
    claims: [{ id: 'CLM-RESTORE', case_id: 'CASE-RESTORE', evidence_for: 'SRC-RESTORE', evidence_against: '', evidence_qualifying: '', evidence_context: '' }],
    market_observations: [], customer_insights: [], strategy_items: [],
    kpi_results: [], handoffs: [], learning_records: []
  });
  const valid = api.validateWorkspaceRestore(backup());
  assert.equal(valid.cases.length, 1);
  assert.equal(valid.sources.length, 1);
  assert.equal(valid.claims.length, 1);

  const missingId = backup();
  delete missingId.sources[0].id;
  assert.throws(() => api.validateWorkspaceRestore(missingId), /Missing existing record ID/);

  const duplicateId = backup();
  duplicateId.sources.push({ id: 'SRC-RESTORE', case_id: 'CASE-RESTORE' });
  assert.throws(() => api.validateWorkspaceRestore(duplicateId), /Duplicate existing ID/);

  const missingCase = backup();
  missingCase.sources[0].case_id = 'CASE-MISSING';
  assert.throws(() => api.validateWorkspaceRestore(missingCase), /has missing case/);

  const missingEvidence = backup();
  missingEvidence.claims[0].evidence_for = 'SRC-MISSING';
  assert.throws(() => api.validateWorkspaceRestore(missingEvidence), /Invalid claim evidence link/);

  const crossCaseEvidence = backup();
  crossCaseEvidence.cases.push({ id: 'CASE-OTHER', title: 'Other case' });
  crossCaseEvidence.sources.push({ id: 'SRC-OTHER', case_id: 'CASE-OTHER' });
  crossCaseEvidence.claims[0].evidence_for = 'SRC-OTHER';
  assert.throws(() => api.validateWorkspaceRestore(crossCaseEvidence), /Invalid claim evidence link/);

  const legacy = { schema_version: 1, cases: [{ id: 'CASE-LEGACY' }], sources: [], claims: [] };
  assert.equal(api.validateWorkspaceRestore(legacy).kpi_results.length, 0, 'legacy backups gain empty optional collections');
  assert.match(html, /candidate=validateWorkspaceRestore\(imported\)/, 'replace-import path uses restore validation');
  const validationIndex = html.indexOf('candidate=validateWorkspaceRestore(imported);');
  const persistenceIndex = html.indexOf('const storageMode=await persistImportedWorkspace(candidate);', validationIndex);
  assert.ok(validationIndex >= 0 && persistenceIndex > validationIndex, 'restore validation runs before the persistence write');
  const swapIndex = html.indexOf('data=candidate;render();', persistenceIndex);
  assert.ok(swapIndex > persistenceIndex, 'in-memory workspace switches only after persistence succeeds');
});
