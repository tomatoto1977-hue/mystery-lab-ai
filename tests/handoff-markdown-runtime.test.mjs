import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const html = fs.readFileSync(path.join(here, '../app/research-intelligence.html'), 'utf8');
const script = (html.match(/<script\\b[^>]*>([\\s\\S]*?)<\\/script>/i) || [])[1];
assert.ok(script, 'Research Intelligence inline script exists');

function extractFunction(name) {
  const match = new RegExp('(?:async\\\\s+)?function\\\\s+' + name + '\\\\s*\\\\(').exec(script);
  assert.ok(match, 'function exists: ' + name);
  const start = script.indexOf('{', match.index);
  let depth = 0, quote = null, escaped = false, lineComment = false, blockComment = false;
  for (let i = start; i < script.length; i++) {
    const c = script[i], next = script[i + 1];
    if (lineComment) { if (c === '\\n') lineComment = false; continue; }
    if (blockComment) { if (c === '*' && next === '/') { blockComment = false; i++; } continue; }
    if (quote) {
      if (escaped) escaped = false;
      else if (c === '\\\\') escaped = true;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === '/' && next === '/') { lineComment = true; i++; continue; }
    if (c === '/' && next === '*') { blockComment = true; i++; continue; }
    if (c === "'" || c === '"' || c === '\\\\`') { quote = c; continue; }
    if (c === '{') depth++;
    if (c === '}' && --depth === 0) return script.slice(match.index, i + 1);
  }
  throw new Error('Unclosed function: ' + name);
}

function load(name) {
  return vm.runInNewContext('(' + extractFunction(name) + ')');
}

test('Markdown cell escaping neutralizes pipes and preserves literal backslashes', () => {
  const markdownCell = load('markdownCell');
  assert.equal(markdownCell('a|b\\\\c'), 'a\\\\|b\\\\\\\\c');
});

test('Markdown cell escaping normalizes CRLF and LF without retaining row breaks', () => {
  const markdownCell = load('markdownCell');
  assert.equal(markdownCell('first\\r\\nsecond\\nthird'), 'first second third');
});

test('Markdown block escaping neutralizes CommonMark punctuation', () => {
  const markdownBlock = load('markdownBlock');
  assert.equal(markdownBlock('heading # *link* [x](url)'), 'heading \\\\# \\\\*link\\\\* \\\\[x\\\\]\\\\(url\\\\)');
});

test('Markdown block escaping handles CRLF, lone CR, LF, and null input', () => {
  const markdownBlock = load('markdownBlock');
  assert.equal(markdownBlock('one\\r\\ntwo\\rlast\\nend'), 'one two last end');
  assert.equal(markdownBlock(null), '');
});
