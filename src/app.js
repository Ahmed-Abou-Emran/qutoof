(function(){
document.documentElement.lang='ar';document.documentElement.dir='rtl';
const $=s=>document.querySelector(s);
const el=(tag,attrs,...kids)=>{const e=document.createElement(tag);if(attrs)for(const k in attrs){const v=attrs[k];if(v==null||v===false)continue;if(k==='class')e.className=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else e.setAttribute(k,v===true?'':v)}for(const k of kids.flat()){if(k==null||k===false)continue;e.append(k.nodeType?k:document.createTextNode(String(k)))}return e};
for(const l of document.querySelectorAll('link[rel=stylesheet][media=print]'))l.media='all';
const add=(n,...k)=>n.append(...k.flat().filter(x=>x!=null&&x!==false)); // native append prints null; skip empties
const ICON={
  star:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9 6.8 19.6l1-5.8L3.5 9.7l5.9-.9z"/></svg>',
  starOn:'<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9 6.8 19.6l1-5.8L3.5 9.7l5.9-.9z"/></svg>',
  check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="8.5"/></svg>',
  later:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12a7 7 0 1 1-2.05-4.95"/><path d="M19 4.5v4h-4"/></svg>',
  laterOn:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="7" fill="currentColor" fill-opacity=".15" stroke="none"/><path d="M19 12a7 7 0 1 1-2.05-4.95"/><path d="M19 4.5v4h-4"/></svg>',
  note:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15.5 4.5l4 4L9 19H5v-4z"/><path d="M13.5 6.5l4 4"/></svg>',
  next:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5"/><path d="M11 6l-6 6 6 6"/></svg>',
  checkOn:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8.5" fill="currentColor" fill-opacity=".15"/><path d="M8 12.3l2.7 2.7L16.2 9.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'};
const icon=name=>{const s=el('span');s.innerHTML=ICON[name];return s.firstChild};
const AR=n=>Number(n).toLocaleString('ar-EG');
const PART_SHORT={p1:'الجزء الأول',p2:'الجزء الثاني'};
const LABEL={sheikh:'تعليق الشيخ',follower:'من تعليقات المتابعين',reply:'↲ ردّ الشيخ على التعليق'};
const TAG_STOP=new Set(['ملحوظة','ملحوظة؛','تنبيه','قلتُ','لكن','مع','نصيحة','المختصر','لطيفة','لأربعة']);
const ls={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v);return true}catch(e){if(!ls.warned&&/quota/i.test(String(e&&(e.name+e.message)))){ls.warned=1;setTimeout(()=>{try{toast('مساحة الحفظ في هذا المتصفح ممتلئة؛ قد لا يُحفظ تقدّمك الجديد هنا')}catch(_){}},0)}}}};

/* ---------- data ---------- */
let IDX=null, BYID={}, ORGS=[], ORG={}, LIN={}, WHERE={};
const BOOKS={}, bookP={};
const POSTS={};const fOf=id=>BYID[id].f||BYID[id].k; // a large book is split into parts; f names the part file
function loadBook(f,fresh){return bookP[f]||(bookP[f]=fetch('books/'+f+'.json',fresh?{cache:'reload'}:undefined).then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).then(a=>{for(const x of a)POSTS[x.id]=x;return a}).catch(e=>{delete bookP[f];throw e}))}
const topicOf=k=>IDX.topics[+k.slice(3)-1];
const srcName=k=>topicOf(k)+' · '+PART_SHORT[k.slice(0,2)];

/* ---------- state ---------- */
// S.books[k] = {r:{id:ts}, s:{id:1}, n:{id:text}, h:{id:[[block,para,start,end,text]]}}; S.meta = {last,size,org}
let S={v:2,books:{},meta:{},dirty:[]};
const LS='qutoof-state-v1';
const isO=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
// v53: stored state of the wrong shape ({"meta":null}, books not an object…) must never stop the script
function fixS(){if(!isO(S.books))S.books={};for(const k of Object.keys(S.books))if(!isO(S.books[k]))delete S.books[k];if(!isO(S.meta))S.meta={};if(!Array.isArray(S.dirty))S.dirty=[];
  if(!isO(S.rv))S.rv={}; // review schedule: {id:[dueTs, step]}
  if(!isO(S.tm))S.tm={}} // v42: active reading seconds per local day {'YYYY-MM-DD':sec}
let lsSeen=ls.get(LS); // v53: the stored text this tab last read or wrote; a different text on disk means another tab wrote since
try{if(lsSeen){const p=JSON.parse(lsSeen);if(isO(p))S=Object.assign(S,p)}}catch(e){}
fixS();
// f = one-line takeaway (الفائدة), l = re-read later
const bk=k=>{const b=isO(S.books[k])?S.books[k]:(S.books[k]={r:{},s:{},n:{},h:{},f:{},l:{}});for(const f of 'rsnhfl')if(!isO(b[f]))b[f]={};return b};
const saveLocal=()=>{const t=JSON.stringify(S);if(ls.set(LS,t))lsSeen=t};
const kOf=id=>BYID[id].k;
const isRead=id=>!!bk(kOf(id)).r[id];
const isSaved=id=>!!bk(kOf(id)).s[id];
const noteOf=id=>bk(kOf(id)).n[id]||'';
const hlOf=id=>bk(kOf(id)).h[id]||[];
const isLater=id=>!!bk(kOf(id)).l[id];
const takeOf=id=>bk(kOf(id)).f[id]||'';
function remapState(alias){ // move state written under old post ids to the current ids; returns how many moved
  let n=0;const dirty=k=>{if(!S.dirty.includes(k))S.dirty.push(k)};
  for(const k of Object.keys(S.books)){const b=S.books[k];
    for(const f of 'rsnhfl'){const m=b[f]||{};for(const id of Object.keys(m)){const nid=alias[id];if(!nid||nid===id)continue;const tk=BYID[nid]&&BYID[nid].k;if(!tk)continue;
      const t=bk(tk);if(!(nid in t[f]))t[f][nid]=m[id];delete m[id];n++;dirty(k+'-'+KIND[f]);dirty(tk+'-'+KIND[f])}}}
  for(const id of Object.keys(S.rv||{})){const nid=alias[id];if(nid&&nid!==id&&BYID[nid]){if(!S.rv[nid])S.rv[nid]=S.rv[id];delete S.rv[id];n++;dirty('rv')}}
  {const l=S.meta.last,nid=l&&alias[l];if(nid&&nid!==l&&BYID[nid]){S.meta.last=nid;n++;dirty('meta')}}
  return n;
}

/* ---------- sync: local cache + private per-user db docs ---------- */
// doc ids: <book>-rs {r,s}, <book>-n {n}, <book>-h {h}, meta {last,size,org}
const KIND={r:'rs',s:'rs',l:'rs',n:'n',f:'n',h:'h'};
const docData=key=>{if(key==='meta')return S.meta;if(key==='tm')return {tm:S.tm};if(key==='rv')return {rv:S.rv};const i=key.lastIndexOf('-');const k=key.slice(0,i),kind=key.slice(i+1);const b=bk(k);return kind==='rs'?{r:b.r,s:b.s,l:b.l}:kind==='n'?{n:b.n,f:b.f}:{h:b.h}};
const LOCAL_MSG='محفوظ على هذا الجهاز', SYNC_MSG='محفوظ في حسابك';
const SYNC_NOTE={local:'تقدّمك ومحفوظاتك تُحفظ في هذا المتصفح فقط؛ اقرأ من نفس الجهاز لتجدها، ولا تمسح بيانات المتصفح.',sync:'تقدّمك ومحفوظاتك تُحفظ في حسابك على Claude، خاصّة بك وحدك، وتظهر على أي جهاز.'};
let MODE='local', DB=null, UID=null, dbReady=false, unsub=null, writing=false, flushT=null;
const inflight=new Set(),docFail={};
function syncNoteText(){const web=typeof sbOn==='function'&&sbOn();if(MODE==='sync'&&web)return 'تقدّمك ومحفوظاتك تُحفظ في حسابك ببريدك، خاصّة بك وحدك، وتظهر على أي جهاز تدخل منه.';return SYNC_NOTE[MODE]+(MODE==='local'&&web?' أو ادخل ببريدك في «احفظ تقدّمك في حسابك» أعلى هذه الصفحة ليبقى محفوظًا.':'')}
function setSync(t){{const o=$('#sync').textContent;if(t!==o&&/عند الاتصال/.test(t)&&matchMedia('(max-width:520px)').matches)setTimeout(()=>toast(t),0)}$('#sync').textContent=t;MODE=t===SYNC_MSG?'sync':'local';const n=$('#syncNote');if(n)n.textContent=syncNoteText()}
function goLocal(){DB=null;if(unsub){try{unsub()}catch(e){}unsub=null}setSync(LOCAL_MSG)}
const dver={};function markDirty(key){dver[key]=(dver[key]||0)+1;if(!S.dirty.includes(key))S.dirty.push(key);saveLocal();if(DB&&DB===SBDB)sbPaint();clearTimeout(flushT);flushT=setTimeout(flush,700)}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const FATAL=['invalid_argument','quota_exceeded','revoked','not_granted','capability_disabled','capability_removed','transform_error'];
const docBad=new Set(); // documents the server refused this session: kept on this device, not retried
async function flush(){
  if(!DB||!UID||!dbReady||writing)return;
  if(DB===SBDB&&navigator.onLine===false)return;
  writing=true;
  try{
    while(DB&&S.dirty.some(k=>!docBad.has(k))){
      if(docBad.has(S.dirty[0])){S.dirty.push(S.dirty.shift());continue}
      const key=S.dirty[0],ver=dver[key];
      const data=JSON.parse(JSON.stringify(docData(key)));
      if(new TextEncoder().encode(JSON.stringify(data)).length>240000){toast('ملاحظات هذا القسم كبيرة جدًا للمزامنة؛ محفوظة على هذا الجهاز');S.dirty.push(S.dirty.shift());break}
      inflight.add(key);
      try{await DB.doc('data/users/'+UID+'/'+key).set(data);docFail[key]=0;if(dver[key]===ver)S.dirty=S.dirty.filter(x=>x!==key);else S.dirty.push(S.dirty.shift());saveLocal();if(DB)setSync(SYNC_MSG)}
      catch(e){const c=e&&e.code;if(DB===SBDB&&c==='revoked'){sbSignOut(true);break}if(c==='rejected'){docBad.add(key);S.dirty.push(S.dirty.shift());continue}if(FATAL.includes(c)){goLocal();break}if(DB===SBDB&&sbFails>=3){sbFails=0;setTimeout(flush,60000);break}if(DB===SBDB&&c!=='resource_exhausted'){docFail[key]=(docFail[key]||0)+1;if(S.dirty[0]===key)S.dirty.push(S.dirty.shift());if(docFail[key]>=3){docFail[key]=0;setTimeout(flush,60000);break}}await sleep(c==='resource_exhausted'?15000:2000+Math.random()*1000)}
      finally{inflight.delete(key)}
    }
  }finally{writing=false;if(DB&&DB===SBDB)sbPaint()}
}
function applyRemote(d){
  const id=d.id, v=d.data()||{};
  if(id==='meta'){S.meta=Object.assign({},S.meta,v);return}
  if(id==='rv'){S.rv=JSON.parse(JSON.stringify(v.rv||{}));return}
  if(id==='tm'){const r=v.tm||{};let more=false;for(const k in r)if(typeof r[k]==='number'&&!(S.tm[k]>=r[k]))S.tm[k]=r[k];for(const k in S.tm)if(!(r[k]>=S.tm[k]))more=true;if(more)tmDirty=true;return}
  const i=id.lastIndexOf('-');const k=id.slice(0,i),kind=id.slice(i+1);
  if(!/^p[12]-\d\d$/.test(k)){ // legacy single doc per book (first version): merge once
    if(/^p[12]-\d\d$/.test(id)&&!(S.meta.mig||{})[id]){
      const b=bk(id),A=IDX.alias||{};
      for(const f of 'rsnh'){const m=v[f]||{};for(const oid of Object.keys(m)){const nid=A[oid]||oid;if(BYID[nid]&&!(nid in b[f]))b[f][nid]=m[oid]}markDirty(id+'-'+KIND[f])}
      S.meta.mig=Object.assign({},S.meta.mig,{[id]:1});markDirty('meta');
    }
    return;
  }
  const b=bk(k);
  if(kind==='rs'){b.r=Object.assign({},v.r||{});b.s=Object.assign({},v.s||{});b.l=Object.assign({},v.l||{})}
  else if(kind==='n'){b.n=Object.assign({},v.n||{});b.f=Object.assign({},v.f||{})}
  else if(kind==='h')b.h=JSON.parse(JSON.stringify(v.h||{}));
}
async function startSync(){
  if(!window.claude||!window.claude.use){if(sbOn()&&AUTH)return sbStart();setSync(LOCAL_MSG);return}
  const t=setTimeout(()=>{if(!dbReady)setSync(LOCAL_MSG)},10000);
  try{
    const [db,user]=await Promise.all([claude.use('db'),claude.use('user')]);
    if(!db||!user){clearTimeout(t);setSync(LOCAL_MSG);return}
    const id=await user.id();
    if(!id||(await user.can('data.write'))===false){clearTimeout(t);setSync(LOCAL_MSG);return}
    DB=db;UID=id;setSync('جارٍ المزامنة…');
    unsub=db.collection('data/users/'+id).onSnapshot(snap=>{
      if(!DB)return;
      if(snap.metadata.fromCache&&!dbReady)return;
      dbReady=true;clearTimeout(t);
      for(const d of snap.docs){
        if(!d.exists||d.metadata.hasPendingWrites||S.dirty.includes(d.id)||inflight.has(d.id))continue;
        applyRemote(d);
      }
      saveLocal();applySize();setSync(SYNC_MSG);
      if(S.dirty.length)flush();
      softRefresh();
    },()=>goLocal());
  }catch(e){clearTimeout(t);setSync(LOCAL_MSG)}
}
// v53: take in what another tab saved; this tab keeps only what it owns — its unsent doc keys and its reading time
function adoptStored(raw){const n=JSON.parse(raw);if(!isO(n))return false;const tm=S.tm,keep=S.dirty;S=Object.assign({v:3,books:{},meta:{},dirty:[]},n);fixS();
  for(const k of keep)if(!S.dirty.includes(k))S.dirty.push(k);
  for(const k in tm)if(!(S.tm[k]>=tm[k]))S.tm[k]=tm[k];
  lsSeen=raw;return true}
// a tab that was frozen in the background misses storage events: before it writes (on hide) or shows again, it reads what is on disk first
function catchUp(){const raw=ls.get(LS);if(!raw||raw===lsSeen)return false;try{return adoptStored(raw)}catch(_){return false}}
function saveOnHide(){catchUp();saveLocal();flush()}
addEventListener('pagehide',saveOnHide);
addEventListener('pageshow',e=>{if(e.persisted&&catchUp()){applySize();softRefresh()}});
addEventListener('storage',e=>{
  if(e.key===LS&&e.newValue){try{if(adoptStored(e.newValue)){applySize();softRefresh()}}catch(_){}}
  else if(e.key==='qutoof-sb-base'){try{SBB=JSON.parse(e.newValue||'{}')||{}}catch(_){}}
  else if(e.key==='qutoof-auth'&&typeof sbOn==='function'&&sbOn()){let a=null;try{a=JSON.parse(e.newValue||'null')}catch(_){}
    if(a&&AUTH&&a.uid===AUTH.uid)AUTH=a;
    else if(!a&&AUTH){AUTH=null;DB=null;UID=null;dbReady=false;setSync(LOCAL_MSG);const b=$('#acctBox');if(b)b.replaceWith(accountBox())}
    else if(a&&!AUTH){AUTH=a;sbStart().then(()=>{const b=$('#acctBox');if(b)b.replaceWith(accountBox())})}}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)saveOnHide();else if(catchUp()){applySize();softRefresh()}});
/* v42: honest reading time — counts only while a post is on screen and you scrolled, touched, typed or listened in the last minute */
let actAt=0,tickAt=0,tmDirty=false,tmSaveAt=0;const postSec={};
const dayKeyOf=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
for(const ev of ['scroll','pointerdown','keydown','touchstart','wheel','selectionchange'])(ev==='selectionchange'?document:window).addEventListener(ev,()=>{actAt=Date.now()},{passive:true,capture:true});
setInterval(()=>{const now=Date.now(),dt=tickAt?Math.min(now-tickAt,10000):0;tickAt=now;
  if(document.hidden||!current.startsWith('p-')||!dt)return;
  if(now-actAt>60000&&!(typeof LX!=='undefined'&&LX.state==='speaking'))return;
  {const id=current.slice(2),p=BYID[id];if(p){const cap=Math.max(180,3*60*mins(p.n||0));postSec[id]=(postSec[id]||0)+dt/1000;if(postSec[id]>cap)return}}  // a post left open long after it was read stops counting
  const k=dayKeyOf(new Date());S.tm[k]=Math.round(((S.tm[k]||0)+dt/1000)*10)/10;tmDirty=true;
  if(now-tmSaveAt>30000){tmSaveAt=now;saveLocal()}
},5000);
/* v43: keep the screen on while you read or listen — released after 3 minutes without a touch, or when you leave the post */
let wakeL=null,wakeBad=false,wakeAsk=false;
const wakeOn=()=>'wakeLock' in navigator&&!wakeBad&&S.meta.wake!==false;
async function wakeSync(){
  const want=wakeOn()&&!document.hidden&&current.startsWith('p-')&&(Date.now()-actAt<180000||(typeof LX!=='undefined'&&LX.state==='speaking'));
  if(want&&!wakeL&&!wakeAsk){wakeAsk=true;try{const w=await navigator.wakeLock.request('screen');wakeL=w;w.addEventListener('release',()=>{if(wakeL===w)wakeL=null})}catch(e){if(e&&e.name==='NotAllowedError'&&!document.hidden)wakeBad=true}finally{wakeAsk=false}}
  else if(!want&&wakeL){const w=wakeL;wakeL=null;try{await w.release()}catch(e){}}
}
setInterval(wakeSync,15000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(wakeSync,300)});
function tmCommit(){if(!tmDirty)return;tmDirty=false;markDirty('tm');flush()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)tmCommit();else{tickAt=Date.now();actAt=Date.now()}});
addEventListener('pagehide',tmCommit);

function toggle(id,f){const k=kOf(id),b=bk(k);if(b[f][id])delete b[f][id];else{b[f][id]=f==='r'?Date.now():1;if(f==='s')schedule(id)}markDirty(k+'-rs')}
function setTake(id,text){const b=bk(kOf(id));if(text.trim()){b.f[id]=text;schedule(id)}else delete b.f[id];saveLocal()}

/* ---------- review (light spaced repetition) ---------- */
const DAY=864e5, STEPS=[1,3,7,21,60];
const isReviewable=id=>isSaved(id)||!!takeOf(id)||hlOf(id).length>0;
function schedule(id){if(!S.rv[id]){S.rv[id]=[Date.now()+DAY,0];markDirty('rv')}}
function dueList(){const now=Date.now();const out=[];for(const id of LIN.book){if(!isReviewable(id))continue;const e=S.rv[id];if(!e||e[0]<=now)out.push(id)}
  return out.sort((a,b)=>((S.rv[a]||[0])[0])-((S.rv[b]||[0])[0]))}
function grade(id,remembered){const e=S.rv[id]||[0,0];const step=remembered?Math.min(e[1]+1,STEPS.length-1):0;S.rv[id]=[Date.now()+STEPS[step]*DAY,step];markDirty('rv')}
function setRead(id,v){const k=kOf(id),b=bk(k);if(!!b.r[id]===v)return;if(v)b.r[id]=Date.now();else delete b.r[id];markDirty(k+'-rs')}
function setNote(id,text){const b=bk(kOf(id));if(text.trim())b.n[id]=text;else delete b.n[id];saveLocal()}
function setLast(id){if(S.meta.last===id)return;S.meta.last=id;markDirty('meta')}
function setOrg(o){if(S.meta.org===o)return;S.meta.org=o;markDirty('meta')}
const curOrg=()=>ORG[S.meta.org]?S.meta.org:'book';
// Highlights: [block, para, start, end, text, group]. One selection = one group, so it is removed as a whole.
const sortHL=l=>l.sort((a,c)=>a[0]-c[0]||a[1]-c[1]||a[2]-c[2]);
const postOf=id=>POSTS[id];
function nextTextPara(post,bi,pi){for(let b=bi;b<post.b.length;b++){const ps=post.b[b].p;for(let i=(b===bi?pi+1:0);i<ps.length;i++){const t=ps[i];if(t&&t.charCodeAt(0)!==0&&t.trim())return [b,i]}}return null}
function fillGroups(id,list){ // older highlights had no group: chain pieces that run on from one paragraph's end into the next paragraph's start
  const post=postOf(id);sortHL(list);let prev=null,n=0;
  for(const x of list){
    if(x[5]==null){let cont=false;
      if(prev&&post&&String(prev[5]).startsWith('L')){const pt=(post.b[prev[0]]&&post.b[prev[0]].p[prev[1]])||'',xt=(post.b[x[0]]&&post.b[x[0]].p[x[1]])||'';
        const nx=nextTextPara(post,prev[0],prev[1]);
        cont=prev[3]>=pt.trimEnd().length&&xt.slice(0,x[2]).trim()===''&&nx&&nx[0]===x[0]&&nx[1]===x[1]}
      x[5]=cont?prev[5]:'L'+(n++)}
    else x[5]=String(x[5]);
    prev=x}
  return list}
function hlQuotes(id){const out=[],at={};for(const x of fillGroups(id,hlOf(id).map(x=>x.slice()))){if(at[x[5]]==null){at[x[5]]=out.length;out.push(x[4].trim())}else out[at[x[5]]]+=' '+x[4].trim()}return out}
function addHL(id,pieces){schedule(id);const k=kOf(id),b=bk(k);const g=pieces[0][5];
  const old=fillGroups(id,(b.h[id]||[]).map(x=>x.slice()));
  const touched=new Set(old.filter(x=>pieces.some(y=>y[0]===x[0]&&y[1]===x[1]&&y[2]<=x[3]&&x[2]<=y[3])).map(x=>x[5]));
  for(const x of old)if(touched.has(x[5]))x[5]=g; // a new highlight that overlaps an old one absorbs it
  const list=sortHL(old.concat(pieces)),out=[];
  for(const x of list){const l=out[out.length-1];if(l&&l[0]===x[0]&&l[1]===x[1]&&x[2]<=l[3]){if(x[3]>l[3]){l[4]=l[4]+x[4].slice(l[3]-x[2]);l[3]=x[3]}}else out.push(x.slice())}
  b.h[id]=out;markDirty(k+'-h')}
function removeHL(id,groups){const k=kOf(id),b=bk(k);const list=fillGroups(id,(b.h[id]||[]).map(x=>x.slice())).filter(x=>!groups.includes(x[5]));if(list.length)b.h[id]=list;else delete b.h[id];markDirty(k+'-h')}
const THEMES=[['','تلقائي'],['light','ورقي'],['sepia','بنّي دافئ'],['dark','داكن']];
function applyTheme(){const t=ls.get('qutoof-theme')||'';if(t)document.documentElement.setAttribute('data-theme',t);else document.documentElement.removeAttribute('data-theme')}
function themeRow(bare){const cur=ls.get('qutoof-theme')||'';
  return el('div',{class:'lrow'},bare?null:el('span',{class:'l'},'المظهر'),el('div',{class:'seg',role:'group','aria-label':'المظهر'},
    THEMES.map(([v,t])=>el('button',{type:'button','aria-pressed':cur===v?'true':'false',onclick:e=>{ls.set('qutoof-theme',v);applyTheme();for(const b of e.currentTarget.parentNode.children)b.setAttribute('aria-pressed',b===e.currentTarget?'true':'false')}},t))))}
function applySize(){const r=document.documentElement.style;r.setProperty('--read-size',(S.meta.size||1.2)+'rem');
  r.setProperty('--lh',String(LH[S.meta.lh]||LH.m));r.setProperty('--mwn',String(MW[S.meta.mw]||MW.m))}
/* v43: line spacing and line width */
const LH={s:1.75,m:1.95,l:2.25},MW={s:24,m:28,l:34};
function layoutBox(){
  const old=$('#layoutbox');if(old){old.remove();return}
  const seg=(label,key,opts)=>el('div',{class:'lrow'},el('span',{class:'l'},label),el('div',{class:'seg',role:'group','aria-label':label},
    opts.map(([v,t])=>el('button',{type:'button','aria-pressed':(S.meta[key]||'m')===v?'true':'false',onclick:e=>{S.meta[key]=v;applySize();markDirty('meta');for(const b of e.target.parentNode.children)b.setAttribute('aria-pressed',b===e.target?'true':'false')}},t))));
  const pct=()=>AR(Math.round((S.meta.size||SZ.base)/SZ.base*100))+'٪',out=el('output',{'aria-live':'polite'},pct());
  const step=(d,l,t)=>el('button',{type:'button','aria-label':l,onclick:()=>{resizeBy(d);out.textContent=pct()}},t);
  const box=el('div',{class:'layoutbox',id:'layoutbox',role:'group','aria-label':'تنسيق النص'},
    el('div',{class:'row',style:'justify-content:space-between;align-items:center'},el('strong',null,'تنسيق النص'),el('button',{class:'linkbtn','aria-label':'إغلاق',onclick:()=>{box.remove();const b=$('#fmtBtn');b&&b.focus({preventScroll:true})}},'✕')),
    el('div',{class:'lrow'},el('span',{class:'l'},'حجم الخط'),el('span',{class:'stepper',role:'group','aria-label':'حجم الخط'},step(-1,'تصغير الخط','أ−'),out,step(1,'تكبير الخط','أ+'))),
    themeRow(),
    seg('المسافة بين الأسطر','lh',[['s','أضيق'],['m','متوسطة'],['l','أوسع']]),
    matchMedia('(min-width:700px)').matches?seg('عرض السطر','mw',[['s','أقصر'],['m','متوسط'],['l','أطول']]):null,
    el('label',{class:'jswitch'},el('input',{type:'checkbox',checked:S.meta.sizefab!==false||null,onchange:e=>{S.meta.sizefab=e.target.checked;markDirty('meta');const f=$('#sizeFab');if(f)f.remove();if(e.target.checked){const n=sizeFab();if(n)view().append(n)}}}),' أزرار أ+ وأ− على جانب الشاشة وأنت تقرأ'),
    'wakeLock' in navigator&&!wakeBad?el('label',{class:'jswitch'},el('input',{type:'checkbox',checked:S.meta.wake!==false||null,onchange:e=>{S.meta.wake=e.target.checked;markDirty('meta');wakeSync()}}),' أبقِ الشاشة مضاءة وأنت تقرأ'):null);
  const h=$('.post-head');(h||view()).append(box);box.querySelector('.stepper button').focus({preventScroll:true});box.scrollIntoView({block:'nearest',behavior:calm()});
}

const toastEl=el('div',{class:'toast',role:'status','aria-live':'polite'});
let toastT;function toast(m){toastEl.textContent=m;clearTimeout(toastT);toastT=setTimeout(()=>toastEl.textContent='',Math.min(6000,2600+50*String(m).length))} // v53: long enough to read: 2.6 s + 50 ms a character, 6 s at most

