import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../app/creator-intelligence.html', import.meta.url), 'utf8');
const script = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]).find(source => source.trim());
const downloadScript = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]).find(source => source.includes('function download('));
assert.ok(script, 'inline application script exists');

function boot(history = { raw: () => null, validate: () => true, replace() {}, restore() {} }, search = '') {
  const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map(m => m[1]);
  const elements = new Map(ids.map(id => [id, {
    id, value: '', innerHTML: '', textContent: '', dataset: {}, files: [],
    listeners: {}, selectedOptions: [], classList: { toggle() {} },
    addEventListener(name, fn) { this.listeners[name] = fn; },
    reset() {},
    click() { this.clicked = true; },
    focus() {}, select() {}
  }]));
  const store = new Map();
  const storage = { setItem(k, v) { store.set(k, String(v)); }, getItem(k) { return store.get(k) ?? null; }, removeItem(k) { store.delete(k); } };
  const document = {
    getElementById(id) { if (!elements.has(id)) elements.set(id, { id, value: '', innerHTML: '', textContent: '', listeners: {}, addEventListener(n, f) { this.listeners[n] = f; }, reset() {}, click() {} }); return elements.get(id); },
    querySelectorAll() { return []; },
    addEventListener() {},
    createElement() { return { click() {}, set href(v) {}, set download(v) {} }; }
  };
  const alerts = [], downloads = [], blobs = [];
  const TestURL = class extends URL {};
  TestURL.createObjectURL = blob => { blobs.push(blob); return 'blob:test'; };
  TestURL.revokeObjectURL = () => {};
  document.createElement = () => {
    const anchor = { clicked: false, click() { this.clicked = true; }, set href(value) { this.url = value; }, set download(value) { this.filename = value; } };
    downloads.push(anchor);
    return anchor;
  };
  vm.runInNewContext(script, { document, localStorage: storage, alert: m => alerts.push(String(m)), confirm: () => true, URL: TestURL, Blob, CustomEvent: class { constructor(type) { this.type = type; } }, window: { scrollTo() {}, location: { search }, CreatorAnalysisHistory: history, addEventListener() {}, dispatchEvent() {}, CreatorResearchHandoffs: { read: () => [], validateCollection: rows => Array.isArray(rows) ? rows : null, write: () => true, merge: (a,b) => ({ok:true,rows:[...a,...b],added:b.length}), csv: () => '\\ufeff' } }, setTimeout() {} });
  return { elements, store, alerts, storage, downloads, blobs };
}

test('Creator Intelligence JavaScript parses and HTML IDs/references are consistent', () => {
  assert.doesNotThrow(() => new vm.Script(script));
  const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length, 'no duplicate IDs');
  const refs = [...script.matchAll(/\$\(['"]([^'"]+)['"]\)/g)].map(m => m[1]);
  for (const id of new Set(refs)) assert.ok(ids.includes(id), 'missing element: ' + id);
});

test('Creator sample mode isolates analysis history and reads its matching channel namespace', () => {
  const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]);
  const historyScript = scripts.at(-1) || '';
  assert.match(historyScript, /mystery-lab-creator-analysis-reports-v1'\s*\+\s*\(window\.location\?\.search\?\.includes\('creator-sample=1'\)\?'-sample':''\)/);
  assert.match(historyScript, /mystery-lab-creator-intelligence-v1'\s*\+\s*\(window\.location\?\.search\?\.includes\('creator-sample=1'\)\?'-sample':''\)/);
  assert.ok(!historyScript.includes("localStorage.getItem('mystery-lab-creator-intelligence-v1')||'null'"));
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
  set('visuals', 'Use original diagrams and licensed archival-style imagery');
  set('captions', 'Highlight key phrases with readable Japanese captions');
  set('audio', 'Use original narration and licensed ambient sound');
  set('transitions', 'Use restrained cuts and occasional visual reveals');
  set('retention', 'Open a question and resolve it progressively');
  set('ending', 'Answer the opening question and close with a concise takeaway');
  set('whatToLearn', 'Use progressive disclosure'); set('originality', 'Write new dialogue and use licensed visuals');
  elements.get('recipeForm').listeners.submit({ preventDefault() {} });
  const recipeId = [...elements.get('recipeList').innerHTML.matchAll(/data-edit-recipe="([^"]+)"/g)][0]?.[1];
  assert.ok(recipeId);
  set('promptRecipe', recipeId); set('promptTopic', 'An original mystery about a vanished lighthouse');
  set('promptAudience', 'Mystery fans'); set('promptPlatform', 'YouTube Shorts・縦型9:16・45〜60秒');
  elements.get('buildPrompt').listeners.click();
  const prompt = elements.get('promptOutput').value;
  assert.match(prompt, /An original mystery about a vanished lighthouse/);
  assert.match(prompt, /Use progressive disclosure/);
  assert.match(prompt, /台本.*コピーしない/s);
});

test('empty recipe submission bypasses native browser validation and shows the app validation message', () => {
  const { elements, alerts, store } = boot(undefined, '?creator-sample=1');
  const formMarkup = html.match(/<form id="recipeForm"[^>]*>/)?.[0] || '';
  assert.match(formMarkup, /\bnovalidate\b/, 'custom validation must run instead of silent native required-field blocking');
  elements.get('recipeForm').listeners.submit({ preventDefault() {} });
  assert.equal(alerts.length, 1, 'an explanatory validation message is shown');
  assert.match(alerts[0], /保存できません/);
  assert.match(alerts[0], /対象チャンネル/);
  assert.equal(store.get('mystery-lab-creator-intelligence-v1-sample'), undefined, 'empty submission does not write data');
});

