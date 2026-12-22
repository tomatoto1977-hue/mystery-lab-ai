'use strict';

const MAX_REPORT_BYTES = 16 * 1024;
const MAX_REPORTS_PER_REQUEST = 20;
const MAX_REPORT_REQUESTS_PER_WINDOW = 120;
const REPORT_WINDOW_MS = 60 * 1000;

function createWindowLimiter(limit = MAX_REPORT_REQUESTS_PER_WINDOW, windowMs = REPORT_WINDOW_MS, clock = Date.now) {
  let startedAt = clock();
  let count = 0;
  return function allow() {
    const now = clock();
    if (now - startedAt >= windowMs || now < startedAt) { startedAt = now; count = 0; }
    if (count >= limit) return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((windowMs - (now - startedAt)) / 1000)) };
    count += 1;
    return { allowed: true, retryAfterSeconds: 0 };
  };
}

function safeUrl(value) {
  if (typeof value !== 'string' || value.length > 4096) return '';
  try {
    const u = new URL(value);
    if (!['http:', 'https:'].includes(u.protocol)) return '';
    return (u.origin + u.pathname).slice(0, 512);
  } catch {
    return '';
  }
}

function clip(value, max = 160) {
  return typeof value === 'string' ? value.replace(/[\r\n\t]/g, ' ').slice(0, max) : '';
}

function normalizeOne(item) {
  const r = item && typeof item === 'object' ? item : {};
  const body = r['csp-report'] && typeof r['csp-report'] === 'object'
    ? r['csp-report']
    : (r.body && typeof r.body === 'object' ? r.body : r);
  return {
    type: clip(r.type || 'csp-violation', 40),
    document: safeUrl(body['document-uri'] || body.documentURL || body.documentURL),
    blocked: safeUrl(body['blocked-uri'] || body.blockedURL),
    directive: clip(body['effective-directive'] || body.effectiveDirective || body['violated-directive'] || body.violatedDirective, 100),
    disposition: clip(body.disposition, 20),
    source: safeUrl(body['source-file'] || body.sourceFile),
    line: Number.isSafeInteger(Number(body['line-number'] || body.lineNumber)) ? Number(body['line-number'] || body.lineNumber) : 0
  };
}

function normalizePayload(payload) {
  const rows = Array.isArray(payload) ? payload : [payload];
  return rows.slice(0, MAX_REPORTS_PER_REQUEST).map(normalizeOne);
}

function readReport(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let settled = false;
    req.on('data', chunk => {
      if (settled) return;
      size += chunk.length;
      if (size > MAX_REPORT_BYTES) {
        settled = true;
        reject(Object.assign(new Error('report too large'), { statusCode: 413 }));
        req.resume();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (settled) return;
      const raw = Buffer.concat(chunks).toString('utf8');
      try {
        const payload = JSON.parse(raw);
        resolve(normalizePayload(payload));
      } catch {
        reject(Object.assign(new Error('invalid report'), { statusCode: 400 }));
      }
    });
    req.on('error', error => {
      if (!settled) reject(error);
    });
  });
}

module.exports = { MAX_REPORT_BYTES, MAX_REPORT_REQUESTS_PER_WINDOW, normalizePayload, readReport, safeUrl, createWindowLimiter };
