import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,mkdir,writeFile,rm,copyFile,symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import net from 'node:net';
let child,root,base,port,cookie;
const username='preview-test-user',password='test-only-password-that-is-long-enough';
async function freePort(){const s=net.createServer();s.listen(0,'127.0.0.1');await once(s,'listening');const p=s.address().port;await new Promise(r=>s.close(r));return p}
before(async()=>{
 root=await mkdtemp(path.join(tmpdir(),'mystery-preview-'));await mkdir(path.join(root,'app'));
 await copyFile(new URL('../server.js',import.meta.url),path.join(root,'server.js'));
 await copyFile(new URL('../csp-reporting.js',import.meta.url),path.join(root,'csp-reporting.js'));
 await writeFile(path.join(root,'app','index.html'),'<!doctype html><title>preview-test</title>');
 await writeFile(path.join(root,'app','asset.css'),'body{}');await writeFile(path.join(root,'outside-secret.txt'),'must-not-leak');
 await symlink(path.join(root,'outside-secret.txt'),path.join(root,'app','leak.txt'));
 port=await freePort();base='http://127.0.0.1:'+port;
 child=spawn(process.execPath,[path.join(root,'server.js')],{cwd:root,env:{...process.env,PORT:String(port),PREVIEW_AUTH_USER:username,PREVIEW_AUTH_PASSWORD:password,RENDER_EXTERNAL_HOSTNAME:'preview-test.onrender.com'},stdio:['ignore','pipe','pipe']});
 await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('server startup timeout')),5000);child.stdout.once('data',()=>{clearTimeout(timer);resolve()});child.once('error',reject);child.once('exit',code=>reject(Error('server exited '+code)))});
 const r=await fetch(base+'/login',{method:'POST',redirect:'manual',headers:{'content-type':'application/x-www-form-urlencoded','x-forwarded-proto':'https',origin:'https://preview-test.onrender.com'},body:new URLSearchParams({username,password})});assert.equal(r.status,303);cookie=r.headers.get('set-cookie').split(';')[0];
});
after(async()=>{if(child&&child.exitCode===null){child.kill('SIGTERM');await once(child,'exit')}if(root)await rm(root,{recursive:true,force:true})});
test('health check is public for GET and HEAD',async()=>{let r=await fetch(base+'/healthz');assert.equal(r.status,200);assert.equal(await r.text(),'ok');r=await fetch(base+'/healthz',{method:'HEAD'});assert.equal(r.status,200)});
test('health check rejects other methods',async()=>{const r=await fetch(base+'/healthz',{method:'POST'});assert.equal(r.status,405);assert.equal(r.headers.get('allow'),'GET, HEAD')});
test('unauthenticated visitor sees login form, not app',async()=>{const r=await fetch(base);assert.equal(r.status,200);assert.match(await r.text(),/name="username"/)});