/* ---------- helpers ---------- */
const norm=s=>s.replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632)).replace(/[۰-۹]/g,d=>String(d.charCodeAt(0)-1776)).replace(/[ً-ْـٰ]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي').toLowerCase();
const mins=n=>Math.max(1,Math.round(n/900));
function metaLine(p){const m=mins(p.n),c=p.c;const a=[m===1?'نحو دقيقة':m===2?'نحو دقيقتين':m<=10?'نحو '+AR(m)+' دقائق':'نحو '+AR(m)+' دقيقة'];
  if(c)a.push(c===1?'تعليق واحد':c===2?'تعليقان':c<=10?AR(c)+' تعليقات':AR(c)+' تعليقًا');return a.join(' · ')}
function stats(ids){let rd=0;for(const id of ids)if(isRead(id))rd++;return{tot:ids.length,rd}}
const groupIds=g=>g.sections.flatMap(s=>s.ids);
function where(id,org){return WHERE[org||curOrg()][id]}
function groupLabel(org,g){const o=ORG[org];return (o.num?o.num(g):'')+g.title}

/* ---------- list rows ---------- */
function toggleBtn(id,f){
  const on=f==='s'?isSaved(id):isRead(id), kind=f==='s'?'star':'check';
  const label=(f==='s'?'مهم: ':'مقروء: ')+BYID[id].ti;
  const b=el('button',{class:'tog '+kind+(on?' on':''),'aria-label':label,title:f==='s'?'مهم':'مقروء','aria-pressed':on?'true':'false',onclick:e=>{e.preventDefault();toggle(id,f);const nb=toggleBtn(id,f);b.replaceWith(nb);nb.focus();const li=nb.closest('.item');if(li&&f==='r')li.classList.toggle('read',isRead(id));if(groupUpd)groupUpd()}},icon(kind+(on?'On':'')));
  return b;
}
function row(id,num,opts={}){
  const p=BYID[id];const t=el('span',{class:'t'});
  if(opts.snip)fillHL(t,opts.snip,opts.words);else t.textContent=p.ti;
  const sub=opts.where?(opts.where+' · '+metaLine(p)):metaLine(p);
  const note=noteOf(id);
  return el('li',{class:'item'+(isRead(id)?' read':'')+(opts.snip?' hit':''),'data-id':id},
    el('span',{class:'n'},AR(num)),
    el('a',{href:'#p-'+id,onclick:opts.org||opts.words?()=>{if(opts.org)setOrg(opts.org);if(opts.words)findWords=opts.words}:null},t,el('span',{class:'m'},sub),note&&opts.showNote?el('span',{class:'note-snip'},'ملاحظتك: '+note.slice(0,120)):null),
    el('span',{class:'acts'},toggleBtn(id,'r'),toggleBtn(id,'s')));
}
function fillHL(node,text,words){
  if(!words||!words.length){node.textContent=text;return}
  const map=[];let s='';for(let i=0;i<text.length;i++){const c=norm(text[i]);if(c){s+=c;for(let j=0;j<c.length;j++)map.push(i)}}
  const rs=[];for(const w of words){let at=s.indexOf(w);if(at>=0)rs.push([map[at],(map[at+w.length-1]??text.length-1)+1])}
  rs.sort((a,b)=>a[0]-b[0]);let pos=0;
  for(const [a,b] of rs){if(a<pos)continue;node.append(text.slice(pos,a),el('mark',{class:'hl'},text.slice(a,b)));pos=b}
  node.append(text.slice(pos));
}

/* ---------- routing ---------- */
const view=()=>$('#view');
let current='', firstRender=true;
// leave the current address for another without adding a history entry (and without leaving the old one in the back stack)
function reroute(to){if(navStack[navStack.length-1]===(location.hash.slice(1)||'home'))navStack.pop();location.replace('#'+to)}
const scrollMem={};
let paraAt=null;
function render(){
  resetPlace();
  let h=location.hash.slice(1)||'home';
  if(current.startsWith('p-')&&h!==current)tmCommit();
  if(h.startsWith('p-')&&h!==current)actAt=Date.now();
  setTimeout(wakeSync,0);
  if(h.startsWith('b-')){reroute('g-src-'+h.slice(2));return}
  // v53: a link pasted from a chat app can carry a stray trailing character (#p-1cf499905d.) — open the post it names
  {const m=/^p-([0-9a-f]{10})-([0-9]{1,3})/.exec(h);if(m){paraAt={id:m[1],k:+m[2]};reroute('p-'+m[1]);return}}
  {const m=/^p-([0-9a-f]{10})./.exec(h);if(m){reroute('p-'+m[1]);return}}
  {const m=/^([a-z][a-z0-9-]*?)[^a-z0-9-]+$/.exec(h);if(m&&m[1]!==h){reroute(m[1]);return}}
  if(h.startsWith('p-')&&IDX&&!BYID[h.slice(2)]){const nid=(IDX.alias||{})[h.slice(2)];reroute(nid&&BYID[nid]?'p-'+nid:'home');return}
  if(h.startsWith('p-')&&IDX&&!WHERE[curOrg()][h.slice(2)]){if(WHERE.book&&WHERE.book[h.slice(2)])setOrg('book');else{reroute('home');return}} // known to the index, missing from this arrangement
  if(h==='review'&&current!=='review')reviewQueue=null;
  if(!h.startsWith('p-'))findWords=null;
  if(h!==current)listenStop();
  {const sv=$('#snapview');if(sv){if(sv._close)sv._close(true);else sv.remove();document.documentElement.classList.remove('snapping');$('#app').inert=false}}
  {const sb=$('#sharebox');if(sb)sb.remove()} // «الصورة جاهزة» hangs on <body>, so a new page would not clear it
  // html.hdr = the top bar is showing on a post; the find bar and the «عُد» pill sit below it (the scroll handler keeps it true to the bar)
  if(h!==current)lastSel={t:'',id:'',at:0,gone:0};
  current=h;hideBar();{const hd=$('.bar');hd.classList.toggle('peek',h.startsWith('p-'));hd.classList.remove('hid');document.documentElement.classList.toggle('hdr',h.startsWith('p-'))}view().classList.toggle('reading',h.startsWith('p-'));{const t=$('#tools');if(t)t.remove()}
  {const qi=$('#q');if(qi&&qi.value&&h!=='search'&&!(h.startsWith('p-')&&findWords)&&document.activeElement!==qi)qi.value=''} // the search box keeps a query only on its results and on a post opened from them
  if(h.startsWith('p-')&&LX.mode)loadAyat(); // ready before the first «استمع», whose speak() must run inside the tap
  $('#savedLink').toggleAttribute('aria-current',h==='saved');if(h==='saved')$('#savedLink').setAttribute('aria-current','page');{const al=$('#acctLink');if(al){if(h==='me')al.setAttribute('aria-current','page');else al.removeAttribute('aria-current')}}
  if(h.startsWith('g-')){const m=h.match(/^g-([a-z]+)-(.+)$/);if(m&&ORG[m[1]]){renderGroup(m[1],m[2])}else renderHome()}
  else if(h.startsWith('p-'))renderPost(h.slice(2));
  else if(h==='saved')renderSaved();
  else if(h==='me')renderMe();
  else if(h==='search')renderSearch();
  else if(h==='review')renderReview();
  else if(h==='log')renderLog();
  else if(h==='journey')renderJourney();
  else if(h==='notesdoc')renderNotesDoc();
  else if(h==='verses')renderVerses();
  else if(h.startsWith('fin-')){const m=h.match(/^fin-([a-z]+)-(.+)$/);if(m&&ORG[m[1]])renderFin(m[1],m[2]);else renderHome()}
  else renderHome();
  if(!h.startsWith('fin-'))finNext=null;
  if(!firstRender&&!refreshing&&!h.startsWith('p-')){const h1=$('#view h1');if(h1){h1.setAttribute('tabindex','-1');h1.focus({preventScroll:true})}}
  firstRender=false;
  if(!h.startsWith('p-'))scrollTo(0,scrollMem[h]||0);
}
/* v51: back closes an open panel (¶, share, snapshot) first, like a native app */
const PANELS='#layoutbox,#sharepick,#sharebox,#snapview';let panelPushed=false,panelPop=false;
// v53: remember where focus was before a panel opened, so closing it (✕, Esc, Back) hands focus back instead of dropping it on <body>
let lastOut=null,panelFrom=null;
const noteOut=e=>{const t=e.target&&e.target.closest&&e.target.closest('button,a[href],input,textarea,select,[tabindex]');if(t&&!t.closest(PANELS)&&!hlBar.contains(t))lastOut=t};
document.addEventListener('focusin',noteOut,true);document.addEventListener('pointerdown',noteOut,true);
function focusBack(to){const ae=document.activeElement;if(to&&to.isConnected&&(!ae||ae===document.body||!ae.isConnected)){try{to.focus({preventScroll:true})}catch(e){}}}
function closePanels(){const sv=$('#snapview');if(sv&&sv._close)sv._close(true);for(const x of document.querySelectorAll('#layoutbox,#sharepick,#sharebox'))x.remove()}
new MutationObserver(()=>{const open=!!document.querySelector(PANELS);
  if(open&&!panelPushed){panelPushed=true;panelFrom=lastOut;try{history.pushState({qp:1},'')}catch(e){}}
  else if(!open&&panelPushed){panelPushed=false;if(!panelPop&&history.state&&history.state.qp)history.back();panelPop=false;focusBack(panelFrom);panelFrom=null}
  rpApply(); // a rebuilt bottom bar gets the reading-progress line back
}).observe(document.body,{childList:true,subtree:true});
addEventListener('popstate',()=>{if(!panelPushed)return;panelPop=true;closePanels()});
/* v53: leaving the page while a panel is open must first give back the history entry the panel took, or Back later
   "does nothing once" / lands on the wrong post. afterPanels closes what is open, waits for that entry to go, then runs fn. */
function afterPanels(fn){
  if(!panelPushed){fn();return}
  panelPushed=false;panelPop=false;panelFrom=null;closePanels();
  if(!(history.state&&history.state.qp)){fn();return}
  let done=false;const go=()=>{if(done)return;done=true;removeEventListener('popstate',go);fn()};
  addEventListener('popstate',go);setTimeout(go,600);history.back();
}
document.addEventListener('click',e=>{ // a link followed while a panel is open
  if(!panelPushed||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  const a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a||a.closest(PANELS))return;
  e.preventDefault();e.stopImmediatePropagation();afterPanels(()=>{if(a.isConnected)a.click();else location.hash=a.getAttribute('href')});
},true);
addEventListener('hashchange',e=>{if(!IDX)return;try{scrollMem[new URL(e.oldURL).hash.slice(1)||'home']=scrollY}catch(_){}navUpdate();render()});
/* v37: back — in the header, and an edge swipe in the installed iPhone app (no browser back there) */
const navStack=[location.hash.slice(1)||'home'];
let navBack=false;
function navUpdate(){const h=location.hash.slice(1)||'home';navBack=false;if(navStack[navStack.length-2]===h){navStack.pop();navBack=true}else if(navStack[navStack.length-1]!==h)navStack.push(h);syncBack()}
function parentOf(h){
  if(h.startsWith('p-')){const id=h.slice(2);if(BYID[id]){try{const org=curOrg(),w=where(id,org);if(w)return 'g-'+org+'-'+ORG[org].groups[w.g].key}catch(_){}}return 'home'}
  if(h==='review')return 'saved';
  return 'home';
}
function goBack(){const h=location.hash.slice(1)||'home';if(h==='home')return;if(navStack.length>1)history.back();else location.hash=parentOf(h)}
const backBtn=el('button',{class:'hback',type:'button','aria-label':'رجوع',hidden:true,onclick:goBack},
  (()=>{const ns='http://www.w3.org/2000/svg',sv=document.createElementNS(ns,'svg');sv.setAttribute('viewBox','0 0 24 24');sv.setAttribute('aria-hidden','true');const pa=document.createElementNS(ns,'path');pa.setAttribute('d','M9 5l7 7-7 7');sv.append(pa);return sv})());
{const b=$('.bar .brand');if(b)b.before(backBtn)}
const SEP=()=>el('span',{class:'sep','aria-hidden':'true'});
const minsAr=n=>{const m=mins(n);return m===1?'نحو دقيقة':m===2?'نحو دقيقتين':m<=10?'نحو '+AR(m)+' دقائق':'نحو '+AR(m)+' دقيقة'};
const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth';
$('#app').prepend(el('button',{class:'sr skip',type:'button',onclick:()=>{const h=$('#view h1')||view();h.setAttribute('tabindex','-1');h.focus()}},'انتقل إلى المحتوى'));
new MutationObserver(()=>{const b=$('#fmtBtn');if(b)b.setAttribute('aria-expanded',$('#layoutbox')?'true':'false');const sb=$('.ptools .sharebtn');if(sb)sb.setAttribute('aria-expanded',$('#sharepick')?'true':'false')}).observe(view(),{childList:true,subtree:true});
function syncBack(){backBtn.hidden=(location.hash.slice(1)||'home')==='home';document.documentElement.classList.toggle('sub',!backBtn.hidden)}
syncBack();
if(navigator.standalone){let sx=null,sy=0,st=0;
  addEventListener('touchstart',e=>{const t=e.touches[0];sx=(e.touches.length===1&&(t.clientX<24||t.clientX>innerWidth-24))?t.clientX:null;sy=t.clientY;st=Date.now()},{passive:true});
  addEventListener('touchend',e=>{if(sx==null)return;const t=e.changedTouches[0],dx=t.clientX-sx,dy=Math.abs(t.clientY-sy);const from=sx<24?1:-1;sx=null;
    if(dx*from>70&&dy<Math.abs(dx)*.6&&Date.now()-st<800&&!getSelection().toString())goBack()},{passive:true});
}
function softRefresh(){
  if(!IDX)return;
  if(current.startsWith('p-')){const id=current.slice(2);if(!BYID[id])return;const tools=$('#tools');if(tools){tools.replaceWith(postTools(id));rpApply()}
    // the note box follows what is stored; when it has focus (a merge with another device landed mid-typing) the caret keeps its distance from the end
    {const ta=$('#note-'+id),nv=noteOf(id);if(ta&&ta.value!==nv&&(nv||ta.value.trim())){if(document.activeElement===ta){const back=ta.value.length-ta.selectionEnd;ta.value=nv;const c=Math.max(0,nv.length-back);try{ta.setSelectionRange(c,c)}catch(e){}}else ta.value=nv}}
    const fi=$('#take-'+id),rb=$('#reflect');if(rb&&!(fi&&document.activeElement===fi))rb.redraw();
    if(POSTS[id]&&hlBar.hidden)redrawArticle(id);return}
  if(document.activeElement&&/INPUT|TEXTAREA/.test(document.activeElement.tagName))return;
  if(current==='search'){for(const li of document.querySelectorAll('.item[data-id]')){const id=li.dataset.id;li.classList.toggle('read',isRead(id));const a=li.querySelector('.acts');if(a)a.replaceChildren(toggleBtn(id,'r'),toggleBtn(id,'s'))}return}
  const y=scrollY;scrollMem[current]=y;refreshing=true;try{render()}finally{refreshing=false}scrollTo(0,y);
}

/* ---------- chapter finished ---------- */
function renderFin(org,gkey){
  const O=ORG[org],gi=O.groups.findIndex(x=>x.key===gkey),g=O.groups[gi];if(!g){renderHome();return}
  const ids=groupIds(g),fw=ids.filter(id=>takeOf(id));
  if(!ids.every(isRead)){location.replace('#g-'+org+'-'+gkey);return}
  const nx=finNext&&BYID[finNext]?finNext:nextUnreadAfter(org,ids[ids.length-1]);
  const nw=nx&&where(nx,org),ng=nw&&O.groups[nw.g];
  document.title='أتممت: '+g.title+' — القطوف';
  const v=view();v.replaceChildren(
    el('section',{class:'head fin'},
      el('div',{class:'crumbs'},el('a',{href:'#home'},'الرئيسية'),' / ',el('a',{href:'#g-'+org+'-'+g.key},groupLabel(org,g))),
      el('div',{class:'opener'},el('span',{class:'eyebrow orn-t'},'أتممت '+(org==='book'?'الباب':'القسم')),el('h1',null,g.title),el('div',{class:'orn','aria-hidden':'true'},el('i'))),
      el('p',null,'قرأت منشوراته كلها ('+AR(ids.length)+'). خذ دقيقة مع ما بقي معك منه قبل أن تنتقل.')),
    fw.length?el('section',{class:'fawaid finlist'},el('h2',null,'فوائدك منه ('+AR(fw.length)+')'),
      el('p',{class:'muted',style:'margin:0 0 8px;font-size:.85rem'},'اقرأها معًا: ما الذي يجمعها؟ وما الذي ستعمل به هذا الأسبوع؟'),
      el('ol',null,fw.map(id=>el('li',null,el('span',{class:'takeaway'},takeOf(id)),' ',el('a',{href:'#p-'+id,class:'m'},'المنشور ←')))))
    :el('section',{class:'fawaid finlist'},el('p',{style:'margin:0'},'لم تكتب فوائد من هذا '+(org==='book'?'الباب':'القسم')+'. استحضر فكرة واحدة منه ستبقى معك، ثم تابع.')),
    el('div',{class:'row finnav'},
      nx?el('a',{class:'primary',href:'#p-'+nx,style:'text-decoration:none'},ng&&ng!==g?'الباب التالي: '+ng.title+' ←':'تابع ←'):null,
      el('a',{class:'iconbtn',href:'#g-'+org+'-'+g.key},'العودة إلى '+(org==='book'?'الباب':'القسم')),
      el('a',{class:'iconbtn',href:'#home'},'المكتبة')));
}

/* ---------- install (web-app copy only; never inside Claude) ---------- */
let installEvt=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;const h=$('#installHint');if(h)h.replaceWith(installHint()||el('span'))});
function installHint(){
  if(ls.get('qutoof-install-off'))return null;
  if(window.claude){const box=el('section',{class:'install',id:'installHint'},
      el('div',{class:'stack',style:'gap:4px;min-width:0'},el('strong',null,'على الهاتف؟'),
        el('span',{class:'muted'},'افتح ',el('a',{href:'https://ahmed-abou-emran.github.io/qutoof/',target:'_blank',rel:'noopener'},'نسخة التطبيق'),' في متصفح الهاتف وضعها على شاشتك الرئيسية. تقدّمك فيها يُحفظ على الهاتف نفسه.')),
      el('button',{class:'linkbtn','aria-label':'إخفاء',title:'إخفاء',onclick:()=>{ls.set('qutoof-install-off','1');box.remove()}},'✕'));
    return box}
  if(matchMedia('(display-mode: standalone)').matches||navigator.standalone)return null;
  const ios=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),android=/Android/i.test(navigator.userAgent);
  if(!installEvt&&!ios&&!android)return null;
  const box=el('section',{class:'install',id:'installHint'},
    el('div',{class:'stack',style:'gap:4px;min-width:0'},el('strong',null,'ضع القطوف على شاشتك الرئيسية'),
      installEvt?el('span',{class:'muted'},'تفتح كتطبيق بأيقونتها، وتقرأ ما فتحته من قبل دون اتصال.')
      :ios?(/CriOS|FxiOS|EdgiOS/.test(navigator.userAgent)?el('span',{class:'muted'},'اضغط زر المشاركة ',el('span',{'aria-hidden':'true'},'⬆︎'),' في شريط العنوان، ثم انزل في القائمة واختر «إضافة إلى الشاشة الرئيسية».')
        :el('span',{class:'muted'},'في Safari: اضغط «•••» أسفل الشاشة (أو زر المشاركة ',el('span',{'aria-hidden':'true'},'⬆︎'),')، ثم «مشاركة» إن ظهرت، ثم انزل في القائمة واختر «إضافة إلى الشاشة الرئيسية»، ثم «إضافة». وإن فتحت الرابط من تيليجرام أو واتساب فافتحه في Safari أولًا؛ من داخلهما لا تظهر الإضافة.'))
      :el('span',{class:'muted'},'من قائمة المتصفح ⋮ اختر «إضافة إلى الشاشة الرئيسية» أو «تثبيت التطبيق».')),
    installEvt?el('button',{class:'primary',onclick:async()=>{installEvt.prompt();const r=await installEvt.userChoice.catch(()=>null);installEvt=null;if(r&&r.outcome==='accepted')box.remove()}},'ثبّت'):null,
    el('button',{class:'linkbtn','aria-label':'إخفاء','title':'إخفاء',onclick:()=>{ls.set('qutoof-install-off','1');box.remove()}},'✕'));
  return box;
}


/* v45: a link opened from Telegram/WhatsApp lands in that app's own browser (or Safari), whose storage is separate and empty.
   Say so, so an empty page isn't mistaken for lost progress. */
function hasProgress(){for(const k in S.books){const b=S.books[k];for(const f of 'rsnhfl')if(b[f]&&Object.keys(b[f]).length)return true}return Object.keys(S.tm||{}).length>0||Object.keys(S.rv||{}).length>0}
function strayNote(){}
function strayLine(){
  if(window.claude||matchMedia('(display-mode: standalone)').matches||navigator.standalone)return null;
  const ios=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),android=/Android/i.test(navigator.userAgent);
  if(!ios&&!android||hasProgress())return null;
  return el('p',{class:'homeline',id:'strayNote'},'سبق أن وضعت القطوف على شاشتك الرئيسية؟ تقدّمك هناك كما هو؛ افتحه من أيقونته.');
}

/* ---------- v28: share a post, move progress between devices ---------- */
const APP_URL='https://ahmed-abou-emran.github.io/qutoof/';
let lastSel={t:'',id:'',at:0,gone:0};
document.addEventListener('selectionchange',()=>{const sel=getSelection();const a=$('#article');if(!sel||sel.isCollapsed){if(lastSel.t&&!lastSel.gone)lastSel.gone=Date.now();return}if(!a||!a.contains(sel.anchorNode))return;const t=sel.toString().replace(/\s+/g,' ').trim();if(t.length>8)lastSel={t,id:a.dataset.post,at:Date.now(),gone:0}});
function shareText(id){
  const p=BYID[id],post=POSTS[id];
  if(lastSel.id===id&&lastSel.t&&(!lastSel.gone||Date.now()-lastSel.gone<1500)){const t=lastSel.t;return '«'+(t.length>700?t.slice(0,700)+'…':t)+'»'}
  let first='';if(post)for(const b of post.b){for(const l of b.p){if(l.charCodeAt(0)!==0&&l.trim().length>20){first=l.trim();break}}if(first)break}
  first=first||p.ti;return first.length>220?first.slice(0,first.lastIndexOf(' ',220)>120?first.lastIndexOf(' ',220):220)+'…':first;
}

/* ---------- v44: «لقطة» — the post alone on one clean screen, text shrunk to fit, for a screenshot ---------- */
function snapView(id){
  const art=$('#article');if(!art)return;
  const hasC=!!art.querySelector(':scope > section.block');
  let withC=false,F=0,manual=false,hideT=null;
  const inner=el('div',{class:'snapin'});
  const bar=el('div',{class:'snapbar',role:'toolbar','aria-label':'أدوات اللقطة'});
  const ov=el('div',{class:'snapview',id:'snapview',role:'dialog','aria-modal':'true','aria-label':'المنشور في شاشة واحدة'},inner,bar);
  const note=el('span',{class:'snapnote'});
  const fill=()=>{inner.replaceChildren(...[...art.children].filter(c=>withC||!c.matches('section.block')).map(c=>c.cloneNode(true)),
    el('p',{class:'snapsig'},'— الشيخ أحمد سالم · القطوف'))};
  const avail=()=>(window.visualViewport?visualViewport.height:innerHeight);
  const fits=(f,h)=>{inner.style.fontSize=f+'px';return inner.scrollHeight<=h};
  function fit(){manual=false;const H=avail();let lo=10,hi=30;
    if(!fits(lo,H)){fits(12,H);const n=Math.ceil(inner.scrollHeight/H);let a=12,b=30;for(let k=0;k<14;k++){const m=(a+b)/2;if(fits(m,n*H))a=m;else b=m}F=Math.floor(a*4)/4;inner.style.fontSize=F+'px';
      note.textContent=n<=4?'المنشور أطول من شاشة: مرّر وخذ '+cnt(n,'لقطة','لقطتين','لقطات','لقطة'):'المنشور طويل ('+cnt(n,'شاشة','شاشتان','شاشات','شاشة')+')؛ مشاركته نصًّا من «شارك ← المنشور كاملًا» أنسب';return}
    for(let k=0;k<14;k++){const m=(lo+hi)/2;if(fits(m,H))lo=m;else hi=m}F=Math.floor(lo*4)/4;inner.style.fontSize=F+'px';note.textContent=F<13?'صغّرنا الخط ليتّسع المنشور كله':'المنشور كله في شاشة واحدة'}
  const show=()=>{bar.classList.remove('gone');clearTimeout(hideT);hideT=setTimeout(()=>bar.classList.add('gone'),3500)};
  const size=d=>{manual=true;F=Math.max(8,Math.min(40,F+d));inner.style.fontSize=F+'px';note.textContent='';show()};
  // v53: a real modal — everything behind it is inert while it is open, and Esc closes it wherever focus is
  const onKey=e=>{if(e.key==='Escape'){e.stopPropagation();close()}else if(e.key==='Tab'){const fs=[...ov.querySelectorAll('button,a[href],[tabindex]:not([tabindex="-1"])')].filter(x=>!x.hidden&&x.offsetParent!==null);if(!fs.length)return;const i=fs.indexOf(document.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();fs[fs.length-1].focus()}else if(!e.shiftKey&&(i<0||i===fs.length-1)){e.preventDefault();fs[0].focus()}}};
  const close=quiet=>{clearTimeout(hideT);ov.remove();document.documentElement.classList.remove('snapping');$('#app').inert=false;removeEventListener('resize',onRs);document.removeEventListener('keydown',onKey,true);if(quiet!==true){const b=$('.ptools .sharebtn');b&&b.focus()}};ov._close=close;
  const onRs=()=>{if(!manual)fit()};
  add(bar,el('button',{type:'button','aria-label':'تصغير الخط',onclick:e=>{e.stopPropagation();size(-1)}},'أ−'),
    el('button',{type:'button','aria-label':'تكبير الخط',onclick:e=>{e.stopPropagation();size(1)}},'أ+'),
    el('button',{type:'button',onclick:e=>{e.stopPropagation();fit();show()}},'ملء الشاشة'),
    hasC?el('button',{type:'button','aria-pressed':'false',onclick:e=>{e.stopPropagation();withC=!withC;e.currentTarget.setAttribute('aria-pressed',String(withC));fill();fit();show()}},'مع التعليقات'):null,
    el('button',{type:'button','aria-label':'خروج',class:'x',onclick:e=>{e.stopPropagation();close()}},'✕'),note);
  ov.addEventListener('click',()=>{bar.classList.contains('gone')?show():bar.classList.add('gone')});
  document.documentElement.classList.add('snapping');document.body.append(ov);$('#app').inert=true;backPill.hidden=true;fill();fit();
  addEventListener('resize',onRs);document.addEventListener('keydown',onKey,true);
  note.textContent=(note.textContent?note.textContent+' · ':'')+'الأزرار تختفي وحدها، واضغط على النص لإظهارها';show();bar.querySelector('button').focus({preventScroll:true});
}
function shareBtn(id){return el('button',{class:'sharebtn',type:'button','aria-expanded':'false',onclick:()=>sharePost(id)},'شارك')}
/* v40: share an excerpt, the whole post with the Shaykh's comments, or everything with followers' questions and his replies */
function qaCount(post){let q=0,r=0;if(post)for(const b of post.b){if(b.t==='follower')q++;else if(b.t==='reply')r++}return {q,r}}
function qaLine(c){if(!c.q)return '';
  if(c.q===1)return 'وعليه سؤال من أحد المتابعين'+(c.r?' وجواب الشيخ':'')+'، تجده في القطوف:';
  const n=c.q===2?'سؤالان':c.q<=10?AR(c.q)+' أسئلة':AR(c.q)+' سؤالًا';
  return 'وعليه '+n+' من المتابعين'+(c.r?' وأجوبة الشيخ':'')+'، تجدها في القطوف:'}
