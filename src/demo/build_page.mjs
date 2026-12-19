// Writes <app>/demo/index.html: one card per feature in features.mjs, with its clip and a «جرّب» link into the app.
// usage: node demo/build_page.mjs <built app dir>
import fs from 'fs';import path from 'path';
import {FEATURES} from './features.mjs';
const dir=path.resolve(process.argv[2]);const clips=path.join(dir,'demo/clips');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const AR=n=>String(n).replace(/[0-9]/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
const months=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const shown=FEATURES.filter(f=>fs.existsSync(path.join(clips,f.id+'.mp4')));
const newest=new Date(Math.max(...shown.map(f=>fs.statSync(path.join(clips,f.id+'.mp4')).mtimeMs)));
const when=AR(newest.getDate())+' '+months[newest.getMonth()]+' '+AR(newest.getFullYear());
const v=Math.round(newest.getTime()/1000).toString(36); // cache-buster: a re-recorded clip gets a new URL

const cards=shown.map((f,i)=>`
  <article class="card" id="${esc(f.id)}">
    <div class="phone"><video muted loop playsinline preload="none" poster="clips/${esc(f.id)}.jpg?v=${v}" aria-label="${esc(f.title)}: مقطع قصير"><source src="clips/${esc(f.id)}.mp4?v=${v}" type="video/mp4"></video></div>
    <div class="txt">
      <h2><span class="n">${AR(i+1)}</span>${esc(f.title)}</h2>
      <p>${esc(f.text)}</p>
      <a class="try" href="../#${esc(f.try)}">جرّب في القطوف ←</a>
    </div>
  </article>`).join('');

const html=`<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>جولة في القطوف</title>
<meta name="description" content="ما في قارئ القطوف لمنشورات الشيخ أحمد سالم، في مقاطع قصيرة من التطبيق نفسه.">
<meta property="og:title" content="جولة في القطوف"><meta property="og:description" content="ما في قارئ القطوف، في مقاطع قصيرة من التطبيق نفسه."><meta property="og:image" content="../og.png">
<link rel="icon" href="../favicon-32.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600&family=Noto+Naskh+Arabic:wght@400;600&family=Reem+Kufi:wght@600&display=swap">
<style>
/* Built by src/demo/build_page.mjs from src/demo/features.mjs — edit those, not this file. Colours are the reader's own. */
:root{--bg:#F6F1E7;--surface:#FBF8F1;--ink:#26221C;--muted:#6E665B;--edge:#DDD3C2;--accent:#2E5B45;--gold:#7A5B21;
  --f-body:"IBM Plex Sans Arabic",system-ui,sans-serif;--f-read:"Noto Naskh Arabic","Geeza Pro",serif;--f-mark:"Reem Kufi","IBM Plex Sans Arabic",sans-serif;color-scheme:light}
@media (prefers-color-scheme:dark){:root{--bg:#1B1915;--surface:#23201B;--ink:#ECE5D8;--muted:#A79E90;--edge:#3A352D;--accent:#8CC2A3;--gold:#D6B26A;color-scheme:dark}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:400 16px/1.7 var(--f-body)}
.wrap{max-width:62rem;margin:0 auto;padding-block:calc(env(safe-area-inset-top,0px) + 2.5rem) calc(env(safe-area-inset-bottom,0px) + 3rem);padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}
header{max-width:36rem}
.mark{font:600 2.4rem/1.1 var(--f-mark);color:var(--ink);margin:0}
.lede{font:400 1.15rem/1.9 var(--f-read);margin:.75rem 0 1rem}
.meta{color:var(--muted);font-size:.9rem;margin:0}
.open{display:inline-flex;align-items:center;min-height:44px;padding:0 1.1rem;margin-top:1.2rem;border-radius:999px;background:var(--accent);color:var(--bg);font-weight:600;text-decoration:none}
.toc{display:flex;flex-wrap:wrap;gap:.4rem .9rem;margin:2rem 0 0;padding:1rem 0 0;border-top:1px solid var(--edge);list-style:none;font-size:.92rem}
.toc a{color:var(--accent);text-decoration:none}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(17rem,1fr));gap:2.5rem 2rem;margin-top:2.5rem}
.card{display:grid;gap:1rem;align-content:start;scroll-margin-top:1rem}
.phone{border:1px solid var(--edge);border-radius:22px;padding:6px;background:var(--surface);max-width:19rem;width:100%;justify-self:center}
.phone video{display:block;width:100%;aspect-ratio:540/1168;border-radius:16px;background:var(--bg);object-fit:cover}
.txt{min-width:0}
h2{font:600 1.15rem/1.4 var(--f-body);margin:0;display:flex;gap:.55rem;align-items:baseline}
h2 .n{font-size:.8rem;color:var(--gold);font-weight:500}
.txt p{margin:.35rem 0 .5rem;color:var(--ink)}
.try{display:inline-flex;align-items:center;min-height:44px;color:var(--accent);font-weight:500;text-decoration:none}
.try:hover,.toc a:hover{text-decoration:underline}
a:focus-visible{outline:2px solid var(--accent);outline-offset:3px;border-radius:4px}
footer{margin-top:3.5rem;padding-top:1rem;border-top:1px solid var(--edge);color:var(--muted);font-size:.88rem}
footer a{color:var(--accent)}
</style>
</head>
<body>
<div class="wrap">
  <header>
    <p class="mark">القطوف</p>
    <p class="lede">جولة في قارئ منشورات الشيخ أحمد سالم: ${AR(shown.length)} مقطعًا قصيرًا، كلٌّ منها ميزة واحدة كما تظهر على الهاتف.</p>
    <p class="meta">المقاطع بلا صوت، وتعمل وحدها حين تصل إليها. صُوّرت من التطبيق نفسه في ${when}.</p>
    <a class="open" href="../">افتح القطوف</a>
    <ul class="toc">${shown.map(f=>`<li><a href="#${esc(f.id)}">${esc(f.title)}</a></li>`).join('')}</ul>
  </header>
  <main class="grid">${cards}
  </main>
  <footer>كل ما في المقاطع موجود في <a href="../">القطوف</a> الآن. والمزيد عن كل ميزة في <a href="https://github.com/Ahmed-Abou-Emran/qutoof#readme">صفحة المشروع</a>.</footer>
</div>
<script>
// play a clip only while it is on screen; with «reduce motion» nothing plays by itself and each clip gets its controls
(()=>{const vs=[...document.querySelectorAll('video')];
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||!('IntersectionObserver' in window)){vs.forEach(v=>{v.controls=true;v.preload='metadata'});return}
  const io=new IntersectionObserver(es=>es.forEach(e=>{const v=e.target;if(e.isIntersecting){v.play().catch(()=>{v.controls=true})}else v.pause()}),{threshold:.55});
  vs.forEach(v=>{io.observe(v);v.addEventListener('click',()=>v.paused?v.play():v.pause())})})();
</script>
</body>
</html>
`;
fs.writeFileSync(path.join(dir,'demo/index.html'),html);
console.log('demo page:',shown.length,'features, clips from',when,'— missing:',FEATURES.filter(f=>!shown.includes(f)).map(f=>f.id).join(', ')||'none');