test('login requires HTTPS and rejects wrong credentials',async()=>{let r=await fetch(base+'/login',{method:'POST',redirect:'manual',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({username,password})});assert.equal(r.status,400);r=await fetch(base+'/login',{method:'POST',redirect:'manual',headers:{'content-type':'application/x-www-form-urlencoded','x-forwarded-proto':'https',origin:'https://preview-test.onrender.com'},body:new URLSearchParams({username,password:'wrong'})});assert.equal(r.status,401)});
test('successful login sets seven-day HttpOnly Secure SameSite=Strict cookie',async()=>{const r=await fetch(base+'/login',{method:'POST',redirect:'manual',headers:{'content-type':'application/x-www-form-urlencoded','x-forwarded-proto':'https',origin:'https://preview-test.onrender.com'},body:new URLSearchParams({username,password})});assert.equal(r.status,303);assert.equal(r.headers.get('location'),'/');const c=r.headers.get('set-cookie');for(const flag of ['HttpOnly','Secure','SameSite=Strict','Max-Age=604800'])assert.ok(c.includes(flag))});
test('root login page sets same-origin Referrer-Policy for Safari form fallback',async()=>{const r=await fetch(base+'/');assert.equal(r.status,200);assert.equal(r.headers.get('referrer-policy'),'same-origin');assert.match(await r.text(),/<form method="post" action="\/login"/)});
test('login page allows same-origin Referer fallback without leaking it cross-origin',async()=>{const r=await fetch(base+'/login');assert.equal(r.status,200);assert.equal(r.headers.get('referrer-policy'),'same-origin');assert.doesNotMatch(await r.text(),/name="referrer" content="no-referrer"/)});
test('login rejects missing and cross-origin Origin headers',async()=>{for(const origin of ['', 'https://attacker.example']){const headers={'content-type':'application/x-www-form-urlencoded','x-forwarded-proto':'https'};if(origin)headers.origin=origin;const r=await fetch(base+'/login',{method:'POST',redirect:'manual',headers,body:new URLSearchParams({username,password})});assert.equal(r.status,403)}});
test('login uses Render external hostname when proxy host headers differ',async()=>{const r=await fetch(base+'/login',{method:'POST',redirect:'manual',headers:{'content-type':'application/x-www-form-urlencoded','x-forwarded-proto':'https','x-forwarded-host':'internal-render-host.local',origin:'https://preview-test.onrender.com'},body:new URLSearchParams({username,password})});assert.equal(r.status,303)});
test('login rejects an Origin that does not match the configured Render hostname',async()=>{const r=await fetch(base+'/login',{method:'POST',redirect:'manual',headers:{'content-type':'application/x-www-form-urlencoded','x-forwarded-proto':'https','x-forwarded-host':'preview-test.onrender.com',origin:'https://attacker.example'},body:new URLSearchParams({username,password})});assert.equal(r.status,403)});
test('login accepts only the explicit Preview public hostname when proxy host headers are internal',async()=>{const r=await fetch(base+'/login',{method:'POST',redirect:'manual',headers:{'content-type':'application/x-www-form-urlencoded','x-forwarded-proto':'https','x-forwarded-host':'internal-render-host.local',origin:'https://mystery-lab-ai-secure-preview.onrender.com'},body:new URLSearchParams({username,password})});assert.equal(r.status,303)});
test('login rejects a sibling Render hostname',async()=>{const r=await fetch(base+'/login',{method:'POST',redirect:'manual',headers:{'content-type':'application/x-www-form-urlencoded','x-forwarded-proto':'https','x-forwarded-host':'internal-render-host.local',origin:'https://other-service.onrender.com'},body:new URLSearchParams({username,password})});assert.equal(r.status,403)});
test('login accepts same-origin Referer when Safari omits Origin',async()=>{const r=await fetch(base+'/login',{method:'POST',redirect:'manual',headers:{'content-type':'application/x-www-form-urlencoded','x-forwarded-proto':'https','referer':'https://mystery-lab-ai-secure-preview.onrender.com/login'},body:new URLSearchParams({username,password})});assert.equal(r.status,303)});
test('login accepts same-origin Referer when Safari sends Origin null',async()=>{const r=await fetch(base+'/login',{method:'POST',redirect:'manual',headers:{'content-type':'application/x-www-form-urlencoded','x-forwarded-proto':'https',origin:'null',referer:'https://mystery-lab-ai-secure-preview.onrender.com/login'},body:new URLSearchParams({username,password})});assert.equal(r.status,303)});
test('login rejects cross-origin Referer when Safari sends Origin null',async()=>{const r=await fetch(base+'/login',{method:'POST',redirect:'manual',headers:{'content-type':'application/x-www-form-urlencoded','x-forwarded-proto':'https',origin:'null',referer:'https://attacker.example/login'},body:new URLSearchParams({username,password})});assert.equal(r.status,403)});
test('login rejects cross-origin Referer when Origin is absent',async()=>{const r=await fetch(base+'/login',{method:'POST',redirect:'manual',headers:{'content-type':'application/x-www-form-urlencoded','x-forwarded-proto':'https','referer':'https://attacker.example/login'},body:new URLSearchParams({username,password})});assert.equal(r.status,403)});
test('login throttling ignores spoofable client-IP headers without locking out the configured account',async()=>{
 for(let i=0;i<160;i++){
  const r=await fetch(base+'/login',{method:'POST',redirect:'manual',headers:{'content-type':'application/x-www-form-urlencoded','x-forwarded-proto':'https','cf-connecting-ip':'198.51.100.'+(i%200+1),'x-forwarded-for':'203.0.113.'+(i%200+1),origin:'https://preview-test.onrender.com'},body:new URLSearchParams({username:'rotating-user-'+i,password:'wrong'})});
  assert.equal(r.status,401,'unknown usernames must not consume the configured account lockout budget');
 }
 const valid=await fetch(base+'/login',{method:'POST',redirect:'manual',headers:{'content-type':'application/x-www-form-urlencoded','x-forwarded-proto':'https',origin:'https://preview-test.onrender.com'},body:new URLSearchParams({username,password})});
 assert.equal(valid.status,303,'rotating spoofed forwarding headers and usernames must not block the valid account');
});

