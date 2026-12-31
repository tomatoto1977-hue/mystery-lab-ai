import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../app/research-intelligence.html', import.meta.url), 'utf8');
const start = html.indexOf('function createMarketingBrief(){');
const end = html.indexOf("\n$('marketingBriefCase').addEventListener", start);
assert.notEqual(start, -1, 'createMarketingBrief must exist');
assert.notEqual(end, -1, 'createMarketingBrief boundary must exist');
const implementation = html.slice(start, end);

function runPreview(DOMPurify) {
  const output = { innerHTML: 'unchanged', textContent: '' };
  const downloadButton = { disabled: true };
  const elements = {
    marketingBriefCase: { value: 'case-1' },
    marketingBriefSegment: { value: 'segment-1' },
    marketingBriefOutput: output,
    downloadMarketingBrief: downloadButton,
  };
  const context = {
    window: DOMPurify === undefined ? {} : { DOMPurify },
    data: { customer_insights: [], market_observations: [], strategy_items: [] },
    caseName: () => 'Test case',
    esc: value => String(value),
    $: id => elements[id],
    alert: message => { throw new Error(message); },
    Date,
  };
  vm.runInNewContext(implementation + '\ncreateMarketingBrief();', context);
  return { output, downloadButton };
}

test('missing DOMPurify fails closed without assigning preview HTML', () => {
  const { output, downloadButton } = runPreview(undefined);
  assert.equal(output.innerHTML, 'unchanged');
  assert.match(output.textContent, /DOMPurify/);
  assert.equal(downloadButton.disabled, false);
});

test('DOMPurify sanitizer is used when available', () => {
  let receivedHtml = '';
  let receivedOptions;
  const purifier = {
    sanitize(html, options) {
      receivedHtml = html;
      receivedOptions = options;
      return '<article>sanitized</article>';
    },
  };
  const { output } = runPreview(purifier);
  assert.match(receivedHtml, /ブリーフを作成しました/);
  assert.deepEqual(JSON.parse(JSON.stringify(receivedOptions)), { USE_PROFILES: { html: true } });
  assert.equal(output.innerHTML, '<article>sanitized</article>');
  assert.equal(output.textContent, '');
});

test('non-callable DOMPurify.sanitize also fails closed', () => {
  const { output } = runPreview({ sanitize: true });
  assert.equal(output.innerHTML, 'unchanged');
  assert.match(output.textContent, /DOMPurify/);
});
