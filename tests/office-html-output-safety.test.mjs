import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const html = fs.readFileSync(path.join(here, '../app/index.html'), 'utf8');
const safeDemoHtml = fs.readFileSync(path.join(here, '../app/Mystery_Lab_AI_safe-demo_v1.1.html'), 'utf8');
const videoStudioHtml = fs.readFileSync(path.join(here, '../app/video-studio.html'), 'utf8');
const creatorHtml = fs.readFileSync(path.join(here, '../app/creator-intelligence.html'), 'utf8');

function extractFunction(name, source = html) {
  const match = new RegExp('function\\s+' + name + '\\s*\\(').exec(source);
  assert.ok(match, 'function exists: ' + name);
  const start = source.indexOf('{', match.index);
  let depth = 0, quote = null, escaped = false;
  for (let i = start; i < source.length; i++) {
    const c = source[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (c === '\\') escaped = true;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === "'" || c === '"' || c === String.fromCharCode(96)) { quote = c; continue; }
    if (c === '{') depth++;
    if (c === '}' && --depth === 0) return source.slice(match.index, i + 1);
  }
  throw new Error('Unclosed function: ' + name);
}

const helpers = vm.runInNewContext(
  'const CEO_AVATAR = "fallback-avatar";\n' +
  extractFunction('escapeHtml') + '\n' +
  extractFunction('safeAvatarUrl') + '\n' +
  extractFunction('safeDemoAvatarUrl', safeDemoHtml) + '\n' +
  '({ escapeHtml, safeAvatarUrl, safeDemoAvatarUrl })'
);

test('escapeHtml encodes HTML text and quoted-attribute metacharacters', () => {
  assert.equal(helpers.escapeHtml('<&>' + String.fromCharCode(34) + "'"), '&lt;&amp;&gt;&quot;&#39;');
});

test('escapeHtml safely handles nullish values', () => {
  assert.equal(helpers.escapeHtml(null), '');
  assert.equal(helpers.escapeHtml(undefined), '');
});

test('safeAvatarUrl accepts the current embedded JPEG data URL format', () => {
  const valid = 'data:image/jpeg;base64,AAECAw==';
  assert.equal(helpers.safeAvatarUrl(valid), valid);
});

test('safeAvatarUrl rejects non-string and oversized persisted values before regex validation', () => {
  assert.equal(helpers.safeAvatarUrl(null), 'fallback-avatar');
  assert.equal(helpers.safeAvatarUrl({ toString: () => 'data:image/jpeg;base64,AA==' }), 'fallback-avatar');
  assert.equal(helpers.safeAvatarUrl('data:image/jpeg;base64,' + 'A'.repeat(2 * 1024 * 1024)), 'fallback-avatar');
});

for (const value of [
  'javascript:alert(1)',
  'data:text/html,<svg onload=alert(1)>',
  'https://attacker.example/avatar.jpg',
  '//attacker.example/avatar.jpg',
  'data:image/png;base64,AA==',
  'data:image/jpeg;base64,not base64!',
  'data:image/jpeg;base64,AA=',
  'data:image/jpeg;base64,A=',
  'data:image/jpeg;base64,AAAA='
]) {
  test('safeAvatarUrl rejects unexpected source: ' + value.slice(0, 32), () => {
    assert.equal(helpers.safeAvatarUrl(value), 'fallback-avatar');
  });
}

test('Office dynamic template fields are escaped at their HTML sinks', () => {
  const required = [
    '\u0024{escapeHtml(d.workBubble)}',
    '\u0024{safeAvatarUrl(d.avatar)}',
    '\u0024{escapeHtml(d.fullName)}',
    '\u0024{escapeHtml(d.dept)}',
    '\u0024{escapeHtml(d.aiName)}',
    '\u0024{escapeHtml(d.step)}',
    "\u0024{escapeHtml(d.duties.join(' / '))}",
    '\u0024{escapeHtml(d.deliverables)}',
    '\u0024{escapeHtml(res.updatedAt)}',
    '\u0024{escapeHtml(d.id)}',
    "\u0024{d.duties.map(item => `<li>・${escapeHtml(item)}</li>`).join('')}",
    '\u0024{escapeHtml(item.createdAt)}',
    '\u0024{escapeHtml(item.id)}'
  ];
  for (const interpolation of required) assert.ok(html.includes(interpolation), interpolation);
});

