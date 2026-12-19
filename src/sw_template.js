// Offline cache for the Qutoof reader. Shell and index: network first (fresh after a monthly update), cache as fallback.
// Post files and images live in a separate cache (C) that survives app updates, so «حمّل كل المنشورات» is done once.
// Each file is stored under a fingerprint of its content (H, written at build time): after a monthly refresh only the
// files that actually changed are fetched again; the rest stay. Audio is left to the network (range requests).
const V='qutoof-__VER__',C='qutoof-content';
const H=__HASHES__;
const SHELL=['./','./index.html','./index.json','./orgs.json','./ayat.json','./vindex.json','./manifest.webmanifest','./icon-192.png'];
const base=()=>new URL(self.registration.scope).pathname;
const keyOf=u=>{const rel=u.pathname.slice(base().length);return H[rel]?new URL(rel+'?h='+H[rel],self.registration.scope).href:null};
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k!==V&&k!==C)await caches.delete(k);
  const c=await caches.open(C);
  for(const r of await c.keys()){const u=new URL(r.url);if(u.origin===self.location.origin&&keyOf(u)!==u.href)await c.delete(r)}   // changed or removed files
  await self.clients.claim()})())});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  if(u.origin===location.origin){
    if(u.pathname.includes('/audio/')||u.pathname.includes('/demo/'))return;   // the demo page and its clips are not part of the reader
    if(/\/(books|img)\//.test(u.pathname)){const key=keyOf(u);
      e.respondWith(caches.open(C).then(c=>(key&&r.cache!=='reload'?c.match(key):Promise.resolve(null)).then(m=>m||fetch(r,{cache:'no-cache'}).then(res=>{if(res.ok&&key)return c.put(key,res.clone()).then(()=>res,()=>res);return res}))));return}
    const net=fetch(r).then(res=>{if(res.ok){const c=res.clone();caches.open(V).then(x=>x.put(r,c))}return res});
    const cached=()=>caches.match(r,{ignoreSearch:true}).then(m=>m||(r.mode==='navigate'?caches.match('./index.html'):null));
    e.waitUntil(net.catch(()=>{}));   // a late answer still refreshes the cache for next time
    e.respondWith(Promise.race([net.catch(()=>null),new Promise(ok=>setTimeout(ok,3000,null))]).then(res=>res||cached().then(m=>m||net)));return}
  if(/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){
    e.respondWith(caches.open(C).then(c=>c.match(r).then(m=>{const f=fetch(r).then(res=>{if(res.ok||res.type==='opaque')c.put(r,res.clone());return res}).catch(()=>m);return m||f})))}
});
