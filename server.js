'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {readReport,createWindowLimiter}=require('./csp-reporting');
const ROOT=path.resolve(__dirname,'app'),PORT=Number(process.env.PORT||3000),USER=process.env.PREVIEW_AUTH_USER||'',PASSWORD=process.env.PREVIEW_AUTH_PASSWORD||'';
const COOKIE='ml_preview_session',TTL=7*24*60*60,KEY=crypto.createHmac('sha256',PASSWORD).update('mystery-lab-preview-session:'+USER).digest();
const LOGIN_WINDOW_MS=15*60*1000,MAX_LOGIN_FAILURES=5,loginFailures=new Map();
const CSP_REPORT_ONLY="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'; report-uri /csp-report; report-to csp-endpoint";
const REPORTING_ENDPOINTS='csp-endpoint="/csp-report"';
const allowCspReport=createWindowLimiter(120,60*1000);
function cspFor(nonce){return CSP_REPORT_ONLY.replace("script-src 'self'","script-src 'self' 'nonce-"+nonce+"'").replace("style-src 'self'","style-src 'self' 'nonce-"+nonce+"'")}
function addInlineNonces(html,nonce){const token=' nonce="'+nonce+'"';return html.replace(/<script(?![^>]*\bsrc\s*=)([^>]*)>/gi,(tag,attrs)=>'<script'+attrs+token+'>').replace(/<style([^>]*)>/gi,(tag,attrs)=>'<style'+attrs+token+'>')}
const MIME={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.gif':'image/gif','.ico':'image/x-icon','.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf','.map':'application/json; charset=utf-8','.txt':'text/plain; charset=utf-8','.csv':'text/csv; charset=utf-8'};
function safeEqual(a,b){const x=Buffer.from(String(a),'utf8'),y=Buffer.from(String(b),'utf8');return x.length===y.length&&crypto.timingSafeEqual(x,y)}
function sign(exp){return crypto.createHmac('sha256',KEY).update('v1.'+exp).digest('base64url')}
function validSession(header,now=Math.floor(Date.now()/1000)){
 const jar=Object.fromEntries(String(header||'').split(';').map(v=>{const i=v.indexOf('=');return i<0?['','']:[v.slice(0,i).trim(),v.slice(i+1).trim()]}).filter(v=>v[0]));
 const m=new RegExp('^v1\\.(\\d{10})\\.([A-Za-z0-9_-]{43})$').exec(jar[COOKIE]||'');if(!m)return false;
 const exp=Number(m[1]);return Number.isSafeInteger(exp)&&exp>now&&exp<=now+TTL&&safeEqual(m[2],sign(exp));
}
function sameOrigin(req){
 const forwardedProto=String(req.headers['x-forwarded-proto']||'').split(',')[0].trim().toLowerCase();
 if(forwardedProto!=='https')return false;
 const configuredHost=String(process.env.RENDER_EXTERNAL_HOSTNAME||'').trim().toLowerCase();
 const allowedHosts=new Set(['mystery-lab-ai-secure-preview.onrender.com',configuredHost].filter(Boolean));
 const origin=String(req.headers.origin||'').trim();
 const referer=String(req.headers.referer||'').trim();
 // Safari can send the opaque Origin value "null" for a same-origin form POST.
 // Only in that case, fall back to Referer; reject any explicit non-null Origin that fails validation.
 const candidate=origin&&origin.toLowerCase()!=='null'?origin:referer;
 if(!candidate)return false;
 try{
  const parsed=new URL(candidate);
  return parsed.protocol==='https:'&&allowedHosts.has(parsed.host.toLowerCase());
 }catch{return false}
}
function loginFailureCount(username,now=Date.now()){
 const key=crypto.createHash('sha256').update(String(username)).digest('hex');
 const entry=loginFailures.get(key);
 if(!entry||now-entry.startedAt>=LOGIN_WINDOW_MS)return 0;
 return entry.count;
}
function recordLoginFailure(username,now=Date.now()){
 const key=crypto.createHash('sha256').update(String(username)).digest('hex');
 if(loginFailures.size>=1000&&!loginFailures.has(key)){
  const oldest=loginFailures.keys().next().value;
  if(oldest!==undefined)loginFailures.delete(oldest);
 }
 const previous=loginFailures.get(key);
 const startedAt=!previous||now-previous.startedAt>=LOGIN_WINDOW_MS?now:previous.startedAt;
 const count=!previous||now-previous.startedAt>=LOGIN_WINDOW_MS?1:previous.count+1;
 loginFailures.set(key,{count,startedAt});
 return count;
}


function cookie(value,age){return COOKIE+'='+value+'; Path=/; Max-Age='+age+'; HttpOnly; Secure; SameSite=Strict'}
function send(res,status,body,extra={}){res.writeHead(status,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','Cross-Origin-Resource-Policy':'same-origin','Permissions-Policy':'camera=(), microphone=(), geolocation=()','Content-Security-Policy-Report-Only':CSP_REPORT_ONLY,'Reporting-Endpoints':REPORTING_ENDPOINTS,...extra});res.end(body)}
function sendLogin(res,html,status=200){const nonce=crypto.randomBytes(18).toString('base64');const body=Buffer.from(addInlineNonces(html,nonce),'utf8');res.writeHead(status,{'Content-Type':'text/html; charset=utf-8','Content-Length':body.length,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','X-Frame-Options':'DENY','Cross-Origin-Resource-Policy':'same-origin','Permissions-Policy':'camera=(), microphone=(), geolocation=()','Content-Security-Policy-Report-Only':cspFor(nonce),'Reporting-Endpoints':REPORTING_ENDPOINTS});res.end(body)}
function loginPage(msg=''){return '<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mystery Lab AI ログイン</title><style>body{font:16px -apple-system,BlinkMacSystemFont,sans-serif;background:#fffaf5;color:#493c36;margin:0;padding:24px}.card{max-width:420px;margin:10vh auto;background:white;border:1px solid #eadfd6;border-radius:16px;padding:22px}label{display:block;margin:14px 0 5px;font-size:13px}input{box-sizing:border-box;width:100%;padding:13px;border:1px solid #dfd4cb;border-radius:10px;font:inherit}button{margin-top:18px;padding:12px 18px;border:0;border-radius:10px;background:#f3a8b9;color:#422f33;font-weight:700}.error{color:#9a4040}</style><main class="card"><h1>Mystery Lab AI</h1><p>ログイン後7日間、このブラウザでログイン状態を保持します。</p>'+(msg?'<p class="error">'+msg+'</p>':'')+'<form method="post" action="/login"><label for="username">ユーザー名</label><input id="username" name="username" autocomplete="username" required maxlength="200"><label for="password">パスワード</label><input id="password" name="password" type="password" autocomplete="current-password" required maxlength="1024"><button type="submit">ログイン</button></form></main></html>'}
function readForm(req){return new Promise((resolve,reject)=>{let body='';req.setEncoding('utf8');req.on('data',chunk=>{body+=chunk;if(Buffer.byteLength(body)>4096){reject(Error('too large'));req.destroy()}});req.on('end',()=>resolve(new URLSearchParams(body)));req.on('error',reject)})}
const server=http.createServer(async(req,res)=>{
 if(req.url==='/healthz'){if(!['GET','HEAD'].includes(req.method))return send(res,405,'Method not allowed.',{Allow:'GET, HEAD'});return send(res,200,'ok')}
 if(req.url.split('?')[0]==='/csp-report'){
  if(req.method!=='POST')return send(res,405,'Method not allowed.',{Allow:'POST'});
  const type=String(req.headers['content-type']||'').split(';')[0].trim().toLowerCase();
  if(!['application/csp-report','application/reports+json','application/json'].includes(type))return send(res,415,'Unsupported report content type.');
  try{const reports=await readReport(req);const limit=allowCspReport();if(!limit.allowed)return send(res,429,'Report rate limit exceeded.',{Allow:'POST','Retry-After':String(limit.retryAfterSeconds)});for(const report of reports)process.stdout.write('[csp-report] '+JSON.stringify(report)+'\n');return send(res,204,'');}
  catch(error){return send(res,error.statusCode===413?413:400,error.statusCode===413?'Report too large.':'Invalid report.');}
 }
 if(!USER||PASSWORD.length<20)return send(res,503,'Preview authentication is not configured.');
 if(req.url==='/login'&&req.method==='GET')return sendLogin(res,loginPage());
 if(req.url==='/login'&&req.method==='POST'){
  if(String(req.headers['x-forwarded-proto']||'').split(',')[0].trim().toLowerCase()!=='https')return send(res,400,'HTTPS required.');
  if(!sameOrigin(req))return send(res,403,'Same-origin request required.');
  let f;try{f=await readForm(req)}catch{return send(res,413,'Request too large.')}
  const submittedUser=String(f.get('username')||'');
  if(submittedUser===USER&&loginFailureCount(USER)>=MAX_LOGIN_FAILURES)return send(res,429,'Too many login attempts. Try again later.',{'Retry-After':String(Math.ceil(LOGIN_WINDOW_MS/1000))});
  if(!safeEqual(submittedUser,USER)||!safeEqual(f.get('password')||'',PASSWORD)){
   if(submittedUser===USER)recordLoginFailure(USER);
   return sendLogin(res,loginPage('ユーザー名またはパスワードが違います。'),401);
  }
  loginFailures.delete(crypto.createHash('sha256').update(submittedUser).digest('hex'));
  const exp=Math.floor(Date.now()/1000)+TTL;return send(res,303,'ログインしました。',{Location:'/', 'Set-Cookie':cookie('v1.'+exp+'.'+sign(exp),TTL)});
 }
 if(req.url==='/logout'&&req.method==='POST'){
  if(String(req.headers['x-forwarded-proto']||'').split(',')[0].trim().toLowerCase()!=='https')return send(res,400,'HTTPS required.');
  if(!sameOrigin(req))return send(res,403,'Same-origin request required.');
  if(!validSession(req.headers.cookie))return send(res,401,'Authentication required.');
  const nonce=crypto.randomBytes(18).toString('base64');const cleanupPage='<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ログアウト処理</title><body><main><h1>ログアウトしました</h1><p id="status" role="status">このPreviewのオフラインキャッシュを解除しています…</p></main><script nonce="'+nonce+'">(async()=>{const status=document.getElementById("status");try{if("serviceWorker"in navigator){const regs=await navigator.serviceWorker.getRegistrations();for(const reg of regs){const workers=[reg.active,reg.waiting,reg.installing].filter(Boolean);const ours=reg.scope===location.origin+"/"&&workers.some(w=>new URL(w.scriptURL).pathname===new URL("/sw.js",location.origin).pathname);if(ours){const removed=await reg.unregister();if(!removed)throw new Error("Service Worker unregister returned false");}}const remaining=await navigator.serviceWorker.getRegistrations();const stillRegistered=remaining.some(reg=>reg.scope===location.origin+"/"&&[reg.active,reg.waiting,reg.installing].filter(Boolean).some(w=>new URL(w.scriptURL).pathname===new URL("/sw.js",location.origin).pathname));if(stillRegistered)throw new Error("Research Service Worker remains registered");}if("caches"in window){const keys=await caches.keys();const owned=keys.filter(k=>k.startsWith("mystery-lab-research-shell-"));const results=await Promise.all(owned.map(k=>caches.delete(k)));if(results.some(ok=>!ok))throw new Error("Research cache deletion returned false");const remainingKeys=await caches.keys();if(remainingKeys.some(k=>k.startsWith("mystery-lab-research-shell-")))throw new Error("Research cache remains");}status.textContent="オフラインキャッシュを解除しました。ログイン画面へ移動します。";location.replace("/login");}catch(error){status.textContent="ログアウト済みです。オフラインキャッシュの解除を確認できませんでした。この画面を閉じず、通信可能な状態で再読み込みしてください。";console.error("Preview offline cleanup failed",error);}})();</script></body></html>';
  return send(res,200,cleanupPage,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Set-Cookie':cookie('',0),'Content-Security-Policy-Report-Only':cspFor(nonce)});
 }
 if(!validSession(req.headers.cookie)){if(!['GET','HEAD'].includes(req.method))return send(res,401,'Authentication required.');return sendLogin(res,loginPage())}
 if(!['GET','HEAD'].includes(req.method))return send(res,405,'Method not allowed.',{Allow:'GET, HEAD'});
 let pathname;try{pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname)}catch{return send(res,400,'Bad request.')}
 if(pathname.includes('\\\\')||pathname.split('/').some(p=>p.startsWith('.')))return send(res,404,'Not found.');
 const target=path.resolve(ROOT,'.'+pathname);if(target!==ROOT&&!target.startsWith(ROOT+path.sep))return send(res,404,'Not found.');
 try{let file=target;if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');const stat=fs.statSync(file);if(!stat.isFile())return send(res,404,'Not found.');const rr=fs.realpathSync(ROOT),rf=fs.realpathSync(file);if(rf!==rr&&!rf.startsWith(rr+path.sep))return send(res,404,'Not found.');
 const h={'Content-Type':MIME[path.extname(file).toLowerCase()]||'application/octet-stream','Content-Length':stat.size,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','Cross-Origin-Resource-Policy':'same-origin','Permissions-Policy':'camera=(), microphone=(), geolocation=()','Content-Security-Policy-Report-Only':CSP_REPORT_ONLY};if(req.headers['x-forwarded-proto']==='https')h['Strict-Transport-Security']='max-age=31536000; includeSubDomains';if(path.extname(file).toLowerCase()==='.html'){
 // Same-origin referrers are needed for Safari's Origin: null form POST fallback.
 h['Referrer-Policy']='same-origin';
 const nonce=crypto.randomBytes(18).toString('base64');
 const html=addInlineNonces(fs.readFileSync(rf,'utf8'),nonce);
 h['Content-Security-Policy-Report-Only']=cspFor(nonce);
 h['Reporting-Endpoints']=REPORTING_ENDPOINTS;
 h['Content-Length']=Buffer.byteLength(html);
 const logout='<style nonce="'+nonce+'">.ml-logout-form{position:fixed;right:12px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:9999;margin:0}.ml-logout-form button{min-height:44px;padding:10px 16px;border:1px solid #d8a7b1;border-radius:999px;background:#fff;color:#493c36;font:600 14px -apple-system,BlinkMacSystemFont,sans-serif;box-shadow:0 2px 10px rgba(0,0,0,.14)}</style><form class="ml-logout-form" method="post" action="/logout" aria-label="ログアウト"><button type="submit">ログアウト</button></form>';
 const hasLogoutForm=html.includes('action="/logout"');
 const rendered=hasLogoutForm?html:(/<\/body\s*>/i.test(html)?html.replace(/<\/body\s*>/i,logout+'</body>'):html+logout);
 const body=Buffer.from(rendered,'utf8');h['Content-Length']=body.length;res.writeHead(200,h);if(req.method==='HEAD')return res.end();return res.end(body);
 }
 res.writeHead(200,h);if(req.method==='HEAD')return res.end();fs.createReadStream(rf).pipe(res)
 }catch{return send(res,404,'Not found.')}
});
server.listen(PORT,'0.0.0.0',()=>process.stdout.write('Mystery Lab AI session-auth preview server listening.\\n'));
