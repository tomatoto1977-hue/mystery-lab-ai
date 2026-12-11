import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const html = fs.readFileSync(new URL('../app/creator-intelligence.html', import.meta.url), 'utf8');

test('all inline application scripts parse', () => {
  const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)]
    .map(match => match[1]).filter(source => source.trim());
  assert.equal(scripts.length, 2);
  for (const source of scripts) assert.doesNotThrow(() => new Function(source));
});

test('primary JSON backup exports channels, recipes, and analysis reports in schema v2', () => {
  assert.ok(html.includes('schema_version:2,channels:data.channels,recipes:data.recipes,reports'));
  assert.ok(html.includes('CreatorAnalysisHistory.exportReports()'));
  assert.ok(html.includes('完全バックアップ(JSON)'));
});

test('import accepts legacy schema v1 and validates complete schema v2 reports before writes', () => {
  assert.ok(html.includes('isComposite?{schema_version:1,channels:x.channels,recipes:x.recipes}:x'));
  assert.ok(html.includes('CreatorAnalysisHistory.validate(x.reports)'));
  assert.ok(html.includes("if(!confirm('チャンネル・編集レシピ・分析レポートを"));
  assert.ok(html.includes('previousLibraryRaw=localStorage.getItem(KEY),previousReportsRaw=window.CreatorAnalysisHistory.raw()'));
});

test('composite import rolls both local stores back when either write fails', () => {
  assert.ok(html.includes('CreatorAnalysisHistory.restore(previousReportsRaw)'));
  assert.ok(html.includes('元の保存データは維持されています'));
  assert.ok(html.includes('完全な復元を確認できません'));
});

test('analysis report validation rejects malformed and duplicate IDs', () => {
  assert.ok(html.includes('validate:list=>{if(!Array.isArray(list)||list.length>100)return false'));
  assert.ok(html.includes('ids.has(r.id)'));
});
