import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const appDir=new URL('../app/',import.meta.url);
const pages=[
  'index.html',
  'creator-intelligence.html',
  'research-intelligence.html',
  'video-studio.html',
  'Mystery_Lab_AI_safe-demo_v1.1.html'
];

for(const page of pages){
  test(`${page} exposes a native same-origin POST logout control`,async()=>{
    const html=await readFile(new URL(page,appDir),'utf8');
    assert.match(html,/<form\\b[^>]*method=["']post["'][^>]*action=["']\\/logout["'][^>]*>/i);
    assert.match(html,/<button\\b[^>]*type=["']submit["'][^>]*>ログアウト<\\/button>/i);
  });
}
