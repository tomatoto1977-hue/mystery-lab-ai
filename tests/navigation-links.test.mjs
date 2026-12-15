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
    assert.match(html, /<a\\b[^>]*href=["']index\\.html["'][^>]*>← Office<\\/a>/);
  });
}
