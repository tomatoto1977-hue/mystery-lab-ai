(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.MysteryLabCsv = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  function parse(text, limits) {
    const opt = Object.assign({ maxRows: 10000, maxColumns: 80, maxFieldLength: 200000 }, limits || {});
    if (typeof text !== 'string') throw new TypeError('CSV input must be text');
    if (text.length > 5 * 1024 * 1024) throw new Error('CSV exceeds 5MB');
    text = text.replace(/^\uFEFF/, '');
    const matrix = [];
    let row = [], field = '', quoted = false, afterQuote = false;
    const pushField = () => {
      if (field.length > opt.maxFieldLength) throw new Error('CSV field exceeds the allowed length');
      row.push(field); field = ''; afterQuote = false;
      if (row.length > opt.maxColumns) throw new Error('CSV has too many columns');
    };
    const pushRow = () => {
      pushField();
      if (row.some(value => value.length)) matrix.push(row);
      row = [];
      if (matrix.length > opt.maxRows + 1) throw new Error('CSV has too many rows');
    };
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (quoted) {
        if (ch === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; }
          else { quoted = false; afterQuote = true; }
        } else field += ch;
        continue;
      }
      if (afterQuote && ch !== ',' && ch !== '\r' && ch !== '\n' && ch !== ' ' && ch !== '\t') {
        throw new Error('Unexpected character after closing quote at offset ' + i);
      }
      if (ch === '"' && field.length === 0 && !afterQuote) { quoted = true; continue; }
      if (ch === '"') throw new Error('Unexpected quote in unquoted field at offset ' + i);
      if (ch === ',') { pushField(); continue; }
      if (ch === '\r' || ch === '\n') {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        pushRow(); continue;
      }
      if (afterQuote && (ch === ' ' || ch === '\t')) continue;
      field += ch;
    }
    if (quoted) throw new Error('CSV contains an unterminated quoted field');
    if (field.length || row.length || afterQuote) pushRow();
    if (!matrix.length) throw new Error('CSV is empty');
    const headers = matrix.shift().map(value => value.trim());
    if (!headers.length || headers.some(value => !value)) throw new Error('CSV header contains an empty column');
    const seen = new Set();
    for (const header of headers) {
      if (['__proto__', 'prototype', 'constructor'].includes(header)) throw new Error('CSV contains a reserved column name');
      if (seen.has(header)) throw new Error('CSV contains duplicate column: ' + header);
      seen.add(header);
    }
    const rows = matrix.map((values, index) => {
      if (values.length !== headers.length) throw new Error('CSV row ' + (index + 2) + ' has ' + values.length + ' fields; expected ' + headers.length);
      const item = Object.create(null);
      headers.forEach((header, i) => { item[header] = values[i]; });
      return item;
    });
    return { headers, rows };
  }
  return Object.freeze({ parse });
});