test('incomplete editing recipe blocks prompt generation and leaves output empty', async () => {
  const channel = { id: 'sample-channel', name: 'Sample mystery channel', url: 'https://www.youtube.com/@sample', niche: 'Mystery', language: '日本語', monthlyViews: 0, metricPeriod: 'unknown', metricSource: 'fixture', metricUrl: '', metricKind: 'unknown', metricKindLabel: '未取得', metricDate: '2026-12-16', format: 'Long-form', notes: '' };
  const recipe = { id: 'incomplete-recipe', channelId: channel.id, videoUrl: 'https://www.youtube.com/watch?v=sample', title: 'Sample reference', views: 'unknown', date: '2026-12-16', length: '', hook: 'Question', storyStructure: 'Evidence then reveal', editingPace: 'Measured', visuals: 'Unobserved', captions: 'Unobserved', audio: 'Unobserved', transitions: 'Unobserved', retention: 'Progressive disclosure', ending: 'Unobserved', whatToLearn: 'Structure', originality: 'Create original work' };
  const fixture = { schema_version: 2, channels: [channel], recipes: [recipe], reports: [] };
  const { elements, alerts, store } = boot(undefined, '?creator-sample=1');
  const fileInput = elements.get('fileInput');
  fileInput.files = [{ size: 1000, async text() { return JSON.stringify(fixture); } }];
  await fileInput.listeners.change({ target: fileInput });
  assert.equal(alerts.length, 1);
  assert.match(alerts[0], /完全バックアップを復元しました/);
  elements.get('promptRecipe').value = recipe.id;
  elements.get('promptTopic').value = 'An original mystery story';
  elements.get('promptOutput').value = '';
  const result = elements.get('buildPrompt').listeners.click();
  assert.notEqual(result, true, 'incomplete recipe does not generate a prompt');
  assert.equal(elements.get('promptOutput').value, '', 'prompt output remains empty');
  assert.match(alerts.at(-1), /未完成です/);
  assert.match(alerts.at(-1), /length/);
  assert.equal(store.get('mystery-lab-creator-intelligence-v1'), undefined, 'normal Creator data namespace remains untouched');
});


test('unobserved and unknown placeholders do not satisfy editing-recipe quality gates', async () => {
  const channel = { id: 'sample-channel', name: 'Sample mystery channel', url: 'https://www.youtube.com/@sample', niche: 'Mystery', language: '日本語', monthlyViews: 0, metricPeriod: 'unknown', metricSource: 'fixture', metricUrl: '', metricKind: 'unknown', metricKindLabel: '未取得', metricDate: '2026-12-16', format: 'Long-form', notes: '' };
  const recipe = { id: 'placeholder-recipe', channelId: channel.id, videoUrl: 'https://www.youtube.com/watch?v=sample', title: 'Sample reference', views: '未取得', date: '2026-12-16', length: '未確認', hook: 'Question', storyStructure: 'Evidence then reveal', editingPace: 'Measured', visuals: '映像は未観察。', captions: '未観察', audio: '未観察', transitions: '章区切りは確認。映像転換は未観察。', retention: 'Progressive disclosure', ending: '最終章は確認。CTAは未確認。', whatToLearn: 'Structure', originality: 'Create original work' };
  const fixture = { schema_version: 2, channels: [channel], recipes: [recipe], reports: [] };
  const { elements, alerts } = boot(undefined, '?creator-sample=1');
  const fileInput = elements.get('fileInput');
  fileInput.files = [{ size: 1000, async text() { return JSON.stringify(fixture); } }];
  await fileInput.listeners.change({ target: fileInput });
  elements.get('promptRecipe').value = recipe.id;
  elements.get('promptTopic').value = 'An original mystery story';
  elements.get('buildPrompt').listeners.click();
  assert.equal(elements.get('promptOutput').value, '');
  assert.match(alerts.at(-1), /未完成です/);
  for (const field of ['views', 'length', 'visuals', 'captions', 'audio', 'transitions', 'ending']) assert.match(alerts.at(-1), new RegExp(field));
});

test('analysis report quality requires a registered channel identity', () => {
  const start = script.indexOf('function reportQuality(');
  const end = script.indexOf('\nfunction render()', start);
  assert.ok(start >= 0 && end > start, 'report quality gate exists');
  const reportQuality = vm.runInNewContext('(' + script.slice(start, end).trim().replace(/^function reportQuality/, 'function reportQuality') + ')', {
    data: { channels: [{ id: 'known', name: 'Registered Channel' }] },
    validHttpsUrl: value => /^https:\/\//.test(String(value || ''))
  });
  const base = { video_url: 'https://www.youtube.com/watch?v=sample', title: 'Evidence review', evidence: { transcript_lines: 10 }, metrics: { confidence: '十分' } };
  const blank = reportQuality({ ...base, channel: '' });
  assert.equal(blank.hasChannel, false);
  assert.equal(blank.complete, false, 'blank channel cannot pass quality gate');
  const mismatch = reportQuality({ ...base, channel: 'Unregistered Channel' });
  assert.equal(mismatch.hasChannel, false);
  assert.equal(mismatch.mismatch, true, 'unknown channel name is flagged as mismatch');
  assert.equal(mismatch.complete, false);
});
 
test('analysis report quality treats the optional video URL as reference metadata', () => {
  const start = script.indexOf('function reportQuality(');
  const end = script.indexOf('\nfunction render()', start);
  const reportQuality = vm.runInNewContext('(' + script.slice(start, end).trim() + ')', {
    data: { channels: [{ id: 'known', name: 'Registered Channel' }] },
    validHttpsUrl: value => /^https:\/\//.test(String(value || ''))
  });
  const report = {
    channel: 'Registered Channel',
    title: 'Transcript analysis without link',
    video_url: '',
    evidence: { transcript_lines: 124 },
    metrics: { confidence: '十分' }
  };
  const result = reportQuality(report);
  assert.equal(result.complete, true, 'a sufficient transcript analysis does not require an optional URL');
  assert.equal(result.hasVideo, false, 'missing URL remains visible as reference metadata');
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
  storage.getItem = k => attemptedReplacement ? previous : realGet(k);
  const imported = { schema_version: 1, channels: [{ id: 'c1', name: 'Candidate', url: 'https://www.youtube.com/@candidate', niche: 'Mystery', language: '日本語', monthlyViews: 1200, metricPeriod: '2026-11', metricSource: 'Public report', metricUrl: '', metricKind: 'estimated', metricKindLabel: '第三者推定', metricDate: '2026-12-11', format: 'Shorts中心', notes: '' }], recipes: [] };
  const fileInput = elements.get('fileInput');
  fileInput.files = [{ size: 100, async text() { return JSON.stringify(imported); } }];
  await fileInput.listeners.change({ target: fileInput });
  assert.equal(store.get(key), previous);
  assert.match(alerts.at(-1), /元の保存データは維持されています/);
});


