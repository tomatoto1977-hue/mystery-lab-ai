import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';

const appRoot = new URL('../app/', import.meta.url);

async function htmlFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await htmlFiles(full));
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.html')) files.push(full);
  }
  return files;
}

test('all inline JavaScript blocks in app HTML parse without execution', async () => {
  const files = await htmlFiles(appRoot.pathname);
  assert.ok(files.length > 0, 'expected at least one app HTML file');
  let inlineCount = 0;

  for (const file of files) {
    const html = await readFile(file, 'utf8');
    const scriptTag = /<script\\b([^>]*)>([\\s\\S]*?)<\\/script\\s*>/gi;
    for (const match of html.matchAll(scriptTag)) {
      if (/\\bsrc\\s*=/.test(match[1])) continue;
      const source = match[2].trim();
      if (!source) continue;
      inlineCount += 1;
      assert.doesNotThrow(
        () => new vm.Script(source, { filename: path.relative(appRoot.pathname, file) }),
        `invalid inline script in ${path.relative(appRoot.pathname, file)}`
      );
    }
  }

  assert.ok(inlineCount > 0, 'expected at least one inline JavaScript block');
});
