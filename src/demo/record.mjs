// Records one short silent clip per feature of the Qutoof reader, at phone size, from the built app.
// usage: node demo/record.mjs <built app dir> [feature ids…]      (no ids = all)
// Writes <app>/demo/clips/<id>.mp4 and <id>.jpg (poster). Features and their steps live in features.mjs.
// Each clip starts from the same seeded reader (some posts read, a takeaway, a review due), so re-running gives the same clips.
import {spawn,execFileSync} from 'child_process';
import fs from 'fs';import path from 'path';import http from 'http';
import {FEATURES,seedState} from './features.mjs';
const HERE=path.dirname(new URL(import.meta.url).pathname);
const dir=path.resolve(process.argv[2]);const only=process.argv.slice(3);
const out=path.join(dir,'demo/clips');fs.mkdirSync(out,{recursive:true});
// any ffmpeg with libx264: $FFMPEG, else ./ff/ffmpeg next to this file (with its dylibs), else ffmpeg on the PATH
const FF=process.env.FFMPEG||(fs.existsSync(path.join(HERE,'ff/ffmpeg'))?path.join(HERE,'ff/ffmpeg'):'ffmpeg');const FFENV={...process.env,DYLD_LIBRARY_PATH:path.join(HERE,'ff')};
const W=ms=>new Promise(r=>setTimeout(r,ms));
const CW=390,CH=844,DPR=2;