test('composite JSON restore validates and restores the library and analysis history together', async () => {
  let reportsRaw = JSON.stringify({ schema_version: 1, reports: [{ id: 'previous' }] });
  const history = {
    raw: () => reportsRaw,
    validate: rows => Array.isArray(rows) && rows.every(row => row && typeof row.id === 'string'),
    replace: rows => { reportsRaw = JSON.stringify({ schema_version: 1, reports: rows }); },
    restore: raw => { reportsRaw = raw; }
  };
  const { elements, store, alerts } = boot(history);
  const incoming = { schema_version: 2, channels: [], recipes: [], reports: [{ id: 'restored' }] };
  const fileInput = elements.get('fileInput');
  fileInput.files = [{ size: 100, async text() { return JSON.stringify(incoming); } }];
  await fileInput.listeners.change({ target: fileInput });
  assert.deepEqual(JSON.parse(store.get('mystery-lab-creator-intelligence-v1')), { schema_version: 1, channels: [], recipes: [] });
  assert.deepEqual(JSON.parse(reportsRaw).reports, [{ id: 'restored' }]);
  assert.match(alerts.at(-1), /完全バックアップを復元しました/);
});

test('composite JSON restore rejects invalid analysis history before changing either store', async () => {
  const previousLibrary = JSON.stringify({ schema_version: 1, channels: [], recipes: [] });
  const previousReports = JSON.stringify({ schema_version: 1, reports: [{ id: 'keep' }] });
  let reportsRaw = previousReports;
  const history = {
    raw: () => reportsRaw,
    validate: () => false,
    replace: rows => { reportsRaw = JSON.stringify({ schema_version: 1, reports: rows }); },
    restore: raw => { reportsRaw = raw; }
  };
  const { elements, store, alerts, storage } = boot(history);
  storage.setItem('mystery-lab-creator-intelligence-v1', previousLibrary);
  const incoming = { schema_version: 2, channels: [], recipes: [], reports: [{ id: 'invalid' }] };
  const fileInput = elements.get('fileInput');
  fileInput.files = [{ size: 100, async text() { return JSON.stringify(incoming); } }];
  await fileInput.listeners.change({ target: fileInput });
  assert.equal(store.get('mystery-lab-creator-intelligence-v1'), previousLibrary);
  assert.equal(reportsRaw, previousReports);
  assert.match(alerts.at(-1), /分析レポートの形式/);
});

test('composite JSON restore rolls back both stores when analysis-history replacement fails', async () => {
  const previousLibrary = JSON.stringify({ schema_version: 1, channels: [], recipes: [] });
  const previousReports = JSON.stringify({ schema_version: 1, reports: [{ id: 'keep' }] });
  let reportsRaw = previousReports;
  const history = {
    raw: () => reportsRaw,
    validate: rows => Array.isArray(rows),
    replace: rows => { reportsRaw = JSON.stringify({ schema_version: 1, reports: rows }); throw Error('simulated partial history write'); },
    restore: raw => { reportsRaw = raw; }
  };
  const { elements, store, alerts, storage } = boot(history);
  storage.setItem('mystery-lab-creator-intelligence-v1', previousLibrary);
  const incoming = { schema_version: 2, channels: [], recipes: [], reports: [{ id: 'candidate' }] };
  const fileInput = elements.get('fileInput');
  fileInput.files = [{ size: 100, async text() { return JSON.stringify(incoming); } }];
  await fileInput.listeners.change({ target: fileInput });
  assert.equal(store.get('mystery-lab-creator-intelligence-v1'), previousLibrary);
  assert.equal(reportsRaw, previousReports);
  assert.match(alerts.at(-1), /元の保存データは維持されています/);
});


