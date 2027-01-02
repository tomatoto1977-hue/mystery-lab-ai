import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../app/research-intelligence.html', import.meta.url), 'utf8');
const script = (html.match(/<script\b(?![^>]*\bsrc\s*=)[^>]*>([\s\S]*?)<\/script>/i) || [])[1];
assert.ok(script, 'Research Intelligence inline script exists');

function extractFunction(name) {
  const marker = 'function ' + name + '(';
  const index = script.indexOf(marker);
  assert.ok(index >= 0, 'function exists: ' + name);
  const match = { index };
  const start = script.indexOf('{', match.index);
  let depth = 0, quote = null, escaped = false;
  for (let i = start; i < script.length; i++) {
    const c = script[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (c.charCodeAt(0) === 92) escaped = true;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') { quote = c; continue; }
    if (c === '{') depth++;
    if (c === '}' && --depth === 0) return script.slice(match.index, i + 1);
  }
  throw new Error('Unclosed function: ' + name);
}

function runtime(name, globals) {
  const context = vm.createContext(globals);
  if (name === 'prepareHandoffDraft') {
    context.linkedHandoffSourceIds = vm.runInNewContext('(' + extractFunction('linkedHandoffSourceIds') + ')');
  }
  return vm.runInContext('(' + extractFunction(name) + ')', context);
}

test('handoff draft runtime keeps same-case insight lineage and deduplicates source IDs', () => {
  const elements = Object.fromEntries([
    'handoffStrategy','handoffId','handoffTitle','handoffFormat','handoffHook',
    'handoffOutline','handoffScenes','handoffAssets','handoffNarration',
    'handoffCaptions','handoffCTA','handoffMetadata','handoffQA',
    'handoffStatus','handoffEvidence','handoffForm'
  ].map(id => [id, { value: '', textContent: '', scrollIntoView() {} }]));
  elements.handoffStrategy.value = 'STR-A';
  const data = {
    strategy_items: [{
      id: 'STR-A', case_id: 'CASE-A', title: 'Case A strategy',
      promise: 'A grounded promise', problem: 'A problem',
      alternative: 'Existing alternative', source_ids: 'SRC-1, SRC-2',
      insight_ids: 'INS-A', kpi: 'Qualified leads',
      kpi_definition: 'Count per 30 days', baseline: 'not measured',
      target: '10', measurement_window: '30 days', stop_rule: 'Stop if harm',
      falsification: 'No lift', channel: 'newsletter'
    }],
    customer_insights: [
      { id: 'INS-A', case_id: 'CASE-A', insight_problem: 'Selected insight', insight_type: 'observed', insight_confidence: 'high', source_ids: 'SRC-2, SRC-3' },
      { id: 'INS-B', case_id: 'CASE-A', insight_problem: 'Unselected insight', insight_type: 'hypothesis', insight_confidence: 'low', source_ids: 'SRC-4' },
      { id: 'INS-X', case_id: 'CASE-X', insight_problem: 'Cross-case insight', insight_type: 'observed', insight_confidence: 'high', source_ids: 'SRC-X' }
    ]
  };
  const alerts = [];
  const prepare = runtime('prepareHandoffDraft', {
    data,
    $: id => elements[id],
    alert: message => alerts.push(message)
  });

  prepare();

  assert.equal(elements.handoffTitle.value, 'Case A strategy');
  assert.match(elements.handoffOutline.value, /Selected insight/);
  assert.match(elements.handoffOutline.value, /SRC-1, SRC-2, SRC-3/);
  assert.doesNotMatch(elements.handoffOutline.value, /Unselected insight|Cross-case insight|SRC-4|SRC-X/);
  assert.match(elements.handoffEvidence.textContent, /顧客記録 1件 \/ 出典ID 3件/);
  assert.equal(elements.handoffStatus.value, 'draft');
  assert.deepEqual(alerts, []);
});

test('handoff draft generation refuses to overwrite an existing edited handoff', () => {
  const elements = { handoffStrategy: { value: 'STR-A' }, handoffId: { value: 'HOF-EXISTING' } };
  const alerts = [];
  const prepare = runtime('prepareHandoffDraft', {
    data: { strategy_items: [{ id: 'STR-A', case_id: 'CASE-A' }], customer_insights: [] },
    $: id => elements[id],
    alert: message => alerts.push(message)
  });
  prepare();
  assert.match(alerts[0], /既存ブリーフの編集中/);
});
