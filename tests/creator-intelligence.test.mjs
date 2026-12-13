import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../app/creator-intelligence.html', import.meta.url), 'utf8');
const inlineScripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]).filter(source => source.trim());
const script = inlineScripts[0];
const engineScript = fs.readFileSync(new URL('../app/creator-analysis-engine.js', import.meta.url), 'utf8');
assert.ok(script, 'inline application script exists');

function boot() {
  const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map(m => m[1]);
  const elements = new Map(ids.map(id => [id, {
    id, value: '', innerHTML: '', textContent: '', dataset: {}, files: [],
    listeners: {}, selectedOptions: [], classList: { toggle() {} },
    addEventListener(name, fn) { this.listeners[name] = fn; },
    appendChild(child) { (this.children ||= []).push(child); return child; },
    replaceChildren(...children) { this.children = children; },
    reset() {},
    click() { this.clicked = true; },
    focus() {}, select() {}, scrollIntoView() {}
  }]));
  const store = new Map();
  const storage = { setItem(k, v) { store.set(k, String(v)); }, getItem(k) { return store.get(k) ?? null; }, removeItem(k) { store.delete(k); } };
  const document = {
    getElementById(id) { if (!elements.has(id)) elements.set(id, { id, value: '', innerHTML: '', textContent: '', listeners: {}, addEventListener(n, f) { this.listeners[n] = f; }, reset() {}, click() {} }); return elements.get(id); },
    querySelectorAll() { return []; },
    createElement() { return { listeners: {}, addEventListener(n, f) { this.listeners[n] = f; }, appendChild() {}, click() {}, set href(v) {}, set download(v) {}, set textContent(v) {}, set className(v) {} }; }
  };
  const alerts = [];
  const TestURL = class extends URL {};
  TestURL.createObjectURL = () => 'blob:test';
  TestURL.revokeObjectURL = () => {};
  const context = { document, localStorage: storage, alert: m => alerts.push(String(m)), confirm: () => true, URL: TestURL, Blob, setTimeout() {} };
  context.window = context; // Browser scripts access globals through window; mirror that in the Node VM.
  vm.runInNewContext(engineScript, context);
  for (const source of inlineScripts) vm.runInNewContext(source, context);
  return { elements, store, alerts, storage };
}

test('Creator Intelligence JavaScript parses and HTML IDs/references are consistent', () => {
  assert.doesNotThrow(() => new vm.Script(script));
  const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length, 'no duplicate IDs');
  const refs = [...script.matchAll(/\$\(['"]([^'"]+)['"]\)/g)].map(m => m[1]);
  for (const id of new Set(refs)) assert.ok(ids.includes(id), 'missing element: ' + id);
});

test('30M threshold requires creator-provided Analytics, not a third-party estimate', () => {
  const { elements, store } = boot();
  const set = (id, value) => { elements.get(id).value = String(value); };
  const form = elements.get('channelForm');
  const submit = form.listeners.submit;
  const add = (name, kind, views) => {
    set('channelName', name); set('channelUrl', 'https://www.youtube.com/@' + name);
    set('channelNiche', 'Mystery'); set('monthlyViews', views); set('metricPeriod', '2026-11');
    set('metricSource', 'Test source'); set('metricKind', kind); set('metricDate', '2026-12-09');
    submit({ preventDefault() {} });
  };
  add('Verified', 'owner_analytics', 30000000);
  add('Estimate', 'estimated', 50000000);
  assert.equal(String(elements.get('qualifiedCount').textContent), '1');
  const saved = JSON.parse(store.get('mystery-lab-creator-intelligence-v1'));
  assert.equal(Number(saved.channels.length), 2);
});

