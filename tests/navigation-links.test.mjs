import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const appDir = path.join(here, '../app');

for (const page of ['research-intelligence.html', 'creator-intelligence.html']) {
  test(`${page} provides a visible relative link back to Office`, () => {
    const html = fs.readFileSync(path.join(appDir, page), 'utf8');
    assert.ok(html.includes('<a href="index.html">← Office</a>'));
  });
}

test('Office exposes the operational hub and the hub links to the existing workspaces', () => {
  const office = fs.readFileSync(path.join(appDir, 'index.html'), 'utf8');
  const hub = fs.readFileSync(path.join(appDir, 'operating-hub.html'), 'utf8');
  assert.ok(office.includes('href="operating-hub.html"'));
  assert.ok(office.includes('実際の調査・市場/顧客/競合記録'));
  assert.ok(hub.includes('href="research-intelligence.html"'));
  assert.ok(hub.includes('href="creator-intelligence.html"'));
  for (const stage of ['Research Intelligence', 'Marketing Intelligence', 'Strategy & Planning', 'Production Handoff', 'Performance & Learning']) {
    assert.ok(hub.includes(stage), `missing workflow stage: ${stage}`);
  }
});
