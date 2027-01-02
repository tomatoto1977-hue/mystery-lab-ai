import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');

test('Marketing brief uses only same-case and same-segment evidence and preserves uncertainty', () => {
  const html = fs.readFileSync(path.join(root, 'app/research-intelligence.html'), 'utf8');
  const start = html.indexOf('function createMarketingBrief(){');
  const end = html.indexOf("\n$('marketingBriefCase').addEventListener", start);
  assert.ok(start >= 0 && end > start, 'Marketing brief builder exists');

  const data = {
    cases: [{ id: 'CASE-MKT', title: 'Marketing fixture' }, { id: 'CASE-OTHER', title: 'Excluded case' }],
    customer_insights: [
      { id: 'INS-1', case_id: 'CASE-MKT', segment: '一般利用者', insight_type: 'observed', insight_problem: '記録された課題', trigger: '利用開始時', desired_outcome: '簡単に比較', objection: '時間がない', alternative: '手作業', insight_confidence: 'medium', observed_at: '2027-01-01', source_ids: 'SRC-1', notes: '小規模サンプル' },
      { id: 'INS-2', case_id: 'CASE-MKT', segment: '別セグメント', insight_type: 'hypothesis', insight_problem: '除外すべき課題', source_ids: 'SRC-2' },
      { id: 'INS-3', case_id: 'CASE-OTHER', segment: '一般利用者', insight_problem: '別案件の課題', source_ids: 'SRC-3' }
    ],
    market_observations: [
      { id: 'MKT-1', case_id: 'CASE-MKT', segment: '一般利用者', competitor: '競合A', offering: 'サービスA', price_value: '980', price_currency: 'JPY/月', channels: 'Web', observed_at: '2027-01-01', source_ids: 'SRC-4' },
      { id: 'MKT-2', case_id: 'CASE-MKT', segment: '別セグメント', competitor: '除外競合', offering: '別商品', source_ids: 'SRC-5' }
    ],
    strategy_items: [
      { id: 'STR-1', case_id: 'CASE-MKT', segment: '一般利用者', title: '検証中の施策', card_type: 'campaign', promise: '比較を簡単にする仮説', channel: 'Web', kpi: '完了率', status: 'draft', source_ids: 'SRC-1' },
      { id: 'STR-2', case_id: 'CASE-OTHER', segment: '一般利用者', title: '別案件施策', card_type: 'campaign' }
    ]
  };
  const elements = {
    marketingBriefCase: { value: 'CASE-MKT' },
    marketingBriefSegment: { value: '一般利用者' },
    marketingBriefOutput: { innerHTML: '', textContent: '' },
    downloadMarketingBrief: { disabled: true }
  };
  let sanitizedInput = '';
  const context = {
    data,
    caseName: id => data.cases.find(item => item.id === id).title,
    esc: value => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])),
    $: id => elements[id],
    alert: message => { throw new Error(String(message)); },
    Date,
    window: { DOMPurify: { sanitize(value, options) { sanitizedInput = value; assert.deepEqual(JSON.parse(JSON.stringify(options)), { USE_PROFILES: { html: true } }); return '<article>sanitized</article>'; } } }
  };
  const markdown = vm.runInNewContext('let lastMarketingBrief="";' + html.slice(start, end) + ';createMarketingBrief();lastMarketingBrief', context);

  assert.match(markdown, /記録された課題/);
  assert.match(markdown, /競合A/);
  assert.match(markdown, /検証中の施策/);
  assert.match(markdown, /SRC-1/);
  assert.match(markdown, /SRC-4/);
  assert.match(markdown, /顧客全体の代表性や需要割合は判断しない/);
  assert.match(sanitizedInput, /施策効果・市場代表性の保証はありません/);
  assert.doesNotMatch(markdown, /除外すべき課題|別案件の課題|除外競合|別案件施策/);
  assert.match(sanitizedInput, /ブリーフを作成しました/);
  assert.equal(elements.marketingBriefOutput.innerHTML, '<article>sanitized</article>');
  assert.equal(elements.downloadMarketingBrief.disabled, false);
});