test('an editing recipe generates an original prompt from abstracted observations', () => {
  const { elements } = boot();
  const set = (id, value) => { elements.get(id).value = String(value); };
  set('channelName', 'Sample Channel'); set('channelUrl', 'https://www.youtube.com/@sample');
  set('channelNiche', 'Mystery'); set('monthlyViews', 30000000); set('metricPeriod', '2026-11');
  set('metricSource', 'Owner analytics'); set('metricKind', 'owner_analytics'); set('metricDate', '2026-12-09');
  elements.get('channelForm').listeners.submit({ preventDefault() {} });
  // Use the saved browser workspace to obtain the generated channel ID.
  const raw = [...(elements.get('channelList').innerHTML.matchAll(/data-edit-channel="([^"]+)"/g))][0]?.[1];
  assert.ok(raw);
  set('recipeChannel', raw); set('referenceVideo', 'https://www.youtube.com/watch?v=abc');
  set('referenceTitle', 'Sample reference video'); set('referenceViews', '1000000'); set('videoLength', '45 seconds');
  set('referenceDate', '2026-12-09'); set('hook', 'Open a specific unresolved question');
  set('storyStructure', 'Question → evidence → reveal'); set('editingPace', 'Visual change every 2–4 seconds');
  set('whatToLearn', 'Use progressive disclosure'); set('originality', 'Write new dialogue and use licensed visuals');
  elements.get('recipeForm').listeners.submit({ preventDefault() {} });
  const recipeId = [...elements.get('recipeList').innerHTML.matchAll(/data-edit-recipe="([^"]+)"/g))][0]?.[1];
  assert.ok(recipeId);
  set('promptRecipe', recipeId); set('promptTopic', 'An original mystery about a vanished lighthouse');
  set('promptAudience', 'Mystery fans'); set('promptPlatform', 'YouTube Shorts・縦型9:16・45〜60秒');
  elements.get('buildPrompt').listeners.click();
  const prompt = elements.get('promptOutput').value;
  assert.match(prompt, /An original mystery about a vanished lighthouse/);
  assert.match(prompt, /Use progressive disclosure/);
  assert.match(prompt, /台本.*コピーしない/s);
});

test('JSON restore rejects a non-HTTPS channel URL without replacing saved data', async () => {
  const { elements, store, alerts } = boot();
  const before = store.get('mystery-lab-creator-intelligence-v1');
  const fileInput = elements.get('fileInput');
  const invalid = { schema_version: 1, channels: [{ id: 'c1', name: 'Bad', url: 'javascript:alert(1)', monthlyViews: 1 }], recipes: [] };
  fileInput.files = [{ size: 100, async text() { return JSON.stringify(invalid); } }];
  await fileInput.listeners.change({ target: fileInput });
  assert.equal(store.get('mystery-lab-creator-intelligence-v1'), before);
  assert.match(alerts.at(-1), /HTTPS URL/);
});


test('JSON restore rolls back the previous backup when storage readback fails', async () => {
  const { elements, store, alerts, storage } = boot();
  const key = 'mystery-lab-creator-intelligence-v1';
  const previous = JSON.stringify({ schema_version: 1, channels: [], recipes: [] });
  storage.setItem(key, previous);
  const realGet = storage.getItem.bind(storage);
  const realSet = storage.setItem.bind(storage);
  let attemptedReplacement = false;
  storage.setItem = (k, v) => { realSet(k, v); if (String(v) !== previous) attemptedReplacement = true; };
  storage.getItem = k => attemptedReplacement && k === key ? previous : realGet(k);
  const imported = { schema_version: 1, channels: [{ id: 'c1', name: 'Candidate', url: 'https://www.youtube.com/@candidate', niche: 'Mystery', language: '日本語', monthlyViews: 1200, metricPeriod: '2026-11', metricSource: 'Public report', metricUrl: '', metricKind: 'estimated', metricKindLabel: '第三者推定', metricDate: '2026-12-11', format: 'Shorts中心', notes: '' }], recipes: [] };
  const fileInput = elements.get('fileInput');
  fileInput.files = [{ size: 100, async text() { return JSON.stringify(imported); } }];
  await fileInput.listeners.change({ target: fileInput });
  assert.equal(store.get(key), previous);
  assert.match(alerts.at(-1), /元の保存データは維持されています/);
});
