(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.CreatorResearchHandoffs = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const MAX_BYTES = 5 * 1024 * 1024;
  const MAX_RECORDS = 1000;
  const isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  const text = (v, max = 20000, required = false) =>
    typeof v === 'string' && v.length <= max && (!required || v.trim().length > 0);
  const list = (v, max = 500) => Array.isArray(v) && v.length <= max;
  const safeJson = v => JSON.parse(JSON.stringify(v));

  function utf8Length(value) {
    let bytes = 0;
    for (let i = 0; i < value.length; i++) {
      const c = value.charCodeAt(i);
      if (c < 0x80) bytes++;
      else if (c < 0x800) bytes += 2;
      else if (c >= 0xd800 && c <= 0xdbff && i + 1 < value.length && value.charCodeAt(i + 1) >= 0xdc00 && value.charCodeAt(i + 1) <= 0xdfff) { bytes += 4; i++; }
      else bytes += 3;
      if (bytes > MAX_BYTES) return bytes;
    }
    return bytes;
  }

  function validatePayload(x) {
    if (!isObject(x) || x.schema_version !== 1 || x.type !== 'mystery-lab-research-handoff') return false;
    let serialized;
    try { serialized = JSON.stringify(x); } catch { return false; }
    if (utf8Length(serialized) > MAX_BYTES) return false;
    if (!isObject(x.handoff) || !isObject(x.strategy) || !isObject(x.research) || !isObject(x.provenance)) return false;
    const h = x.handoff, s = x.strategy, r = x.research, p = x.provenance;
    if (!text(h.id, 160, true) || !text(h.title, 500, true) ||
        !text(s.id, 160, true) || !text(s.title, 500, true) ||
        !text(p.application, 160, true) || !text(p.case_id, 160, true) ||
        !text(p.handoff_id, 160, true) || p.handoff_id !== h.id) return false;
    for (const k of ['status','format','hook','outline','scenes','assets','narration','captions','cta','metadata','qa']) {
      if (h[k] !== undefined && !text(h[k], 30000)) return false;
    }
    for (const k of ['status','segment','problem','alternative','promise','differentiator','channel','kpi','kpi_definition','baseline','target','measurement_window','stop_rule','falsification','experiment_question','experiment_variable','experiment_comparison','experiment_sample']) {
      if (s[k] !== undefined && !text(s[k], 20000)) return false;
    }
    if (r.case !== null && r.case !== undefined && !isObject(r.case)) return false;
    for (const k of ['sources','customer_insights','market_observations','kpi_results','learning_records']) {
      if (r[k] !== undefined && (!list(r[k]) || !r[k].every(isObject))) return false;
    }
    for (const k of ['source_ids','insight_ids']) {
      if (p[k] !== undefined && (!list(p[k], 2000) || !p[k].every(v => text(v, 160, true)))) return false;
    }
    if (r.sources && !r.sources.every(v => text(v.id,160,true))) return false;
    if (r.customer_insights && !r.customer_insights.every(v => text(v.id,160,true))) return false;
    return true;
  }

  function validateCollection(rows) {
    if (!list(rows, MAX_RECORDS)) return null;
    const ids = new Set();
    const out = [];
    for (const row of rows) {
      if (!validatePayload(row) || ids.has(row.handoff.id)) return null;
      ids.add(row.handoff.id);
      out.push(safeJson(row));
    }
    return out;
  }

  function merge(existing, incoming) {
    const base = validateCollection(existing);
    const add = validateCollection(incoming);
    if (!base || !add) return { ok: false, error: 'invalid_collection' };
    const byId = new Map(base.map(x => [x.handoff.id, x]));
    for (const item of add) {
      const id = item.handoff.id;
      if (byId.has(id)) {
        if (JSON.stringify(byId.get(id)) !== JSON.stringify(item)) return { ok: false, error: 'id_conflict', id };
        continue;
      }
      if (byId.size >= MAX_RECORDS) return { ok: false, error: 'limit_exceeded' };
      byId.set(id, item);
    }
    return { ok: true, rows: [...byId.values()], added: byId.size - base.length };
  }

  function read(storage, key) {
    const raw = storage.getItem(key);
    if (raw === null) return [];
    const parsed = JSON.parse(raw);
    const valid = validateCollection(parsed);
    if (!valid) throw new Error('stored Research handoffs are invalid; original data preserved');
    return valid;
  }

  function write(storage, key, rows) {
    const valid = validateCollection(rows);
    if (!valid) throw new Error('invalid Research handoff collection');
    const raw = JSON.stringify(valid);
    const previous = storage.getItem(key);
    try {
      storage.setItem(key, raw);
      if (storage.getItem(key) !== raw) throw new Error('Research handoff storage readback failed');
      return true;
    } catch (error) {
      try {
        if (previous === null) storage.removeItem(key);
        else storage.setItem(key, previous);
        if (storage.getItem(key) !== previous) throw new Error('rollback readback failed');
      } catch {
        throw new Error('Research handoff write failed and rollback could not be verified');
      }
      throw error;
    }
  }

  function csv(rows) {
    const cols = ['handoff_id','title','status','format','strategy_id','strategy_title','case_id','exported_at','payload_json'];
    const quote = value => {
      let s = String(value ?? '');
      if (/^[\s\u0000-\u001f]*[=+\-@]/.test(s)) s = "'" + s;
      return '"' + s.replace(/"/g, '""') + '"';
    };
    const data = rows.map(x => [
      x.handoff.id, x.handoff.title, x.handoff.status, x.handoff.format,
      x.strategy.id, x.strategy.title, x.provenance.case_id, x.exported_at,
      JSON.stringify(x)
    ]);
    return '\ufeff' + [cols, ...data].map(row => row.map(quote).join(',')).join('\r\n');
  }

  return { MAX_BYTES, MAX_RECORDS, validatePayload, validateCollection, merge, read, write, csv };
});
