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
  const start = script.indexOf('{', index);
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
    if (c === '}' && --depth === 0) return script.slice(index, i + 1);
  }
  throw new Error('Unclosed function: ' + name);
}

function makeStorage() {
  const values = new Map();
  return {
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key)
  };
}

function makeRuntime(storage, initialData) {
  const context = vm.createContext({
    localStorage: storage,
    data: initialData,
    storageMode: 'memory',
    normalizeCollections: vm.runInNewContext('(' + extractFunction('normalizeCollections') + ')'),
    valid: vm.runInNewContext('(' + extractFunction('valid') + ')')
  });
  for (const name of ['fallbackSave', 'loadFallback']) {
    vm.runInContext(extractFunction(name), context);
  }
  return context;
}

test('handoff records survive fallback save and a fresh-runtime reload', () => {
  const storage = makeStorage();
  const original = {
    schema_version: 1, cases: [], sources: [], claims: [],
    strategy_items: [{ id: 'STR-A', case_id: 'CASE-A' }],
    handoffs: [{ id: 'HOF-A', case_id: 'CASE-A', strategy_id: 'STR-A', title: 'Original brief', status: 'draft' }]
  };
  const writer = makeRuntime(storage, original);
  const saved = vm.runInContext('fallbackSave(JSON.stringify(data))', writer);
  assert.equal(saved, true);

  const reader = makeRuntime(storage, {
    schema_version: 1, cases: [], sources: [], claims: [],
    strategy_items: [], handoffs: []
  });
  vm.runInContext('loadFallback()', reader);
  const restored = JSON.parse(vm.runInContext('JSON.stringify(data)', reader));
  assert.equal(restored.handoffs.length, 1);
  assert.equal(restored.handoffs[0].id, 'HOF-A');
  assert.equal(restored.handoffs[0].title, 'Original brief');
  assert.equal(restored.handoffs[0].strategy_id, 'STR-A');
});

test('edited handoff survives a second save and reload without losing provenance keys', () => {
  const storage = makeStorage();
  const initial = {
    schema_version: 1, cases: [], sources: [], claims: [],
    strategy_items: [{ id: 'STR-A', case_id: 'CASE-A', source_ids: 'SRC-1' }],
    handoffs: [{ id: 'HOF-A', case_id: 'CASE-A', strategy_id: 'STR-A', title: 'Original brief', status: 'draft' }]
  };
  const first = makeRuntime(storage, initial);
  assert.equal(vm.runInContext('fallbackSave(JSON.stringify(data))', first), true);

  const editor = makeRuntime(storage, { schema_version: 1, cases: [], sources: [], claims: [], strategy_items: [], handoffs: [] });
  vm.runInContext('loadFallback()', editor);
  const savedAgain = vm.runInContext("data.handoffs[0].title = 'Edited brief'; data.handoffs[0].status = 'ready'; data.handoffs[0].source_ids = 'SRC-1,SRC-2'; fallbackSave(JSON.stringify(data))", editor);
  assert.equal(savedAgain, true, 'edited handoff must be successfully persisted before reload');

  const finalRuntime = makeRuntime(storage, { schema_version: 1, cases: [], sources: [], claims: [], strategy_items: [], handoffs: [] });
  vm.runInContext('loadFallback()', finalRuntime);
  const restored = JSON.parse(vm.runInContext('JSON.stringify(data)', finalRuntime));
  assert.equal(restored.handoffs[0].title, 'Edited brief');
  assert.equal(restored.handoffs[0].status, 'ready');
  assert.equal(restored.handoffs[0].source_ids, 'SRC-1,SRC-2');
  assert.equal(restored.strategy_items[0].source_ids, 'SRC-1');
});
