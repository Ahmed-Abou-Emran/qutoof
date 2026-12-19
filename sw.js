// Offline cache for the Qutoof reader. Shell and index: network first (fresh after a monthly update), cache as fallback.
// Post files and images live in a separate cache (C) that survives app updates, so «حمّل كل المنشورات» is done once.
// Each file is stored under a fingerprint of its content (H, written at build time): after a monthly refresh only the
// files that actually changed are fetched again; the rest stay. Audio is left to the network (range requests).
const V='qutoof-5fc621fd5b',C='qutoof-content';
const H={"books/p1-01.json":"6e70a1a313","books/p1-02.json":"84896ce99e","books/p1-03.json":"6907ed5de1","books/p1-04.json":"1e4bddd4bd","books/p1-05.1.json":"651f2413d5","books/p1-05.10.json":"74a270176f","books/p1-05.2.json":"65b0aca0d1","books/p1-05.3.json":"43ba561f96","books/p1-05.4.json":"65bd759cf1","books/p1-05.5.json":"c5d52242df","books/p1-05.6.json":"6b4fe9865f","books/p1-05.7.json":"0b380b507e","books/p1-05.8.json":"a6207030c1","books/p1-05.9.json":"def180b599","books/p1-06.json":"a3e31bda63","books/p1-07.json":"ff7bae4045","books/p2-01.json":"4756cd9da6","books/p2-02.json":"07a9b53c6f","books/p2-03.json":"a43cc6a178","books/p2-04.json":"b7b55895e3","books/p2-05.1.json":"688732eb67","books/p2-05.2.json":"74440b27ac","books/p2-05.3.json":"d0d39ffcc6","books/p2-06.json":"46d8e2c3ed","books/p2-07.1.json":"b22fb60b14","books/p2-07.2.json":"d324a775dd","books/p2-07.3.json":"5cd8059e41","img/p1-02-image17.jpeg":"ef70edb17c","img/p1-02-image18.jpeg":"0ce937e735","img/p1-03-image16.jpeg":"8dc880f0df","img/p1-03-image17.jpeg":"921333aaa0","img/p1-03-image3.jpeg":"7babf7f741","img/p1-03-image5.jpeg":"59932c0dbb","img/p1-05-image26.jpeg":"086f976cf1","img/p1-05-image30.jpeg":"caa377efd3","img/p1-05-image33.jpeg":"81102cff15","img/p1-05-image46.jpeg":"8957a0c1a8","img/p1-05-image47.jpeg":"07a15d4713","img/p1-05-image56.jpeg":"4bcc5c6bff","img/p1-05-image62.jpeg":"f7f5926ef1","img/p1-05-image63.jpeg":"c71cd20ecd","img/p1-06-image12.jpeg":"e73ae254f6","img/p1-07-image16.jpeg":"81c95b8426","img/p2-05-image1.jpeg":"69d120f82d","img/p2-07-image2.jpeg":"1ab0bbc5d3"};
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