function fullText(post,withQA){
  const out=[];
  for(const b of post.b){
    if((b.t==='follower'||b.t==='reply')&&!withQA)continue;
    const lines=b.p.filter(l=>l==='\x00HR'||l.charCodeAt(0)!==0).map(l=>l==='\x00HR'?'ـــــ':l.trim()).filter(Boolean);
    if(!lines.length)continue;
    const lab=b.t==='sheikh'?'تعليق الشيخ:':b.t==='follower'?'سؤال من متابع:':b.t==='reply'?'جواب الشيخ:':'';
    out.push((lab?lab+'\n':'')+lines.join('\n'));
  }
  return out.filter(Boolean).join('\n\n');
}
async function sharePost(id){
  const hasSel=lastSel.id===id&&lastSel.t&&(!lastSel.gone||Date.now()-lastSel.gone<1500);
  if(hasSel||!POSTS[id])return doShare(id,shareText(id),qaCount(POSTS[id]));
  const post=POSTS[id],c=qaCount(post),sh=post.b.some(b=>b.t==='sheikh');
  const old=$('#sharepick');if(old){old.remove();return}
  const close=()=>box.remove();
  const opt=(label,sub,fn)=>el('button',{class:'pick',type:'button',onclick:()=>{close();fn()}},el('strong',null,label),sub?el('span',{class:'muted'},sub):null);
  const box=el('div',{class:'sharepick',id:'sharepick',role:'group','aria-label':'ماذا تشارك؟'},
    el('div',{class:'row',style:'justify-content:space-between;align-items:center'},el('strong',null,'ماذا تشارك؟'),el('button',{class:'linkbtn','aria-label':'إغلاق',onclick:()=>{close();const b=$('.ptools .sharebtn');b&&b.focus({preventScroll:true})}},'✕')),
    opt('مقتطف ورابط','أول المنشور، ورابط يفتحه في القطوف',()=>doShare(id,shareText(id),c)),
    opt('المنشور كاملًا',sh?'مع تعليقات الشيخ عليه':'النص كله',()=>doShare(id,fullText(post,false),c)),
    c.q?opt('مع أسئلة المتابعين وردود الشيخ','كل ما تحت المنشور ('+(c.q===1?'سؤال واحد':c.q===2?'سؤالان':AR(c.q)+(c.q<=10?' أسئلة':' سؤالًا'))+')',()=>doShare(id,fullText(post,true),{q:0,r:0})):null,
    opt('لقطة للشاشة','المنشور كله في شاشة واحدة، لتصوّرها بهاتفك',()=>snapView(id)));
  const h=$('.post-head');(h||view()).append(box);box.querySelector('.pick').focus();
}
async function doShare(id,body,c){
  // v41: the link goes in the text on its own line (apps glued the separate url field onto the Shaykh's name)
  const url=APP_URL+'#p-'+id,ql=qaLine(c),text=body+'\n— الشيخ أحمد سالم'+(ql?'\n\n'+ql+'\n':'\n\n')+url;
  lastSel={t:'',id:'',at:0,gone:0};
  if(navigator.share){try{await navigator.share({title:BYID[id].ti.slice(0,80),text});return}catch(e){if(e&&e.name==='AbortError')return}}
  const all=text;
  try{await Promise.race([navigator.clipboard.writeText(all),new Promise((_,j)=>setTimeout(()=>j(new Error('timeout')),1500))]);toast('نُسخ النص والرابط');return}catch(e){}
  const old=$('#sharebox');if(old)old.remove();
  const ta=el('textarea',{readonly:true,rows:body.length>400?10:4,'aria-label':'نص المشاركة'});ta.value=all;
  const box=el('div',{class:'sharebox',id:'sharebox'},el('span',{class:'muted'},'انسخ هذا وأرسله:'),ta,el('button',{class:'linkbtn','aria-label':'إغلاق',onclick:()=>box.remove()},'✕'));
  const h=$('.post-head');(h||view()).append(box);ta.focus();ta.select();
}
function moveBox(){
  const inp=el('input',{type:'file',accept:'.json,application/json',hidden:true,onchange:()=>{const f=inp.files&&inp.files[0];inp.value='';if(f)importProgress(f)}});
  return el('section',{class:'movebox'},
    el('h2',null,'انقل تقدّمك'),
    el('p',{class:'muted'},'احفظ ملفًا بتقدّمك ومحفوظاتك وفوائدك، ثم افتحه بـ«استرجع» على جهاز آخر أو في نسخة التطبيق. الاسترجاع يضيف ولا يمحو شيئًا.'),
    el('div',{class:'row',style:'gap:8px;flex-wrap:wrap'},
      el('button',{class:'iconbtn',type:'button',onclick:exportProgress},'احفظ ملف التقدّم'),
      el('button',{class:'iconbtn',type:'button',onclick:()=>inp.click()},'استرجع من ملف'),inp));
}
async function exportProgress(){
  const books={};for(const k of Object.keys(S.books))if(/^p[12]-\d\d$/.test(k))books[k]=S.books[k];
  const data=JSON.stringify({app:'qutoof',v:2,at:Date.now(),books,rv:S.rv,tm:S.tm,size:S.meta.size||null});
  const d=new Date(),name='qutoof-'+d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')+'.json';
  return saveFile(name,data,'application/json','تقدّمي في القطوف');
}
async function saveFile(name,data,type,title){
  if(window.claude){try{const dl=claude.use&&await claude.use('downloads');if(!dl){toast('تعذّر حفظ الملف هنا؛ جرّبه من نسخة التطبيق');return}await dl.save({filename:name,data});toast('حُفظ الملف')}catch(e){const c=e&&e.code;if(c==='declined')return;toast(c==='host_unavailable'?'افتح الصفحة في المتصفح لحفظ الملف':c==='rate_limited'?'انتظر لحظة ثم حاول مرة أخرى':'تعذّر حفظ الملف')}return}
  try{const file=new File([data],name,{type});if(navigator.canShare&&navigator.canShare({files:[file]})&&(/iP(hone|ad|od)|Android/i.test(navigator.userAgent)||navigator.maxTouchPoints>1)){await navigator.share({files:[file],title});return}}catch(e){if(e&&e.name==='AbortError')return}
  const a=el('a',{href:URL.createObjectURL(new Blob([data],{type})),download:name});document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);toast('حُفظ الملف');
}
async function importProgress(file){
  let d;try{d=JSON.parse(await file.text())}catch(e){toast('هذا الملف ليس ملف تقدّم القطوف');return}
  if(!d||d.app!=='qutoof'||!d.books||typeof d.books!=='object'){toast('هذا الملف ليس ملف تقدّم القطوف');return}
  if(DB&&!dbReady){toast('جارٍ المزامنة مع حسابك؛ حاول بعد لحظات');return}
  const dirty=new Set();const okH=x=>Array.isArray(x)&&x.length>=5&&[0,1,2,3].every(i=>typeof x[i]==='number'&&isFinite(x[i]))&&typeof x[4]==='string';
  const A=IDX.alias||{};let n=0;
  for(const k of Object.keys(d.books)){const src=d.books[k];if(!/^p[12]-\d\d$/.test(k)||!src||typeof src!=='object')continue;
    for(const f of 'rslnfh'){const m=src[f];if(!m||typeof m!=='object')continue;
      for(const oid of Object.keys(m)){const id=A[oid]||oid;if(typeof id!=='string'||!Object.prototype.hasOwnProperty.call(BYID,id))continue;let val=m[oid];if(f==='h'){if(!Array.isArray(val))continue;val=val.filter(okH);if(!val.length)continue}
        if(f==='h'?!Array.isArray(val):(f==='n'||f==='f')?typeof val!=='string':typeof val!=='number')continue;
        const b=bk(kOf(id));
        if(!(id in b[f])||(f!=='h'&&!b[f][id])){b[f][id]=val;n++;dirty.add(kOf(id)+'-'+KIND[f])}
        else if(f==='r'&&val<b[f][id]){b[f][id]=val;dirty.add(kOf(id)+'-rs')}}}}
  if(d.rv&&typeof d.rv==='object')for(const oid of Object.keys(d.rv)){const id=A[oid]||oid,x=d.rv[oid];if(typeof id==='string'&&Object.prototype.hasOwnProperty.call(BYID,id)&&!S.rv[id]&&Array.isArray(x)&&x.length===2&&typeof x[0]==='number'&&typeof x[1]==='number'){S.rv[id]=x;n++;dirty.add('rv')}}
  if(d.tm&&typeof d.tm==='object')for(const k of Object.keys(d.tm)){const x=d.tm[k];if(/^\d{4}-\d\d-\d\d$/.test(k)&&typeof x==='number'&&isFinite(x)&&x>0&&x<86400&&!(S.tm[k]>=x)){S.tm[k]=x;dirty.add('tm')}}
  for(const key of dirty){dver[key]=(dver[key]||0)+1;if(!S.dirty.includes(key))S.dirty.push(key)}
  if(dirty.size){clearTimeout(flushT);flushT=setTimeout(flush,700)}
  saveLocal();toast(n?'أُضيف من الملف: '+AR(n):'لا جديد في هذا الملف؛ كل ما فيه موجود عندك');softRefresh();
}



/* ---------- v46: account sync for the web app (Supabase: email + 6-digit code, one row per state doc) ----------
   Same doc keys as the Claude version (meta, rv, tm, <book>-rs/-n/-h), pushed by the same flush() through a tiny adapter.
   The first sign-in on a device MERGES (union of read/saved/notes/highlights, max reading time) — it never overwrites. */
const SB={url:'https://izstwwixuhhtvzctlkce.supabase.co',key:'sb_publishable_c5JbXCYXa4WYr6yaFWHpOw_yUZUq8Mo'};
const sbOn=()=>!window.claude&&/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(SB.url)&&SB.key.length>20;
let AUTH=null;try{AUTH=JSON.parse(ls.get('qutoof-auth')||'null')}catch(e){}
const saveAuth=()=>ls.set('qutoof-auth',JSON.stringify(AUTH));
let sbRefreshP=null,sbPullAt=0,sbFails=0;
function setAuth(j){AUTH={at:j.access_token,rt:j.refresh_token,exp:Math.floor(Date.now()/1000)+(+j.expires_in||3600),email:(j.user&&j.user.email)||(AUTH&&AUTH.email)||'',uid:(j.user&&j.user.id)||(AUTH&&AUTH.uid)||''};saveAuth()}
async function sbToken(){
  if(!AUTH)return null;
  const stored=()=>{try{return JSON.parse(ls.get('qutoof-auth')||'null')}catch(e){return null}};
  {const st=stored();if(st&&st.uid===AUTH.uid&&st.exp>AUTH.exp)AUTH=st}
  if(AUTH.exp-90>Date.now()/1000)return AUTH.at;
  if(!sbRefreshP)sbRefreshP=(async()=>{
    const used=AUTH.rt;
    try{const r=await fetch(SB.url+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:SB.key,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:used})});
      if(r.status===400||r.status===401||r.status===403){const st=stored();if(st&&st.rt&&st.rt!==used){AUTH=st;return AUTH.at}sbSignOut(true);return null}
      if(!r.ok)return null;
      setAuth(await r.json());return AUTH.at}
    catch(e){return null}finally{sbRefreshP=null}})();
  return sbRefreshP;
}
async function sbApi(path,opt={},auth=true){
  const h=Object.assign({apikey:SB.key,'Content-Type':'application/json'},opt.headers||{});
  if(auth){const t=await sbToken();if(!t)throw {code:AUTH?'offline':'revoked'};h.Authorization='Bearer '+t}
  let r;try{r=await fetch(SB.url+path,Object.assign({},opt,{headers:h}))}catch(e){throw {code:'offline'}}
  if(!r.ok){let j={};try{j=await r.json()}catch(e){}
    if(auth&&r.status===401&&AUTH){AUTH.exp=0;saveAuth()}
    throw {code:j.error_code||j.code||('http_'+r.status),status:r.status}}
  const t=await r.text();return t?JSON.parse(t):null;
}
// the adapter flush() writes through: DB.doc('data/users/<uid>/<key>').set(data)
const SBDB={doc:p=>({set:async data=>{
  const key=p.slice(p.lastIndexOf('/')+1);let body=data;
  try{
    // read the server copy first: if another device changed this doc since we last saw it, fold its changes in
    const rows=await sbApi('/rest/v1/progress?select=data&doc=eq.'+encodeURIComponent(key));
    const r=rows&&rows[0]&&rows[0].data;
    if(r&&!eqv(r,SBB[key])){body=merge3(key,SBB[key],data,r);const cur=docData(key),nl=merge3(key,SBB[key],cur,r);
      if(!eqv(nl,cur)){applyRemote({id:key,data:()=>nl,exists:true});saveLocal();setTimeout(softRefresh,0)}}
    if(!AUTH)throw {code:'revoked'};
    await sbApi('/rest/v1/progress?on_conflict=user_id,doc',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({user_id:AUTH.uid,doc:key,data:body})})}
  catch(e){if(e.code==='offline'||e.status>=500||e.status===401){sbFails++;throw {code:'resource_exhausted'}}if(e.code==='revoked'||e.status===403)throw {code:'revoked'};if(e.status===400||e.status===413)throw {code:'rejected'};throw e}
  sbFails=0;ls.set('qutoof-sb-at',String(Date.now()));SBB[key]=JSON.parse(JSON.stringify(body));saveB();sbPushed[key]=Date.now();
}})};
const forgetHW=()=>ls.set('qutoof-sb-hw','');
let SBB={};try{SBB=JSON.parse(ls.get('qutoof-sb-base')||'{}')||{}}catch(e){} // last server copy of each doc this device saw
const saveB=()=>ls.set('qutoof-sb-base',JSON.stringify(SBB));
const sbPushed={};
const eqv=(a,b)=>canon(a)===canon(b);
function m3(b,l,r){b=b||{};l=l||{};r=r||{};const o={};for(const k of new Set([...Object.keys(b),...Object.keys(l),...Object.keys(r)])){const v=eqv(l[k],b[k])?r[k]:l[k];if(v!==undefined)o[k]=v}return o}
const hkey=x=>Array.isArray(x)?x.slice(0,4).join(','):'';
function mergeH(b,l,r){ // highlight pieces: union of both sides, minus pieces either side removed since the base
  const bs=new Set((b||[]).map(hkey)),ls_=new Set((l||[]).map(hkey)),rs=new Set((r||[]).map(hkey)),out=[],seen=new Set();
  for(const x of [...(l||[]),...(r||[])]){const k=hkey(x);if(!k||seen.has(k))continue;if(bs.has(k)&&(!ls_.has(k)||!rs.has(k)))continue;seen.add(k);out.push(x)}
  return out.length?out:undefined}
function mergeT(b,l,r){ // a note or takeaway changed on both devices: keep both texts, never drop one
  const L=String(l||'').trim(),R=String(r||'').trim();if(!L)return R||undefined;if(!R)return l;
  if(L.includes(R))return l;if(R.includes(L))return r;return L+'\n\n'+R}
function merge3(key,b,l,r){b=b||{};l=l||{};r=r||{};
  if(key==='meta')return m3(b,l,r);
  if(key==='tm'){const o=Object.assign({},r.tm);for(const k in l.tm||{})if(!(o[k]>=l.tm[k]))o[k]=l.tm[k];return {tm:o}}
  const o={};for(const f of new Set([...Object.keys(l),...Object.keys(r)])){
    if(f==='h'||f==='n'||f==='f'){const B=b[f]||{},Lf=l[f]||{},Rf=r[f]||{},m={};
      for(const id of new Set([...Object.keys(B),...Object.keys(Lf),...Object.keys(Rf)])){
        const lc=!eqv(Lf[id],B[id]),rc=!eqv(Rf[id],B[id]);
        const v=!lc?Rf[id]:!rc?Lf[id]:eqv(Lf[id],Rf[id])?Lf[id]:f==='h'?mergeH(B[id],Lf[id],Rf[id]):f==='f'&&Lf[id]&&Rf[id]?Lf[id]:mergeT(B[id],Lf[id],Rf[id]);
        if(v!==undefined)m[id]=v}
      o[f]=m}
    else o[f]=m3(b[f],l[f],r[f])}
  return o}
const okDoc=id=>id==='meta'||id==='rv'||id==='tm'||/^p[12]-\d\d-(rs|n|h)$/.test(id);
function sbMerge(id,v){ // first sign-in on this device: union, never drop either side
  if(id==='meta'){S.meta=Object.assign({},v||{},S.meta);markDirty('meta');return}
  if(id==='rv'){const r=(v&&v.rv)||{};for(const k in r)if(!S.rv[k]&&BYID[k])S.rv[k]=r[k];markDirty('rv');return}
  if(id==='tm'){const r=(v&&v.tm)||{};for(const k in r)if(typeof r[k]==='number'&&!(S.tm[k]>=r[k]))S.tm[k]=r[k];markDirty('tm');return}
  const i=id.lastIndexOf('-'),k=id.slice(0,i),kind=id.slice(i+1),b=bk(k);v=v||{};
  if(kind==='rs'){for(const f of 'rsl'){const m=v[f]||{};for(const pid in m){if(!BYID[pid])continue;if(!(pid in b[f]))b[f][pid]=m[pid];else if(f==='r'&&typeof m[pid]==='number'&&m[pid]<b[f][pid])b[f][pid]=m[pid]}}}
  else if(kind==='n'){for(const f of 'nf'){const m=v[f]||{};for(const pid in m){const rv=String(m[pid]||'').trim(),lv=String(b[f][pid]||'').trim();if(!BYID[pid]||!rv)continue;if(!lv)b[f][pid]=rv;else if(!lv.includes(rv)&&!rv.includes(lv))b[f][pid]=f==='n'?rv+'\n\n'+lv:lv;else if(rv.length>lv.length)b[f][pid]=rv}}}
  else if(kind==='h'){const m=v.h||{};for(const pid in m){if(!BYID[pid]||!Array.isArray(m[pid]))continue;const cur=b.h[pid]||[];const seen=new Set(cur.map(x=>x.slice(0,4).join(',')));for(const x of m[pid])if(Array.isArray(x)&&!seen.has(x.slice(0,4).join(','))){cur.push(x);seen.add(x.slice(0,4).join(','))}if(cur.length)b.h[pid]=cur}}
  markDirty(id);
}
function markAllLocal(){ // everything this device holds goes up once after the merge
  for(const k of Object.keys(S.books)){const b=S.books[k];
    if(['r','s','l'].some(f=>b[f]&&Object.keys(b[f]).length))markDirty(k+'-rs');
    if(['n','f'].some(f=>b[f]&&Object.keys(b[f]).length))markDirty(k+'-n');
    if(b.h&&Object.keys(b.h).length)markDirty(k+'-h')}
  if(Object.keys(S.rv).length)markDirty('rv');if(Object.keys(S.tm).length)markDirty('tm');if(Object.keys(S.meta).length)markDirty('meta');
}
// stable JSON (Postgres jsonb reorders keys) so a pull can tell whether anything actually changed
const canon=o=>JSON.stringify(o,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.keys(v).sort().reduce((a,x)=>(a[x]=v[x],a),{}):v);
let sbJustIn=false,sbPulling=null;
async function sbPull(){
  if(!DB||DB!==SBDB||!AUTH)return;
  if(sbPulling)return sbPulling;
  sbPulling=(async()=>{
  const t0=sbPullAt=Date.now();
  let hw=null;try{hw=JSON.parse(ls.get('qutoof-sb-hw')||'null')}catch(e){}
  const inc=hw&&hw.uid===AUTH.uid&&hw.t&&ls.get('qutoof-sb-merged')===AUTH.uid&&Date.now()-(hw.full||0)<864e5;
  const rows=await sbApi('/rest/v1/progress?select=doc,data,updated_at'+(inc?'&updated_at=gt.'+encodeURIComponent(hw.t):''));
  if(!AUTH||DB!==SBDB)return;
  const merged=ls.get('qutoof-sb-merged')===AUTH.uid;let changed=!merged;
  if(!merged){const owner=ls.get('qutoof-sb-owner');
    // another account used this device before: its progress is in that account; start this one clean instead of mixing them
    if(owner&&owner!==AUTH.uid&&!S.dirty.length){S.books={};S.rv={};S.tm={};const m=S.meta;S.meta={size:m.size,sizefab:m.sizefab,theme:m.theme,org:m.org};SBB={}}}
  for(const row of rows||[]){if(!okDoc(row.doc))continue;
    if(!merged){sbMerge(row.doc,row.data);SBB[row.doc]=row.data;continue}
    if((sbPushed[row.doc]||0)>=t0||inflight.has(row.doc))continue; // our own newer push already holds this doc
    const cur=docData(row.doc);
    if(!S.dirty.includes(row.doc)){if(!eqv(row.data,cur)){applyRemote({id:row.doc,data:()=>row.data,exists:true});changed=true}}
    else{const m=merge3(row.doc,SBB[row.doc],cur,row.data);if(!eqv(m,cur)){applyRemote({id:row.doc,data:()=>m,exists:true});changed=true}}
    SBB[row.doc]=row.data}
  {let top=inc?hw.t:'';for(const row of rows||[])if(row.updated_at&&(!top||Date.parse(row.updated_at)>Date.parse(top)||(Date.parse(row.updated_at)===Date.parse(top)&&row.updated_at>top)))top=row.updated_at;
   if(top)ls.set('qutoof-sb-hw',JSON.stringify({uid:AUTH.uid,t:top,full:inc?hw.full:Date.now()}))}
  saveB();ls.set('qutoof-sb-owner',AUTH.uid);
  if(!merged){markAllLocal();ls.set('qutoof-sb-merged',AUTH.uid)}
  if(changed&&IDX&&remapState(IDX.alias||{}))saveLocal();
  ls.set('qutoof-sb-at',String(Date.now()));
  dbReady=true;saveLocal();setSync(SYNC_MSG);
  if(S.dirty.length)flush();
  if(changed){applySize();softRefresh()}
  sbPaint();
  })();
  try{return await sbPulling}finally{sbPulling=null}
}
async function sbStart(){
  if(!sbOn()||!AUTH){setSync(LOCAL_MSG);return}
  DB=SBDB;UID=AUTH.uid;dbReady=false;setSync('جارٍ المزامنة…');
  try{await sbPull()}catch(e){if(e.code==='revoked'){sbSignOut(true);return}DB=SBDB;setSync(navigator.onLine===false?'محفوظ على هذا الجهاز · يُزامَن عند الاتصال':LOCAL_MSG);sbPaint()}
}
function sbSignOut(expired){
  const tok=AUTH&&AUTH.at;AUTH=null;saveAuth();ls.set('qutoof-sb-merged','');SBB={};saveB();forgetHW();ls.set('qutoof-sb-at','');sbJustIn=false;
  if(tok&&!expired)fetch(SB.url+'/auth/v1/logout',{method:'POST',headers:{apikey:SB.key,Authorization:'Bearer '+tok}}).catch(()=>{});
  DB=null;UID=null;dbReady=false;setSync(LOCAL_MSG);
  if(expired)toast('انتهى دخولك إلى حسابك؛ ادخل مرة أخرى لتستمر المزامنة');
  const a=$('#acctBox');if(a)a.replaceWith(accountBox());
}
// automatic sync: push follows every change (flush); pull on open, on return to the app, when back online, and every ~90 s while visible
const sbAuto=()=>{if(!sbOn()||!AUTH)return;if(!dbReady)sbStart();else sbPull().catch(()=>{})};
addEventListener('online',()=>{if(sbOn()&&AUTH){if(!dbReady)sbStart();else sbPull().catch(()=>flush())}sbPaint()});
addEventListener('offline',()=>sbPaint());
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;
  if(Date.now()-sbPullAt>10000)sbAuto();
  const c=$('#acctCode');if(c&&!c.value)setTimeout(()=>c.focus(),150)});
setInterval(()=>{if(!document.hidden&&Date.now()-sbPullAt>90000)sbAuto();sbPaint()},30000);

function agoAr(t){const m=Math.floor((Date.now()-t)/60000);
  if(m<1)return 'الآن';if(m===1)return 'قبل دقيقة';if(m===2)return 'قبل دقيقتين';if(m<=10)return 'قبل '+AR(m)+' دقائق';if(m<60)return 'قبل '+AR(m)+' دقيقة';
  const h=Math.floor(m/60);if(h===1)return 'قبل ساعة';if(h===2)return 'قبل ساعتين';if(h<=10)return 'قبل '+AR(h)+' ساعات';if(h<24)return 'قبل '+AR(h)+' ساعة';return 'قبل أكثر من يوم'}
function sbStatusText(){
  if(!AUTH)return '';
  if(navigator.onLine===false)return S.dirty.length?'لا اتصال الآن. ما قرأته بعد آخر حفظ على هذا الجهاز، ويُحفظ في حسابك حين يعود الاتصال.':'لا اتصال الآن. كل ما سبق محفوظ في حسابك.';
  if(!dbReady)return 'جارٍ المزامنة…';
  if(docBad.size&&S.dirty.every(k=>docBad.has(k)))return 'تعذّر حفظ جزء من تقدّمك في حسابك؛ هو محفوظ على هذا الجهاز.';
  if(S.dirty.length||writing)return 'جارٍ الحفظ…';
  const at=+ls.get('qutoof-sb-at')||0;
  return '✓ كل تقدّمك محفوظ في حسابك'+(at?' · آخر مزامنة '+agoAr(at):'');
}
function holdText(){
  const rd=stats(LIN.book).rd;let sv=0,nt=0,hl=0;
  for(const k in S.books){const b=bk(k);sv+=Object.keys(b.s).filter(i=>BYID[i]).length;nt+=Object.keys(b.n).filter(i=>BYID[i]).length;for(const i in b.h)if(BYID[i])hl+=hlQuotes(i).length}
  return 'في حسابك: المقروء '+AR(rd)+' · المهم '+AR(sv)+' · الملاحظات '+AR(nt)+' · التظليل '+AR(hl);
}
function sbPaint(){const e=$('#acctStatus');if(e)e.textContent=sbStatusText();const h=$('#acctHold');if(h&&IDX)h.textContent=holdText()}
const otpPending=()=>{try{const p=JSON.parse(ls.get('qutoof-otp')||'null');return p&&p.email&&Date.now()-p.t<3600e3?p:null}catch(e){return null}};
function goAcct(){
  const go=()=>{const b=$('#acctBox');if(!b)return;const i=$('#acctCode')||(matchMedia('(pointer:coarse)').matches?null:$('#acctEmail'));if(i)i.focus({preventScroll:true})};
  if(current!=='me'){location.hash='me';setTimeout(go,350)}else go()}
