import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const expected = [
  { file: 'app/index.html', inlineScripts: 1, styleBlocks: 1, styleAttributes: 16 },
  { file: 'app/Mystery_Lab_AI_safe-demo_v1.1.html', inlineScripts: 1, styleBlocks: 1, styleAttributes: 16 },
  { file: 'app/creator-intelligence.html', inlineScripts: 2, styleBlocks: 1, styleAttributes: 4 },
  { file: 'app/research-intelligence.html', inlineScripts: 1, styleBlocks: 1, styleAttributes: 3 },
  { file: 'app/video-studio.html', inlineScripts: 1, styleBlocks: 1, styleAttributes: 2 }
];

const approvedRemoteAssets = new Set([
  'https://cdn.tailwindcss.com/3.4.17',
  'https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js',
  'https://unpkg.com/lucide@0.460.0/dist/umd/lucide.min.js',
  'https://fonts.googleapis.com',
  'https://fonts.gstatic.com',
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=M+PLUS+Rounded+1c:wght@400;500;700;800&display=swap'
]);

test('CSP readiness inventory stays within the reviewed five-page baseline', async () => {
  for (const item of expected) {
    const html = await readFile(new URL('../' + item.file, import.meta.url), 'utf8');
    const inlineScripts = [...html.matchAll(/<script\\b([^>]*)>([\\s\\S]*?)<\\/script\\s*>/gi)]
      .filter((match) => !/\\bsrc\\s*=/.test(match[1]) && match[2].trim()).length;
    const styleBlocks = [...html.matchAll(/<style\\b/gi)].length;
    const styleAttributes = [...html.matchAll(/\\sstyle\\s*=/gi)].length;

    assert.equal(inlineScripts, item.inlineScripts, item.file + ': inline script inventory changed; re-review CSP');
    assert.equal(styleBlocks, item.styleBlocks, item.file + ': style block inventory changed; re-review CSP');
    assert.equal(styleAttributes, item.styleAttributes, item.file + ': style attribute inventory changed; re-review CSP');

    assert.doesNotMatch(html, /\\son[a-z]+\\s*=/i, item.file + ': inline event handler attribute requires security review');
    assert.doesNotMatch(html, /<iframe\\b/i, item.file + ': iframe requires security review');

    const tags = [...html.matchAll(/<(?:script|link)\\b([^>]*)>/gi)];
    for (const tag of tags) {
      const url = tag[1].match(/\\b(?:src|href)\\s*=\\s*["']([^"']+)["']/i)?.[1];
      if (!url || !/^https?:\\/\\//i.test(url)) continue;
      assert.ok(approvedRemoteAssets.has(url), item.file + ': unreviewed external asset ' + url);
    }
  }
});
