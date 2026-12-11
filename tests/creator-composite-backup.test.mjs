import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const html = fs.readFileSync(new URL('../app/creator-intelligence.html', import.meta.url), 'utf8');

test('all inline application scripts parse', () => {
  const scripts = [...html.matchAll(/<script\\b[^>]*>([\\s\\S]*?)<\\/script>/gi)]
    .map(match => match[1]).filter(source => source.trim());
  assert.equal(scripts.length, 2);
  for (const source of scripts) assert.doesNotThrow(() => new Function(source));
});

test('primary JSON backup exports channels, recipes, and analysis reports in schema v2', () => {
  assert.match(html, /schema_version:2,channels:data\\.channels,recipes:data\\.recipes,reports/);
  assert.match(html, /CreatorAnalysisHistory\\.exportReports\\(\\)/);
  assert.match(html, /完全バックアップ\\(JSON\\)/);
});

test('import accepts legacy schema v1 and validates complete schema v2 reports before writes', () => {
  assert.match(html, /isComposite\\?\\{schema_version:1,channels:x\\.channels,recipes:x\\.recipes\\}:x/);
  assert.match(html, /CreatorAnalysisHistory\\.validate\\(x\\.reports\\)/);
  assert.match(html, /if\\(!confirm\\(/);
  assert.match(html, /previousLibraryRaw=localStorage\\.getItem\\(KEY\\),previousReportsRaw=window\\.CreatorAnalysisHistory\\.raw\\(\\)/);
});

test('composite import rolls both local stores back when either write fails', () => {
  assert.match(html, /CreatorAnalysisHistory\\.restore\\(previousReportsRaw\\)/);
  assert.match(html, /元の保存データは維持されています/);
  assert.match(html, /完全な復元を確認できません/);
});

test('analysis report validation rejects malformed and duplicate IDs', () => {
  assert.match(html, /validate:list=>\\{if\\(!Array\\.isArray\\(list\\)\\|\\|list\\.length>100\\)return false/);
  assert.match(html, /ids\\.has\\(r\\.id\\)/);
});