function acctTopBtn(){if($('#acctLink'))return;const sl=$('#savedLink');if(!sl)return;
  sl.after(el('a',{class:'iconbtn',href:'#me',id:'acctLink'},sbOn()?'حسابي':'المزيد'))}
acctTopBtn();
function acctInvite(rd){ // calm one-liner near the top of home for readers without an account
  if(!sbOn()||AUTH)return null;
  const pend=otpPending();
  if(!pend){if(rd<1)return null;const later=+ls.get('qutoof-acct-later')||0;if(Date.now()-later<14*DAY)return null}
  const box=el('section',{class:'install acctinvite'},
    el('span',{class:'stack'},el('strong',null,pend?'أكمل الدخول إلى حسابك':'احفظ تقدّمك حتى لا يضيع'),
      el('span',{class:'muted'},pend?'أرسلنا رمزًا إلى بريدك؛ اكتبه لتُتمّ الحفظ.':'تقدّمك الآن على هذا الجهاز وحده. ادخل ببريدك ليبقى محفوظًا ويعود إليك على أي جهاز.')),
    el('button',{class:'linkbtn',type:'button',onclick:goAcct},pend?'اكتب الرمز ←':'احفظه ←'),
    pend?null:el('button',{class:'linkbtn',type:'button','aria-label':'ليس الآن',onclick:()=>{ls.set('qutoof-acct-later',String(Date.now()));box.remove()}},'ليس الآن'));
  return box;
}

const SB_ERR=c=>({over_email_send_rate_limit:'أرسلنا رموزًا كثيرة إلى هذا البريد. انتظر دقيقة ثم أعد المحاولة.',http_429:'محاولات كثيرة. انتظر دقيقة ثم أعد المحاولة.',otp_expired:'الرمز غير صحيح أو انتهت مدته. تأكّد منه، أو اطلب رمزًا جديدًا.',otp_disabled:'الدخول بالرمز غير مفعّل بعد.',email_address_invalid:'هذا البريد غير صحيح.',validation_failed:'تحقّق من البريد والرمز.',offline:'لا اتصال بالإنترنت الآن. حاول حين تتصل.'}[c]||'تعذّر ذلك الآن. حاول بعد قليل.');
const digitsOf=t=>String(t||'').replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).trim();
function accountBox(){
  if(!sbOn())return null;
  const box=el('section',{class:'movebox acct',id:'acctBox'});
  const msg=el('p',{class:'muted',role:'status'});
  if(AUTH){
    box.append(...[el('h2',null,'حسابك'),
      el('p',{class:'muted'},'دخلت ببريد ',el('bdi',null,AUTH.email),'. ما تقرؤه وتحفظه وتكتبه يُحفظ في حسابك وحده، ويظهر على أي جهاز تدخل منه بهذا البريد. لا شيء عليك فعله.'),
      el('p',{class:'acctstat',id:'acctStatus',role:'status'},sbStatusText()),
      el('p',{class:'muted',id:'acctHold'},holdText()),
      sbJustIn?el('p',{class:'muted'},'جمعنا ما كان على هذا الجهاز مع ما في حسابك، ولم يُمحَ شيء.'):null,
      el('div',{class:'row'},el('button',{class:'linkbtn',type:'button',onclick:()=>sbSignOut(false)},'اخرج من الحساب'))].filter(Boolean));
    return box;
  }
  let email='';
  const step1=()=>{
    ls.set('qutoof-otp','');
    const inp=el('input',{type:'email',id:'acctEmail',autocomplete:'email',inputmode:'email',dir:'ltr',placeholder:'name@example.com','aria-label':'بريدك الإلكتروني',value:email});
    const go=el('button',{class:'primary',type:'submit'},'أرسل الرمز');
    const f=el('form',{class:'row acctform',onsubmit:async e=>{e.preventDefault();if(go.disabled)return;email=inp.value.trim().toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){msg.textContent=SB_ERR('email_address_invalid');return}
      go.disabled=true;msg.textContent='جارٍ الإرسال…';
      try{await sbApi('/auth/v1/otp',{method:'POST',body:JSON.stringify({email,create_user:true})},false);ls.set('qutoof-otp',JSON.stringify({email,t:Date.now()}));step2()}catch(x){msg.textContent=SB_ERR(x.code);go.disabled=false}}},inp,go);
    box.replaceChildren(el('span',{class:'eyebrow'},'الخطوة ١ من ٢'),el('h2',null,'احفظ تقدّمك في حسابك'),
      el('p',{class:'muted'},'تقدّمك الآن على هذا الجهاز وحده. اكتب بريدك فنرسل إليك رمزًا من ستة أرقام، بلا كلمة مرور؛ بعدها يُحفظ ما قرأته وعلّمته وكتبته في حسابك، ويعود إليك على أي جهاز تدخل منه بالبريد نفسه.'),f,msg);
  };
  const step2=()=>{
    const pend=otpPending();if(pend)email=pend.email;
    const inp=el('input',{type:'text',id:'acctCode',class:'code',autocomplete:'one-time-code',inputmode:'numeric',maxlength:'12',dir:'ltr',placeholder:'– – – – – –','aria-label':'الرمز من ستة أرقام'});
    const go=el('button',{class:'primary',type:'submit'},'ادخل');
    const send=async()=>{again.disabled=true;msg.textContent='جارٍ الإرسال…';try{await sbApi('/auth/v1/otp',{method:'POST',body:JSON.stringify({email,create_user:true})},false);ls.set('qutoof-otp',JSON.stringify({email,t:Date.now()}));msg.textContent='أرسلنا رمزًا جديدًا. استعمل الأحدث.';wait=60;tick()}catch(x){msg.textContent=SB_ERR(x.code);again.disabled=false}};
    let wait=pend?Math.max(0,60-Math.floor((Date.now()-pend.t)/1000)):60;
    const again=el('button',{class:'linkbtn',type:'button',disabled:true,onclick:send},'أعد الإرسال');
    const tick=()=>{again.textContent=wait>0?'أعد الإرسال بعد '+AR(wait):'لم يصل؟ أعد الإرسال';again.disabled=wait>0;if(wait-->0&&box.isConnected)setTimeout(tick,1000)};
    const f=el('form',{class:'row acctform',onsubmit:async e=>{e.preventDefault();if(go.disabled)return;const token=digitsOf(inp.value).replace(/\D/g,'');if(token.length<6){msg.textContent='اكتب الأرقام الستة كما وصلتك.';return}
      go.disabled=true;inp.disabled=true;msg.textContent='جارٍ الدخول…';
      try{const j=await sbApi('/auth/v1/verify',{method:'POST',body:JSON.stringify({type:'email',email,token})},false);setAuth(j);ls.set('qutoof-sb-merged','');ls.set('qutoof-otp','');
        msg.textContent='جارٍ جمع تقدّمك…';sbJustIn=true;await sbStart();box.replaceWith(accountBox());document.querySelectorAll('.acctinvite').forEach(x=>x.remove());toast('دخلت إلى حسابك؛ تقدّمك محفوظ فيه الآن')}
      catch(x){msg.textContent=SB_ERR(x.code);go.disabled=false;inp.disabled=false;inp.select()}}},inp,go);
    inp.addEventListener('input',()=>{const d=digitsOf(inp.value).replace(/\D/g,'');if(d.length===6&&!go.disabled)(f.requestSubmit?f.requestSubmit():go.click())});
    const paste=navigator.clipboard&&navigator.clipboard.readText?el('button',{class:'linkbtn',type:'button',onclick:async()=>{
      try{const m=digitsOf(await navigator.clipboard.readText()).match(/\d{6}/);if(m){inp.value=m[0];f.requestSubmit?f.requestSubmit():go.click()}else msg.textContent='لم نجد رمزًا من ستة أرقام فيما نسخته. انسخ الرمز من الرسالة، أو اكتبه بيدك.'}
      catch(x){msg.textContent='لم نتمكّن من قراءة ما نسخته. اكتب الرمز بيدك.'}}},'الصق الرمز'):null;
    box.replaceChildren(el('span',{class:'eyebrow'},'الخطوة ٢ من ٢'),el('h2',null,'اكتب الرمز الذي وصلك'),
      el('p',{class:'muted'},'أرسلنا رسالة من «القطوف» إلى ',el('bdi',null,email),'، والرمز في عنوانها: ستة أرقام. افتح بريدك ثم ارجع إلى هنا، وستجد هذه الخطوة كما تركتها. إن لم تصل خلال دقيقة فانظر في «الرسائل غير المرغوب فيها».'),f,msg,
      el('div',{class:'row'},paste,again,el('button',{class:'linkbtn',type:'button',onclick:step1},'غيّر البريد')));
    tick();
  };
  if(otpPending())step2();else step1();return box;
}

/* ---------- v29: download every post for offline reading (web app only) ---------- */
let offBusy=false;
async function offCache(){if(!('caches' in window)||!navigator.serviceWorker)return null;if(!navigator.serviceWorker.controller)await Promise.race([navigator.serviceWorker.ready,sleep(4000)]);return navigator.serviceWorker.controller?caches.open('qutoof-content'):null}
const allBookFiles=()=>[...new Set(Object.keys(BYID).map(fOf))];
function offlineBox(){
  if(window.claude||!('serviceWorker' in navigator)||!('caches' in window))return null;
  const msg=el('p',{class:'muted'},'المنشورات التي فتحتها تبقى معك دون اتصال. حمّل الباقي لتقرأ الكتاب كله في أي مكان.');
  const btn=el('button',{class:'iconbtn',type:'button',onclick:()=>downloadAll(btn,msg)},'حمّل كل المنشورات');
  const box=el('section',{class:'movebox',id:'offlineBox'},el('h2',null,'القراءة دون اتصال'),msg,el('div',{class:'row'},btn));
  (async()=>{try{const c=await offCache();if(!c)return;const files=allBookFiles();let have=0;for(const f of files)if(await c.match(new URL('books/'+f+'.json',location.href).href,{ignoreSearch:true}))have++;
    if(have===files.length){msg.textContent='كل المنشورات محفوظة على هذا الجهاز؛ تقرؤها دون اتصال.';btn.hidden=true}
    else if(ls.get('qutoof-offall')==='1'&&navigator.onLine!==false)downloadAll(btn,msg)}catch(e){}})(); // after an update: quietly fetch what changed
  return box;
}
async function downloadAll(btn,msg){
  if(offBusy)return;offBusy=true;btn.disabled=true;
  try{
    const c=await offCache();if(!c){msg.textContent='لم يجهز التطبيق بعد للتحميل. أعد فتح الصفحة ثم حاول.';return}
    try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
    const files=allBookFiles();let done=0,fail=0;const imgs=new Set();
    const get=async url=>{const u=new URL(url,location.href).href;const m=await c.match(u,{ignoreSearch:true});if(m)return m;const res=await fetch(u);if(!res.ok)throw new Error(res.status);return res}; // the service worker stores it
    for(const f of files){
      msg.textContent='جارٍ التحميل… '+AR(done+1)+' من '+AR(files.length);
      try{const a=await (await get('books/'+f+'.json')).json();for(const x of a){POSTS[x.id]=x;for(const b of x.b)for(const l of b.p)if(l.charCodeAt(0)===0&&l.length>5)imgs.add('img/'+l.slice(5))}}catch(e){fail++}
      done++;
    }
    let i=0;for(const u of imgs){i++;if(i%5===0)msg.textContent='جارٍ تحميل الصور… '+AR(i)+' من '+AR(imgs.size);try{await get(u)}catch(e){fail++}}
    if(fail){msg.textContent='تعذّر تحميل '+AR(fail)+' ملفًا. تحقق من الاتصال ثم اضغط مرة أخرى.';btn.disabled=false}
    else{msg.textContent='كل المنشورات محفوظة على هذا الجهاز؛ تقرؤها دون اتصال.';btn.hidden=true;ls.set('qutoof-offall','1')}
  }finally{offBusy=false;if(!btn.hidden)btn.disabled=false}
}