test('Creator channel cards escape untrusted names and niche text before HTML insertion', () => {
  const { elements } = boot();
  const set = (id, value) => { elements.get(id).value = String(value); };
  const payload = '<img src=x onerror=alert(1)>';
  set('channelName', payload);
  set('channelUrl', 'https://www.youtube.com/@safe');
  set('channelNiche', '<svg onload=alert(2)>');
  set('monthlyViews', 1200);
  set('metricPeriod', '2026-11');
  set('metricSource', 'Fixture');
  set('metricKind', 'estimated');
  set('metricDate', '2026-12-16');
  elements.get('channelForm').listeners.submit({ preventDefault() {} });
  const rendered = elements.get('channelList').innerHTML;
  assert.doesNotMatch(rendered, /<img src=x onerror=alert\(1\)>/);
  assert.doesNotMatch(rendered, /<svg onload=alert\(2\)>/);
  assert.match(rendered, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.match(rendered, /&lt;svg onload=alert\(2\)&gt;/);
});

test('Creator CSV export prefixes spreadsheet formulas and preserves UTF-8 BOM and quoting', () => {
  const start = script.indexOf('function buildChannelCsv(');
  const end = script.indexOf('\nfunction download(', start);
  assert.ok(start >= 0 && end > start, 'CSV builder exists');
  const buildChannelCsv = vm.runInNewContext('(' + script.slice(start, end).trim() + ')');
  const output = buildChannelCsv([{
    name: '=1+1',
    url: 'https://example.test/channel',
    niche: '@SUM(A1:A2)',
    monthlyViews: 1200,
    metricPeriod: '-2',
    metricSource: '+CMD',
    metricUrl: 'https://example.test/source',
    metricKind: 'estimated',
    metricDate: '2026-12-16',
    format: 'Shorts, long-form'
  }]);
  assert.ok(output.startsWith('\uFEFF'));
  assert.match(output, /"'=1\+1"/);
  assert.match(output, /"'@SUM\(A1:A2\)"/);
  assert.match(output, /"'-2"/);
  assert.match(output, /"'\+CMD"/);
  assert.match(output, /"Shorts, long-form"/);
});

test('Creator CSV download retains its Blob URL long enough for mobile Safari', () => {
  const start = downloadScript.indexOf('function download(');
  const end = downloadScript.indexOf("\n$('downloadPrompt')", start);
  assert.ok(start >= 0 && end > start, 'download helper exists');
  let clicked = false, revoked = null, delay = 0;
  const anchor = { set href(value) { this.url = value; }, set download(value) { this.filename = value; }, click() { clicked = true; } };
  const URLStub = { createObjectURL() { return 'blob:creator-export'; }, revokeObjectURL(value) { revoked = value; } };
  const safeStart = downloadScript.indexOf('function safeDownloadFilename(');
  const safeEnd = downloadScript.indexOf('\nfunction buildChannelCsv(', safeStart);
  assert.ok(safeStart >= 0 && safeEnd > safeStart, 'safe filename helper exists');
  const safeDownloadFilename = vm.runInNewContext('(' + script.slice(safeStart, safeEnd).trim() + ')');
  const context = {
    document: { createElement() { return anchor; } },
    URL: URLStub,
    Blob,
    safeDownloadFilename,
    setTimeout(fn, ms) { delay = ms; fn(); }
  };
  vm.runInNewContext(script.slice(start, end), context);
  vm.runInNewContext("download('creator-channels.csv', 'csv-data', 'text/csv;charset=utf-8')", context);
  assert.equal(clicked, true);
  assert.equal(anchor.filename, 'creator-channels.csv');
  assert.equal(delay, 60000);
  assert.equal(revoked, 'blob:creator-export');
});


test('JSON restore stops safely when the pre-import storage snapshot cannot be read', async () => {
  const { elements, store, alerts, storage } = boot();
  let writes = 0;
  storage.getItem = () => { throw Error('storage unavailable'); };
  storage.setItem = () => { writes++; };
  const fileInput = elements.get('fileInput');
  fileInput.files = [{ size: 100, async text() { return JSON.stringify({ schema_version: 1, channels: [], recipes: [] }); } }];
  await fileInput.listeners.change({ target: fileInput });
  assert.equal(writes, 0, 'no storage writes before a readable snapshot exists');
  assert.equal(store.size, 0);
  assert.match(alerts.at(-1), /復元前の保存データ確認に失敗/);
  assert.equal(fileInput.value, '');
});


test('Creator complete JSON backup exports channels, recipes, and analysis history together', async () => {
  const reports = [{ id: 'report-1', title: 'Analysis snapshot' }];
  const history = {
    raw: () => JSON.stringify({ schema_version: 1, reports }),
    validate: () => true,
    replace() {},
    restore() {},
    exportReports: () => reports
  };
  const { elements, alerts, downloads, blobs } = boot(history);
  elements.get('exportJson').listeners.click();
  assert.equal(alerts.length, 0);
  assert.equal(downloads.length, 1);
  assert.equal(downloads[0].clicked, true);
  assert.equal(downloads[0].filename, 'creator-intelligence-backup.json');
  assert.equal(blobs.length, 1);
  const backup = JSON.parse(await blobs[0].text());
  assert.equal(backup.schema_version, 3);
  assert.deepEqual(Array.from(backup.research_handoffs), []);
  assert.ok(Array.isArray(backup.channels));
  assert.ok(Array.isArray(backup.recipes));
  assert.deepEqual(Array.from(backup.reports, row => row.id), ['report-1']);
});

test('unknown monthly-view metrics render as unavailable, not as zero views', () => {
  const { elements } = boot();
  const set = (id, value) => { elements.get(id).value = String(value); };
  set('channelName', 'Unknown metric sample');
  set('channelUrl', 'https://www.youtube.com/@unknown-sample');
  set('channelNiche', 'Mystery');
  set('monthlyViews', '0');
  set('metricPeriod', '月間再生数は未取得');
  set('metricSource', 'Public channel page; monthly metric unavailable');
  set('metricKind', 'unknown');
  set('metricDate', '2026-12-16');
  set('channelNotes', '0 is a schema sentinel for unavailable data, not a measured value.');
  elements.get('channelForm').listeners.submit({ preventDefault() {} });
  const rendered = elements.get('channelList').innerHTML;
  assert.match(rendered, /<b>月間再生数未確認/);
  assert.doesNotMatch(rendered, /<b>0 再生/);
  assert.doesNotMatch(rendered, /月間3,000万未満/);
});

test('sourced real-world sample backup imports and exports without losing channel-recipe links', async () => {
  const fixture = JSON.parse(fs.readFileSync(new URL('./fixtures/creator-real-data-sample-backup.json', import.meta.url), 'utf8'));
  let reportsRaw = JSON.stringify({ schema_version: 1, reports: [] });
  const history = {
    raw: () => reportsRaw,
    validate: rows => Array.isArray(rows),
    replace: rows => { reportsRaw = JSON.stringify({ schema_version: 1, reports: rows }); },
    restore: raw => { reportsRaw = raw; },
    exportReports: () => JSON.parse(reportsRaw).reports
  };
  const { elements, store, alerts, downloads, blobs } = boot(history, '?creator-sample=1');
  const fileInput = elements.get('fileInput');
  fileInput.files = [{ size: 100000, async text() { return JSON.stringify(fixture); } }];
  await fileInput.listeners.change({ target: fileInput });
  assert.equal(alerts.length, 1);
  assert.match(alerts[0], /完全バックアップを復元しました/);
  assert.equal(store.get('mystery-lab-creator-intelligence-v1'), undefined, 'normal Creator data namespace remains untouched');
  const library = JSON.parse(store.get('mystery-lab-creator-intelligence-v1-sample'));
  assert.equal(library.channels.length, 2);
  assert.equal(library.recipes.length, 1);
  assert.equal(library.recipes[0].channelId, library.channels[0].id);
  assert.equal(library.channels.every(row => row.metricKind === 'unknown'), true);
  assert.deepEqual(JSON.parse(reportsRaw).reports, []);
  elements.get('exportJson').listeners.click();
  assert.equal(downloads[0].filename, 'creator-intelligence-backup.json');
  const roundTrip = JSON.parse(await blobs[0].text());
  assert.equal(roundTrip.schema_version, 3);
  assert.deepEqual(Array.from(roundTrip.research_handoffs), []);
  assert.equal(roundTrip.channels.length, 2);
  assert.equal(roundTrip.recipes.length, 1);
  assert.equal(roundTrip.recipes[0].channelId, roundTrip.channels[0].id);
  assert.deepEqual(Array.from(roundTrip.reports), []);
});



test('Creator transcript parser joins OCR timestamp-only rows and removes sync/music overlay noise', () => {
  const engine = fs.readFileSync(new URL('../app/creator-analysis-engine.js', import.meta.url), 'utf8');
  const context = { window: {} };
  vm.runInNewContext(engine, context);
  const rows = context.window.CreatorAnalysisEngine.parseTranscript([
    '0:01',
    'もしあなたが嘘をついていると',
    '疑われ、数十万人の前で真実を証明しなければならないと［音楽］したら',
    '動画に同期',
    '0:10 19日韓国ソウル特別市午前8時20分頃',
    'YouTube上では配信機材が取り囲む様子が映され［音楽］ていました。',
    '0:18',
    '会場ではジヌという32歳の男性が',
    '動画に同期'
  ].join('\n'));
  assert.equal(rows.length, 3);
  assert.deepEqual(Array.from(rows, row => row.time), [1, 10, 18]);
  assert.match(rows[0].text, /真実を証明/);
  assert.doesNotMatch(rows[0].text, /音楽|動画に同期/);
  assert.match(rows[1].text, /午前8時20分頃.*配信機材/);
  assert.match(rows[2].text, /32歳の男性/);
  assert.equal(rows[0].line, 1);
});


test('incomplete editing recipe is rejected at save time and not persisted', () => {
  const { elements, store, alerts } = boot();
  const set = (id, value) => { elements.get(id).value = String(value); };
  set('channelName', 'Disposable test channel');
  set('channelUrl', 'https://www.youtube.com/@disposable');
  set('channelNiche', 'Mystery');
  set('monthlyViews', '1000');
  set('metricPeriod', '2026-11');
  set('metricSource', 'manual fixture');
  set('metricKind', 'estimated');
  set('metricDate', '2026-12-17');
  elements.get('channelForm').listeners.submit({ preventDefault() {} });
  const channelId = [...elements.get('channelList').innerHTML.matchAll(/data-edit-channel="([^"]+)"/g)][0]?.[1];
  assert.ok(channelId, 'disposable channel fixture is saved');

  set('recipeChannel', channelId);
  set('referenceVideo', 'https://www.youtube.com/watch?v=test');
  set('referenceTitle', 'Disposable recipe validation test');
  set('referenceViews', '100');
  set('referenceDate', '2026-12-17');
  set('videoLength', '30 seconds');
  set('hook', '');
  for (const [id, value] of Object.entries({
    storyStructure: 'question then evidence',
    editingPace: 'moderate',
    visuals: 'observed',
    captions: 'observed',
    audio: 'observed',
    transitions: 'observed',
    retention: 'open loop',
    ending: 'answer',
    whatToLearn: 'structure',
    originality: 'original'
  })) set(id, value);

  elements.get('recipeForm').listeners.submit({ preventDefault() {} });
  const saved = JSON.parse(store.get('mystery-lab-creator-intelligence-v1'));
  assert.equal(saved.channels.length, 1);
  assert.equal(saved.recipes.length, 0, 'incomplete recipe is not persisted');
  assert.equal(String(elements.get('recipeCount').textContent), '0');
  assert.match(alerts.at(-1), /保存できません。次の必須項目を確認してください：/);
  assert.match(alerts.at(-1), /冒頭0〜3秒のフック/);
  assert.match(alerts.at(-1), /真似しない要素・独自化方針/);
});


test('a complete editing recipe is saved with its selected channel and exact storage readback', () => {
  const { elements, store, storage } = boot();
  const set = (id, value) => { elements.get(id).value = String(value); };

  set('channelName', 'Disposable recipe test channel');
  set('channelUrl', 'https://www.youtube.com/@disposable-recipe-test');
  set('channelNiche', 'Mystery');
  set('monthlyViews', '12345');
  set('metricPeriod', '2026-11');
  set('metricSource', 'Synthetic test fixture');
  set('metricKind', 'estimated');
  set('metricDate', '2026-12-18');
  elements.get('channelForm').listeners.submit({ preventDefault() {} });

  const channelRaw = store.get('mystery-lab-creator-intelligence-v1');
  assert.ok(channelRaw, 'channel save wrote the browser workspace');
  const channelData = JSON.parse(channelRaw);
  assert.equal(channelData.channels.length, 1);
  const channel = channelData.channels[0];
  assert.equal(channel.name, 'Disposable recipe test channel');

  set('recipeChannel', channel.id);
  set('referenceVideo', 'https://www.youtube.com/watch?v=disposable-test');
  set('referenceTitle', 'Synthetic complete recipe');
  set('referenceViews', '9876');
  set('referenceDate', '2026-12-18');
  set('videoLength', '45 seconds');
  set('hook', 'Open with one unresolved question');
  set('storyStructure', 'Question, evidence, reveal');
  set('editingPace', 'Change visual every three seconds');
  set('visuals', 'Use original diagrams and licensed stills');
  set('captions', 'Readable Japanese captions with restrained emphasis');
  set('audio', 'Original narration and licensed ambient music');
  set('transitions', 'Clean cuts and occasional slow zoom');
  set('retention', 'Resolve one question while opening the next');
  set('ending', 'Answer the opening question and provide a takeaway');
  set('whatToLearn', 'Use progressive disclosure and visual contrast');
  set('originality', 'Do not copy scripts, distinctive phrases, visuals, or music');

  elements.get('recipeForm').listeners.submit({ preventDefault() {} });

  const storedRaw = storage.getItem('mystery-lab-creator-intelligence-v1');
  assert.ok(storedRaw, 'recipe submission persists the workspace');
  assert.equal(store.get('mystery-lab-creator-intelligence-v1'), storedRaw,
    'test double and browser storage expose the same committed value');
  const saved = JSON.parse(storedRaw);
  assert.equal(saved.channels.length, 1, 'the selected channel remains present');
  assert.equal(saved.recipes.length, 1, 'one complete recipe is saved');
  assert.equal(saved.recipes[0].channelId, channel.id, 'recipe is linked to the selected channel');
  assert.equal(saved.recipes[0].title, 'Synthetic complete recipe');
  assert.equal(saved.recipes[0].videoUrl, 'https://www.youtube.com/watch?v=disposable-test');
  assert.match(elements.get('recipeList').innerHTML, new RegExp(saved.recipes[0].id));
});


test('unknown monthly views save as null and remain distinct from measured zero in the real form flow', () => {
  const { elements, store, storage } = boot();
  const set = (id, value) => { elements.get(id).value = String(value); };
  const submitChannel = (name, kind, views) => {
    set('channelName', name);
    set('channelUrl', 'https://www.youtube.com/@' + name.replace(/\s+/g, '-'));
    set('channelNiche', 'Research');
    set('channelLanguage', 'Japanese');
    set('monthlyViews', views);
    set('metricPeriod', '2026-11');
    set('metricSource', 'Synthetic test fixture');
    set('metricKind', kind);
    set('metricDate', '2026-12-20');
    set('channelFormat', 'Shorts');
    set('channelNotes', '');
    elements.get('channelForm').listeners.submit({ preventDefault() {} });
  };

  submitChannel('Unknown monthly views fixture', 'unknown', '');
  let raw = storage.getItem('mystery-lab-creator-intelligence-v1');
  assert.ok(raw, 'unknown channel save persists the workspace');
  let saved = JSON.parse(raw);
  assert.equal(saved.channels.length, 1);
  assert.equal(saved.channels[0].monthlyViews, null, 'blank unknown is stored as null');
  assert.match(elements.get('channelList').innerHTML, /月間再生数未確認/);
  assert.doesNotMatch(elements.get('channelList').innerHTML, /月間3,000万未満/,
    'unknown metrics must not be classified as below 30M');

  submitChannel('Measured zero fixture', 'owner_analytics', '0');
  raw = storage.getItem('mystery-lab-creator-intelligence-v1');
  saved = JSON.parse(raw);
  const zero = saved.channels.find(c => c.name === 'Measured zero fixture');
  assert.ok(zero, 'measured zero channel is saved');
  assert.equal(zero.monthlyViews, 0, 'measured zero remains numeric zero');
  assert.match(elements.get('channelList').innerHTML, /0 再生/);
  assert.match(elements.get('channelList').innerHTML, /月間3,000万未満/);
  assert.equal(store.get('mystery-lab-creator-intelligence-v1'), raw);
});


test('Creator CSV export preserves unknown blank separately from measured zero', () => {
  const start = script.indexOf('function buildChannelCsv(');
  const end = script.indexOf('\nfunction download(', start);
  assert.ok(start >= 0 && end > start, 'CSV builder exists');
  const buildChannelCsv = vm.runInNewContext('(' + script.slice(start, end).trim() + ')');
  const csv = buildChannelCsv([
    { name: 'Unknown metric', url: 'https://example.test/unknown', niche: 'Research', monthlyViews: null, metricKind: 'unknown', metricPeriod: '2026-11', metricSource: 'Not confirmed', metricUrl: '', metricDate: '2026-12-20', format: 'Shorts' },
    { name: 'Measured zero', url: 'https://example.test/zero', niche: 'Research', monthlyViews: 0, metricKind: 'owner_analytics', metricPeriod: '2026-11', metricSource: 'Owner analytics', metricUrl: '', metricDate: '2026-12-20', format: 'Shorts' }
  ]);
  const rows = csv.replace(/^\uFEFF/, '').split('\r\n');
  assert.match(rows[1], /"Unknown metric".*,"","2026-11".*"unknown"/);
  assert.match(rows[2], /"Measured zero".*,"0","2026-11".*"owner_analytics"/);
});


test('Research handoff JSON imports into transient Creator context without changing saved Creator data', async () => {
  const { elements, store, alerts } = boot();
  const payload = {
    schema_version: 1,
    type: 'mystery-lab-research-handoff',
    exported_at: '2026-12-20T00:00:00.000Z',
    handoff: { id: 'HOF-1', title: 'Evidence-led production brief', status: 'draft', format: 'Shorts' },
    strategy: { id: 'STR-1', title: 'Test strategy', status: 'draft', segment: 'Test audience' },
    research: {
      case: { id: 'CASE-1', title: 'Fixture case' },
      sources: [{ id: 'SRC-1', title: 'Official source', source_tier: 'primary', verification: 'content_checked', url: 'https://example.test/source' }],
      customer_insights: [{ id: 'INS-1', segment: 'Test audience', insight_type: 'observed', insight_problem: 'A documented problem' }],
      market_observations: [], kpi_results: [{ id: 'KPI-1', value: '12', unit: 'views' }],
      learning_records: [{ id: 'LRN-1', observation: 'Observed 12 views' }]
    },
    provenance: { application: 'Mystery Lab AI Research Intelligence', case_id: 'CASE-1', handoff_id: 'HOF-1' }
  };
  const input = elements.get('researchBriefInput');
  input.files = [{ size: 100, async text() { return JSON.stringify(payload); } }];
  await input.listeners.change({ target: input });
  assert.match(elements.get('researchBriefStatus').textContent, /Evidence-led production brief/);
  assert.match(elements.get('researchBriefStatus').textContent, /出典 1件・顧客記録 1件・KPI 1件/);
  assert.equal(store.size, 0, 'Research brief import must not write Creator localStorage');
  assert.deepEqual(alerts, []);
});

test('Research handoff import rejects wrong package types and oversized files', async () => {
  const { elements, store } = boot();
  const input = elements.get('researchBriefInput');
  input.files = [{ size: 100, async text() { return JSON.stringify({ schema_version: 1, type: 'other' }); } }];
  await input.listeners.change({ target: input });
  assert.match(elements.get('researchBriefStatus').textContent, /読込失敗/);
  input.files = [{ size: 1024 * 1024 + 1, async text() { throw Error('must not read oversized file'); } }];
  await input.listeners.change({ target: input });
  assert.match(elements.get('researchBriefStatus').textContent, /1MB以下/);
  assert.equal(store.size, 0);
});


test('Research handoff context is included in the generated original production prompt', async () => {
  const { elements } = boot();
  const set = (id, value) => { elements.get(id).value = String(value); };
  set('channelName', 'Bridge fixture channel'); set('channelUrl', 'https://www.youtube.com/@bridge-fixture');
  set('channelNiche', 'Research'); set('monthlyViews', 10); set('metricPeriod', '2026-11');
  set('metricSource', 'Synthetic fixture'); set('metricKind', 'estimated'); set('metricDate', '2026-12-20');
  elements.get('channelForm').listeners.submit({ preventDefault() {} });
  const channelId = [...elements.get('channelList').innerHTML.matchAll(/data-edit-channel="([^"]+)"/g)][0]?.[1];
  set('recipeChannel', channelId); set('referenceVideo', 'https://www.youtube.com/watch?v=bridge-fixture');
  set('referenceTitle', 'Synthetic reference'); set('referenceViews', '100'); set('referenceDate', '2026-12-20');
  set('videoLength', '30 seconds'); set('hook', 'A specific question'); set('storyStructure', 'Question then evidence');
  set('editingPace', 'Clear visual changes'); set('visuals', 'Original diagrams'); set('captions', 'Readable captions');
  set('audio', 'Original narration'); set('transitions', 'Simple cuts'); set('retention', 'Progressive reveal');
  set('ending', 'Answer the question'); set('whatToLearn', 'Use clear structure'); set('originality', 'Write original dialogue and use licensed assets');
  elements.get('recipeForm').listeners.submit({ preventDefault() {} });
  const recipeId = [...elements.get('recipeList').innerHTML.matchAll(/data-edit-recipe="([^"]+)"/g)][0]?.[1];
  const payload = {
    schema_version: 1, type: 'mystery-lab-research-handoff', exported_at: '2026-12-20',
    handoff: { id: 'HOF-2', title: 'Imported research brief', status: 'draft', hook: 'Evidence-led hook' },
    strategy: { id: 'STR-2', title: 'Imported strategy', status: 'draft', promise: 'Documented value' },
    research: { case: { id: 'CASE-2', title: 'Imported case' }, sources: [{ id: 'SRC-2', title: 'Cited source', source_tier: 'primary', verification: 'content_checked', url: 'https://example.test/evidence' }], customer_insights: [], market_observations: [], kpi_results: [], learning_records: [] },
    provenance: { case_id: 'CASE-2', handoff_id: 'HOF-2' }
  };
  const input = elements.get('researchBriefInput');
  input.files = [{ size: 100, async text() { return JSON.stringify(payload); } }];
  await input.listeners.change({ target: input });
  set('promptRecipe', recipeId); set('promptTopic', 'A new original topic');
  elements.get('buildPrompt').listeners.click();
  assert.match(elements.get('promptOutput').value, /Imported research brief/);
  assert.match(elements.get('promptOutput').value, /Imported strategy/);
  assert.match(elements.get('promptOutput').value, /https:\/\/example\.test\/evidence/);
  assert.match(elements.get('promptOutput').value, /事実・推定・仮説を区別/);
});


test('prompt screen shows saved recipe completeness and offers an edit path', () => {
  assert.match(html, /id="promptRecipeQuality"/);
  assert.match(html, /id="editSelectedRecipe"/);
  assert.match(script, /編集パターン研究で編集し、「編集レシピを保存」を押してから戻ってください/);
  assert.match(script, /選択した保存済みレシピを編集欄に読み込みました/);
});

test('recipe quality accepts contextual uncertainty notes but rejects an exact unobserved placeholder', () => {
  const { elements } = boot();
  const set = (id, value) => { elements.get(id).value = String(value); };
  set('channelName', 'Sample Channel'); set('channelUrl', 'https://www.youtube.com/@sample');
  set('channelNiche', 'Mystery'); set('monthlyViews', ''); set('metricKind', 'unknown');
  set('metricPeriod', '2026-12'); set('metricSource', 'Not measured'); set('metricDate', '2026-12-20');
  elements.get('channelForm').listeners.submit({ preventDefault() {} });
  const channelId = [...elements.get('channelList').innerHTML.matchAll(/data-edit-channel="([^"]+)"/g)][0]?.[1];
  set('recipeChannel', channelId); set('referenceVideo', 'https://www.youtube.com/watch?v=sample');
  set('referenceTitle', 'Sample title'); set('referenceViews', '127600'); set('referenceDate', '2026-12-20');
  set('videoLength', '19:01'); set('hook', 'Open a verified question');
  set('storyStructure', 'Question then evidence'); set('editingPace', '実際のカット頻度は未確認。映像を確認後に更新する');
  set('visuals', 'Unobserved visual details will be checked'); set('captions', 'Caption details not observed yet');
  set('audio', 'Audio details not observed yet'); set('transitions', 'Transition details not observed yet');
  set('retention', 'Progressive disclosure'); set('ending', 'Close the opening question');
  set('whatToLearn', 'Separate fact from hypothesis'); set('originality', 'Write a new script and use licensed assets');
  elements.get('recipeForm').listeners.submit({ preventDefault() {} });
  assert.match(elements.get('recipeList').innerHTML, /分析項目入力済み/);
  const recipeId = [...elements.get('recipeList').innerHTML.matchAll(/data-edit-recipe="([^"]+)"/g)][0]?.[1];
  set('recipeId', recipeId); set('recipeChannel', channelId); set('referenceVideo', 'https://www.youtube.com/watch?v=sample');
  set('referenceTitle', 'Sample title'); set('referenceViews', '127600'); set('referenceDate', '2026-12-20');
  set('videoLength', '19:01'); set('hook', 'Open a verified question');
  set('storyStructure', 'Question then evidence'); set('editingPace', '未確認');
  set('visuals', 'Unobserved visual details will be checked'); set('captions', 'Caption details not observed yet');
  set('audio', 'Audio details not observed yet'); set('transitions', 'Transition details not observed yet');
  set('retention', 'Progressive disclosure'); set('ending', 'Close the opening question');
  set('whatToLearn', 'Separate fact from hypothesis'); set('originality', 'Write a new script and use licensed assets');
  elements.get('recipeForm').listeners.submit({ preventDefault() {} });
  assert.match(elements.get('recipeList').innerHTML, /未完成・不足/);
});


test('synthetic schema v2 import exports schema v3 and reimports with content parity', async () => {
  const channel = {
    id: 'legacy-channel-v2', name: 'Legacy mystery channel',
    url: 'https://www.youtube.com/@legacy-mystery', niche: 'Mystery',
    language: '日本語', monthlyViews: 1200, metricPeriod: '2026-11',
    metricSource: 'Legacy fixture', metricUrl: '',
    metricKind: 'estimated', metricKindLabel: '第三者推定',
    metricDate: '2026-12-16', format: 'Shorts中心', notes: 'schema v2 fixture'
  };
  const recipe = {
    id: 'legacy-recipe-v2', channelId: channel.id,
    videoUrl: 'https://www.youtube.com/watch?v=legacyfixture',
    title: 'Legacy reference', views: '12000', date: '2026-12-16',
    length: '45秒', hook: '疑問を提示', storyStructure: '疑問→証拠→結論',
    editingPace: '3秒ごとに変化', visuals: '地図と資料画像',
    captions: '要点字幕', audio: '独自ナレーション',
    transitions: 'カット切替', retention: '問いを段階的に回収',
    ending: '結論を提示', whatToLearn: '情報を段階的に開示',
    originality: '台本・映像・音声を独自制作する'
  };
  const reports = [{ id: 'legacy-report-v2', title: 'Legacy report' }];
  const fixtureV2 = {
    schema_version: 2, channels: [channel], recipes: [recipe], reports
  };
  let reportsRaw = JSON.stringify({ schema_version: 1, reports: [] });
  const history = {
    raw: () => reportsRaw,
    validate: rows => Array.isArray(rows) && rows.every(row => row && typeof row.id === 'string'),
    replace: rows => { reportsRaw = JSON.stringify({ schema_version: 1, reports: rows }); },
    restore: raw => { reportsRaw = raw; },
    exportReports: () => JSON.parse(reportsRaw).reports
  };
  const { elements, store, alerts, blobs } = boot(history);
  const fileInput = elements.get('fileInput');
  fileInput.files = [{ size: 4096, async text() { return JSON.stringify(fixtureV2); } }];
  await fileInput.listeners.change({ target: fileInput });
  assert.match(alerts.at(-1), /完全バックアップを復元しました/);
  assert.deepEqual(JSON.parse(store.get('mystery-lab-creator-intelligence-v1')).channels, [channel]);
  assert.deepEqual(JSON.parse(reportsRaw).reports, reports);

  elements.get('exportJson').listeners.click();
  assert.equal(blobs.length, 1, 'schema v3 backup is generated as a downloadable Blob');
  const exportedV3 = JSON.parse(await blobs[0].text());
  assert.equal(exportedV3.schema_version, 3);
  assert.deepEqual(exportedV3.channels, [channel]);
  assert.deepEqual(exportedV3.recipes, [recipe]);
  assert.deepEqual(exportedV3.reports, reports);
  assert.deepEqual(exportedV3.research_handoffs, [], 'Research handoffs remain an explicit empty collection');

  fileInput.files = [{ size: 4096, async text() { return JSON.stringify(exportedV3); } }];
  await fileInput.listeners.change({ target: fileInput });
  assert.match(alerts.at(-1), /完全バックアップを復元しました/);
  assert.deepEqual(JSON.parse(store.get('mystery-lab-creator-intelligence-v1')).channels, [channel]);
  assert.deepEqual(JSON.parse(store.get('mystery-lab-creator-intelligence-v1')).recipes, [recipe]);
  assert.deepEqual(JSON.parse(reportsRaw).reports, reports);
});