test('login throttles repeated failures for the same username',async()=>{const throttleUser=username;for(let i=0;i<5;i++){const r=await fetch(base+'/login',{method:'POST',redirect:'manual',headers:{'content-type':'application/x-www-form-urlencoded','x-forwarded-proto':'https',origin:'https://preview-test.onrender.com'},body:new URLSearchParams({username:throttleUser,password:'wrong'})});assert.equal(r.status,401)}const blocked=await fetch(base+'/login',{method:'POST',redirect:'manual',headers:{'content-type':'application/x-www-form-urlencoded','x-forwarded-proto':'https',origin:'https://preview-test.onrender.com'},body:new URLSearchParams({username:throttleUser,password})});assert.equal(blocked.status,429);assert.ok(blocked.headers.get('retry-after'));});

test('valid session serves app and assets without resubmitting credentials',async()=>{const r=await fetch(base,{headers:{Cookie:cookie,'x-forwarded-proto':'https',origin:'https://preview-test.onrender.com'}});assert.equal(r.status,200);assert.match(await r.text(),/preview-test/);assert.equal(r.headers.get('referrer-policy'),'same-origin');assert.equal(r.headers.get('cache-control'),'no-store');assert.equal(r.headers.get('x-content-type-options'),'nosniff');assert.equal(r.headers.get('x-frame-options'),'DENY');assert.equal(r.headers.get('cross-origin-resource-policy'),'same-origin');assert.ok(r.headers.get('content-security-policy-report-only'));assert.equal(r.headers.get('strict-transport-security'),'max-age=31536000; includeSubDomains');const a=await fetch(base+'/asset.css',{headers:{Cookie:cookie}});assert.equal(a.status,200);assert.match(a.headers.get('content-type'),/^text\/css/)});
test('missing, malformed and tampered cookies do not authorize',async()=>{for(const c of ['', 'ml_preview_session=bad',cookie.replace(/.$/,'x')]){const r=await fetch(base,{headers:c?{Cookie:c}:{}});assert.match(await r.text(),/name="password"/)}});
test('only GET and HEAD are allowed after authentication',async()=>{const r=await fetch(base,{method:'POST',headers:{Cookie:cookie}});assert.equal(r.status,405);assert.equal(r.headers.get('allow'),'GET, HEAD')});
test('logout rejects cross-origin and unauthenticated requests',async()=>{const cross=await fetch(base+'/logout',{method:'POST',redirect:'manual',headers:{Cookie:cookie,'x-forwarded-proto':'https',origin:'https://attacker.example'}});assert.equal(cross.status,403);const unauth=await fetch(base+'/logout',{method:'POST',redirect:'manual',headers:{'x-forwarded-proto':'https',origin:'https://preview-test.onrender.com'}});assert.equal(unauth.status,401)});
test('logout clears cookie and redirects to login',async()=>{const r=await fetch(base+'/logout',{method:'POST',redirect:'manual',headers:{Cookie:cookie,'x-forwarded-proto':'https',origin:'https://preview-test.onrender.com'}});assert.equal(r.status,303);assert.equal(r.headers.get('location'),'/login');assert.match(r.headers.get('set-cookie'),/Max-Age=0/)});
test('dotfiles, traversal and symlink escapes are blocked',async()=>{const h={Cookie:cookie};assert.equal((await fetch(base+'/.env',{headers:h})).status,404);assert.equal((await fetch(base+'/%2e%2e/server.js',{headers:h})).status,404);assert.equal((await fetch(base+'/%5c..%5cserver.js',{headers:h})).status,404);const r=await fetch(base+'/leak.txt',{headers:h});assert.equal(r.status,404);assert.doesNotMatch(await r.text(),/must-not-leak/)});
test('malformed percent encoding is rejected',async()=>{const r=await fetch(base+'/%E0%A4%A',{headers:{Cookie:cookie}});assert.equal(r.status,400)});
test('authenticated HEAD returns headers without body',async()=>{const r=await fetch(base,{method:'HEAD',headers:{Cookie:cookie}});assert.equal(r.status,200);assert.match(r.headers.get('content-type'),/^text\/html/);assert.equal(await r.text(),'')});