/* ---------- v30: related posts (shared hashtags, other chapters) ---------- */
/* v39: what you already have on a post — shown on suggestions so you know before opening */
function mineOf(id){
  const hg=new Set(hlOf(id).map((x,i)=>x[5]||'i'+i)).size,t=takeOf(id),n=noteOf(id).trim();
  const marks=[isRead(id)&&'✓ قرأته',isSaved(id)&&'☆ مهم',isLater(id)&&'↻ للإعادة',hg&&(hg===1?'تظليل واحد':hg===2?'تظليلان':AR(hg)+(hg<=10?' تظليلات':' تظليلًا')),n&&'ملاحظة'].filter(Boolean);
  if(!marks.length&&!t)return null;
  return el('span',{class:'mine'},marks.length?el('span',{class:'marks'},marks.map(m=>el('span',{class:'mk'},m))):null,t?el('span',{class:'tk'},'فائدتك: '+t):null);
}
function relatedTo(id,org,gi){
  const tg=new Set((BYID[id].tags||[]).filter(t=>!TAG_STOP.has(t)));if(!tg.size)return [];
  const out=[];for(const q of IDX.posts){if(q.id===id)continue;const n=(q.tags||[]).filter(t=>tg.has(t)).length;if(!n)continue;const qw=where(q.id,org);if(!qw||qw.g===gi)continue;out.push([q.id,n,isRead(q.id)?1:0,qw.i])}
  out.sort((a,b)=>b[1]-a[1]||a[3]-b[3]);return out.slice(0,3).map(x=>x[0]);
}
async function quoteCard({ quote, source, url }) {
  const W = 1080, M = 96, CW = W - 2 * M;let H = 1350;
  const PAPER = '#F7F2E8', INK = '#2B2620', ACCENT = '#2E5B45', GOLD = '#7E6026', MUTED = '#8A8176';
  const QF = '"Noto Naskh Arabic", "Amiri", "Geeza Pro", serif';
  const SF = '"Reem Kufi", "IBM Plex Sans Arabic", "Geeza Pro", sans-serif';
  const UF = '"IBM Plex Sans Arabic", system-ui, sans-serif';
  const MAX = 64, MIN = 34, LH = 1.9;
  quote = String(quote || '').replace(/[ \t ]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
  source = String(source || '').trim();
  url = String(url || '').trim();

  // Wait for web fonts (Arabic subsets need sample text), never longer than 1.5 s.
  if (document.fonts && document.fonts.load) {
    const loads = [
      document.fonts.load('400 48px "Noto Naskh Arabic"', quote.slice(0, 200) || 'ا'),
      document.fonts.load('600 32px "Reem Kufi"', source || 'ا'),
      document.fonts.load('600 32px "IBM Plex Sans Arabic"', source || 'ا'),
      document.fonts.load('400 24px "IBM Plex Sans Arabic"', url || 'a'),
    ].map(p => p.catch(() => null));
    await Promise.race([Promise.all(loads), new Promise(r => setTimeout(r, 1500))]);
  }

  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  let ctx = canvas.getContext('2d');
  ctx.direction = 'rtl';
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // Word wrap by measuring whole words; paragraphs (\n) are kept.
  const wrap = (text, width) => {
    const lines = [];
    for (const para of text.split('\n')) {
      let line = '';
      for (const word of para.split(' ').filter(Boolean)) {
        const test = line ? line + ' ' + word : word;
        if (!line || ctx.measureText(test).width <= width) line = test;
        else { lines.push(line); line = word; }
      }
      if (line) lines.push(line);
    }
    return lines;
  };

  // Layout: [ornament][gap][quote][gap][rule][gap][source] centred in the area above the url.
  const ORN = 40, G1 = 56, G2 = 60, G3 = 44, SRC = 30;
  const top = M;let bottom = H - M - 56;
  let maxQuoteH = bottom - top - (ORN + G1 + G2 + G3 + SRC + 10);

  let size = MAX, lines;
  for (; size >= MIN; size -= 2) {
    ctx.font = `400 ${size}px ${QF}`;
    lines = wrap(quote, CW);
    if (lines.length * size * LH <= maxQuoteH) break;
  }
  if (size < MIN) {
    // too long for the 4:5 card: keep a readable size and make the card taller (up to 1080×5400), so nothing is cut
    size = 40;
    ctx.font = `400 ${size}px ${QF}`;
    lines = wrap(quote, CW);
    const need = Math.ceil(lines.length * size * LH) - maxQuoteH;
    H = Math.min(5400, H + need + 8); bottom = H - M - 56; maxQuoteH = bottom - top - (ORN + G1 + G2 + G3 + SRC + 10);
    canvas.height = H; ctx = canvas.getContext('2d'); ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.font = `400 ${size}px ${QF}`;
  }
  if (lines.length * size * LH > maxQuoteH) {
    const maxLines = Math.max(1, Math.floor(maxQuoteH / (size * LH)));
    lines = lines.slice(0, maxLines);
    const words = lines[maxLines - 1].split(' ');
    const end = w => w.join(' ').replace(/[\s،,.؛:!؟?\-–—«(﴿]+$/, '') + ' …';
    while (words.length > 1 && ctx.measureText(end(words)).width > CW) words.pop();
    lines[maxLines - 1] = end(words);
  } else if (lines.length > 1) {
    // Balance: narrowest width that keeps the same line count (avoids a lone last word).
    let lo = CW * 0.5, hi = CW;
    for (let k = 0; k < 10; k++) {
      const mid = (lo + hi) / 2;
      if (wrap(quote, mid).length <= lines.length) hi = mid; else lo = mid;
    }
    lines = wrap(quote, hi);
  }
  const lh = size * LH;
  const quoteH = lines.length * lh;
  const groupH = ORN + G1 + quoteH + G2 + G3 + SRC;
  let y = top + Math.max(0, (bottom - top - groupH) / 2);

  // Background + faint frame
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = GOLD; ctx.globalAlpha = 0.22; ctx.lineWidth = 1.5;
  ctx.strokeRect(40.5, 40.5, W - 81, H - 81);
  ctx.globalAlpha = 1;

  // Eight-point star with short hairlines
  const cx = W / 2, cy = y + ORN / 2;
  ctx.fillStyle = GOLD; ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const r = i % 2 ? 7.5 : 17, a = -Math.PI / 2 + i * Math.PI / 8;
    ctx[i ? 'lineTo' : 'moveTo'](cx + r * Math.cos(a), cy + r * Math.sin(a));
  }
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.globalAlpha = 0.5; ctx.lineWidth = 1.2; ctx.beginPath();
  ctx.moveTo(cx - 34, cy); ctx.lineTo(cx - 90, cy); ctx.moveTo(cx + 34, cy); ctx.lineTo(cx + 90, cy);
  ctx.stroke(); ctx.globalAlpha = 1;
  y += ORN + G1;

  // Quote: baseline sits ~1.25em into each line box
  ctx.fillStyle = INK; ctx.font = `400 ${size}px ${QF}`;
  lines.forEach((l, i) => ctx.fillText(l, cx, y + i * lh + size * 1.25));
  y += quoteH + G2;

  // Rule
  ctx.strokeStyle = GOLD; ctx.globalAlpha = 0.6; ctx.lineWidth = 1.5; ctx.beginPath();
  ctx.moveTo(cx - 48, y); ctx.lineTo(cx + 48, y); ctx.stroke(); ctx.globalAlpha = 1;
  y += G3;

  // Source (shrinks to fit one line)
  if (source) {
    let s = SRC;
    do { ctx.font = `600 ${s}px ${SF}`; } while (ctx.measureText(source).width > CW && --s > 18);
    ctx.fillStyle = ACCENT; ctx.fillText(source, cx, y + s);
  }

  // URL footer
  if (url) {
    ctx.direction = 'ltr'; ctx.fillStyle = MUTED; ctx.font = `400 24px ${UF}`;
    ctx.fillText(url, cx, H - M + 8);
  }

  return new Promise((res, rej) => canvas.toBlob(b => (b ? res(b) : rej(new Error('toBlob failed'))), 'image/png'));
}

let imgBusy=false,cardPre=null,cardT=null;
function cardFor(){const art=$('#article');if(!art||!barText)return null;
  const id=art.dataset.post,org=curOrg(),w=where(id,org),g=ORG[org].groups[w.g],key=id+'|'+barText;
  if(!cardPre||cardPre.key!==key){const c={key,p:quoteCard({quote:barText,source:'الشيخ أحمد سالم · '+groupLabel(org,g),url:APP_URL.replace(/^https:\/\//,'').replace(/\/$/,'')})};c.p.catch(()=>{if(cardPre===c)cardPre=null});cardPre=c}
  return cardPre.p}
function cardSoon(){clearTimeout(cardT);if(!barText||window.claude||!navigator.canShare)return;cardT=setTimeout(()=>{if(!hlBar.hidden&&barText)cardFor()},700)}
async function shareImage(){
  const art=$('#article');if(!art||!barText||imgBusy)return;imgBusy=true;
  const id=art.dataset.post,org=curOrg(),w=where(id,org),g=ORG[org].groups[w.g];
  const name='qutoof-'+id+'.png',ready=cardFor();
  hideBar();getSelection().removeAllRanges();toast('جارٍ تجهيز الصورة…');
  try{
    const blob=await ready;
    if(window.claude){const dl=claude.use&&await claude.use('downloads');if(!dl){toast('تعذّر حفظ الصورة هنا؛ جرّبه من نسخة التطبيق');return}
      try{await dl.save({filename:name,data:blob});toast('حُفظت الصورة')}catch(e){if(!(e&&e.code==='declined'))toast('تعذّر حفظ الصورة')}return}
    const file=new File([blob],name,{type:'image/png'});
    if(navigator.canShare&&navigator.canShare({files:[file]})){
      const go=async()=>{try{await navigator.share({files:[file],text:APP_URL+'#p-'+id});return true}catch(e){return e&&e.name==='AbortError'?true:e&&e.name==='NotAllowedError'?'tap':false}};
      const ua=navigator.userActivation,r=ua&&!ua.isActive?'tap':await go();
      if(r===true)return;
      if(r==='tap'){const old=$('#sharebox');if(old)old.remove();
        const box=el('div',{class:'sharebox imgready',id:'sharebox',role:'dialog','aria-label':'الصورة جاهزة'},el('span',null,'الصورة جاهزة'),
          el('button',{class:'primary',type:'button',onclick:()=>{box.remove();go()}},'شارك الصورة'),
          el('button',{class:'linkbtn','aria-label':'إغلاق',onclick:()=>box.remove()},'✕'));
        document.body.append(box);box.querySelector('.primary').focus({preventScroll:true});return}}
    const a=el('a',{href:URL.createObjectURL(blob),download:name});document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000);toast('حُفظت الصورة');
  }catch(e){toast('تعذّر تجهيز الصورة')}finally{imgBusy=false}
}
/* ---------- v34: optional daily plan — each day starts fresh; no streaks, no missed-day debt ---------- */
const PLAN_N=[3,5,10,20];
const postsWord=n=>n>=3&&n<=10?AR(n)+' منشورات':AR(n)+' منشورًا';
function finishIn(days){
  const cnt=(n,one,two,few,many)=>n===1?one:n===2?two:n<=10?AR(n)+' '+few:AR(n)+' '+many;
  if(days<=1)return 'يوم';if(days<14)return 'نحو '+cnt(days,'يوم','يومين','أيام','يومًا');
  if(days<60)return 'نحو '+cnt(Math.round(days/7),'أسبوع','أسبوعين','أسابيع','أسبوعًا');
  return 'نحو '+cnt(Math.round(days/30),'شهر','شهرين','أشهر','شهرًا')}
function planBox(all){
  const p=S.meta.plan,box=el('section',{class:'plan'});
  const choose=()=>{box.replaceChildren(el('strong',null,'خطة قراءة يومية'),el('p',{class:'muted'},'اختر قدرًا يناسبك. كل يوم يبدأ من جديد؛ لا يتراكم ما فات، ولا يُحسب عليك شيء.'),
    el('div',{class:'chips'},PLAN_N.map(n=>el('button',{class:'chip',type:'button','aria-pressed':p&&p.n===n?'true':'false',onclick:()=>{S.meta.plan={n,since:Date.now()};markDirty('meta');render()}},postsWord(n)+' في اليوم')),
      p?el('button',{class:'chip',type:'button',onclick:()=>{S.meta.plan=null;markDirty('meta');render()}},'أوقف الخطة'):null))};
  if(!p){box.classList.add('off');box.append(el('button',{class:'linkbtn',type:'button',onclick:()=>{choose();box.classList.remove('off');const c=box.querySelector('.chip');c&&c.focus()}},'خطة قراءة يومية (اختيارية)'));return box}
  const today=logCounts().today,left=all.tot-all.rd,done=today>=p.n;
  add(box,
    el('div',{class:'row',style:'justify-content:space-between;gap:8px'},el('strong',null,done?'أتممت قراءة اليوم. ما زاد فهو خير.':'اليوم: قرأت '+AR(today)+' من '+AR(p.n)),
      el('button',{class:'linkbtn',type:'button',onclick:choose},'غيّر')),
    left?el('p',{class:'muted'},'بقدر '+postsWord(p.n)+' في اليوم تُتمّ الكتاب في '+finishIn(Math.ceil(left/p.n))+'.'):null);
  return box;
}
/* ---------- v33: one of your own highlights each day ---------- */
function dailyQuote(){
  const pool=[];for(const k of Object.keys(S.books).sort()){const b=bk(k);for(const id of Object.keys(b.h).sort()){if(!BYID[id])continue;for(const q of hlQuotes(id))if(q.length>=15)pool.push([id,q])}}
  if(!pool.length)return null;
  const day=Math.floor((Date.now()-new Date().getTimezoneOffset()*60000)/864e5);
  const [id,q]=pool[(day*2654435761>>>0)%pool.length];
  return el('section',{class:'dailyq'},
    el('span',{class:'eyebrow'},'من تظليلك'),
    el('blockquote',null,q.length>420?q.slice(0,q.lastIndexOf(' ',420))+'…':q),
    el('a',{href:'#p-'+id},BYID[id].ti.length>70?BYID[id].ti.slice(0,BYID[id].ti.lastIndexOf(' ',70))+'…':BYID[id].ti));
}
/* ---------- home ---------- */
function nextUnreadAfter(org,id){const lin=LIN[org];let i=id&&WHERE[org][id]?WHERE[org][id].i:-1;for(let j=i+1;j<lin.length;j++)if(!isRead(lin[j]))return lin[j];for(let j=0;j<=i&&j<lin.length;j++)if(!isRead(lin[j]))return lin[j];return null}
let homeNext=null;
function renderHome(){
  document.title='القطوف — منشورات الشيخ أحمد سالم';
  const org=curOrg(),O=ORG[org];
  const all=stats(LIN.book);
  let savedN=0,hlN=0,notesN=0;for(const k in S.books){const b=bk(k);savedN+=Object.keys(b.s).filter(i=>BYID[i]).length;notesN+=Object.keys(b.n).filter(i=>BYID[i]).length;for(const i in b.h)if(BYID[i])hlN+=hlQuotes(i).length}
  const v=view();v.replaceChildren();
  const pct=all.tot?all.rd/all.tot*100:0;
  const fresh=!all.rd&&!S.meta.last&&!savedN&&!hlN&&!notesN;
  // title page: the name once, then one way in
  v.append(el('section',{class:'intro'},
    el('span',{class:'eyebrow'},'منشورات ',el('a',{class:'author',href:'https://www.facebook.com/ahmd.salm.382858',target:'_blank',rel:'noopener noreferrer'},'الشيخ أحمد سالم'),' وتعليقاته',SEP(),'٢٠٢٣–٢٠٢٦',SEP(),AR(all.tot)+' منشورًا'),
    el('h1',null,'القطوف'),
    el('div',{class:'orn','aria-hidden':'true'},el('i')),
    fresh?el('div',{class:'welcome'},el('p',null,'مرتّبة كتابًا من اثني عشر بابًا، يبدأ بالأصول وينتهي بالتطبيق. اقرأ على مهلك؛ منشور أو اثنان في الجلسة يكفيان.')):null));
  // resume where the reader actually is: the post they left unread, else the next unread one
  const last=S.meta.last,nxt=last&&BYID[last]&&WHERE[org][last]&&!isRead(last)?last:nextUnreadAfter(org,last);
  homeNext=nxt;
  if(nxt){const w=where(nxt,org),g=O.groups[w.g];
    v.append(el('a',{class:'continue',href:'#p-'+nxt},
      el('span',{class:'stack'},el('span',{class:'eyebrow'},(S.meta.last?((()=>{const re=readEntries()[0];return re&&Date.now()-re[1]>4*DAY})()?'مرحبًا بعودتك · تابع من حيث توقفت':'تابع القراءة'):'ابدأ القراءة')+' · '+groupLabel(org,g)),el('span',{class:'t'},BYID[nxt].ti)),
      el('span',{class:'primary go','aria-hidden':'true'},'اقرأ ←')));}
  if(fresh){
    if(sbOn()&&!AUTH)v.append(el('p',{class:'homeline'},'لك تقدّم على جهاز آخر؟ ',el('a',{href:'#me',onclick:e=>{e.preventDefault();goAcct()}},'ادخل ببريدك ليعود إليك')));
  }else{const dn=dueList().length;
    v.append(el('div',{class:'homeline'},
      S.meta.quiet||pct<2?null:el('div',{class:'meter',role:'progressbar','aria-label':'نسبة ما قرأت','aria-valuemin':0,'aria-valuemax':100,'aria-valuenow':Math.round(pct),'aria-valuetext':AR(Math.round(pct))+'٪، '+AR(all.rd)+' من '+AR(all.tot)},el('i',{style:'width:'+pct+'%'})),
      S.meta.quiet?null:el('span',{class:'num'},'قرأت '+AR(all.rd)+' من '+AR(all.tot)),
      el('a',{href:'#journey'},'رحلتك ←'),
      dn?el('a',{href:'#review'},'للمراجعة اليوم: '+AR(Math.min(dn,REVIEW_PER_DAY))):null));}
  {const re=readEntries()[0];if(re&&takeOf(re[0])&&Date.now()-re[1]>3*3600e3){
    const ans=el('p',{class:'takeaway',hidden:true},takeOf(re[0]));
    const b=el('button',{class:'linkbtn',onclick:()=>{ans.hidden=false;b.remove()}},'اكشف فائدتك');
    v.append(el('section',{class:'recall'},el('span',{class:'eyebrow'},'قبل أن تتابع'),
      el('p',null,'آخر ما قرأت: ',el('a',{href:'#p-'+re[0]},BYID[re[0]].ti),'. ماذا بقي معك منه؟'),ans,b));}}
  // one prompt at a time: finish a pending sign-in, else install (early on), else the account invitation
  {const ai=acctInvite(all.rd),ih=installHint(),pend=otpPending();
    if(ai&&(pend||!ih||all.rd>=3))v.append(ai);else if(ih){v.append(ih);const sl=strayLine();if(sl)v.append(sl)}}
  {const dq=dailyQuote();if(dq)v.append(dq)}
  if(!fresh)v.append(planBox(all));
  // table of contents
  const sel=el('select',{class:'field',id:'orgSel',onchange:e=>{setOrg(e.target.value);renderHome();const x=$('#orgSel');x&&x.focus({preventScroll:true})}},ORGS.map(o=>el('option',{value:o.key,selected:o.key===org||null},o.name)));
  v.append(el('div',{class:'toc-h'},el('h2',null,org==='book'?'الأبواب':O.name),el('label',null,'رتّب حسب',sel)));
  if(org!=='book')v.append(el('p',{class:'orghint'},O.hint));
  const list=el('ol',{class:'groups',role:'list'});
  O.groups.forEach((g,gi)=>{
    const ids=groupIds(g),st=stats(ids);
    const secs=g.sections.filter(s=>s.title).map(s=>s.title);
    const full=st.tot&&st.rd>=st.tot;
    list.append(el('li',null,el('a',{class:'grp'+(full?' full':st.rd?' begun':''),href:'#g-'+org+'-'+g.key},
      el('span',{class:'no'},O.badge?O.badge(g,gi):''),
      el('span',{class:'tt'},g.title),
      el('span',{class:'cnt'},full?'✓ أتممته':st.rd?AR(st.rd)+' / '+AR(st.tot):AR(st.tot)),
      secs.length&&org==='book'?el('span',{class:'secs'},secs.join(' · ')):null,
      st.rd&&!full?el('span',{class:'meter','aria-hidden':'true'},el('i',{style:'width:'+(st.tot?st.rd/st.tot*100:0)+'%'})):null)));
  });
  v.append(list);
  v.append(el('nav',{class:'morelinks','aria-label':'مداخل أخرى'},
    el('a',{href:'#verses'},'الآيات التي استشهد بها الشيخ'),
    fresh?null:el('a',{href:'#notesdoc'},'فوائدي في صفحة واحدة'),
    el('a',{href:'#me'},sbOn()?'حسابي، والقراءة دون اتصال، وطريقة القراءة':'القراءة دون اتصال، ونقل التقدّم، وطريقة القراءة')));
}
/* ---------- «حسابي»: account, the reader's other pages, offline, transfer, how to read ---------- */
function renderMe(){
  const acct=sbOn(),name=acct?'حسابي':'المزيد';
  document.title=name+' — القطوف';
  const v=view();v.replaceChildren();
  const dn=dueList().length;
  add(v,el('section',{class:'head'},el('div',{class:'crumbs'},el('a',{href:'#home'},'الرئيسية')),el('h1',null,name)),
    accountBox(),
    el('nav',{class:'morelinks','aria-label':'صفحاتك'},
      el('a',{href:'#journey'},'رحلتك'),
      el('a',{href:'#log'},'سجل القراءة'),
      el('a',{href:'#review'},'المراجعة',dn?el('span',{class:'muted'},'اليوم: '+AR(Math.min(dn,REVIEW_PER_DAY))):null),
      el('a',{href:'#notesdoc'},'فوائدي في صفحة واحدة'),
      el('a',{href:'#verses'},'الآيات التي استشهد بها الشيخ'),
      el('a',{href:APP_URL+'demo/'},'جولة في القطوف',el('span',{class:'muted'},'مقاطع قصيرة'))),
    el('section',{class:'movebox'},el('h2',null,'المظهر'),themeRow(true)),
    offlineBox(),moveBox(),
    el('section',{class:'movebox howto',id:'howto'},el('h2',null,'طريقة القراءة'),
      el('details',null,el('summary',null,'ما معنى ○ ✓ ☆ ↻ والفائدة والمراجعة؟'),el('dl',null,
        el('dt',null,'الترتيب'),el('dd',null,'«ترتيب الكتاب» يقرأ من الأصول إلى التطبيق. ومن الصفحة الرئيسية ترتّب الأبواب حسب الموضوع أو أقسام الجامع. تقدّمك واحد في كل الطرق.'),
        el('dt',null,'○ ✓'),el('dd',null,'علّم المنشور مقروءًا، أو اضغط «تمّ — التالي» في آخره.'),
        el('dt',null,'☆'),el('dd',null,'علّم المنشور المهم ليظهر في «المحفوظ».'),
        el('dt',null,'تظليل'),el('dd',null,'حدّد جملة داخل المنشور ثم اضغط «ظلّل المحدَّد». اضغط على التظليل لإزالته.'),
        el('dt',null,'↻'),el('dd',null,'«للإعادة» لمنشور لم تستوعبه بعد؛ تجده في «المحفوظ» وفي تصفية «للإعادة».'),
        el('dt',null,'الفائدة'),el('dd',null,'اكتب الفكرة في سطر بكلماتك، ثم اختبر تذكّرك لها في «المراجعة».'),
        el('dt',null,'المراجعة'),el('dd',null,'يعود إليك ما علّمته مهمًّا وما ظلّلته وما كتبت له فائدة بعد يوم ثم ٣ ثم ٧ ثم ٢١ ثم ٦٠ يومًا، خمسة في اليوم.'),
        el('dt',null,'ملاحظة'),el('dd',null,'اكتب ما شئت تحت أي منشور، ويظهر مع المحفوظ.'),
        el('dt',null,'الحفظ'),el('dd',{id:'syncNote'},syncNoteText())))));
}

/* ---------- group (chapter / topic / period / section) ---------- */
const listState={};
let groupUpd=null;
function renderGroup(org,gkey){
  const O=ORG[org];const gi=O.groups.findIndex(g=>g.key===gkey);if(gi<0)return renderHome();
  const g=O.groups[gi];setOrg(org);
  document.title=g.title+' — القطوف';
  const st=stats(groupIds(g));
  const lsKey=org+'-'+gkey;const fs=listState[lsKey]||(listState[lsKey]={f:'all'});
  const v=view();v.replaceChildren();
  const seg=(f,l)=>el('button',{'aria-pressed':fs.f===f?'true':'false',onclick:()=>{fs.f=f;renderGroup(org,gkey);const b=$('.seg [aria-pressed="true"]');b&&b.focus()}},l);
  const gact=()=>{const firstUnread=groupIds(g).find(id=>!isRead(id)),anyMark=fs.f!=='all'||groupIds(g).some(id=>isRead(id)||isSaved(id)||isLater(id)),rd=stats(groupIds(g)).rd;
    return el('div',{class:'gactions'},
      anyMark?el('div',{class:'seg',role:'group','aria-label':'تصفية'},seg('all','الكل'),seg('unread','غير المقروء'),seg('read','المقروء'),seg('saved','المهم'),seg('later','للإعادة')):null,
      firstUnread?el('a',{class:'primary',href:'#p-'+firstUnread},rd?'أول منشور لم تقرأه ←':'ابدأ الباب ←'):null)};
  const jumpIn=el('input',{id:'jump',type:'text',inputmode:'numeric',placeholder:'رقم','aria-label':'اذهب إلى منشور رقم'});
  const countText=x=>!x.rd?postsN(x.tot):x.rd<x.tot&&x.rd>=x.tot/2?'بقي '+postsN(x.tot-x.rd):AR(x.rd)+' من '+AR(x.tot)+' مقروء';
  v.append(el('section',{class:'head'},
    el('div',{class:'crumbs'},el('a',{href:'#home'},'الرئيسية'),org==='book'?null:' / '+O.name),
    el('div',{class:'opener'},O.num?el('span',{class:'eyebrow orn-t'},O.num(g,gi).replace(/:\s*$/,'')):null,el('h1',null,g.title),el('div',{class:'orn','aria-hidden':'true'},el('i'))),
    el('div',{class:'row'},el('div',{class:'meter','aria-hidden':'true'},el('i',{id:'gmeter',style:'width:'+(st.tot?st.rd/st.tot*100:0)+'%'})),el('span',{class:'num muted',id:'gcount'},countText(st))),
    gact(),
    st.tot>40?el('details',{class:'jumpd'},el('summary',null,'اذهب إلى رقم…'),
      el('form',{class:'jump',onsubmit:e=>{e.preventDefault();const n=+digitsOf(jumpIn.value).replace(/\D/g,'');const id=groupIds(g)[n-1];if(!id){toast('لا يوجد منشور بهذا الرقم. الأرقام من ١ إلى '+AR(st.tot)+'.');return}fs.f='all';groupAll=true;renderGroup(org,gkey);const r=view().querySelector('[data-id="'+id+'"]');if(r){r.scrollIntoView({block:'center'});r.querySelector('a').focus({preventScroll:true})}}},el('label',{for:'jump'},'رقم المنشور'),jumpIn,el('button',{class:'iconbtn',type:'submit'},'اذهب'))):null));
  // counters follow a ✓ pressed in the list
  groupUpd=()=>{const c=$('#gcount');if(!c)return;{const ga=$('.gactions');if(ga)ga.replaceWith(gact())}const x=stats(groupIds(g));c.textContent=countText(x);const m=$('#gmeter');if(m)m.style.width=(x.tot?x.rd/x.tot*100:0)+'%';
    document.querySelectorAll('.sec-h .cnt[data-sec]').forEach(n=>{const ss=stats(g.sections[+n.dataset.sec].ids);n.textContent=ss.rd?AR(ss.rd)+' / '+AR(ss.tot):AR(ss.tot)})};
  {const fw=groupIds(g).filter(id=>takeOf(id));
    if(fw.length)v.append(el('details',{class:'fawaid'},el('summary',null,'فوائدك من '+(org==='book'?'هذا الباب':'هذا القسم')+' ('+AR(fw.length)+')'),
      el('p',{class:'muted',style:'margin:0 0 8px;font-size:.82rem'},'اقرأها معًا: ما الذي يجمعها؟'),
      el('ol',null,fw.map(id=>el('li',null,el('span',{class:'takeaway'},takeOf(id)),' ',el('a',{href:'#p-'+id,class:'m'},'المنشور ←'))))))}
  let num=0,shown=0;const later=[],eager=!!scrollTarget||groupAll||refreshing||navBack;groupAll=false;const tok=++groupTok;
  const put=(o,mk)=>{if(!eager&&shown>=150)later.push([o,mk]);else o.append(mk())};
  for(const [si,sec] of g.sections.entries()){
    const ol=el('ol',{class:'list',role:'list'});
    const startNum=num,before=shown;
    sec.ids.forEach((id,j)=>{num++;const n=num;
      if(sec.ids.length>80&&j%50===0)put(ol,()=>el('li',{class:'chunk-h','aria-hidden':'true'},AR(n)+'–'+AR(Math.min(startNum+sec.ids.length,n+49))));
      if(fs.f==='unread'&&isRead(id))return;if(fs.f==='read'&&!isRead(id))return;if(fs.f==='saved'&&!isSaved(id))return;if(fs.f==='later'&&!isLater(id))return;
      put(ol,()=>row(id,n,{showNote:true,org}));shown++;});
    if(shown===before)continue;
    if(sec.title){const ss=stats(sec.ids);v.append(el('div',{class:'sec-h'},el('h2',null,sec.title),el('span',{class:'cnt','data-sec':si},ss.rd?AR(ss.rd)+' / '+AR(ss.tot):AR(ss.tot))))}
    v.append(ol);
  }
  if(!shown)v.append(el('div',{class:'empty'},fs.f==='later'?'لا منشورات علّمتها للإعادة هنا.':fs.f==='saved'?'لم تعلّم شيئًا هنا كمهم بعد.':fs.f==='unread'?'قرأت كل منشورات هذا الجزء.':fs.f==='read'?'لم تعلّم شيئًا هنا مقروءًا بعد.':'لا منشورات.'));
  if(g.also&&g.also.length&&fs.f==='all'){
    v.append(el('div',{class:'sec-h'},el('h2',null,'انظر أيضًا'),el('span',{class:'cnt'},'منشورات من أبواب أخرى تتصل بهذا الباب')));
    const ol=el('ol',{class:'list',role:'list'});
    g.also.forEach(id=>{const w=where(id,org);ol.append(row(id,w.i+1,{where:groupLabel(org,O.groups[w.g]),org}))});
    v.append(ol);
  }
  if(scrollTarget){const r=v.querySelector('[data-id="'+scrollTarget+'"]');scrollTarget=null;if(r)setTimeout(()=>r.scrollIntoView({block:'center'}),0)}
  // the rest of a long list follows in small steps, so the page answers at once
  if(later.length){const step=()=>{if(tok!==groupTok)return;const t0=performance.now();while(later.length&&performance.now()-t0<12){const [o,mk]=later.shift();if(!o.isConnected){later.length=0;return}o.append(mk())}if(later.length)setTimeout(step,16)};setTimeout(step,30)}
}
let groupAll=false,groupTok=0;
let scrollTarget=null,findWords=null,refreshing=false;

/* ---------- reader ---------- */
const nudged=new Set(), understood=new Map(), editing=new Set();
const REFLECT={
  clear:{ask:'اكتب الفكرة في سطر، بكلماتك أنت',starts:['تعلّمت أنّ ','سأعمل بـ','أهمّ ما فيه: ']},
  part:{ask:'اكتب ما فهمته ولو جزءًا، ثم اكتب ما لم يتضح في الملاحظة تحت',starts:['فهمت أنّ ','الذي اتضح لي: ']},
  again:{ask:'علّمته للإعادة. اكتب ولو كلمات تتذكّر بها ما فهمت',starts:['أذكر منه: ']}};
function reflectCard(id,p,org,g){
  const box=el('section',{class:'reflect',id:'reflect','aria-label':'وقفة بعد القراءة'});
  const draw=(focus)=>{
    box.replaceChildren();box.classList.remove('done');
    const t=takeOf(id);
    if(t&&!editing.has(id)){
      box.classList.add('done');
      const n=groupIds(g).filter(x=>takeOf(x)).length;
      box.append(el('span',{class:'eyebrow'},'✓ فائدتك من هذا المنشور'),el('p',{class:'takeaway'},t),
        el('p',{class:'meta'},'تعود إليك في «المراجعة» لتختبر تذكّرك. ',org==='book'&&n>1?el('a',{href:'#g-'+org+'-'+g.key},'فوائدك من هذا الباب: '+AR(n)):null),
        el('button',{class:'linkbtn',type:'button',onclick:()=>{editing.add(id);draw(true)}},'عدّل'));
      return;
    }
    const u=understood.get(id)||(t?'clear':null);
    box.append(el('span',{class:'eyebrow'},'وقفة قصيرة قبل أن تمضي'),el('h2',null,'كيف وجدت فهمك لهذا المنشور؟'));
    const ch=(k,label)=>el('button',{type:'button',class:'chip','aria-pressed':u===k?'true':'false',onclick:()=>{understood.set(id,k);if(k==='again'&&!isLater(id)){toggle(id,'l');const tb=$('#tools');if(tb)tb.replaceWith(postTools(id))}draw(true)}},label);
    box.append(el('div',{class:'chips'},ch('clear','واضح'),ch('part','فهمت بعضه'),ch('again','أحتاج أن أعيده')));
    if(!u){box.append(el('p',{class:'meta'},'اختر ما يصدق عليك؛ ثم سطر واحد بكلماتك يثبّت الفكرة أكثر من إعادة القراءة.'));return}
    const R=REFLECT[u];let ft;
    const fi=el('textarea',{id:'take-'+id,maxlength:'220',rows:'2',class:'take',placeholder:'بكلماتك…',
      oninput:e=>{setTake(id,e.target.value.replace(/\n/g,' '));markDirty(p.k+'-n')},onblur:()=>{clearTimeout(ft);markDirty(p.k+'-n')}});
    fi.value=t;
    const save=el('button',{type:'button',class:'primary',onclick:()=>{if(!fi.value.trim()){fi.focus();toast('اكتب ولو كلمات قليلة');return}setTake(id,fi.value.trim());markDirty(p.k+'-n');editing.delete(id);nudged.add(id);draw();toast('حُفظت فائدتك')}},'احفظ الفائدة');
    box.append(el('label',{for:'take-'+id,class:'ask'},R.ask),
      el('div',{class:'starts','aria-label':'ابدأ بـ'},R.starts.map(sx=>el('button',{type:'button',class:'chip soft',onclick:()=>{if(!fi.value.trim()){fi.value=sx}fi.focus();fi.setSelectionRange(fi.value.length,fi.value.length)}},sx.trim()+'…'))),
      fi,el('div',{class:'row'},save,t?null:el('span',{class:'meta'},'تظهر لك في المراجعة بعد يوم.')));
    if(focus)setTimeout(()=>fi.focus({preventScroll:false}),0);
  };
  draw();box.redraw=draw;return box;
}
const freshRead=new Set();let finNext=null;
/* v53: the «وقفة» nudge — at most once in a session, and never for a post whose «وقفة» box the reader has already had on screen */
let nudgedOnce=false;const reflectSeen=new Set();
const reflectIO=window.IntersectionObserver?new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting&&e.target.isConnected&&current.startsWith('p-'))reflectSeen.add(current.slice(2))}):null;
let reflectEl=null;function watchReflect(){if(!reflectIO||(reflectEl&&reflectEl.isConnected))return;const b=$('#reflect');if(b&&b!==reflectEl){reflectIO.disconnect();reflectEl=b;reflectIO.observe(b)}}
function finish(id,next,re){
  if(panelPushed){afterPanels(()=>finish(id,next,re));return}
  if(!isRead(id))freshRead.add(id);
  setRead(id,true);
  if(!takeOf(id)&&!nudgedOnce&&!nudged.has(id)&&BYID[id].n>=1500){
    const box=$('#reflect'),r=box&&box.getBoundingClientRect(),seen=!box||reflectSeen.has(id)||(r.top<innerHeight&&r.bottom>0);
    if(!seen){nudgedOnce=true;nudged.add(id);
      box.classList.add('nudge');if(!box.querySelector('.skip'))box.append(el('p',{class:'meta skip'},'أو اضغط «'+(next?'تمّ — التالي':'تمّ')+'» مرة أخرى لتتابع دون كتابة.'));
      if(re)re(); // the bar is redrawn first (it now shows «مقروء»), then the quiet jump keeps it on screen
      quietJump(()=>box.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));
      return}}
  {const org=curOrg(),g=ORG[org].groups[where(id,org).g];
    if(freshRead.has(id)&&groupIds(g).every(isRead)){freshRead.delete(id);finNext=next;location.hash='fin-'+org+'-'+g.key;return}}
  if(next){if(current.startsWith('p-')){if(navStack[navStack.length-1]===current)navStack.pop();location.replace('#p-'+next)}else location.hash='p-'+next}else{toast('أنهيت كل المنشورات في هذا الترتيب');if(!re)location.hash='home';else re()}
}
function swapTools(id){const t=$('#tools');if(!t)return;const bs=[...t.querySelectorAll('button')],i=bs.indexOf(document.activeElement);const n=postTools(id);t.replaceWith(n);rpApply();if(i>=0){const b=n.querySelectorAll('button')[i];b&&b.focus({preventScroll:true})}}
function postTools(id){
  const saved=isSaved(id),read=isRead(id),later=isLater(id);
  const re=()=>swapTools(id);
  const org=curOrg(),lin=LIN[org],w=where(id,org),next=lin[w.i+1];
  const btn=(cls,on,label,ic,fn,extra)=>el('button',Object.assign({type:'button',class:cls+(on?' on':''),onclick:fn},on!=null?{'aria-pressed':on?'true':'false'}:{},extra||{}),ic,el('span',null,label));
  return el('nav',{class:'abar',id:'tools','aria-label':'أدوات المنشور'},el('div',{class:'in'},
    btn('star',saved,'مهم',icon(saved?'starOn':'star'),()=>{toggle(id,'s');re();toast(isSaved(id)?'علّمته مهمًا':'أُزيل من المهم')}),
    btn('check',read,'مقروء',icon(read?'checkOn':'check'),()=>{toggle(id,'r');re()}),
    btn('later',later,'للإعادة',icon(later?'laterOn':'later'),()=>{toggle(id,'l');re();toast(isLater(id)?'علّمته للإعادة':'أُزيلت علامة الإعادة')}),
    btn('notes',null,'فائدة',icon('note'),()=>{const b=$('#reflect');if(!b)return;if(takeOf(id)&&!editing.has(id)){b.scrollIntoView({block:'center'});return}if(!understood.get(id))understood.set(id,'clear');b.redraw();b.scrollIntoView({block:'center'});const f=$('#take-'+id);if(f)f.focus({preventScroll:true})}),
    btn('go',null,next?'تمّ — التالي':'تمّ',icon('next'),()=>finish(id,next,re))));
}

/* v50: resize in small steps from anywhere in a post, keeping what you look at in place */
const SZ={min:.8,max:1.9,step:.05,base:1.2};
let szT;
function resizeBy(dir){
  const cur=S.meta.size||SZ.base,nx=Math.min(SZ.max,Math.max(SZ.min,+(cur+dir*SZ.step).toFixed(2)));
  if(nx===cur){szBadge(cur,true);return}
  // the block at ~35% of the screen height is the reader's anchor
  let a=null;const art=$('#article');
  if(art){const y=innerHeight*.35;for(const b of art.querySelectorAll('p,li,blockquote,figure,h2,h3,h4,.text>div')){if(b.querySelector('p,li,blockquote,figure'))continue;const r=b.getBoundingClientRect();if(r.bottom>y&&r.height){a=b;break}}}
  const t0=a?a.getBoundingClientRect().top:0;
  S.meta.size=nx;applySize();
  if(a&&a.isConnected){const t1=a.getBoundingClientRect().top;scrollBy(0,t1-t0)}
  szBadge(nx,false);clearTimeout(szT);szT=setTimeout(()=>markDirty('meta'),600);
}
function szBadge(v,edge){let b=$('#szBadge');if(!b){b=el('div',{class:'szbadge',id:'szBadge','aria-live':'polite'});document.body.append(b)}
  b.textContent=AR(Math.round(v/SZ.base*100))+'٪'+(edge?(v<=SZ.min?' · أصغر حجم':' · أكبر حجم'):'');b.classList.add('on');clearTimeout(b._t);b._t=setTimeout(()=>b.classList.remove('on'),1100)}
let fabT;function fabWake(){const f=$('#sizeFab');if(!f)return;f.classList.add('on');clearTimeout(fabT);fabT=setTimeout(()=>f.classList.remove('on'),3000)} // fades out so screenshots stay clean
view().addEventListener('click',e=>{if(!$('#sizeFab'))return;const a=$('#article');if((a&&a.contains(e.target)&&!String(getSelection()).trim())||e.target.closest('#sizeFab'))fabWake()});
addEventListener('scroll',()=>{const d=document.documentElement;d.classList.toggle('atend',current.startsWith('p-')&&scrollY+innerHeight>d.scrollHeight-560)},{passive:true});
function sizeFab(){
  if(S.meta.sizefab===false)return null;
  return el('div',{class:'sizefab',id:'sizeFab',role:'group','aria-label':'حجم الخط'},
    el('button',{type:'button','aria-label':'تكبير الخط قليلًا',onclick:()=>{resizeBy(1);fabWake()}},'أ+'),
    el('button',{type:'button','aria-label':'تصغير الخط قليلًا',onclick:()=>{resizeBy(-1);fabWake()}},'أ−'));
}
const RX_LI=/^\s*(?:[-=•*]\s|\d{1,2}\s*[-.)]|(?:أول|ثاني|ثالث|رابع|خامس|سادس|سابع)اً?[:\s-])/;
const RX_AYAH_P=/^\s*﴿[^﴾]{8,}﴾\s*(?:\[[^\]]{0,40}\]|\([^)]{0,40}\))?[\s.،]*$/;
const RX_H=/^[^.!؟?،=\-]{3,45}:$/;
const RX_DECOR=/(https?:\/\/\S+)|﴿[^﴾]*﴾|(^|\s)=(?=\s)/g;
function decorate(p,text){
  if(RX_LI.test(text))p.classList.add('li');else if(RX_H.test(text))p.classList.add('h');else if(RX_AYAH_P.test(text))p.classList.add('ayah-p');
  const walker=document.createTreeWalker(p,NodeFilter.SHOW_TEXT);const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
  for(const n of nodes){const t=n.nodeValue;RX_DECOR.lastIndex=0;if(!RX_DECOR.test(t))continue;RX_DECOR.lastIndex=0;
    const frag=document.createDocumentFragment();let pos=0,m;
    while((m=RX_DECOR.exec(t))){frag.append(t.slice(pos,m.index));const s=m[0];
      if(m[1])frag.append(el('a',{class:'url',href:s,target:'_blank',rel:'noopener',dir:'ltr'},s));
      else if(s.startsWith('﴿'))frag.append(el('span',{class:'ayah'},el('span',{class:'ab'},'﴿'),s.slice(1,-1),el('span',{class:'ab'},'﴾')));
      else{if(m[2])frag.append(m[2]);frag.append(el('span',{class:'imp'},'='))}
      pos=m.index+s.length;if(!s.length)RX_DECOR.lastIndex++}
    frag.append(t.slice(pos));n.replaceWith(frag)}
}
function paraNode(text,bi,pi,ranges){
  const p=el('p',{'data-b':bi,'data-i':pi});
  const rs=ranges.map(r=>[Math.max(0,r[2]),Math.min(text.length,r[3]),[String(r[5])]]).filter(r=>r[1]>r[0]).sort((a,b)=>a[0]-b[0]);
  const merged=[];for(const r of rs){const l=merged[merged.length-1];if(l&&r[0]<=l[1]){l[1]=Math.max(l[1],r[1]);for(const g of r[2])if(!l[2].includes(g))l[2].push(g)}else merged.push([r[0],r[1],r[2].slice()])}
  let pos=0;
  for(const [s,e,gs] of merged){p.append(text.slice(pos,s));p.append(el('mark',{class:'hlt',tabindex:'0',role:'button','aria-describedby':'hlHint','data-g':gs.join(',')},text.slice(s,e)));pos=e}
  p.append(text.slice(pos));decorate(p,text);
  return p;
}
function anchoredHL(id,post){ // re-anchor highlights whose paragraph moved after a data update
  return fillGroups(id,hlOf(id).map(x=>{const para=post.b[x[0]]&&post.b[x[0]].p[x[1]];if(para&&para.slice(x[2],x[3])===x[4])return x.slice();
    for(let bi=0;bi<post.b.length;bi++)for(let pi=0;pi<post.b[bi].p.length;pi++){const at=post.b[bi].p[pi].indexOf(x[4]);if(at>=0)return [bi,pi,at,at+x[4].length,x[4],x[5]]}return null}).filter(Boolean));
}

