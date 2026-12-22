import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const store = require('../app/creator-research-handoffs.js');

function handoff(id = 'HANDOFF-1', title = 'Test handoff') {
  return {
    schema_version: 1,
    type: 'mystery-lab-research-handoff',
    exported_at: '2026-12-22T00:00:00.000Z',
    handoff: { id, title, status: 'draft', format: 'short', hook: 'hook', outline: 'outline', scenes: '', assets: '', narration: '', captions: '', cta: '', metadata: '', qa: '' },
    strategy: { id: 'STR-1', title: 'Strategy', status: 'draft', segment: 'test', problem: 'problem', alternative: '', promise: '', differentiator: '', channel: '', kpi: '', kpi_definition: '', baseline: '', target: '', measurement_window: '', stop_rule: '', falsification: '', experiment_question: '', experiment_variable: '', experiment_comparison: '', experiment_sample: '' },
    research: { case: { id: 'CASE-1', title: 'Case' }, sources: [{ id: 'SRC-1' }], customer_insights: [{ id: 'INS-1' }], market_observations: [], kpi_results: [], learning_records: [] },
    provenance: { application: 'Mystery Lab AI Research Intelligence', case_id: 'CASE-1', handoff_id: id, source_ids: ['SRC-1'], insight_ids: ['INS-1'] }
  };
}

test('accepts the Research handoff schema and preserves the complete payload', () => {
  const input = handoff();
  assert.equal(store.validatePayload(input), true);
  const rows = store.validateCollection([input]);
  assert.deepEqual(rows, [input]);
  assert.equal(rows[0].provenance.source_ids[0], 'SRC-1');
  assert.equal(rows[0].research.customer_insights[0].id, 'INS-1');
});

test('rejects malformed payloads, mismatched provenance, duplicate IDs and oversized records', () => {
  assert.equal(store.validatePayload({ ...handoff(), type: 'other' }), false);
  const mismatch = handoff();
  mismatch.provenance.handoff_id = 'OTHER';
  assert.equal(store.validatePayload(mismatch), false);
  assert.equal(store.validateCollection([handoff(), handoff()]), null);
  const tooLarge = handoff();
  tooLarge.handoff.outline = 'x'.repeat(store.MAX_BYTES + 10);
  assert.equal(store.validatePayload(tooLarge), false);
});

test('merge is additive, idempotent, and rejects conflicting duplicate IDs', () => {
  const first = handoff();
  const added = handoff('HANDOFF-2', 'Second');
  const merged = store.merge([first], [added]);
  assert.equal(merged.ok, true);
  assert.equal(merged.added, 1);
  assert.equal(merged.rows.length, 2);
  assert.equal(store.merge(merged.rows, [added]).added, 0);
  const conflict = handoff('HANDOFF-1', 'Changed title');
  assert.deepEqual(store.merge([first], [conflict]), { ok: false, error: 'id_conflict', id: 'HANDOFF-1' });
});

test('storage write verifies readback and preserves prior data on failure', () => {
  const values = new Map();
  const storage = {
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key)
  };
  const key = 'research-handoffs';
  store.write(storage, key, [handoff()]);
  assert.equal(store.read(storage, key).length, 1);
  const before = storage.getItem(key);
  const broken = {
    getItem: storage.getItem,
    setItem: (key, value) => {
      if (String(value) !== before) throw new Error('quota');
      values.set(key, String(value));
    },
    removeItem: storage.removeItem
  };
  assert.throws(() => store.write(broken, key, [handoff('HANDOFF-2')]), /quota/);
  assert.equal(storage.getItem(key), before);
});

test('CSV includes a complete JSON payload and neutralizes spreadsheet formulas', () => {
  const row = handoff('=2+2', 'CSV test');
  row.handoff.id = '=2+2';
  row.provenance.handoff_id = '=2+2';
  const out = store.csv([row]);
  assert.match(out, /"'=2\+2"/);
  assert.match(out, /payload_json/);
  assert.match(out, /research-handoff/);
});

test('Creator UI isolates Research intake and includes handoffs in schema-v3 full backups', () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const html = fs.readFileSync(path.join(here, '../app/creator-intelligence.html'), 'utf8');
  assert.match(html, /creator-research-handoffs\.js/);
  assert.match(html, /id="importResearchHandoff"/);
  assert.match(html, /api\.merge\(rows,incoming\)/);
  assert.match(html, /schema_version:3,channels:data\.channels,recipes:data\.recipes,reports,research_handoffs/);
  assert.match(html, /x\.schema_version===2\|\|x\.schema_version===3/);
  assert.match(html, /validateCollection\(x\.research_handoffs\)/);
  assert.match(html, /creator-research-handoffs-updated/);
});

test('Research handoff intake accepts both one handoff and the exported collection backup', () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const html = fs.readFileSync(path.join(here, '../app/creator-intelligence.html'), 'utf8');
  assert.match(html, /if\(api\.validatePayload\(payload\)\)incoming=\[payload\]/);
  assert.match(html, /mystery-lab-creator-research-handoff-collection/);
  assert.match(html, /api\.validateCollection\(payload\.research_handoffs\)/);
  assert.match(html, /Research連携CSV/);
});
