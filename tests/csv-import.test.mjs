import test from 'node:test';
import assert from 'node:assert/strict';
import csv from '../app/js/csv-import.js';

test('parses BOM, CRLF, escaped quotes and embedded newlines', () => {
  const result = csv.parse('\uFEFFid,title,note\r\n1,"A, B","line 1\r\nline 2"\r\n2,"He said ""yes""",ok');
  assert.deepEqual(result.headers, ['id', 'title', 'note']);
  assert.equal(result.rows[0].title, 'A, B');
  assert.equal(result.rows[0].note, 'line 1\r\nline 2');
  assert.equal(result.rows[1].title, 'He said "yes"');
});

test('rejects malformed quote sequences and row widths', () => {
  assert.throws(() => csv.parse('id,title\n1,"broken'), /unterminated/);
  assert.throws(() => csv.parse('id,title\n1,a,b'), /expected 2/);
  assert.throws(() => csv.parse('id,id\n1,2'), /duplicate column/);
});

test('rejects reserved headers and excessive input', () => {
  assert.throws(() => csv.parse('__proto__,id\nx,1'), /reserved/);
  assert.throws(() => csv.parse('id,title\n' + 'x,y\n'.repeat(4), { maxRows: 2 }), /too many rows/);
});

test('does not coerce spreadsheet-looking values', () => {
  const result = csv.parse('id,title\n1,=1+1');
  assert.equal(result.rows[0].title, '=1+1');
});