test('Safari logout accepts Origin null with same-origin Referer',async()=>{const r=await fetch(base+'/logout',{method:'POST',redirect:'manual',headers:{Cookie:cookie,'x-forwarded-proto':'https',origin:'null',referer:'https://preview-test.onrender.com/'} });assert.equal(r.status,303);assert.equal(r.headers.get('location'),'/login');assert.match(r.headers.get('set-cookie'),/Max-Age=0/)});
test('Safari logout rejects Origin null with cross-origin Referer',async()=>{const r=await fetch(base+'/logout',{method:'POST',redirect:'manual',headers:{Cookie:cookie,'x-forwarded-proto':'https',origin:'null',referer:'https://attacker.example/'} });assert.equal(r.status,403)});

test('authenticated HTML includes a visible same-origin POST logout control',async()=>{const r=await fetch(base,{headers:{Cookie:cookie,'x-forwarded-proto':'https'}});assert.equal(r.status,200);const html=await r.text();assert.match(html,/<form class="ml-preview-logout" method="post" action="\/logout"/i);assert.match(html,/aria-label="ログアウト"/);assert.match(html,/class="ml-preview-logout"/);assert.match(html,/<style nonce="[^"]+">[\s\S]*?\.ml-preview-logout button/);assert.doesNotMatch(html.match(/<form class="ml-preview-logout"[\s\S]*?<\/form>/)?.[0]||'',/\sstyle=/i);assert.match(html,/ログアウト/)});


test('CSP report route validates method, content type, JSON and body size',async()=>{
 let r=await fetch(base+'/csp-report',{method:'GET'});assert.equal(r.status,405);assert.equal(r.headers.get('allow'),'POST');
 r=await fetch(base+'/csp-report',{method:'POST',headers:{'content-type':'text/plain'},body:'{}'});assert.equal(r.status,415);
 r=await fetch(base+'/csp-report',{method:'POST',headers:{'content-type':'application/json'},body:'{' });assert.equal(r.status,400);
 r=await fetch(base+'/csp-report',{method:'POST',headers:{'content-type':'application/json'},body:'"'+'x'.repeat(16*1024)+'"'});assert.equal(r.status,413);
 r=await fetch(base+'/csp-report',{method:'POST',headers:{'content-type':'application/csp-report'},body:JSON.stringify({'csp-report':{'document-uri':'https://example.test/path?private=1','blocked-uri':'https://cdn.example/a.js?token=hidden','effective-directive':'script-src'}})});assert.equal(r.status,204);
});

test('authenticated HTML receives a fresh CSP nonce on inline script and style blocks',async()=>{
 const htmlFile=path.join(root,'app','nonce-test.html');await writeFile(htmlFile,'<!doctype html><html><head><style>.x{color:red}</style></head><body><script>window.ok=true</script><script src="/asset.js"></script></body></html>');
 const r=await fetch(base+'/nonce-test.html',{headers:{Cookie:cookie,'x-forwarded-proto':'https'}});assert.equal(r.status,200);
 const policy=r.headers.get('content-security-policy-report-only');const nonce=policy.match(/'nonce-([^']+)'/);assert.ok(nonce);
 const html=await r.text();assert.ok(html.includes('<style nonce="'+nonce[1]+'">'));assert.ok(html.includes('<script nonce="'+nonce[1]+'">window.ok=true'));assert.ok(html.includes('<script src="/asset.js"></script>'));assert.ok(!html.includes('<script src="/asset.js" nonce='));
 const second=await fetch(base+'/nonce-test.html',{headers:{Cookie:cookie,'x-forwarded-proto':'https'}});assert.notEqual(second.headers.get('content-security-policy-report-only').match(/'nonce-([^']+)'/)[1],nonce[1]);
});

test('unauthenticated login page receives a matching response nonce',async()=>{
 const r=await fetch(base+'/login');assert.equal(r.status,200);const policy=r.headers.get('content-security-policy-report-only');const nonce=policy.match(/'nonce-([^']+)'/);assert.ok(nonce);const html=await r.text();assert.ok(html.includes('<style nonce="'+nonce[1]+'">'));
});

test('CSP report receiver applies a global bounded request rate',async()=>{
 for(let i=0;i<119;i++){
  const r=await fetch(base+'/csp-report',{method:'POST',headers:{'content-type':'application/json'},body:'{}'});
  assert.equal(r.status,204);
 }
 const limited=await fetch(base+'/csp-report',{method:'POST',headers:{'content-type':'application/json'},body:'{}'});
 assert.equal(limited.status,429);assert.ok(Number(limited.headers.get('retry-after'))>=1);
});
