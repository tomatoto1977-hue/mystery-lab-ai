import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const html = fs.readFileSync(new URL('../app/creator-intelligence.html', import.meta.url), 'utf8');

function extractFunction(name) {
  const marker = 'function ' + name + '(';
  const start = html.indexOf(marker);
  assert.notEqual(start, -1, 'missing application function: ' + name);
  const open = html.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < html.length; i++) {
    if (html[i] === '{') depth++;
    if (html[i] === '}') {
      depth--;
      if (depth === 0) return html.slice(start, i + 1);
    }
  }
  throw new Error('unterminated application function: ' + name);
}

const buildChannelCsv = new Function(extractFunction('buildChannelCsv') + '; return buildChannelCsv;')();
const safeDownloadFilename = new Function(extractFunction('safeDownloadFilename') + '; return safeDownloadFilename;')();

test('CSV export emits UTF-8 BOM, stable header, and CRLF rows', () => {
  const csv = buildChannelCsv([]);
  assert.ok(csv.startsWith('\ufeff"channel","url","niche"'));
  assert.ok(csv.includes('"checked_at","format"'));
  assert.ok(csv.endsWith('"checked_at","format"'));
  assert.ok(!csv.includes('\n\n'));
});

test('CSV export quotes commas, quotes, and embedded line breaks', () => {
  const csv = buildChannelCsv([{name:'A, "B"\nC',url:'https://example.com/@a',niche:'mystery',monthlyViews:1200,metricPeriod:'2026-12',metricSource:'manual',metricUrl:'https://example.com/source',metricKind:'observed',metricDate:'2026-12-12',format:'Shorts'}]);
  assert.ok(csv.includes('"A, ""B""\nC"'));
  assert.ok(csv.includes('"https://example.com/@a"'));
  assert.ok(csv.includes('\r\n'));
});

test('CSV export neutralizes spreadsheet formula prefixes', () => {
  const csv = buildChannelCsv([{name:' =HYPERLINK("https://bad.example")',url:'https://example.com/@safe',niche:'+cmd',monthlyViews:'-1',metricPeriod:'@SUM(A1:A2)',metricSource:'manual',metricUrl:'https://example.com/source',metricKind:'observed',metricDate:'2026-12-12',format:'Shorts'}]);
  assert.ok(csv.includes('"\' =HYPERLINK(""https://bad.example"")"'));
  assert.ok(csv.includes("\"'+cmd\""));
  assert.ok(csv.includes("\"'-1\""));
  assert.ok(csv.includes('"\'@SUM(A1:A2)"'));
});

test('download filenames remove path separators, reserved characters, and leading dots', () => {
  assert.equal(safeDownloadFilename('../folder\\bad:name?.csv'), '_folder_bad_name_.csv');
  assert.equal(safeDownloadFilename(''), 'download');
});

test('download filenames are bounded to 120 characters', () => {
  assert.equal(safeDownloadFilename('x'.repeat(200)).length, 120);
});


test('CSV export preserves Japanese channel metadata across all ten columns', () => {
  const channel = {
    name:'あるごめとりい',
    url:'https://www.youtube.com/@fixture',
    niche:'未解決事件・実話犯罪・ミステリー・怖い話',
    monthlyViews:7731090,
    metricPeriod:'2026-11-11〜2026-12-10',
    metricSource:'Digital Creators',
    metricUrl:'https://example.com/source',
    metricKind:'estimated',
    metricDate:'2026-12-10',
    format:'長尺中心'
  };
  const csv = buildChannelCsv([channel]);
  const lines = csv.replace(/^\ufeff/, '').split('\r\n');
  assert.equal(lines.length, 2);
  assert.equal((lines[0].match(/,/g) || []).length + 1, 10);
  assert.ok(csv.includes('"あるごめとりい"'));
  assert.ok(csv.includes('"未解決事件・実話犯罪・ミステリー・怖い話"'));
  assert.ok(csv.includes('"2026-11-11〜2026-12-10"'));
  assert.ok(csv.includes('"estimated"'));
  assert.ok(csv.includes('"長尺中心"'));
});