// --- serve the app
const types={'.html':'text/html; charset=utf-8','.json':'application/json','.js':'text/javascript','.png':'image/png','.webmanifest':'application/manifest+json','.jpg':'image/jpeg','.mp3':'audio/mpeg'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';const f=path.join(dir,p);
  if(!f.startsWith(dir)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const BASE=`http://127.0.0.1:${srv.address().port}/`;

// --- headless Chrome over CDP
const cdp=9300+Math.floor(Math.random()*200),prof=fs.mkdtempSync(path.join(HERE,'.prof-'));
const chrome=spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless=new','--no-first-run','--hide-scrollbars','--remote-debugging-port='+cdp,'--user-data-dir='+prof,'--lang=ar','about:blank'],{stdio:'ignore'});
let tabs=null;for(let i=0;i<100&&!tabs;i++){try{tabs=await (await fetch(`http://127.0.0.1:${cdp}/json`)).json()}catch(e){await W(100)}}
const ws=new WebSocket(tabs.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
let n=0;const pend={},errs=[];let frames=null;
ws.onmessage=m=>{const d=JSON.parse(m.data);
  if(d.id&&pend[d.id]){pend[d.id](d.result||{error:d.error});delete pend[d.id];return}
  if(d.method==='Page.screencastFrame'){const {data,metadata,sessionId}=d.params;if(frames)frames.push({t:metadata.timestamp,b:Buffer.from(data,'base64')});call('Page.screencastFrameAck',{sessionId})}
  else if(d.method==='Runtime.exceptionThrown')errs.push(d.params.exceptionDetails.exception?.description||d.params.exceptionDetails.text)};
const call=(method,params={})=>new Promise(r=>{const id=++n;pend[id]=r;ws.send(JSON.stringify({id,method,params}))});
const ev=async x=>{const r=await call('Runtime.evaluate',{expression:`(async()=>{${x}})()`,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result?.value};
await call('Page.enable');await call('Runtime.enable');await call('Emulation.setFocusEmulationEnabled',{enabled:true});
await call('Browser.grantPermissions',{origin:BASE.slice(0,-1),permissions:['clipboardReadWrite','clipboardSanitizedWrite']});
await call('Emulation.setDeviceMetricsOverride',{width:CW,height:CH,deviceScaleFactor:DPR,mobile:true});
await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:'light'},{name:'prefers-reduced-motion',value:'no-preference'}]});
// a soft ring where each tap lands, so a viewer sees what was pressed
await call('Page.addScriptToEvaluateOnNewDocument',{source:`let __pd=null;addEventListener('pointerdown',e=>{__pd={x:e.clientX,y:e.clientY,t:Date.now()}},true);addEventListener('pointerup',e=>{if(!__pd||Math.hypot(e.clientX-__pd.x,e.clientY-__pd.y)>8||Date.now()-__pd.t>400)return;const d=document.createElement('div');d.style.cssText='position:fixed;z-index:2147483647;pointer-events:none;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;background:rgba(46,91,69,.28);border:2px solid rgba(46,91,69,.55);left:'+e.clientX+'px;top:'+e.clientY+'px;transition:transform .45s ease-out,opacity .45s ease-out';document.documentElement.append(d);requestAnimationFrame(()=>{d.style.transform='scale(1.5)';d.style.opacity='0'});setTimeout(()=>d.remove(),600)},true);`});

// --- the step helpers handed to each feature
const find=async(what,{exact=false,within=''}={})=>ev(`
  const want=${JSON.stringify(what)},ex=${exact},root=document.querySelector(${JSON.stringify(within||'body')});
  let els;try{els=[...root.querySelectorAll(want)]}catch(e){els=null}
  if(!els||!els.length){els=[...root.querySelectorAll('button,a,summary,label,select,[role=button],[role=tab],li,h2,h3,p,span,mark')].filter(e=>{const t=e.textContent.replace(/\\s+/g,' ').trim();return ex?t===want:t.includes(want)});
    els.sort((a,b)=>a.textContent.length-b.textContent.length)}
  els=els.filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'});
  const e=els.find(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight})||els[0];if(!e)return null;
  window.__el=e;const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,inView:r.top>=56&&r.bottom<=innerHeight-80}`);
const H={
  ev, W,
  async go(hash,wait=1400){await ev(`location.hash=${JSON.stringify(hash)}`);await W(wait)},
  async tap(what,opt={}){let p=await find(what,opt);if(!p){if(opt.optional)return;throw new Error('not found: '+what)}
    if(!p.inView){await ev(`window.__el.scrollIntoView({block:'center',behavior:'smooth'})`);await W(900);p=await find(what,opt)}
    await call('Input.synthesizeTapGesture',{x:p.x,y:p.y,duration:90,gestureSourceType:'touch'});await W(opt.after??900)},
  async scroll(dy,speed=900){await call('Input.synthesizeScrollGesture',{x:CW/2,y:CH*0.6,yDistance:-dy,speed,gestureSourceType:'touch',preventFling:true});await W(400)},
  async type(text,gap=70){for(const ch of text){await call('Input.insertText',{text:ch});await W(gap)}await W(300)},
  // select words a..b (0-based) of paragraph k (0-based) of the open post, the way a long-press and drag would
  async select(k,a,b,k2=k){await ev(`const ps=document.querySelectorAll('#article p[data-b]'),P=ps[${k}],Q=ps[${k2}];P.scrollIntoView({block:'center',behavior:'smooth'})`);await W(900);
    await ev(`const ps=document.querySelectorAll('#article p[data-b]'),P=ps[${k}],Q=ps[${k2}];
      const at=(p,w,end)=>{const t=p.textContent;const re=/\\S+/g;let m,i=0,last=null;while((m=re.exec(t))){if(i===w)return end?m.index+m[0].length:m.index;last=m;i++}return end?t.length:(last?last.index:0)};
      const pos=(p,off)=>{const it=document.createTreeWalker(p,NodeFilter.SHOW_TEXT);let n,o=off;while((n=it.nextNode())){if(o<=n.length)return [n,o];o-=n.length}return [p,p.childNodes.length]};
      const [sn,so]=pos(P,at(P,${a},false)),[en,eo]=pos(Q,at(Q,${b},true));const r=document.createRange();r.setStart(sn,so);r.setEnd(en,eo);
      const s=getSelection();s.removeAllRanges();s.addRange(r)`);await W(1100)},
  async clearSel(){await ev(`getSelection().removeAllRanges()`);await W(400)},
};

// --- record
const pick=only.length?FEATURES.filter(f=>only.includes(f.id)):FEATURES;
const report=[];
for(const f of pick){
  errs.length=0;
  await call('Page.navigate',{url:BASE+'favicon-32.png?seed='+Date.now()});await W(600);
  await ev(`localStorage.clear();localStorage.setItem('qutoof-state-v1',${JSON.stringify(JSON.stringify(seedState(dir)))});localStorage.setItem('qutoof-install-off','1');localStorage.setItem('qutoof-acct-later',String(Date.now()));sessionStorage.clear()`);
  await call('Page.navigate',{url:BASE+'#'+(typeof f.start==='function'?f.start(dir):(f.start||'home'))});await W(2600);
  if(f.setup)await f.setup(H);
  frames=[];await call('Page.startScreencast',{format:'jpeg',quality:88,maxWidth:CW*DPR,maxHeight:CH*DPR,everyNthFrame:1});
  const t0=Date.now();let fail='';
  try{await W(700);await f.steps(H);await W(f.tail??1200)}catch(e){fail=String(e.message||e)}
  await call('Page.stopScreencast');const fr=frames;frames=null;
  // resample to a steady 30 fps (frames only arrive when the screen changes)
  const tmp=fs.mkdtempSync(path.join(HERE,'.fr-'));
  if(fr.length){const start=fr[0].t,end=Math.max(fr[fr.length-1].t,start+(Date.now()-t0)/1000-0.2);let j=0,i=0;
    fr.forEach((x,k)=>fs.writeFileSync(path.join(tmp,'u'+k+'.jpg'),x.b));
    for(let t=start;t<=end;t+=1/30){while(j+1<fr.length&&fr[j+1].t<=t)j++;fs.linkSync(path.join(tmp,'u'+j+'.jpg'),path.join(tmp,String(i++).padStart(5,'0')+'.jpg'))}
    const mp4=path.join(out,f.id+'.mp4');
    execFileSync(FF,['-y','-loglevel','error','-framerate','30','-i',path.join(tmp,'%05d.jpg'),'-vf','scale=540:-2','-c:v','libx264','-preset','slow','-crf','30','-pix_fmt','yuv420p','-movflags','+faststart',mp4],{env:FFENV});
    const pf=fr[Math.min(fr.length-1,Math.max(0,f.poster!=null?Math.round(f.poster*(fr.length-1)):fr.length-1))].b;
    fs.writeFileSync(path.join(tmp,'poster.jpg'),pf);
    execFileSync(FF,['-y','-loglevel','error','-i',path.join(tmp,'poster.jpg'),'-vf','scale=540:-2','-pix_fmt','yuvj420p','-q:v','5',path.join(out,f.id+'.jpg')],{env:FFENV});
    report.push({id:f.id,secs:+(i/30).toFixed(1),kb:Math.round(fs.statSync(mp4).size/1024),fail,errs:[...errs]})}
  else report.push({id:f.id,fail:fail||'no frames',errs:[...errs]});
  fs.rmSync(tmp,{recursive:true,force:true});
  const r=report[report.length-1];console.log((r.fail||r.errs.length?'CHECK ':'ok    ')+r.id+(r.secs?` ${r.secs}s ${r.kb} KB`:'')+(r.fail?' — '+r.fail:'')+(r.errs.length?' — '+r.errs.join(' | '):''));
}
try{chrome.kill()}catch(e){}srv.close();await new Promise(r=>{chrome.once('exit',r);setTimeout(r,3000)});try{fs.rmSync(prof,{recursive:true,force:true})}catch(e){}
process.exit(report.some(r=>r.fail)?1:0);
