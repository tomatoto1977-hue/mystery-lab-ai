import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const htmlFiles = [
  'app/index.html',
  'app/Mystery_Lab_AI_safe-demo_v1.1.html',
  'app/creator-intelligence.html',
  'app/research-intelligence.html',
  'app/video-studio.html'
];

function stripBlockAndWholeLineComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
}

test('application scripts do not introduce unreviewed active network APIs', async () => {
  for (const file of htmlFiles) {
    const html = await readFile(new URL('../' + file, import.meta.url), 'utf8');
    const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)];
    let executable = '';

    for (const match of scripts) {
      const src = match[1].match(/\bsrc\s*=\s*["']([^"']+)["']/i)?.[1];
      if (!src) {
        executable += '\n' + match[2];
      } else if (!/^https?:\/\//i.test(src) && !src.includes('/vendor/')) {
        const localPath = new URL('../app/' + src.replace(/^\.?\//, ''), import.meta.url);
        executable += '\n' + await readFile(localPath, 'utf8');
      }
    }

    const active = stripBlockAndWholeLineComments(executable);
    for (const pattern of [
      /\bfetch\s*\(/,
      /\bXMLHttpRequest\b/,
      /\bWebSocket\s*\(/,
      /\bEventSource\s*\(/,
      /\bnavigator\.sendBeacon\s*\(/
    ]) {
      assert.doesNotMatch(active, pattern, file + ': network API requires explicit review');
    }
  }
});

test('Safe Demo keeps the external AI provider call disabled before its legacy sample code', async () => {
  const html = await readFile(new URL('../app/Mystery_Lab_AI_safe-demo_v1.1.html', import.meta.url), 'utf8');
  const fn = html.match(/async function callGeminiForStep\s*\([^)]*\)\s*\{([\s\S]*?)\n\s*\}/);
  assert.ok(fn, 'expected the Safe Demo provider adapter');
  assert.match(fn[1], /throw new Error\(['"]安全デモ版では外部API接続を停止しています/);
  assert.doesNotMatch(html, /generativelanguage\.googleapis\.com|state\.apiKey\.trim\(\)/, 'legacy provider endpoint and key access must not remain in the safe demo');
});


test('CSV import passes local file text to Papa Parse without URL download mode', async () => {
  const source = await readFile(new URL('../app/js/csv-import.js', import.meta.url), 'utf8');
  assert.match(source, /Papa\.parse\(text,/);
  assert.doesNotMatch(source, /download\s*:\s*true/);
});