test('archive topic and human memo retain their existing escaping', () => {
  assert.ok(html.includes('\u0024{escapeHtml(item.topic)}'));
  assert.ok(html.includes('\u0024{escapeHtml(item.humanMemo)}'));
});

test('editable prompt and generated step output retain their existing escaping', () => {
  assert.ok(html.includes('\u0024{escapeHtml(d.prompt)}'));
  assert.ok(html.includes('\u0024{escapeHtml(res.content)}'));
});

test('organization duties are escaped before HTML insertion', () => {
  assert.ok(html.includes('badgeEl.textContent = `専門部門 ${d.step}・${d.fullName}`'));
  assert.ok(html.includes('titleEl.textContent = d.dept'));
  assert.ok(html.includes('descEl.textContent = d.deliverables'));
  const hostile = '<img src=x onerror=alert(1)>';
  assert.equal(helpers.escapeHtml(hostile), '&lt;img src=x onerror=alert(1)&gt;');
  assert.ok(html.includes("\u0024{d.duties.map(item => `<li>・${escapeHtml(item)}</li>`).join('')}"));
  assert.ok(html.includes("document.getElementById('employeeDetailAvatar').src = safeAvatarUrl(d.avatar)"));
});

test('department room renderer guards an invalid selected department', () => {
  assert.ok(html.includes("const d = state.departments[state.selectedRoom];\n        if (!d) return;"));
});

test('safe demo archive metadata and action IDs are escaped at HTML sinks', () => {
  assert.ok(safeDemoHtml.includes('${escapeHtml(item.createdAt)}'));
  assert.ok(safeDemoHtml.includes('data-download-archive="${escapeHtml(item.id)}"'));
  assert.ok(safeDemoHtml.includes('data-delete-archive="${escapeHtml(item.id)}"'));
});

test('safe demo department fields are escaped before dynamic HTML insertion', () => {
  const required = [
    '${safeDemoAvatarUrl(d.avatar)}',
    '${escapeHtml(d.fullName)}',
    '${escapeHtml(d.step)}',
    '${escapeHtml(d.dept)}',
    '${escapeHtml(d.aiName)}',
    '${escapeHtml(rd.dept)}',
    '${escapeHtml(rd.workBubble)}',
    '${escapeHtml(d.workBubble)}',
    '${escapeHtml(d.duties.join(\' / \'))}',
    '${escapeHtml(d.deliverables)}',
    '${escapeHtml(res.updatedAt)}',
    '${escapeHtml(d.id)}',
    '${d.duties.map(item => `<li>・${escapeHtml(item)}</li>`).join(\'\')}'
  ];
  for (const interpolation of required) assert.ok(safeDemoHtml.includes(interpolation), interpolation);
  assert.ok(safeDemoHtml.includes('>工程 ${escapeHtml(d.step)}</span>'), 'the organization-card step label must be escaped at its own sink');
  assert.ok(!safeDemoHtml.includes('>工程 ${d.step}</span>'), 'no raw department step interpolation may remain in organization cards');
  assert.ok(safeDemoHtml.includes('>0${escapeHtml(d.step)} ${escapeHtml(d.dept)}</div>'), 'pipeline step labels must escape the step value');
  assert.ok(!safeDemoHtml.includes('>0${d.step} ${escapeHtml(d.dept)}</div>'), 'pipeline step labels must not interpolate a raw step value');
  assert.ok(safeDemoHtml.includes(".replace(/\\'/g, '&#39;')"));
});

