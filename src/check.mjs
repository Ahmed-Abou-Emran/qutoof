// Pre-publish gate for the Qutoof reader.  usage: node scripts/check.mjs <built app dir>
// 1. app.js parses   2. no syntax older iPhones can't parse, no </script in the inline JS, no unguarded requestSubmit
// 3. the built app, served locally in headless Chrome at phone size: main routes render, no console errors
import {execFileSync,spawn} from 'child_process';
import fs from 'fs';import path from 'path';import http from 'http';
const S=path.dirname(path.dirname(new URL(import.meta.url).pathname));
const dir=path.resolve(process.argv[2]||path.join(S,'qutoof-app'));
const js=path.join(S,'site2/app.js');let failed=0;
const res=(name,ok,why='')=>{console.log((ok?'PASS ':'FAIL ')+name+(why?' — '+why:''));if(!ok)failed++};
try{execFileSync(process.execPath,['--check',js],{stdio:'pipe'});res('app.js parses',true)}catch(e){res('app.js parses',false,String(e.stderr).split('\n')[0])}
const src=fs.readFileSync(js,'utf8');
res('no regex lookbehind or named groups',!src.includes('(?<'));
res('no </script inside the script',!/<\/script/i.test(src));
const rs=src.split('\n').filter(l=>/requestSubmit\(/.test(l)&&!/requestSubmit\?/.test(l));
res('requestSubmit always guarded (iOS 15)',!rs.length,rs.length+' line(s)');
// --- serve and drive the built app ---
const types={'.html':'text/html; charset=utf-8','.json':'application/json','.js':'text/javascript','.png':'image/png','.webmanifest':'application/manifest+json','.jpg':'image/jpeg','.webp':'image/webp'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';const f=path.join(dir,p);
  if(!f.startsWith(dir)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const port=srv.address().port;
const cdp=9700+Math.floor(Math.random()*200),prof=fs.mkdtempSync('/private/tmp/claude-501/qcheck-');
const chrome=spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port='+cdp,'--user-data-dir='+prof,'about:blank'],{stdio:'ignore'});
const W=ms=>new Promise(r=>setTimeout(r,ms));
const done=async code=>{try{chrome.kill()}catch(e){}srv.close();await new Promise(r=>{chrome.once('exit',r);setTimeout(r,3000)});try{fs.rmSync(prof,{recursive:true,force:true})}catch(e){}process.exit(code)};
try{
  let tabs=null;for(let i=0;i<100&&!tabs;i++){try{tabs=await (await fetch(`http://127.0.0.1:${cdp}/json`)).json()}catch(e){await W(100)}}
  const t=tabs.find(x=>x.type==='page');const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
  let n=0;const pend={},errs=[];
  ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id&&pend[d.id]){pend[d.id](d.result);delete pend[d.id]}
    else if(d.method==='Runtime.exceptionThrown')errs.push(d.params.exceptionDetails.exception?.description||d.params.exceptionDetails.text)
    else if(d.method==='Log.entryAdded'&&d.params.entry.level==='error'&&!/favicon|fonts\.g|supabase/.test(d.params.entry.url||''))errs.push(d.params.entry.text)};
  const call=(method,params={})=>new Promise(r=>{const id=++n;pend[id]=r;ws.send(JSON.stringify({id,method,params}))});
  const ev=async x=>(await call('Runtime.evaluate',{expression:`(async()=>{${x}})()`,awaitPromise:true,returnByValue:true})).result?.value;
  await call('Runtime.enable');await call('Log.enable');
  await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
  await call('Page.navigate',{url:`http://127.0.0.1:${port}/#home`});await W(2500);
  for(const [route,need] of [['home','.groups .grp'],['p-1cf499905d','#article p'],['g-book-1','.list .item'],['saved','h1'],['me','h1'],['journey','h1'],['verses','h1']]){
    errs.length=0;await ev(`location.hash='#${route}'`);await W(1200);
    const r=await ev(`const v=document.querySelector('#view');return {n:document.querySelectorAll('${need}').length,txt:v?v.textContent:'',over:document.documentElement.scrollWidth>innerWidth}`);
    res('#'+route,r&&r.n>0&&!/تعذّر|خطأ غير متوقّع/.test(r.txt)&&!r.over&&!errs.length,r?(r.n?'':'nothing rendered ')+(r.over?'horizontal overflow ':'')+errs.join(' | '):'no answer');
  }
  errs.length=0;await ev(`document.querySelector('#q').value='الصبر';document.querySelector('#searchForm').requestSubmit()`);await W(4000);
  const sr=await ev(`return document.querySelectorAll('#view .item').length`);res('search «الصبر»',sr>0&&!errs.length,sr+' results '+errs.join(' | '));
}catch(e){res('browser run',false,String(e))}
console.log(failed?failed+' check(s) failed':'all checks passed');done(failed?1:0);
