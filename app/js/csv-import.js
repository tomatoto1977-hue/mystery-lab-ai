(function (root, factory) {
  const parser = typeof module === 'object' && module.exports
    ? require('../vendor/papaparse.min.js')
    : root && root.Papa;
  const api = factory(parser);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.MysteryLabCsv = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Papa) {
  'use strict';
  function parse(text, limits) {
    const opt = Object.assign({ maxRows: 10000, maxColumns: 80, maxFieldLength: 200000 }, limits || {});
    if (typeof text !== 'string') throw new TypeError('CSV input must be text');
    if (text.length > 5 * 1024 * 1024) throw new Error('CSV exceeds 5MB');
    if (!Papa || typeof Papa.parse !== 'function') throw new Error('Papa Parse is unavailable');
    const result = Papa.parse(text, {
      header: true,
      dynamicTyping: false,
      worker: false,
      skipEmptyLines: 'greedy',
      transformHeader: header => {
        const name = String(header).trim();
        if (['__proto__', 'prototype', 'constructor'].includes(name)) throw new Error('CSV contains a reserved column name');
        return name;
      }
    });
    const headers = result.meta && Array.isArray(result.meta.fields) ? result.meta.fields : [];
    if (result.errors && result.errors.length) {
      const widthError = result.errors.find(error => error && error.code === 'TooManyFields');
      if (widthError && headers.length) {
        const rowNumber = Number.isInteger(widthError.row) ? widthError.row + 2 : 2;
        throw new Error('CSV row ' + rowNumber + ' has too many fields; expected ' + headers.length);
      }
      const first = result.errors[0];
      throw new Error('CSV parse error (' + first.code + '): ' + first.message);
    }
    if (!headers.length || headers.some(value => !String(value).trim())) throw new Error('CSV header contains an empty column');
    if (result.meta && result.meta.renamedHeaders) throw new Error('CSV contains duplicate column headers');
    if (headers.length > opt.maxColumns) throw new Error('CSV has too many columns');
    if (!Array.isArray(result.data) || result.data.length > opt.maxRows) throw new Error('CSV has too many rows');
    const seen = new Set();
    for (const header of headers) {
      if (seen.has(header)) throw new Error('CSV contains duplicate column: ' + header);
      seen.add(header);
    }
    const rows = result.data.filter(row => row && Object.values(row).some(value => String(value ?? '').length));
    for (let i = 0; i < rows.length; i++) {
      if (Array.isArray(rows[i].__parsed_extra) && rows[i].__parsed_extra.length) {
        throw new Error('CSV row ' + (i + 2) + ' has too many fields; expected ' + headers.length);
      }
      for (const value of Object.values(rows[i])) {
        if (String(value ?? '').length > opt.maxFieldLength) throw new Error('CSV row ' + (i + 2) + ' contains a field that is too long');
      }
      if (Object.keys(rows[i]).length !== headers.length) throw new Error('CSV row ' + (i + 2) + ' has an invalid field count');
    }
    return { headers, rows };
  }
  return Object.freeze({ parse });
});