test('safe demo office has no dormant external API or automatic approval path', () => {
  assert.ok(!html.includes('callGeminiForStep'));
  assert.ok(!html.includes('generativelanguage.googleapis.com'));
  assert.ok(!html.includes("apiKey: ''"));
  assert.ok(!html.includes("state.mode === 'api'"));
  assert.ok(!html.includes("localStorage.removeItem('mystery_lab_api_key')"));
  assert.ok(!html.includes("localStorage.getItem('mystery_lab_api_key')"));
  assert.ok(html.includes('const isLegalPass = false'));
  assert.ok(html.includes('const isQaPass = false'));
  assert.ok(!html.includes('全自動承認'));
});

const normalizeWeeklyVideos = vm.runInNewContext(extractFunction('normalizeWeeklyVideos', safeDemoHtml) + '\nnormalizeWeeklyVideos');

test('safe demo rejects malformed persisted weekly metrics before HTML rendering', () => {
  const normalized = JSON.parse(JSON.stringify(normalizeWeeklyVideos([
    { id: 1, title: '有効な実績', views: 14.2, ctr: 9.4, retention: 52 },
    { id: 2, title: '不正な再生数', views: '<img src=x onerror=alert(1)>', ctr: 5, retention: 50 },
    { id: 3, title: '不正なCTR', views: 10, ctr: '<svg onload=alert(1)>', retention: 50 },
    { id: 4, title: '無限大', views: '1e309', ctr: 5, retention: 50 },
    { id: 5, title: 'CTR範囲外', views: 10, ctr: 101, retention: 50 },
    { id: 6, title: '維持率範囲外', views: 10, ctr: 5, retention: -1 },
    { id: 7, title: '不正型', views: {}, ctr: 5, retention: 50 }
  ])));
  assert.deepEqual(normalized, [
    { id: 1, title: '有効な実績', views: 14.2, ctr: 9.4, retention: 52 }
  ]);
  assert.ok(safeDemoHtml.includes('CTR ${escapeHtml(v.ctr.toFixed(1))}% ・ 維持率 ${escapeHtml(v.retention.toFixed(1))}%'));
  assert.ok(safeDemoHtml.includes('${escapeHtml(v.views.toFixed(1))}万回'));
  assert.ok(safeDemoHtml.includes('${escapeHtml(doneDepts.length)}/9 完了'));
  assert.ok(safeDemoHtml.includes('`${escapeHtml(totalScore)} <span'));
  assert.ok(safeDemoHtml.includes('`${escapeHtml(state.archive.length)} <span'));
  assert.ok(safeDemoHtml.includes('${escapeHtml(overViews.toFixed(1))}万回'));
  assert.ok(safeDemoHtml.includes('${escapeHtml(underViews.toFixed(1))}万回'));
  assert.ok(safeDemoHtml.includes('${escapeHtml((overCtr - underCtr).toFixed(1))}%'));
  assert.ok(safeDemoHtml.includes('${escapeHtml((overRet - underRet).toFixed(1))}%'));
});

test('Video Studio renders imported filenames as text and restricts image payloads to bounded raster data URLs', () => {
  assert.ok(videoStudioHtml.includes('textContent=s.imageName?`選択中：${String(s.imageName).slice(0,200)}`'));
  assert.ok(!videoStudioHtml.includes('選択中：${s.imageName}'));
  assert.ok(videoStudioHtml.includes("['image/png','image/jpeg','image/webp','image/gif'].includes(file.type)"));
  assert.ok(videoStudioHtml.includes("/^data:image\\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/"));
  assert.ok(videoStudioHtml.includes('s.imageData.length<=7*1024*1024'));
});

test('safe demo uses isolated storage keys and never deletes the existing API key', () => {
  const safeKeys = [
    'mystery_lab_safe_demo_model',
    'mystery_lab_safe_demo_prompts',
    'mystery_lab_safe_demo_archive',
    'mystery_lab_safe_demo_weekly',
    'mystery_lab_safe_demo_checkpoint_v1'
  ];
  for (const key of safeKeys) assert.ok(safeDemoHtml.includes(key), key);
  for (const key of [
    'mystery_lab_model',
    'mystery_lab_prompts',
    'mystery_lab_archive',
    'mystery_lab_weekly',
    'mystery_lab_checkpoint_v1'
  ]) assert.ok(!safeDemoHtml.includes(`'${key}'`), key);
  assert.ok(!safeDemoHtml.includes("localStorage.removeItem('mystery_lab_api_key')"));
  assert.ok(!safeDemoHtml.includes("localStorage.getItem('mystery_lab_api_key')"));
});