let readPos={};try{readPos=JSON.parse(ls.get('qutoof-pos')||'{}')}catch(e){}
let posT;
addEventListener('scroll',()=>{
  if(!current.startsWith('p-'))return;const art=$('#article');if(!art)return;
  const max=document.documentElement.scrollHeight-innerHeight;const f=max>0?Math.min(1,scrollY/max):1;
  rpF=f;rpApply();
  if(jumping){clearTimeout(jumpT);jumpT=setTimeout(jumpEnd,250)}
  watchReflect();
  {const dy=scrollY-lastY;const bar=$('#tools');
   if(bar){if(dy>12&&scrollY>160&&f<0.96&&LX.state==='idle'&&hlBar.hidden&&!jumping)bar.classList.add('away');else if(dy<-8||f>=0.96)bar.classList.remove('away')}
   {const hd=$('.bar');if(dy>12&&scrollY>160)hd.classList.add('hid');else if(dy<-8||scrollY<=160)hd.classList.remove('hid');
    document.documentElement.classList.toggle('hdr',!hd.classList.contains('hid'))}
   if(Math.abs(dy)>8)lastY=scrollY}
  trackPlace();
  const id=current.slice(2);clearTimeout(posT);posT=setTimeout(()=>{if(current!=='p-'+id||document.documentElement.scrollHeight<innerHeight*2.2)return;
    const ps=art.querySelectorAll('p');let i=0;for(;i<ps.length;i++)if(ps[i].getBoundingClientRect().bottom>8)break;
    readPos[id]={i,f,t:Date.now()};{const ks=Object.keys(readPos);if(ks.length>300)ks.sort((a,b)=>(readPos[a].t||0)-(readPos[b].t||0)).slice(0,ks.length-300).forEach(k=>delete readPos[k])}ls.set('qutoof-pos',JSON.stringify(readPos))},400);
},{passive:true});
let lastY=0;
/* v53: the reading-progress line lives on the bottom bar alone (.abar::after reads --rp); on <html> every scroll restyled the whole page */
let rpF=0;function rpApply(){const b=$('#tools');if(b&&b.style.getPropertyValue('--rp')!==String(rpF))b.style.setProperty('--rp',rpF)}
/* v53: a jump the app itself makes (to the «وقفة» box) is not the reader wandering off: no «عُد إلى حيث كنت», and the bottom bar stays */
let jumping=false,jumpT=null;
function jumpEnd(){jumping=false;if(anchorFor===current&&anchorY!=null)anchorY=scrollY}
function quietJump(fn){jumping=true;clearTimeout(jumpT);jumpT=setTimeout(jumpEnd,500);backPill.hidden=true;const b=$('#tools');if(b)b.classList.remove('away');fn()}
/* v32: back to where I was — the anchor is the last place you paused to read; a long jump away offers the way back */
const COARSE=matchMedia('(pointer:coarse)').matches;
let anchorY=null,dwellT=null,anchorFor=null,returning=0;
const backPill=el('button',{class:'backpill',type:'button',hidden:true,onclick:()=>{const y=anchorY;backPill.hidden=true;returning=Date.now();if(y!=null)scrollTo({top:y,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}},'↩ عُد إلى حيث كنت');
document.body.append(backPill);
function trackPlace(){
  if(anchorY==null||anchorFor!==current)return;
  if(LX.state!=='idle'||jumping){anchorY=scrollY;backPill.hidden=true;return}
  if(returning){if(Date.now()-returning<1500&&Math.abs(scrollY-anchorY)>.5*innerHeight)return;returning=0}
  const far=Math.abs(scrollY-anchorY),H=innerHeight;
  if(backPill.hidden){clearTimeout(dwellT);dwellT=setTimeout(()=>{if(backPill.hidden&&anchorFor===current)anchorY=scrollY},1500);if(far>(COARSE?2.5:1.5)*H){backPill.hidden=false;clearTimeout(backPill._t);backPill._t=setTimeout(()=>{backPill.hidden=true},8000)}}
  else{if(far<.5*H){backPill.hidden=true;anchorY=scrollY}clearTimeout(dwellT);dwellT=setTimeout(()=>{if(anchorFor===current){anchorY=scrollY;backPill.hidden=true}},25000)}
}
function resetPlace(){backPill.hidden=true;clearTimeout(dwellT);anchorY=null;anchorFor=null}
async function renderPost(id){
  const p=BYID[id];if(!p)return renderHome();
  const org=curOrg(),O=ORG[org],w=where(id,org),g=O.groups[w.g];
  const v=view();
  if(!POSTS[id]){v.replaceChildren(el('div',{class:'loading'},'جارٍ تحميل المنشور…'));try{await loadBook(fOf(id))}catch(e){v.replaceChildren(el('div',{class:'empty'},'تعذّر تحميل هذا المنشور. تحقق من الاتصال ثم أعد فتح الصفحة.'));return}if(current!=='p-'+id)return}
  if(!POSTS[id]){const f=fOf(id);delete bookP[f];
    try{if(navigator.serviceWorker&&navigator.serviceWorker.controller)await Promise.race([new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',r,{once:true})),sleep(2500)]);await loadBook(f,true)}catch(e){}
    if(current!=='p-'+id)return;
    if(!POSTS[id]){delete bookP[f];v.replaceChildren(el('div',{class:'empty'},'هذا المنشور جديد ولم يصل إلى هذا الجهاز بعد. أغلق التطبيق وافتحه مرة أخرى.'));return}}
  const post=POSTS[id];
  const gids=groupIds(g),gi=gids.indexOf(id);
  document.title=p.ti.slice(0,60)+' — القطوف';
  {const ph=navStack[navStack.length-2]||'',pp=ph.startsWith('p-')?ph.slice(2):'',wl=WHERE[org];
   if(S.meta.last===id||(ph==='home'&&id===homeNext)||ph.startsWith('g-')||ph.startsWith('fin-')||(pp&&wl[pp]&&Math.abs(wl[pp].i-w.i)===1))setLast(id)}
  v.replaceChildren();
  v.append(el('section',{class:'post-head'},
    el('div',{class:'crumbs'},el('a',{href:'#home'},'الرئيسية'),' / ',el('a',{href:'#g-'+org+'-'+g.key,onclick:()=>{scrollTarget=id}},groupLabel(org,g))),
    el('p',{class:'pmeta num'},'الشيخ أحمد سالم',SEP(),AR(gi+1)+' من '+AR(gids.length),SEP(),minsAr(p.n),(()=>{const left=gids.filter(x=>x!==id&&!isRead(x)).length;return left>0&&left<=5?[SEP(),'بقي '+AR(left)+(org==='book'?' في هذا الباب':' هنا')]:null})()),
    el('h1',{class:'sr',tabindex:'-1'},p.ti),
    el('div',{class:'ptools'},el('button',{type:'button',id:'fmtBtn','aria-expanded':'false','aria-label':'تنسيق النص: الحجم والمظهر والمسافات',onclick:layoutBox},'تنسيق'),listenBtn(),shareBtn(id))),
    el('div',{class:'orn','aria-hidden':'true'},el('i')));
  {const t=$('#tools');if(t)t.remove();$('#app').append(postTools(id))}
  {const f=sizeFab();if(f){v.append(f);setTimeout(fabWake,300)}}
  const art=el('article',{id:'article','data-post':id});
  const hl=anchoredHL(id,post);
  post.b.forEach((b,bi)=>{
    const txt=el('div',{class:'text'});
    b.p.forEach((line,pi)=>{
      if(line==='\x00HR'){txt.append(el('div',{class:'orn',role:'separator'},el('i')));return}
      if(line.charCodeAt(0)===0){const nm=line.slice(5),wh=IDX.imgd&&IDX.imgd[nm];txt.append(el('img',{src:'img/'+nm,alt:'صورة من المنشور',loading:'lazy',width:wh?wh[0]:null,height:wh?wh[1]:null}));return}
      txt.append(paraNode(line,bi,pi,hl.filter(x=>x[0]===bi&&x[1]===pi)));
    });
    if(b.t==='post')art.append(txt);else art.append(el('section',{class:'block '+b.t},el('div',{class:'lab',role:'heading','aria-level':'2'},LABEL[b.t]),txt));
  });
  if(takeOf(id))v.insertBefore(el('p',{class:'mytake'},el('span',{class:'lab'},'فائدتك'),takeOf(id)),art.parentNode===v?art:null);
  v.append(art);
  const tags=p.tags.filter(t=>!TAG_STOP.has(t)&&ORG.tags&&ORG.tags.groups.some(gg=>gg.title===t));
  if(tags.length)v.append(el('div',{class:'tags'},tags.map(t=>{const gg=ORG.tags.groups.find(x=>x.title===t);return el('a',{href:'#g-tags-'+gg.key},'#'+t.replace(/_/g,' '))})));
  let nt;
  const ta=el('textarea',{id:'note-'+id,placeholder:'سؤال بقي معك، أو ما تريد أن تعود إليه…',oninput:e=>{setNote(id,e.target.value);markDirty(p.k+'-n')},onblur:()=>{clearTimeout(nt);markDirty(p.k+'-n')}});
  ta.value=noteOf(id);
  v.append(el('div',{class:'orn reflect-orn','aria-hidden':'true'},el('i')),reflectCard(id,p,org,g));
  {const nb=el('div',{class:'note'},el('label',{for:'note-'+id},'ملاحظة أو سؤال (اختياري)'),ta);
   v.append(ta.value?nb:el('details',{class:'noted',ontoggle:e=>{if(e.target.open)ta.focus()}},el('summary',null,'أضف ملاحظة أو سؤالًا'),nb))}
  {const rel=relatedTo(id,org,w.g);if(rel.length){const ul=el('ul',{class:'related',role:'list'});
    for(const r of rel){const rw=where(r,org);ul.append(el('li',null,el('a',{href:'#p-'+r,class:isRead(r)?'read':null},el('span',{class:'t'},BYID[r].ti),el('span',{class:'meta'},groupLabel(org,O.groups[rw.g])),mineOf(r))))}
    v.append(el('section',{class:'relbox'},el('h2',null,'في المعنى نفسه'),ul))}}
  const lin=LIN[org],prev=lin[w.i-1],next=lin[w.i+1];
  /* v38: came here from another post (related, see-also, a link) — a plain way back to it, at the top and the end */
  {const ph=navStack[navStack.length-2]||'',pid=ph.slice(2);
   if(ph.startsWith('p-')&&BYID[pid]&&pid!==id&&pid!==prev&&pid!==next){
     const mk=()=>el('a',{class:'cameback',href:'#'+ph,onclick:e=>{e.preventDefault();history.back()}},el('span',{'aria-hidden':'true'},'↩ '),'عُد إلى: ',el('span',{class:'t'},BYID[pid].ti.slice(0,70)));
     v.querySelector('.post-head').after(mk());v.append(mk())}}
  const nextLabel=next&&where(next,org).g!==w.g?'الباب التالي ←':'التالي ←';
  // arrived by a shared link with nothing read yet: say what this is and offer the beginning
  if(navStack.length<2&&!hasProgress())v.append(el('aside',{class:'guest'},el('p',null,'هذا منشور من «القطوف»: '+AR(IDX.posts.length)+' منشورًا للشيخ أحمد سالم وتعليقاته، مرتّبة كتابًا من اثني عشر بابًا.'),el('a',{href:'#p-'+LIN.book[0]},'ابدأ من أوله ←')));
  v.append(el('nav',{class:'nav','aria-label':'التنقل بين المنشورات'},
    el('button',{class:'primary',onclick:()=>finish(id,next,()=>{swapTools(id)})},next?'تمّ — التالي':'تمّ'),
    el('a',{class:'prev',href:prev?'#p-'+prev:'#','aria-disabled':prev?'false':'true'},'→ السابق'),
    el('a',{class:'next',href:next?'#p-'+next:'#','aria-disabled':next?'false':'true'},next&&where(next,org).g!==w.g?'التالي: '+O.groups[where(next,org).g].title+' ←':nextLabel)));
  rpF=0;
  let found=false;if(findWords){const ws=findWords;findWords=null;found=showFinds(v,art,ws)}
  const rp=readPos[id],f=typeof rp==='number'?rp:rp&&rp.f;
  if(!found&&paraAt&&paraAt.id===id){const pp=art.querySelectorAll('p[data-b]')[paraAt.k-1];paraAt=null;if(pp){found=true;requestAnimationFrame(()=>{pp.scrollIntoView({block:'center'});pp.classList.add('flash');setTimeout(()=>pp.classList.remove('flash'),3000)})}}
  if(found);else if(navBack&&scrollMem['p-'+id]>0){const y=scrollMem['p-'+id];requestAnimationFrame(()=>scrollTo(0,y))}else if(f>0.03&&f<0.97&&(!isRead(id)||(rp.t&&Date.now()-rp.t<12*3600e3))){requestAnimationFrame(()=>{const p=rp&&rp.i!=null&&art.querySelectorAll('p')[rp.i];if(p)p.scrollIntoView({block:'start'});else scrollTo(0,f*(document.documentElement.scrollHeight-innerHeight));toast('تابعت من حيث توقفت')})}else scrollTo(0,0);
  if(!firstRender){const h1=v.querySelector('h1');h1&&h1.focus({preventScroll:true})}
  if(next&&!POSTS[next])loadBook(fOf(next)).catch(()=>{});
  resetPlace();const here=current;setTimeout(()=>{if(current===here){anchorFor=here;anchorY=found?null:scrollY;if(found)anchorFor=null}},1200);
}

function showFinds(v,art,ws){ // opened from search: light the matching paragraphs and step through them
  const keys=[...art.querySelectorAll('p[data-b]')].filter(p=>{const t=norm(p.textContent);return ws.some(w=>t.includes(w))}).map(p=>[p.dataset.b,p.dataset.i]);
  if(!keys.length)return false;let k=0;
  const P=j=>{const a=$('#article');return a&&a.querySelector('p[data-b="'+keys[j][0]+'"][data-i="'+keys[j][1]+'"]')||document.createElement('p')};
  const ps={get length(){return keys.length},forEach(f){keys.forEach((_,j)=>f(P(j)))}};
  ps.forEach(p=>p.classList.add('found'));
  const cnt=el('span',{class:'fc'});
  const go=i=>{P(k).classList.remove('cur');k=(i+ps.length)%ps.length;P(k).classList.add('cur');cnt.textContent='الموضع '+AR(k+1)+' من '+AR(ps.length);
    P(k).scrollIntoView({block:'center',behavior:k&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'smooth':'auto'})};
  const bar=el('div',{class:'findbar',role:'toolbar','aria-label':'مواضع البحث'},cnt,
    ps.length>1?el('button',{type:'button',onclick:()=>go(k+1)},'التالي ↓'):null,
    el('button',{type:'button','aria-label':'إخفاء مواضع البحث',onclick:()=>{ps.forEach(p=>p.classList.remove('found','cur'));bar.remove()}},'✕'));
  v.append(bar);requestAnimationFrame(()=>go(0));return true;
}

/* ---------- listen (read aloud) ---------- */
// Speech: Claude's voice where offered and Arabic is supported, else the device's own Arabic voice; none → no button.
// Qur'an quotes (﴿…﴾) are never machine-read: matched ones play in Sheikh al-Husary's recitation (audio/SSSAAA.mp3,
// clipped to the quoted words via ayat.json); unmatched ones are announced as «الآية» and left to read on screen.
const LX={mode:null,t:null,voice:null,lines:[],k:0,state:'idle',rate:1,bar:null,audio:null,inAudio:false,ayat:null,tick:null,run:0};
const RATES=[1,1.2,0.85];
const QDIA=/[ؐ-ًؚ-ٰٟۖ-ۭـ﻿]/g;
const qsk=t=>t.replace(QDIA,'').replace(/[أإآٱءؤئاىيوة]/g,'').replace(/[^ء-ي]/g,'');
function speakable(s){return s.replace(/ﷺ/g,' صلى الله عليه وسلم ').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu,'').replace(/https?:\/\/\S+/g,'').replace(/#([^\s#]+)/g,(m,x)=>x.replace(/_/g,' ')).replace(/[=*_~|<>]+/g,'، ').replace(/\s+/g,' ').trim()}
function splitLong(t){if(t.length<=1800)return [t];const out=[];let cur='';const raw=t.split(/([.!؟?،])\s+/),parts=[];for(let i=0;i<raw.length;i+=2)parts.push(raw[i]+(raw[i+1]||''));for(const part of parts){if((cur+' '+part).length>1800&&cur){out.push(cur);cur=part}else cur=cur?cur+' '+part:part}if(cur)out.push(cur);return out.flatMap(x=>x.length>1800?x.match(/[\s\S]{1,1800}/g):[x])}
function buildLines(){const art=$('#article');if(!art)return [];const pid=art.dataset.post,L=[];
  const say1=(t,key,s,e)=>{t=speakable(t);if(t.replace(/[\s،.:؛!؟\-–—()\[\]«»"]/g,'').length<2)return;for(const x of splitLong(t))L.push({text:x,key,s,e})};
  const say=(t,key,off)=>{if(!key||off==null)return say1(t,key);for(const m of t.matchAll(/[^.!؟?\n]+(?:[.!؟?]+|$)\s*/g)){const seg=m[0];const a=off+m.index+(seg.length-seg.trimStart().length);say1(seg,key,a,off+m.index+seg.trimEnd().length)}};
  for(const n of art.querySelectorAll('.block>.lab, p[data-b]')){
    if(n.matches('.lab')){say(n.textContent.replace(/[↲]/g,''),null);continue}
    const key=[n.dataset.b,n.dataset.i],txt=n.textContent;let pos=0;
    for(const m of txt.matchAll(/﴿([^﴾]*)﴾/g)){say(txt.slice(pos,m.index),key,pos);pos=m.index+m[0].length;
      const clips=LX.ayat&&LX.ayat[pid+'|'+qsk(m[1])];
      L.push(clips?{text:'الآية',key,audio:clips,s:m.index,e:pos}:{text:'الآية',key,s:m.index,e:pos})}
    say(txt.slice(pos),key,pos);}
  return L}
function lineEl(i){const l=LX.lines[i];if(!l||!l.key)return null;return document.querySelector('#article p[data-b="'+l.key[0]+'"][data-i="'+l.key[1]+'"]')}
const HL_OK=!!(window.CSS&&CSS.highlights&&window.Highlight);
function rangeIn(p,s,e){const w=document.createTreeWalker(p,NodeFilter.SHOW_TEXT);let n,pos=0,r=document.createRange(),st=false;
  while((n=w.nextNode())){const L=n.data.length;if(!st&&s<=pos+L){r.setStart(n,Math.max(0,s-pos));st=true}if(st&&e<=pos+L){r.setEnd(n,Math.max(0,e-pos));return r}pos+=L}return st?(r.setEndAfter(p.lastChild||p),r):null}
function markLine(i){LX.k=i;const p=lineEl(i);document.querySelectorAll('#article p.speaking').forEach(x=>{if(x!==p)x.classList.remove('speaking','sent')});
  if(HL_OK)CSS.highlights.delete('lx');if(!p)return;p.classList.add('speaking');
  const l=LX.lines[i];let rg=null;if(HL_OK&&l&&l.s!=null&&l.e>l.s){try{rg=rangeIn(p,l.s,l.e)}catch(e){rg=null}}
  if(rg){CSS.highlights.set('lx',new Highlight(rg));p.classList.add('sent')}else p.classList.remove('sent');
  const r=(rg&&rg.getBoundingClientRect().height?rg:p).getBoundingClientRect();if(r.top<60||r.bottom>innerHeight-150)scrollBy({top:r.top-innerHeight*.33,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}
function setLState(st){LX.state=st;if(st==='idle'){LX.run++;stopAudio();document.querySelectorAll('#article p.speaking').forEach(p=>p.classList.remove('speaking','sent'));if(HL_OK)CSS.highlights.delete('lx');if(LX.bar){LX.bar.remove();LX.bar=null}document.documentElement.classList.remove('lx');return}drawLBar()}
function drawLBar(){
  const b=el('div',{class:'lbar',role:'toolbar','aria-label':'الاستماع'},
    el('button',{type:'button','aria-label':LX.state==='paused'?'تابع الاستماع':'إيقاف مؤقت',onclick:()=>LX.state==='paused'?listenResume():listenPause()},LX.state==='paused'?'▶':'❚❚'),
    el('span',{class:'lt'},LX.state==='starting'?'يبدأ…':LX.state==='paused'?'متوقف':LX.inAudio?'تلاوة الحصري':'يُقرأ الآن'),
    el('button',{type:'button','aria-label':'سرعة القراءة',onclick:listenRate},AR(LX.rate).replace('.','٫')+'×'),
    LX.mode==='web'&&arVoices().length>1?el('button',{type:'button','aria-label':'غيّر الصوت',title:'غيّر الصوت',onclick:nextVoice},'صوت'):null,
    el('button',{type:'button','aria-label':'إنهاء الاستماع',onclick:listenStop},'■'));
  if(LX.bar)LX.bar.replaceWith(b);else $('#app').append(b);LX.bar=b;document.documentElement.classList.add('lx')} // v53: html.lx while this bar exists (the toast moves above it)
function startIndex(){for(let i=0;i<LX.lines.length;i++){const p=lineEl(i);if(p&&p.getBoundingClientRect().bottom>80)return i}return 0}
const SILENT='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
function unlockAudio(){if(!LX.audio){LX.audio=new Audio();LX.audio.preload='auto'}const a=LX.audio;if(!a.src||a.src===SILENT||a.paused){a.src=SILENT;a.play().catch(()=>{})}}
function stopAudio(){clearInterval(LX.tick);LX.inAudio=false;if(LX.audio){try{LX.audio.pause()}catch(e){}}}
function playClips(clips,done){const run=LX.run,a=LX.audio;let c=0;LX.inAudio=true;if(LX.bar)drawLBar();
  const next=()=>{clearInterval(LX.tick);if(run!==LX.run)return;if(c>=clips.length){LX.inAudio=false;done();return}
    const [ref,st,en]=clips[c++];a.onended=null;a.src='audio/'+ref+'.mp3';
    const go=()=>{a.currentTime=Math.max(0,st/1000-0.08);a.play().catch(()=>{LX.inAudio=false;done()});
      a.onended=next;if(en!=null)LX.tick=setInterval(()=>{if(a.currentTime*1000>=en+250){a.pause();next()}},50)};
    if(a.readyState>=1)go();else a.addEventListener('loadedmetadata',go,{once:true});
    a.onerror=()=>{if(run===LX.run){LX.inAudio=false;next()}}};
  next()}
async function listenStart(){
  unlockAudio();
  if(LX.mode==='claude'){LX.lines=buildLines();if(!LX.lines.length)return;const k0=startIndex(),t=LX.t;   // speak() must stay inside the click: no await before it
    const mk=(l,j)=>({text:l.text,id:String(j),language:'ar'});
    setLState('starting');
    t.speak(LX.lines.slice(k0,k0+100).map((l,j)=>mk(l,k0+j)),{rate:LX.rate,language:'ar'}).catch(e=>{if(e&&(e.code==='not_granted'||e.code==='unavailable')){LX.mode=null;initWeb();refreshListenBtns()}if(e&&e.code==='rate_limited')toast('الاستماع غير متاح الآن، جرّب بعد قليل');if(e&&e.code==='no_gesture')toast('اضغط «استمع» مرة أخرى')});
    for(let s=k0+100;s<LX.lines.length;s+=100)t.add(LX.lines.slice(s,s+100).map((l,j)=>mk(l,s+j)),{rate:LX.rate,language:'ar'}).catch(()=>{});
    if(!LX.ayat)loadAyat();return}
  if(LX.mode!=='web')return;
  setLState('starting');
  if(!LX.ayat)await loadAyat();
  LX.lines=buildLines();if(!LX.lines.length){setLState('idle');return}
  webPlay(startIndex());
}
function loadAyat(){return LX.ayatP||(LX.ayatP=fetch('ayat.json').then(r=>r.ok?r.json():{}).catch(()=>({})).then(d=>LX.ayat=d))}
function webPlay(i){const run=LX.run;
  if(i>=LX.lines.length){setLState('idle');return}
  const l=LX.lines[i];markLine(i);if(LX.state!=='speaking'){LX.state='speaking';drawLBar()}
  if(l.audio){playClips(l.audio,()=>{if(run===LX.run){drawLBar();webPlay(i+1)}});return}
  if(LX.inAudio){LX.inAudio=false;drawLBar()}
  const u=new SpeechSynthesisUtterance(l.text);u.lang=LX.voice.lang;u.voice=LX.voice;u.rate=LX.rate;
  u.onend=()=>{if(run===LX.run&&LX.state!=='idle')webPlay(i+1)};
  u.onerror=e=>{if(run!==LX.run)return;if(e.error==='interrupted'||e.error==='canceled')return;setLState('idle')};
  LX.u=u;speechSynthesis.speak(u)}  // keep a reference: Chrome drops onend for collected utterances
function listenPause(){if(LX.inAudio){LX.audio.pause();clearInterval(LX.tick);LX.state='paused';drawLBar();return}
  if(LX.mode==='claude')LX.t.pause().catch(()=>{});else{speechSynthesis.pause();setLState('paused')}}
function listenResume(){if(LX.inAudio){const l=LX.lines[LX.k];LX.state='speaking';drawLBar();LX.audio.play().catch(()=>{});
    const clip=l&&l.audio&&l.audio.find(c=>LX.audio.src.endsWith(c[0]+'.mp3'));if(clip&&clip[2]!=null){const a=LX.audio,en=clip[2];LX.tick=setInterval(()=>{if(a.currentTime*1000>=en+250){a.pause();clearInterval(LX.tick);a.onended&&a.onended()}},50)}return}
  if(LX.mode==='claude')LX.t.resume().catch(()=>{});else{speechSynthesis.resume();setLState('speaking')}}
function listenStop(){if(LX.state==='idle'&&!LX.bar)return;if(LX.mode==='claude'&&LX.t)LX.t.stop().catch(()=>{});if(window.speechSynthesis)speechSynthesis.cancel();setLState('idle')}
function listenRate(){LX.rate=RATES[(RATES.indexOf(LX.rate)+1)%RATES.length];ls.set('qutoof-rate',String(LX.rate));
  if(LX.mode==='claude'){LX.t.setRate?.(LX.rate).catch(()=>{})}else if(LX.state!=='idle'&&!LX.inAudio){LX.run++;speechSynthesis.cancel();webPlay(LX.k)}drawLBar()}
function listenBtn(){return el('button',{class:'listenbtn',type:'button',hidden:!LX.mode,'aria-label':'استمع إلى المنشور',title:'استمع',onclick:()=>LX.state==='idle'?listenStart():listenStop()},'استمع')}
function refreshListenBtns(){document.querySelectorAll('.listenbtn').forEach(b=>b.hidden=!LX.mode)}
// Best Arabic voice first: neural/natural (Edge, Android) > Google > Apple enhanced/premium > the basic compact voices.
function voiceScore(v){const n=v.name;let s=0;if(/natural|neural|online/i.test(n))s+=50;if(/google/i.test(n))s+=40;if(/premium/i.test(n))s+=35;if(/enhanced|siri/i.test(n))s+=30;
  if(/ar[-_](SA|001)/i.test(v.lang))s+=3;if(/^majed$/i.test(n)||/compact/i.test(n))s-=10;return s}
function arVoices(){return window.speechSynthesis?speechSynthesis.getVoices().filter(v=>/^ar\b|^ar[-_]/i.test(v.lang)).sort((a,b)=>voiceScore(b)-voiceScore(a)):[]}
function initWeb(){if(LX.mode==='claude'||!window.speechSynthesis)return;const vs=arVoices(),saved=ls.get('qutoof-voice');
  LX.voice=vs.find(v=>v.name===saved)||vs[0]||null;LX.mode=LX.voice?'web':null;refreshListenBtns()}
function nextVoice(){const vs=arVoices();if(vs.length<2)return;const i=vs.findIndex(v=>v===LX.voice||v.name===(LX.voice&&LX.voice.name));LX.voice=vs[(i+1)%vs.length];ls.set('qutoof-voice',LX.voice.name);
  toast('الصوت: '+LX.voice.name.replace(/\s*\(.*\)\s*/,' ').trim());if(LX.state!=='idle'&&!LX.inAudio){LX.run++;speechSynthesis.cancel();webPlay(LX.k)}}
async function initListen(){
  LX.rate=+ls.get('qutoof-rate')||1;if(!RATES.includes(LX.rate))LX.rate=1;
  if(window.speechSynthesis){initWeb();speechSynthesis.addEventListener?.('voiceschanged',initWeb)}
  try{if(window.claude&&claude.use){const t=await claude.use('tts');if(t){const langs=await (t.languages?t.languages().catch(()=>undefined):undefined);
    if(!langs||langs.some(l=>/^ar/i.test(l))){LX.t=t;LX.mode='claude';refreshListenBtns();loadAyat();
      t.onState(e=>{if(LX.mode!=='claude')return;if(e.state==='idle'){if(LX.inAudio)return;setLState('idle');if(e.reason==='not_granted'||e.reason==='unavailable'){LX.mode=null;initWeb()}}else if(!(LX.inAudio&&e.state==='paused'))setLState(e.state)});
      t.onLine(e=>{if(e.id==null)return;const i=+e.id;markLine(i);const l=LX.lines[i];
        if(l&&l.audio){t.pause().catch(()=>{});playClips(l.audio,()=>{if(LX.state!=='idle'){drawLBar();t.resume().catch(()=>{})}})}});}}}}catch(e){}
}
addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(!hlBar.hidden){hideBar();getSelection().removeAllRanges()}const sb=$('#sharebox');if(sb)sb.remove();{const sp=$('#sharepick');if(sp)sp.remove();const lb=$('#layoutbox');if(lb)lb.remove()}if(typeof backPill!=='undefined')backPill.hidden=true;if(LX.state!=='idle')listenStop()});

/* ---------- highlighting ---------- */
const WB=/[\s\u060C\u061B\u061F.,!?:;«»"()\[\]﴿﴾=]/;
function snapWords(text,s,e){ // never cut a word: a partial mark breaks Arabic letter joining and misses what was meant
  while(s>0&&!WB.test(text[s-1]))s--;while(e<text.length&&!WB.test(text[e]))e++;
  while(s<e&&/\s/.test(text[s]))s++;while(e>s&&/\s/.test(text[e-1]))e--;return [s,e]}
const offsetIn=(p,node,off)=>{const r=document.createRange();r.setStart(p,0);r.setEnd(node,off);return r.toString().length};
let selPieces=null,lastPieces=null,barAction=null,hideT=null;
const hlBtn=el('button',{class:'primary',type:'button'});
const hlCancel=el('button',{class:'iconbtn',type:'button'},'إلغاء');
const hlImg=el('button',{class:'iconbtn',type:'button','aria-label':'شارك المحدَّد صورة'},'صورة');let barText='',barCopy='',barPara=null;
const hlCopy=el('button',{class:'iconbtn',type:'button','aria-label':'انسخ النص المحدَّد'},'انسخ');
function copyText(t){ // clipboard API first; the old textarea way where it is blocked (iframes, older iOS)
  const old=()=>{const ta=el('textarea',{readonly:'',style:'position:fixed;top:0;left:0;opacity:0;font-size:16px'});ta.value=t;document.body.append(ta);ta.select();ta.setSelectionRange(0,t.length);let ok=false;try{ok=document.execCommand('copy')}catch(e){}ta.remove();return ok};
  if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(t).then(()=>true,()=>old());
  return Promise.resolve(old())}
function paraLink(p){const art=$('#article');if(!art)return APP_URL;const k=p?[...art.querySelectorAll('p[data-b]')].indexOf(p)+1:0;return APP_URL+'#p-'+art.dataset.post+(k>0?'-'+k:'')}
function doCopy(){const t0=barCopy||barText;if(!t0)return;const t=t0+'\n\n— الشيخ أحمد سالم\n'+paraLink(barPara);const fresh=barAction===doHighlight;copyText(t).then(ok=>{toast(ok?'نُسخ النص':'تعذّر النسخ. اضغط مطوّلًا على النص واختر «نسخ»');if(ok&&fresh){hideBar();getSelection().removeAllRanges()}})}
const hlBar=el('div',{class:'hlbar',hidden:true,role:'toolbar','aria-label':'التظليل'},hlBtn,hlCopy,hlImg,hlCancel);
let tb0=null;const tapOk=e=>{const t=e.changedTouches[0];return !tb0||Math.hypot(t.clientX-tb0.x,t.clientY-tb0.y)<12};
for(const b of [hlBtn,hlCancel,hlImg,hlCopy]){b.addEventListener('pointerdown',e=>e.preventDefault());b.addEventListener('touchstart',e=>{e.preventDefault();const t=e.touches[0];tb0={x:t.clientX,y:t.clientY}},{passive:false})}
hlBtn.addEventListener('touchend',e=>{e.preventDefault();if(tapOk(e))barAction&&barAction()});
hlBtn.addEventListener('click',()=>barAction&&barAction());
hlCancel.addEventListener('touchend',e=>{e.preventDefault();if(!tapOk(e))return;hideBar();getSelection().removeAllRanges()});
hlCancel.addEventListener('click',()=>{hideBar();getSelection().removeAllRanges()});
hlImg.addEventListener('touchend',e=>{e.preventDefault();if(tapOk(e))shareImage()});
hlImg.addEventListener('click',()=>shareImage());
hlCopy.addEventListener('touchend',e=>{e.preventDefault();if(tapOk(e))doCopy()});
hlCopy.addEventListener('click',()=>doCopy());
// v53: html.sel while this bar shows (the toast moves above it); barFrom = the highlight it was opened from, which gets focus back
let barFrom=null;
function showBar(label,fn,text,copy){clearTimeout(hideT);hlBtn.textContent=label;barAction=fn;barText=(text||'').replace(/\s+/g,' ').trim();barCopy=(copy||'').trim();barPara=null;hlImg.hidden=!barText;hlCopy.hidden=!barText;hlBar.hidden=false;document.documentElement.classList.add('sel');cardSoon()}
function hideBar(){document.querySelectorAll('mark.pick').forEach(x=>x.classList.remove('pick'));const had=hlBar.contains(document.activeElement),to=barFrom;barFrom=null;hlBar.hidden=true;document.documentElement.classList.remove('sel');selPieces=null;lastPieces=null;barAction=null;
  if(had&&to&&to.isConnected){try{to.focus({preventScroll:true})}catch(e){}}}
function doHighlight(){const art=$('#article');const pcs=selPieces||lastPieces;if(!art||!pcs)return;const id=art.dataset.post;addHL(id,pcs);hideBar();getSelection().removeAllRanges();redrawArticle(id);toast('تم التظليل')}
document.addEventListener('selectionchange',()=>{
  const art=$('#article');const sel=getSelection();
  if(!art||!sel||sel.isCollapsed||!sel.rangeCount){if(barAction===doHighlight){clearTimeout(hideT);hideT=setTimeout(()=>{if(getSelection().isCollapsed&&barAction===doHighlight)hideBar()},500)}return}
  const range=sel.getRangeAt(0);
  const pieces=[],gid=Date.now().toString(36);
  for(const p of art.querySelectorAll('p[data-b]')){
    if(!range.intersectsNode(p))continue;
    const s=p.contains(range.startContainer)?offsetIn(p,range.startContainer,range.startOffset):0;
    const e=p.contains(range.endContainer)?offsetIn(p,range.endContainer,range.endOffset):p.textContent.length;
    const [ws,we]=snapWords(p.textContent,s,e);const t=p.textContent.slice(ws,we);if(t.trim())pieces.push([+p.dataset.b,+p.dataset.i,ws,we,t,gid]);
  }
  if(!pieces.length)return;
  selPieces=pieces;lastPieces=pieces;
  const txt=pieces.map(x=>x[4]).join(' '),cp=pieces.map(x=>x[4]).join('\n');if(barAction!==doHighlight)showBar('ظلّل المحدَّد',doHighlight,txt,cp);else{clearTimeout(hideT);barText=txt.replace(/\s+/g,' ').trim();barCopy=cp;cardSoon()}
  barPara=art.querySelector('p[data-b="'+pieces[0][0]+'"][data-i="'+pieces[0][1]+'"]');
});
function markAction(m){
  const art=$('#article');if(!art)return;const p=m.closest('p[data-b]');const id=art.dataset.post;
  const gs=(m.dataset.g||'').split(',');
  const all=[...art.querySelectorAll('mark.hlt')].filter(x=>(x.dataset.g||'').split(',').some(g=>gs.includes(g)));
  art.querySelectorAll('mark.pick').forEach(x=>x.classList.remove('pick'));all.forEach(x=>x.classList.add('pick'));
  const kb=m===document.activeElement,pb=p&&p.dataset.b,pi=p&&p.dataset.i;
  showBar(all.length>1?'إزالة هذا التظليل كاملًا':'إزالة هذا التظليل',()=>{const had=hlBar.contains(document.activeElement);removeHL(id,gs);hideBar();redrawArticle(id);toast('أُزيل التظليل');
    // the highlight is gone, so focus goes to the paragraph it was in (still inside the article: the reading keys keep working)
    if(had){const np=$('#article p[data-b="'+pb+'"][data-i="'+pi+'"]');if(np){np.setAttribute('tabindex','-1');np.focus({preventScroll:true})}}},all.map(x=>x.textContent).join(' '),(()=>{const by=new Map();for(const x of all){const q=x.closest('p');by.set(q,(by.get(q)||[]).concat(x.textContent))}return [...by.values()].map(a=>a.join(' ')).join('\n')})());
  barFrom=m;barPara=all[0]&&all[0].closest('p[data-b]');if(kb)hlBtn.focus({preventScroll:true});
}
document.addEventListener('click',e=>{
  const m=e.target.closest&&e.target.closest('mark.hlt');
  if(m){if(getSelection().isCollapsed)markAction(m);return}
  if(barAction&&barAction!==doHighlight&&!hlBar.contains(e.target))hideBar();
});
document.addEventListener('keydown',e=>{const m=e.target.closest&&e.target.closest('mark.hlt');if(m&&(e.key==='Enter'||e.key===' ')){e.preventDefault();markAction(m)}});
function redrawArticle(id){
  const art=$('#article');if(!art||!POSTS[id])return;const post=POSTS[id];const hl=anchoredHL(id,post);
  for(const p of art.querySelectorAll('p[data-b]')){const bi=+p.dataset.b,pi=+p.dataset.i;const n=paraNode(post.b[bi].p[pi],bi,pi,hl.filter(x=>x[0]===bi&&x[1]===pi));for(const c of ['found','cur','speaking'])if(p.classList.contains(c))n.classList.add(c);p.replaceWith(n)}
}

/* ---------- saved ---------- */
function renderSaved(){
  document.title='المحفوظ — القطوف';
  const v=view();v.replaceChildren();
  const sf=savedFilter;
  const any=id=>isSaved(id)||noteOf(id)||hlOf(id).length||takeOf(id)||isLater(id);
  const marked=LIN.book.filter(id=>sf==='later'?isLater(id):sf==='saved'?isSaved(id):sf==='notes'?(noteOf(id)||takeOf(id)||hlOf(id).length):any(id));
  const fb=(f,l)=>el('button',{'aria-pressed':sf===f?'true':'false',onclick:()=>{savedFilter=f;renderSaved();const b=$('.seg [aria-pressed="true"]');b&&b.focus()}},l);
  v.append(el('section',{class:'head'},el('div',{class:'crumbs'},el('a',{href:'#home'},'الرئيسية')),el('h1',null,'المحفوظ'),
    el('div',{class:'seg',role:'group','aria-label':'تصفية'},fb('all','الكل'),fb('saved','المهم'),fb('later','للإعادة'),fb('notes','فوائد وتظليلات')),
    marked.length?el('div',{class:'savedacts'},el('a',{class:'linkbtn',href:'#review'},'المراجعة'),el('a',{class:'linkbtn',href:'#notesdoc'},'فوائدي في صفحة واحدة'),el('button',{class:'linkbtn',onclick:copyAll},'انسخها نصًّا')):null));
  if(!marked.length)v.append(el('div',{class:'empty'},sf==='all'?'لا شيء هنا بعد. اضغط ☆ على أي منشور، أو «للإعادة»، أو ظلّل جملة، أو اكتب فائدة أو ملاحظة تحته.':'لا شيء في هذه التصفية.'));
  let lastG=-1;let box=null;
  for(const id of marked){
    const w=where(id,'book');
    if(w.g!==lastG){lastG=w.g;v.append(el('div',{class:'sec-h'},el('h2',null,groupLabel('book',ORG.book.groups[w.g]))));box=el('div',{class:'saved-list'});v.append(box)}
    const p=BYID[id];const hl=hlOf(id).slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]);const note=noteOf(id);
    box.append(el('article',{class:'saved-post'},
      el('div',{class:'row',style:'justify-content:space-between;flex-wrap:nowrap'},el('a',{class:'t',href:'#p-'+id,onclick:()=>setOrg('book')},p.ti),el('span',{class:'acts'},toggleBtn(id,'r'),toggleBtn(id,'s'))),
      takeOf(id)?el('p',{class:'takeaway'},el('b',null,'الفائدة '),takeOf(id)):null,
      isLater(id)?el('span',{class:'m'},'↻ علّمته للإعادة'):null,
      hl.length?el('div',{class:'quotes'},hlQuotes(id).map(x=>el('blockquote',null,el('span',{class:'hl'},x)))):null,
      note?el('span',{class:'note-snip'},'ملاحظتك: '+note):null));
  }
}
let savedFilter='all';
function savedText(){
  const out=[];let lastG=-1;
  for(const id of LIN.book){const hl=hlOf(id),note=noteOf(id),tk=takeOf(id);if(!isSaved(id)&&!note&&!hl.length&&!tk)continue;
    const w=where(id,'book');if(w.g!==lastG){lastG=w.g;out.push('','== '+groupLabel('book',ORG.book.groups[w.g])+' ==')}
    out.push('','• '+BYID[id].ti+(isSaved(id)?' ☆':''));
    if(tk)out.push('  الفائدة: '+tk);
    for(const q of hlQuotes(id))out.push('  «'+q+'»');
    if(note)out.push('  ملاحظتي: '+note);}
  return out.join('\n').trim();
}

/* ---------- v43: your notes as a clean document (print / PDF / file) ---------- */
function notesData(){const out=[];
  for(const g of ORG.book.groups){const posts=[];
    for(const id of groupIds(g)){const t=takeOf(id).trim(),hs=hlQuotes(id),n=noteOf(id).trim();if(t||hs.length||n)posts.push({id,ti:BYID[id].ti,t,hs,n})}
    if(posts.length)out.push({g,posts})}
  return out}
function notesDocNodes(){
  const d=notesData(),date=new Date().toLocaleDateString('ar-EG',{day:'numeric',month:'long',year:'numeric'});
  const kids=[el('h1',null,'فوائدي من القطوف'),el('p',{class:'nd-sub'},'من منشورات الشيخ أحمد سالم · '+date)];
  if(!d.length)kids.push(el('p',null,'لم تكتب فوائد أو ملاحظات ولم تظلّل شيئًا بعد.'));
  for(const {g,posts} of d){kids.push(el('h2',null,groupLabel('book',g)));
    for(const p of posts)kids.push(el('section',{class:'nd-post'},el('h3',null,p.ti),
      p.t?el('p',{class:'nd-take'},el('b',null,'الفائدة: '),p.t):null,
      ...p.hs.map(h=>el('blockquote',null,'«'+h+'»')),
      p.n?el('p',{class:'nd-note'},el('b',null,'ملاحظة: '),p.n):null))}
  return kids}
function renderNotesDoc(){
  document.title='فوائدي — القطوف';const v=view();v.replaceChildren();
  const canPrint=!window.claude&&typeof window.print==='function';
  v.append(el('div',{class:'crumbs noprint'},el('a',{href:'#home'},'الرئيسية'),' / ',el('a',{href:'#saved'},'المحفوظ')),
    el('div',{class:'row noprint',style:'gap:8px;flex-wrap:wrap;margin:10px 0 18px'},
      canPrint?el('button',{class:'listenbtn',type:'button',onclick:()=>window.print()},'اطبع أو احفظه PDF'):null,
      el('button',{class:'listenbtn',type:'button',onclick:saveNotesDoc},'احفظه ملفًا'),
      el('button',{class:'listenbtn',type:'button',onclick:copyAll},'انسخه نصًّا')),
    el('article',{class:'notesdoc'},...notesDocNodes()));
}
function saveNotesDoc(){
  const art=el('article',null,...notesDocNodes());
  const css='body{font-family:"Noto Naskh Arabic","Amiri","Geeza Pro",serif;max-width:40em;margin:2em auto;padding:0 1em;line-height:1.9;color:#2B2620;background:#FBF8F1}h1{margin-bottom:0}.nd-sub{color:#8A8176;margin-top:.2em}h2{margin-top:2em;border-bottom:1px solid #ddd3c2;padding-bottom:.2em;color:#2E5B45}h3{font-size:1.05em;margin:1.4em 0 .3em}blockquote{margin:.4em 0;padding:.2em .9em;border-inline-start:3px solid #b8964f;background:#f3ecdf}.nd-note{color:#4a4339}@media print{body{background:#fff;margin:0}h3,blockquote{break-inside:avoid}}';
  const html='<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>فوائدي من القطوف</title><style>'+css+'</style></head><body>'+art.innerHTML+'</body></html>';
  const d=new Date(),name='qutoof-notes-'+d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')+'.html';
  return saveFile(name,html,'text/html','فوائدي من القطوف');
}
function copyAll(){const t=savedText();
  const fallback=()=>{let ta=$('#copyout');if(!ta){ta=el('textarea',{id:'copyout',class:'copyout','aria-label':'النص المنسوخ',readonly:true});view().querySelector('.head').append(ta)}ta.value=t;ta.focus();ta.select();toast('حدّد النص وانسخه')};
  try{navigator.clipboard.writeText(t).then(()=>toast('نُسخ النص'),fallback)}catch(e){fallback()}}

/* ---------- review ---------- */
const REVIEW_PER_DAY=5;
let reviewQueue=null; const revealed=new Set(), typed=new Map();
function cloze(t){const w=t.trim().split(/\s+/);if(w.length<4)return null;const k=Math.min(6,Math.max(2,Math.ceil(w.length*.3)));return w.slice(0,k).join(' ')+' ……'}
function renderReview(){
  document.title='المراجعة — القطوف';
  if(!reviewQueue)reviewQueue=dueList().slice(0,REVIEW_PER_DAY);
  const v=view();v.replaceChildren();
  const total=dueList().length;
  v.append(el('section',{class:'head'},el('div',{class:'crumbs'},el('a',{href:'#home'},'الرئيسية'),' / ',el('a',{href:'#saved'},'المحفوظ')),el('h1',null,'المراجعة'),
    el('p',{class:'muted',style:'margin:0'},'تذكّر الفكرة أولًا، ثم اكشفها.'),
    el('details',{class:'rvwhy'},el('summary',null,'ما الذي يعود إليّ هنا؟'),el('p',null,'المنشورات التي علّمتها مهمة أو ظلّلت فيها أو كتبت فائدتها، تعود بعد يوم ثم ٣ ثم ٧ ثم ٢١ ثم ٦٠ يومًا. ما تذكّرته يتباعد، وما نسيته يعود غدًا.'))));
  if(!reviewQueue.done)reviewQueue.done=0;
  const live=reviewQueue.filter(id=>isReviewable(id));
  if(!live.length){
    let nextT=0,nextN=0;if(!total){const now=Date.now();for(const id in S.rv){if(!BYID[id]||!isReviewable(id))continue;const t=S.rv[id][0];if(t<=now)continue;const d=dayKey(t);if(!nextT||t<nextT){if(nextT&&dayKey(nextT)===d)nextN++;else nextN=1;nextT=t}else if(dayKey(t)===dayKey(nextT))nextN++}}
    const inDays=t=>{const a=new Date();a.setHours(0,0,0,0);const n=Math.round((new Date(t).setHours(0,0,0,0)-a)/864e5);return n<=0?'اليوم':n===1?'غدًا':n===2?'بعد يومين':n<=10?'بعد '+AR(n)+' أيام':'بعد '+AR(n)+' يومًا'};
    v.append(el('div',{class:'empty'},total?'أنهيت مراجعة اليوم. ':nextT?'لا شيء للمراجعة الآن. أقرب مراجعة '+inDays(nextT)+': '+postsN(nextN)+'.':'لا شيء للمراجعة الآن. ',total?el('button',{class:'iconbtn',onclick:()=>{reviewQueue=dueList().slice(0,REVIEW_PER_DAY);renderReview()}},'راجع '+AR(Math.min(total,REVIEW_PER_DAY))+' أخرى'):nextT?'':'علّم المنشورات المهمة بـ☆ أو اكتب فائدتها، وستعود إليك هنا.'));
    return;
  }
  const box=el('div',{class:'saved-list'});
  const pos=reviewQueue.done+1,all=reviewQueue.done+live.length;
  box.append(el('div',{class:'rvcount'},el('span',null,'البطاقة '+AR(pos)+' من '+AR(all)),el('span',{class:'dots','aria-hidden':'true'},Array.from({length:all},(_,i)=>el('i',{class:i<pos-1?'d':i===pos-1?'c':''})))));
  for(const id of live.slice(0,1)){
    const p=BYID[id],w=where(id,'book'),open=revealed.has(id);
    const hl=hlOf(id).slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]);
    const card=el('article',{class:'saved-post review','data-rv':id},
      el('span',{class:'m'},groupLabel('book',ORG.book.groups[w.g])),
      el('span',{class:'t'},p.ti),
      open?null:(()=>{const cz=!takeOf(id)&&hl.length?cloze(hlQuotes(id)[0]):null;return el('p',{class:'muted',style:'margin:0'},cz?['أكمل ما ظلّلته: ',el('q',{class:'cz'},cz)]:'ما الفكرة التي تذكرها من هذا المنشور؟')})(),
      open?null:el('input',{class:'take',type:'text',maxlength:'220','aria-label':'اكتب ما تذكره (اختياري)',placeholder:'اكتب ما تذكره (اختياري)',value:typed.get(id)||'',oninput:e=>typed.set(id,e.target.value)}),
      open&&typed.get(id)?el('p',{class:'mine'},'ما كتبتَ: '+typed.get(id)):null,
      open?[takeOf(id)?el('p',{class:'takeaway'},(typed.get(id)?'قارن بما حفظت: ':'الفائدة: ')+takeOf(id)):null,
        hl.length?el('div',{class:'quotes'},hlQuotes(id).map(x=>el('blockquote',{class:'q'},x))):null,
        noteOf(id)?el('span',{class:'note-snip'},'ملاحظتك: '+noteOf(id)):null,
        !takeOf(id)&&!hl.length&&!noteOf(id)?(()=>{const po=POSTS[id];if(!po){loadBook(fOf(id)).then(()=>{if(current==='review')renderReview()}).catch(()=>{});return el('p',{class:'muted'},'…')}
          let t='';for(const b of po.b){for(const l of b.p){if(l.charCodeAt(0)===0)continue;t+=(t?' ':'')+l;if(t.length>260)break}if(t.length>260)break}
          return el('p',{class:'opening'},t.length>280?t.slice(0,280).replace(/\s+\S*$/,'')+'…':t)})():null,
        el('a',{href:'#p-'+id,onclick:()=>setOrg('book'),class:'m',style:'color:var(--accent)'},'افتح المنشور ←')]:null,
      el('div',{class:'row'},open?[
        el('button',{class:'primary',onclick:()=>{grade(id,true);reviewQueue=Object.assign(reviewQueue.filter(x=>x!==id),{done:reviewQueue.done+1});revealed.delete(id);renderReview();toast((n=>'يعود إليك '+(n===1?'غدًا':n===2?'بعد يومين':n<=10?'بعد '+AR(n)+' أيام':'بعد '+AR(n)+' يومًا'))(STEPS[S.rv[id][1]]))}},'تذكّرتها'),
        el('button',{class:'iconbtn',onclick:()=>{grade(id,false);reviewQueue=Object.assign(reviewQueue.filter(x=>x!==id),{done:reviewQueue.done+1});revealed.delete(id);renderReview();toast('يعود غدًا')}},'أعِدها غدًا')]
        :el('button',{class:'primary',onclick:()=>{revealed.add(id);renderReview();const c=view().querySelector('[data-rv="'+id+'"] button');c&&c.focus()}},'اكشف')));
    box.append(card);
  }
  v.append(box);
}

/* ---------- reading log ---------- */
const dayKey=ts=>{const d=new Date(ts);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
function readEntries(){const out=[];for(const k in S.books){const r=bk(k).r;for(const id in r)if(BYID[id]&&r[id]>1e12)out.push([id,r[id]])}return out.sort((a,b)=>b[1]-a[1])}
function logCounts(){const now=Date.now(),t=dayKey(now);let today=0,week=0;for(const [,ts] of readEntries()){if(dayKey(ts)===t)today++;if(now-ts<7*DAY)week++}return{today,week}}

/* ---------- v42: «رحلتك» — your reading, on a page you open; nothing here resets or counts against you ---------- */
const cnt=(n,one,two,few,many)=>n===1?one:n===2?two:n>=3&&n<=10?AR(n)+' '+few:AR(n)+' '+many;
const postsN=n=>cnt(n,'منشور واحد','منشوران','منشورات','منشورًا');
function timeWords(sec){const m=Math.round(sec/60);
  if(m<1)return 'أقل من دقيقة';
  if(m<90){const r=m<10?m:Math.round(m/5)*5;return 'نحو '+cnt(r,'دقيقة','دقيقتين','دقائق','دقيقة')}
  const h=Math.round(m/60);return 'نحو '+cnt(h,'ساعة','ساعتين','ساعات','ساعة')}
function tmSince(ts){let t=0;for(const k in S.tm){const [y,mo,d]=k.split('-').map(Number);if(new Date(y,mo-1,d).getTime()>=ts-DAY+1)t+=S.tm[k]}return t}
function weekStart(){const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-((d.getDay()+1)%7));return d.getTime()} // week starts Saturday
function monthStart(){const d=new Date();return new Date(d.getFullYear(),d.getMonth(),1).getTime()}
function fracWords(f){if(f<=0)return '';if(f>=1)return 'أتممت الكتاب كله';if(f<0.04)return 'في أوله';const parts=[[.1,'نحو عُشره'],[.2,'نحو خُمسه'],[.25,'نحو ربعه'],[1/3,'نحو ثلثه'],[.5,'نحو نصفه'],[2/3,'نحو ثلثيه'],[.75,'نحو ثلاثة أرباعه'],[.9,'أكثر من تسعة أعشاره']];let best=parts[0];for(const p of parts)if(Math.abs(p[0]-f)<Math.abs(best[0]-f))best=p;return best[1]}
function journeyLine(){const ws=weekStart(),es=readEntries().filter(e=>e[1]>=ws).length,t=tmSince(ws);
  return 'هذا الأسبوع: '+(es?postsN(es):'لا منشورات بعد')+(t>=60?' · '+timeWords(t):'')}
function renderJourney(){
  document.title='رحلتك — القطوف';const v=view();v.replaceChildren();
  const all=stats(LIN.book),f=all.tot?all.rd/all.tot:0,es=readEntries();
  v.append(el('section',{class:'head'},el('div',{class:'crumbs'},el('a',{href:'#home'},'الرئيسية')),el('h1',null,'رحلتك'),
    el('p',{class:'muted',style:'margin:0'},'ما قرأته وما بقي معك. لا شيء هنا يُحسب عليك، ولا يبدأ من الصفر.')));
  // the book
  const sec=(title,...kids)=>el('section',{class:'jr'},el('h2',null,title),...kids);
  v.append(sec('في الكتاب',
    el('div',{class:'row'},el('div',{class:'meter',role:'progressbar','aria-label':'ما قرأته من الكتاب','aria-valuemin':0,'aria-valuemax':all.tot,'aria-valuenow':all.rd,'aria-valuetext':AR(all.rd)+' من '+AR(all.tot)},el('i',{style:'width:'+f*100+'%'}))),
    el('p',{class:'big'},all.rd?AR(all.rd)+' من '+AR(all.tot)+' منشورًا'+(fracWords(f)?' — '+fracWords(f):''):'لم تعلّم منشورًا مقروءًا بعد.'),
    el('ol',{class:'chaps',role:'list'},ORG.book.groups.map((g,gi)=>{const st=stats(groupIds(g));
      const txt=!st.rd?'لم تبدأه':st.rd===st.tot?'✓ أتممته':st.rd<st.tot/2?'مقروء '+AR(st.rd)+' من '+AR(st.tot):'بقي '+postsN(st.tot-st.rd);
      return el('li',null,el('a',{href:'#g-book-'+g.key},el('span',{class:'n'},AR(gi+1)),el('span',{class:'t'},g.title),el('span',{class:'s'+(st.rd===st.tot?' done':'')},txt),
        el('span',{class:'meter','aria-hidden':'true'},el('i',{style:'width:'+(st.tot?st.rd/st.tot*100:0)+'%'}))))}))));
  // this week / month
  const ws=weekStart(),ms=monthStart(),wk=es.filter(e=>e[1]>=ws),mo=es.filter(e=>e[1]>=ms);
  const days=new Set(wk.map(e=>dayKeyOf(new Date(e[1]))));for(const k in S.tm){const [y,m,d]=k.split('-').map(Number);if(new Date(y,m-1,d).getTime()>=ws&&S.tm[k]>=120)days.add(k)}
  const tw=tmSince(ws),tmo=tmSince(ms);
  const fact=(label,val)=>el('div',{class:'fact'},el('span',{class:'l'},label),el('span',{class:'v'},val));
  // last 8 weeks, posts per week (quiet bars)
  const W8=[];for(let i=7;i>=0;i--){const a=ws-i*7*DAY,b=a+7*DAY;W8.push(es.filter(e=>e[1]>=a&&e[1]<b).length)}
  const mx=Math.max(1,...W8);
  v.append(sec('في الأيام الأخيرة',
    el('div',{class:'facts'},
      fact('هذا الأسبوع',wk.length?postsN(wk.length):'لا منشورات بعد'),
      fact('أيام القراءة هذا الأسبوع',days.size?AR(days.size)+' من ٧':'—'),
      fact('وقت القراءة هذا الأسبوع',tw>=30?timeWords(tw):'—'),
      fact('هذا الشهر',(mo.length?postsN(mo.length):'لا منشورات بعد')+(tmo>=60?' · '+timeWords(tmo):''))),
    es.length?el('figure',{class:'weeks'},
      el('div',{class:'bars',role:'img','aria-label':'المنشورات المقروءة في آخر ثمانية أسابيع: '+W8.map(AR).join('، ')},W8.map((n,i)=>el('span',{class:'bar'+(i===7?' now':''),title:AR(n)},el('i',{style:'height:'+(n/mx*100)+'%'})))),
      el('figcaption',{class:'muted'},'آخر ثمانية أسابيع، والأخير هذا الأسبوع')):null,
    el('p',{class:'muted'},el('a',{href:'#log'},'سجل القراءة يومًا بيوم ←'))));
  // what stayed with you
  let savedN=0,hlN=0,notesN=0,takeN=0;for(const k in S.books){const b=bk(k);savedN+=Object.keys(b.s).filter(i=>BYID[i]).length;notesN+=Object.keys(b.n).filter(i=>BYID[i]&&b.n[i].trim()).length;takeN+=Object.keys(b.f).filter(i=>BYID[i]&&b.f[i].trim()).length;for(const i in b.h)if(BYID[i])hlN+=hlQuotes(i).length}
  const kept=[[takeN,cnt(takeN,'فائدة واحدة','فائدتان','فوائد','فائدة')],[hlN,cnt(hlN,'تظليل واحد','تظليلان','تظليلات','تظليلًا')],[notesN,cnt(notesN,'ملاحظة واحدة','ملاحظتان','ملاحظات','ملاحظة')],[savedN,cnt(savedN,'منشور مهم','منشوران مهمّان','منشورات مهمة','منشورًا مهمًّا')]].filter(x=>x[0]);
  v.append(sec('ما بقي معك',
    kept.length?el('p',{class:'big'},kept.map(x=>x[1]).join(' · ')):el('p',{class:'muted'},'ما تكتبه من فوائد وما تظلّله يجتمع هنا.'),
    kept.length?el('p',{class:'muted'},'العبرة بما فهمته وعملت به، لا بعدد ما قرأت. ',el('a',{href:'#notesdoc'},'اجمعها في صفحة واحدة ←')):null));
  // since the start
  const first=es.length?es[es.length-1][1]:null,tall=tmSince(0),tk=Object.keys(S.tm).sort()[0];
  v.append(sec('منذ بدأت',
    el('div',{class:'facts'},
      fact('المنشورات المقروءة',all.rd?postsN(all.rd):'—'),
      fact('وقت القراءة',tall>=30?timeWords(tall):'—'),
      first?fact('أول قراءة',new Date(first).toLocaleDateString('ar-EG',{day:'numeric',month:'long',year:'numeric'})):null),
    tk&&first&&dayKeyOf(new Date(first))<tk?el('p',{class:'muted'},'يُحسب وقت القراءة منذ '+(()=>{const [y,m,d]=tk.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString('ar-EG',{day:'numeric',month:'long'})})()+'، ولا يُحسب إلا والمنشور أمامك.'):el('p',{class:'muted'},'يُحسب وقت القراءة والمنشور أمامك فقط، ويتوقف حين تنصرف عنه.')));
  v.append(el('blockquote',{class:'jq'},el('p',null,'«أحبُّ الأعمالِ إلى اللهِ أدومُها وإن قلَّ»'),el('cite',null,'متفق عليه')));
  // home numbers switch
  const on=!S.meta.quiet;
  v.append(el('label',{class:'jswitch'},el('input',{type:'checkbox',checked:on||null,onchange:e=>{S.meta.quiet=!e.target.checked;markDirty('meta')}}),' أظهر الأرقام في الصفحة الرئيسية'));
}

/* ---------- v43: the verses the Shaykh quotes, and the posts that quote each ---------- */
let VIDX=null;
async function renderVerses(){
  document.title='الآيات — القطوف';const v=view();
  if(!VIDX){v.replaceChildren(el('div',{class:'loading'},'جارٍ التحميل…'));try{VIDX=await (await fetch('vindex.json')).json()}catch(e){v.replaceChildren(el('div',{class:'empty'},'تعذّر التحميل. تحقق من الاتصال ثم أعد المحاولة.'));return}if(current!=='verses')return}
  v.replaceChildren();
  const refs=Object.keys(VIDX.v).filter(r=>VIDX.v[r].some(id=>BYID[id]));
  const bySura={};for(const r of refs)(bySura[+r.slice(0,3)]||(bySura[+r.slice(0,3)]=[])).push(r);
  const suras=Object.keys(bySura).map(Number).sort((a,b)=>a-b);
  const nPosts=new Set(refs.flatMap(r=>VIDX.v[r])).size;
  v.append(el('section',{class:'head'},el('div',{class:'crumbs'},el('a',{href:'#home'},'الرئيسية')),el('h1',null,'الآيات في القطوف'),
    el('p',{class:'muted',style:'margin:0'},'الآيات التي استشهد بها الشيخ في منشوراته وتعليقاته: '+AR(refs.length)+' آية في '+postsN(nPosts)+'، مرتّبة بترتيب المصحف.'),
    el('nav',{class:'suras','aria-label':'السور'},suras.map(n=>el('a',{class:'chip',href:'#verses',onclick:e=>{e.preventDefault();const t=document.getElementById('su-'+n);t&&t.scrollIntoView({block:'start'})}},VIDX.names[n].replace(/^سورة /,''))))));
  for(const n of suras){
    const sec=el('section',{class:'sura',id:'su-'+n},el('h2',null,VIDX.names[n]));
    for(const r of bySura[n]){const ids=VIDX.v[r].filter(id=>BYID[id]).sort((a,b)=>where(a,'book').i-where(b,'book').i);
      const ul=el('ul',{class:'related',role:'list'},ids.map(id=>{const w=where(id,'book');return el('li',null,el('a',{href:'#p-'+id,class:isRead(id)?'read':null},el('span',{class:'t'},BYID[id].ti),el('span',{class:'meta'},groupLabel('book',ORG.book.groups[w.g])),mineOf(id)))}));
      sec.append(el('div',{class:'verse'},el('p',{class:'vt'},'﴿'+VIDX.t[r]+'﴾ ',el('span',{class:'vn'},'['+AR(+r.slice(3))+']')),
        el('p',{class:'vmeta muted'},ids.length===1?'في منشور واحد':ids.length===2?'في منشورين':'في '+postsN(ids.length)),ul))}
    v.append(sec)}
}
function renderLog(){
  document.title='سجل القراءة — القطوف';
  const v=view();v.replaceChildren();
  const es=readEntries();
  v.append(el('section',{class:'head'},el('div',{class:'crumbs'},el('a',{href:'#home'},'الرئيسية')),el('h1',null,'سجل القراءة'),
    el('p',{class:'muted',style:'margin:0'},es.length?'ما علّمته مقروءًا، يومًا بيوم.':'لم تعلّم منشورًا مقروءًا بعد.')));
  let cur=null,ol=null;
  for(const [id,ts] of es){const dk=dayKey(ts);
    if(dk!==cur){cur=dk;const n=es.filter(e=>dayKey(e[1])===dk).length;
      v.append(el('div',{class:'sec-h'},el('h2',null,new Date(ts).toLocaleDateString('ar-EG',{weekday:'long',day:'numeric',month:'long',year:'numeric'})),el('span',{class:'cnt'},postsN(n))));
      ol=el('ol',{class:'list',role:'list'});v.append(ol)}
    const w=where(id,'book');ol.append(row(id,w.i+1,{where:groupLabel('book',ORG.book.groups[w.g]),org:'book'}));
  }
}

/* ---------- search ---------- */
let searchQ='';try{searchQ=sessionStorage.getItem('qutoof-q')||''}catch(e){}
let searchLimit=100;
function parseQuery(q){const phrases=[];q=q.replace(/"([^"]+)"|«([^»]+)»/g,(_,a,b)=>{phrases.push(norm((a||b).trim()));return ' '});return phrases.concat(norm(q).split(/\s+/).filter(w=>w.length>1||/\d/.test(w)))}
let searchSeq=0,searchG=null;const NORM={};
/* where a normalised match sits in the original line (diacritics are dropped by norm, so offsets differ) */
function rawAt(line,w){let acc='';for(let i=0;i<line.length;i++){acc+=norm(line[i]);if(acc.length>=w.length&&acc.endsWith(w))return Math.max(0,i-w.length+1)}return -1}
async function renderSearch(){
  const tok=++searchSeq;
  const q=searchQ.trim();document.title=q?'نتائج «'+q+'» — القطوف':'بحث — القطوف';$('#q').value=q;
  const v=view();
  v.replaceChildren(el('section',{class:'head'},el('div',{class:'crumbs'},el('a',{href:'#home'},'الرئيسية')),el('h1',null,q?'نتائج «'+q+'»':'ابحث'),el('p',{class:'muted',id:'scount',role:'status',style:'margin:0'},q?'جارٍ البحث في كل المنشورات…':'اكتب كلمة أو أكثر في خانة البحث. ضع العبارة بين علامتي تنصيص للبحث عنها كما هي. ويبحث أيضًا في فوائدك وملاحظاتك وما ظلّلته.')));
  const words=parseQuery(q);if(!words.length)return;
  const mine=[];
  for(const id of LIN.book){const parts=[['فائدتك',takeOf(id)],['ملاحظتك',noteOf(id)],...hlQuotes(id).map(t=>['ظلّلت',t])].filter(x=>x[1]);
    if(!parts.length)continue;const all=parts.map(x=>norm(x[1])).join(' ');if(!words.every(w=>all.includes(w)))continue;
    mine.push([id,parts.find(x=>words.some(w=>norm(x[1]).includes(w)))||parts[0]]);}
  if(mine.length){const ul=el('ul',{class:'mynotes',role:'list'});
    for(const [id,[lab,txt]] of mine.slice(0,30)){const sn=el('span',{class:'sn'});fillHL(sn,txt.length>200?txt.slice(0,200)+'…':txt,words);
      ul.append(el('li',null,el('a',{href:'#p-'+id,onclick:()=>{setOrg('book');findWords=words}},el('span',{class:'t'},BYID[id].ti),el('span',{class:'q'},el('span',{class:'lab'},lab+': '),sn))))}
    v.append(el('section',{class:'minebox'},el('h2',null,'في ما كتبتَه أنت ('+AR(mine.length)+')'),ul));}
  const keys=[...new Set(IDX.posts.map(p=>fOf(p.id)))];
  {let got=0,bad=0;const sc=$('#scount');const need=keys.filter(f=>!bookP[f]);
   if(need.length)sc.textContent='جارٍ البحث في كل المنشورات… '+AR(0)+' من '+AR(keys.length);
   await Promise.all(keys.map(f=>loadBook(f).then(()=>{got++;if(tok===searchSeq&&need.length)sc.textContent='جارٍ البحث في كل المنشورات… '+AR(got)+' من '+AR(keys.length)},()=>{bad++})));
   if(current!=='search'||searchQ.trim()!==q||tok!==searchSeq)return;
   if(bad){sc.replaceChildren('تعذّر تحميل '+AR(bad)+' من أقسام الكتاب، فالنتائج ناقصة. ',el('button',{class:'linkbtn',type:'button',onclick:()=>renderSearch()},'أعد المحاولة'))}}
  const hits=[];
  for(const id of LIN.book){const post=POSTS[id];if(!post)continue;
    let c=NORM[id];if(!c){const lines=post.b.flatMap(b=>b.p).filter(l=>l.charCodeAt(0)!==0),nl=lines.map(norm);c=NORM[id]={lines,nl,all:nl.join(' ')}}
    if(!words.every(w=>c.all.includes(w)))continue;
    const li=c.nl.findIndex(l=>l.includes(words[0]));hits.push([id,c.lines[li]||c.lines[0]]);}
  const byG={};for(const [id] of hits){const g=where(id,'book').g;byG[g]=(byG[g]||0)+1}
  {const sc=$('#scount');const t=hits.length?postsN(hits.length):'';if(sc.querySelector('button'))sc.prepend(t?t+' · ':'');else sc.textContent=t}
  if(!hits.length){v.append(el('div',{class:'empty'},'لم نجد شيئًا. جرّب كلمة واحدة، أو لفظًا قريبًا منها.'));return}
  const gs=Object.keys(byG).sort((a,b)=>a-b);if(searchG!=null&&!byG[searchG])searchG=null;
  if(gs.length>1){const gb=(g,l)=>el('button',{type:'button',class:'chip','aria-pressed':String(searchG)===String(g)?'true':'false',onclick:()=>{searchG=g;searchLimit=100;renderSearch().then(()=>{const b=$('.chips.scroll [aria-pressed="true"]');if(b){b.scrollIntoView({block:'nearest',inline:'center'});b.focus({preventScroll:true})}})}},l);
    v.append(el('div',{class:'chips scroll',role:'group','aria-label':'حصر النتائج في باب'},gb(null,'الكل '+AR(hits.length)),gs.map(g=>gb(g,ORG.book.groups[g].title+' '+AR(byG[g])))))}
  const shown=searchG==null?hits:hits.filter(([id])=>String(where(id,'book').g)===String(searchG));
  if(searchG!=null){const sc=$('#scount');if(sc&&!sc.querySelector('button'))sc.textContent=postsN(shown.length)+' في '+ORG.book.groups[searchG].title+' (من '+AR(hits.length)+')'}
  const ol=el('ol',{class:'list',role:'list'});
  for(const [id,line] of shown.slice(0,searchLimit)){
    let s=line;if(s.length>220){const at=rawAt(line,words[0]);let st=Math.max(0,at-25);if(st){const sp=s.lastIndexOf(' ',st);st=sp>0&&st-sp<15?sp+1:st}s=(st?'…':'')+s.slice(st,st+220)+(st+220<s.length?'…':'')}
    const w=where(id,'book');ol.append(row(id,w.i+1,{where:groupLabel('book',ORG.book.groups[w.g]),snip:s,words,org:'book'}));
  }
  v.append(ol);
  if(shown.length>searchLimit)v.append(el('div',{class:'row',style:'justify-content:center;margin-top:14px'},el('button',{class:'iconbtn',onclick:()=>{searchLimit+=100;const y=scrollY;renderSearch().then(()=>scrollTo(0,y))}},'أظهر المزيد ('+AR(shown.length-searchLimit)+')')));
  if(scrollMem.search)scrollTo(0,scrollMem.search);
}
$('#searchForm').addEventListener('submit',e=>{e.preventDefault();searchQ=$('#q').value;searchLimit=100;searchG=null;scrollMem.search=0;try{sessionStorage.setItem('qutoof-q',searchQ)}catch(_){}$('#q').blur();
  // before the index has loaded there is nothing to search yet: the query is kept, and the first render shows its results
  afterPanels(()=>{if(location.hash==='#search'){if(IDX)renderSearch()}else location.hash='search'})});

/* ---------- keyboard ---------- */
document.addEventListener('keydown',e=>{
  const ae=document.activeElement;const tag=(ae&&ae.tagName)||'';
  // v53: after a move between posts focus rests on the post's (hidden) title, so the keys must keep working from the post head too
  if(ae&&ae!==document.body&&!(ae.closest&&ae.closest('#article,.post-head'))||ae&&ae.matches&&ae.matches('a,button,mark,[contenteditable]'))return;
  if(!current.startsWith('p-')||/INPUT|TEXTAREA|SELECT/.test(tag)||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
  const id=current.slice(2);if(!BYID[id])return;const org=curOrg(),lin=LIN[org],i=where(id,org).i;
  if(e.key==='ArrowLeft'&&lin[i+1])afterPanels(()=>{location.hash='p-'+lin[i+1]});
  else if(e.key==='ArrowRight'&&lin[i-1])afterPanels(()=>{location.hash='p-'+lin[i-1]});
  else if(e.key==='s'||e.key==='س'){toggle(id,'s');swapTools(id)}
});

/* ---------- boot ---------- */
$('#app').append(hlBar,toastEl,el('span',{id:'hlHint',hidden:true},'تظليل؛ اضغط لإزالته'));
{const sy=$('#sync');if(sy)sy.setAttribute('role','status')}
applySize();applyTheme();initListen();
const ARN=['','الأول','الثاني','الثالث','الرابع','الخامس','السادس','السابع','الثامن','التاسع','العاشر','الحادي عشر','الثاني عشر'];
/* v53: loading the index and drawing the first page are separate steps — a failed load offers a retry without a reload,
   and an error while drawing is never reported as a connection problem */
const getJ=(u,opt)=>fetch(u,opt).then(r=>{if(!r.ok)throw new Error(u+' '+r.status);return r.json()});
const loadBoth=opt=>Promise.all([getJ('index.json',opt),getJ('orgs.json',opt)]).then(([d,o])=>{if(!d||!Array.isArray(d.posts)||!o||!Array.isArray(o.orgs))throw new Error('index shape');return [d,o]});
let bootSeq=0;
function boot(){
  const seq=++bootSeq,retry=()=>el('button',{class:'primary',type:'button',onclick:boot},'أعد المحاولة');
  const wait=el('div',{class:'loading'},'جارٍ تحميل الفهرس…');view().replaceChildren(wait);
  const slow=setTimeout(()=>{if(seq===bootSeq&&!IDX&&wait.isConnected)wait.append(el('div',{class:'row',style:'justify-content:center;margin-top:12px'},retry()))},8000);
  loadBoth()
    // the two files are built together; if their versions differ one of them came from an old cache: ask the network once more
    .then(r=>typeof r[0].ver==='string'&&typeof r[1].ver==='string'&&r[0].ver!==r[1].ver?loadBoth({cache:'reload'}):r)
    .then(r=>{clearTimeout(slow);if(IDX)return;
      try{start(r[0],r[1])}catch(e){console.error(e);view().replaceChildren(el('div',{class:'empty'},'حدث خطأ غير متوقّع. أعد فتح الصفحة.'))}},
    ()=>{clearTimeout(slow);if(IDX||seq!==bootSeq)return;
      view().replaceChildren(el('div',{class:'empty'},el('p',null,'تعذّر تحميل الفهرس. تحقّق من الاتصال.'),retry()))});
}
function start(d,o){
  IDX=d;for(const p of d.posts){p.ti=p.ti.replace(/#([^\s#]+)/g,(m,x)=>x.replace(/_/g,' '));BYID[p.id]=p}
  // one stale file must not stop the app: an arrangement may only name posts the index knows
  for(const og of o.orgs)for(const g of og.groups){for(const s of g.sections)s.ids=s.ids.filter(id=>BYID[id]);if(g.also)g.also=g.also.filter(id=>BYID[id])}
  ORGS=o.orgs;
  for(const og of ORGS){ORG[og.key]=og;const lin=[];WHERE[og.key]={};
    og.groups.forEach((g,gi)=>{for(const s of g.sections)for(const id of s.ids){WHERE[og.key][id]={g:gi,i:lin.length};lin.push(id)}});
    LIN[og.key]=lin;}
  ORG.book.num=(g)=>'الباب '+(ARN[+g.key]||AR(g.key))+': ';
  ORG.book.badge=(g)=>AR(g.key);
  {const n=remapState(d.alias||{});if(n||S.v!==3){S.v=3;saveLocal()}}
  for(const k of Object.keys(S.books))if(!/^p[12]-\d\d$/.test(k))delete S.books[k];
  render();startSync();strayNote();
  if(location.search.includes('qtest'))window.__qt={buildLines,markLine,LX,quoteCard,get barText(){return barText},hlImg};
}
boot();
})();
