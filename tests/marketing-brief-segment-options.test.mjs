import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');

test('Marketing brief segment picker includes same-case segments from insights, market observations, and strategy cards', () => {
  const html = fs.readFileSync(path.join(root, 'app/research-intelligence.html'), 'utf8');
  const start = html.indexOf('function renderMarketingBriefOptions(){');
  const end = html.indexOf('\nfunction createMarketingBrief()', start);
  assert.ok(start >= 0 && end > start, 'Marketing brief options renderer exists');

  const data = {
    cases: [{ id: 'CASE-MKT', title: 'Marketing fixture' }, { id: 'CASE-OTHER', title: 'Excluded case' }],
    customer_insights: [
      { case_id: 'CASE-MKT', segment: '顧客インサイト由来' },
      { case_id: 'CASE-MKT', segment: '共通セグメント' },
      { case_id: 'CASE-MKT', segment: 'ＡＢＣ' },
      { case_id: 'CASE-MKT', segment: '<img src=x onerror=alert(1)>' },
      { case_id: 'CASE-MKT', segment: '   ' },
      { case_id: 'CASE-OTHER', segment: '別案件セグメント' }
    ],
    market_observations: [
      { case_id: 'CASE-MKT', segment: '競合観測のみのセグメント' },
      { case_id: 'CASE-MKT', segment: '共通セグメント' },
      { case_id: 'CASE-MKT', segment: 'abc' },
      { case_id: 'CASE-OTHER', segment: '他案件の競合セグメント' }
    ],
    strategy_items: [
      { case_id: 'CASE-MKT', segment: '戦略カード由来' },
      { case_id: 'CASE-OTHER', segment: '他案件の戦略セグメント' }
    ]
  };
  const caseSelect = { value: 'CASE-MKT' };
  const segmentSelect = { value: '共通セグメント', innerHTML: '' };
  const escStart = html.indexOf('function esc(');
  const escEnd = html.indexOf('\nfunction validSourceUrl', escStart);
  assert.ok(escStart >= 0 && escEnd > escStart, 'application HTML escaper exists');
  const context = {
    data,
    $: id => id === 'marketingBriefCase' ? caseSelect : segmentSelect,
    options: () => {}
  };

  vm.runInNewContext(html.slice(escStart, escEnd) + '\n' + html.slice(start, end) + ';renderMarketingBriefOptions();', context);

  assert.match(segmentSelect.innerHTML, /顧客インサイト由来/);
  assert.match(segmentSelect.innerHTML, /競合観測のみのセグメント/);
  assert.match(segmentSelect.innerHTML, /戦略カード由来/);
  assert.equal((segmentSelect.innerHTML.match(/<option value="共通セグメント">/g) || []).length, 1);
  assert.doesNotMatch(segmentSelect.innerHTML, /別案件セグメント|他案件の競合セグメント|他案件の戦略セグメント/);
  assert.equal((segmentSelect.innerHTML.match(/<option value="">/g) || []).length, 1,
    'blank and whitespace-only labels are excluded; only the placeholder remains empty');
  assert.equal(segmentSelect.value, '共通セグメント');
  assert.equal((segmentSelect.innerHTML.match(/<option value="ＡＢＣ">/g) || []).length, 1,
    'NFKC-equivalent segment values collapse to one option');
  assert.doesNotMatch(segmentSelect.innerHTML, /<option value="abc">/,
    'the downstream-normalized duplicate is not shown twice');
  assert.match(segmentSelect.innerHTML, /&lt;img src=x onerror=alert\(1\)&gt;/,
    'segment labels are escaped with the application helper');
  assert.doesNotMatch(segmentSelect.innerHTML, /<img src=x onerror=alert\(1\)>/,
    'untrusted segment text is never inserted as HTML');
});