test('safe demo avatar sources accept only bounded JPEG data URLs', () => {
  const valid = 'data:image/jpeg;base64,AAECAw==';
  assert.equal(helpers.safeDemoAvatarUrl(valid), valid);
  for (const invalid of [
    'javascript:alert(1)',
    'https://attacker.example/avatar.jpg',
    'data:text/html,<svg onload=alert(1)>',
    'data:image/png;base64,AA==',
    'data:image/jpeg;base64,not base64!',
    'data:image/jpeg;base64,AA=',
    'data:image/jpeg;base64,' + 'A'.repeat(2 * 1024 * 1024 + 1)
  ]) assert.equal(helpers.safeDemoAvatarUrl(invalid), 'fallback-avatar');
});

test('Video Studio editor HTML template interpolates only the numeric scene index, never imported scene text', () => {
  const match = videoStudioHtml.match(/box\.innerHTML=\x60([\s\S]*?)\x60;/);
  assert.ok(match, 'scene editor template exists');
  const template = match[1];
  assert.ok(template.includes('${i+1}'), 'only the scene number is interpolated');
  for (const field of ['s.title', 's.subtitle', 's.imageName', 's.imageData', 's.bg', 's.duration']) {
    assert.ok(!template.includes('${' + field + '}'), field + ' must not enter the HTML parser');
  }
  assert.ok(videoStudioHtml.includes("box.querySelector('[data-field=\"title\"]').value=s.title"));
  assert.ok(videoStudioHtml.includes("box.querySelector('[data-field=\"subtitle\"]').value=s.subtitle"));
});

test('Research Intelligence dynamic customer and KPI option labels are escaped before HTML insertion', () => {
  const researchHtml = fs.readFileSync(path.join(here, '../app/research-intelligence.html'), 'utf8');
  assert.ok(researchHtml.includes("'+esc(caseName(x.case_id)+' / '+(x.segment||'セグメント未設定')+' / '+x.id+' / '+x.insight_problem)+'</option>'"), 'customer insight option label must escape the complete user-controlled label');
  assert.ok(!researchHtml.includes("'+esc(x.insight_problem)+')+'</option>'"), 'customer insight problem must not be escaped twice inside the escaped label');
  assert.ok(!researchHtml.includes("'+x.insight_problem+'</option>'"), 'raw customer insight problem interpolation must not remain');
  assert.ok(researchHtml.includes("'+esc((st?.title||'施策不明')+' · '+x.value+' '+x.unit+' · '+x.period_start+'〜'+x.period_end)+'</option>'"), 'KPI option label must escape the complete user-controlled label');
  assert.ok(researchHtml.includes("'<option value=\"'+esc(v.id)+'\">'+esc(v.id+' · '+lab(v))+'</option>'"), 'strategy source/insight option labels must be escaped');
});

test('Creator Intelligence accepts only bounded HTTPS URLs without embedded credentials', () => {
  const urlHelpers = vm.runInNewContext(
    extractFunction('validText', creatorHtml) + '\n' +
    extractFunction('validHttpsUrl', creatorHtml) + '\n({ validHttpsUrl })',
    { URL }
  );
  for (const valid of ['https://youtube.com/@example', 'https://example.org/path?q=1']) {
    assert.equal(urlHelpers.validHttpsUrl(valid), true, valid);
  }
  for (const invalid of [
    'javascript:alert(1)',
    'data:text/html,<svg onload=alert(1)>',
    'http://example.org/',
    '//example.org/path',
    'https://user:password@example.org/',
    'https://example.org/' + 'a'.repeat(2048)
  ]) assert.equal(urlHelpers.validHttpsUrl(invalid), false, invalid.slice(0, 80));
  assert.equal(urlHelpers.validHttpsUrl('', true), true);
  assert.equal(urlHelpers.validHttpsUrl('', false), false);
});
