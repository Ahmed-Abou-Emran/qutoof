// The one list of Qutoof features shown on the demo page (demo/index.html) and recorded as clips (record.mjs).
// To add a feature: add an entry here (id, title, text, try, steps), then run `node src/demo/record.mjs . <id>` and
// `node src/demo/build_page.mjs .` from the repo root. Order here is the order on the page.
import fs from 'fs';import path from 'path';

let _lin=null;
export const lin=dir=>{if(_lin)return _lin;const o=JSON.parse(fs.readFileSync(path.join(dir,'orgs.json'),'utf8'));
  _lin=o.orgs.find(x=>x.key==='book').groups.flatMap(g=>g.sections.flatMap(s=>s.ids));return _lin};
// a returning reader: 9 posts read, two marked important (one due for review), a takeaway, a note, one «للإعادة»
export function seedState(dir){
  const idx=JSON.parse(fs.readFileSync(path.join(dir,'index.json'),'utf8'));const K={};for(const p of idx.posts)K[p.id]=p.k;
  const L=lin(dir),n=9,now=Date.now(),DAY=864e5;
  const st={v:3,books:{},meta:{org:'book',last:L[n]},dirty:[],rv:{},tm:{}};
  const bk=k=>st.books[k]||(st.books[k]={r:{},s:{},n:{},h:{},f:{},l:{}});
  L.slice(0,n).forEach((id,i)=>{bk(K[id]).r[id]=now-(n-i)*3600e3*5});
  bk(K[L[0]]).s[L[0]]=1;bk(K[L[2]]).s[L[2]]=1;st.rv[L[0]]=[now-DAY,0];st.rv[L[2]]=[now+DAY,0];
  bk(K[L[0]]).f[L[0]]='الأنس يسرع بقدر ما يكثر المشترك بين الاثنين.';
  bk(K[L[1]]).f[L[1]]='الرجولة مسؤولية قبل أن تكون مكانة.';st.rv[L[1]]=[now-DAY,0];
  bk(K[L[3]]).l[L[3]]=1;bk(K[L[1]]).n[L[1]]='أعود إلى هذا مع المنشور الذي بعده.';
  for(let d=0;d<20;d+=3){const day=new Date(now-d*DAY-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);st.tm[day]=420+d*35}
  return st}

const POST='1cf499905d'; // the first post of the book (read in the seed), used where the clip needs a known text
export const FEATURES=[
  {id:'home',title:'الصفحة الأولى',text:'تتابع من حيث توقفت بضغطة، وترى أين أنت من الكتاب، والأبواب كلها في فهرس واحد.',try:'home',
   steps:async h=>{await h.W(900);await h.scroll(700,700);await h.W(700);await h.scroll(900,800);await h.W(600);await h.scroll(-1700,1400);await h.W(500);await h.tap('تابع القراءة',{after:1600})}},
  {id:'read',title:'القراءة',text:'نصّ هادئ بخط نسخ. «تمّ — التالي» يعلّم المنشور مقروءًا وينقلك إلى ما بعده، ولا يُعلَّم شيء إلا بضغطك.',try:'p-'+POST,start:'p-'+POST,
   steps:async h=>{await h.W(800);await h.scroll(500,500);await h.W(800);await h.scroll(700,600);await h.W(600);await h.tap('تمّ — التالي',{after:1800})}},
  {id:'format',title:'تنسيق',text:'حجم الخط والمظهر (ورقي، بنّي، داكن) والمسافة بين الأسطر، من لوحة واحدة أعلى المنشور.',try:'p-'+POST,start:'p-'+POST,
   steps:async h=>{await h.tap('تنسيق',{exact:true,after:1000});await h.tap('#layoutbox button[aria-label*="أكبر"], #layoutbox .stepper button:last-child',{after:600});await h.tap('#layoutbox button[aria-label*="أكبر"], #layoutbox .stepper button:last-child',{after:900});await h.tap('داكن',{exact:true,within:'#layoutbox',after:1300});await h.tap('ورقي',{exact:true,within:'#layoutbox',after:1000})}},
  {id:'highlight',title:'التظليل',text:'حدّد جملة ثم «ظلّل المحدَّد». يلتصق التحديد بالكلمات كاملة، وتضغط على التظليل لإزالته أو نسخه.',try:'p-'+POST,start:'p-'+POST,
   steps:async h=>{await h.select(5,0,9);await h.tap('ظلّل المحدَّد',{exact:true,after:1300});await h.tap('#article mark.hlt',{after:1500})}},
  {id:'copy',title:'انسخ مع المصدر والرابط',text:'يُنسخ النص كما هو، وتحته اسم الشيخ ورابط يفتح المنشور عند الفقرة نفسها.',try:'p-'+POST+'-6',start:'p-'+POST,
   steps:async h=>{await h.select(5,0,16,6);await h.tap('انسخ',{exact:true,within:'.hlbar',after:1300});
     // what was copied, read back from the clipboard and shown as it would arrive in a chat
     await h.ev(`const t=await navigator.clipboard.readText();const o=document.createElement('div');o.id='__paste';o.style.cssText='position:fixed;inset:0;z-index:99999;background:rgba(20,18,14,.72);display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity .4s;direction:rtl';
       const b=document.createElement('div');b.style.cssText='max-width:82%;background:#fff;color:#222;border-radius:14px 14px 4px 14px;padding:12px 14px;font:15px/1.6 system-ui,sans-serif;white-space:pre-wrap;word-break:break-all;box-shadow:0 8px 30px rgba(0,0,0,.35)';
       const lab=document.createElement('div');lab.textContent='النص المنسوخ';lab.style.cssText='font-size:12px;color:#777;margin-bottom:6px';b.append(lab,document.createTextNode(t));o.append(b);document.body.append(o);requestAnimationFrame(()=>o.style.opacity='1')`);
     await h.W(3600);await h.ev(`document.getElementById('__paste').remove();scrollTo(0,0)`);await h.W(700);await h.go('p-'+POST+'-6',2800)}},
  {id:'image',title:'صورة',text:'بطاقة هادئة فيها الجملة واسم الشيخ والباب، جاهزة للإرسال أو للحالة. إن طال النص طالت البطاقة.',try:'p-'+POST,start:'p-'+POST,poster:.9,
   steps:async h=>{await h.select(5,0,16);await h.W(900);await h.ev(`window.__qtCard=null`);
     // the phone's share sheet can't be filmed, so the clip shows the card the button makes
     await h.ev(`const b=await __qt.quoteCard({quote:__qt.barText,source:'الشيخ أحمد سالم · الباب الأول',url:'ahmed-abou-emran.github.io/qutoof'});const u=URL.createObjectURL(b);
       const o=document.createElement('div');o.style.cssText='position:fixed;inset:0;z-index:99999;background:rgba(20,18,14,.72);display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity .4s';
       const i=new Image();i.src=u;i.style.cssText='max-width:86%;max-height:86%;box-shadow:0 10px 40px rgba(0,0,0,.4);border-radius:6px';o.append(i);document.body.append(o);await i.decode();requestAnimationFrame(()=>o.style.opacity='1')`);
     await h.W(3200)},setup:async h=>{await h.ev(`if(!location.search.includes('qtest')){history.replaceState(null,'','?qtest'+location.hash);location.reload()}`);await h.W(2600)}},
  {id:'takeaway',title:'الفائدة',text:'في آخر المنشور تكتب فائدتك بكلماتك في سطر، فتظهر أعلاه حين تعود إليه، وتجمعها كلها في صفحة واحدة.',try:'p-'+POST,start:dir=>'p-'+lin(dir)[9],
   steps:async h=>{await h.tap('فائدة',{exact:true,after:1300});await h.tap('textarea.take',{after:500});await h.type('المرء يأنس بمن يشبهه، فليختر من يشبه.',55);await h.tap('احفظ الفائدة',{after:1600})}},
  {id:'saved',title:'مهم وللإعادة والمحفوظ',text:'☆ مهم يحفظ المنشور ويضعه في المراجعة، و↻ للإعادة لما تريد أن تقرأه ثانية. وكل ذلك في «المحفوظ».',try:'saved',start:'p-'+POST,
   steps:async h=>{await h.tap('للإعادة',{exact:true,after:1000});await h.tap('المحفوظ',{exact:true,after:1600});await h.scroll(400,600);await h.W(900)}},
  {id:'review',title:'المراجعة',text:'تعود إليك المنشورات المهمة بعد يوم، ثم ٣ أيام، ثم أسبوع، وأكثر. تتذكّر الفكرة أولًا ثم تكشفها.',try:'review',start:'review',
   steps:async h=>{await h.W(1400);await h.tap('اكشف',{after:1600});await h.tap('تذكّرتها',{after:1800})}},
  {id:'search',title:'البحث',text:'في كل المنشورات، لا يتأثر بالتشكيل ولا بصور الهمزة. تحصر النتائج في باب، وتُضاء المواضع في المنشور.',try:'search',start:'home',
   steps:async h=>{await h.tap('#q',{after:500});await h.type('الصبر',140);await h.ev(`document.querySelector('#searchForm').requestSubmit()`);await h.W(2200);await h.scroll(500,700);await h.W(600);await h.tap('#view .item:nth-of-type(2) a',{after:2200});await h.tap('.findbar button',{optional:true,after:1500})}},
  {id:'chapter',title:'الأبواب',text:'كل باب بأقسامه، وما قرأته فيه. تصفّي غير المقروء أو المهم، وتنتقل إلى رقم منشور مباشرة.',try:'g-book-1',start:'g-book-1',
   steps:async h=>{await h.W(900);await h.scroll(600,700);await h.W(600);await h.tap('غير المقروء',{exact:true,after:1400});await h.scroll(600,700);await h.W(800)}},
  {id:'share',title:'شارك ولقطة للشاشة',text:'ترسل مقتطفًا ورابطًا، أو المنشور كاملًا، أو تعرضه وحده في شاشة نظيفة لتأخذ لقطة.',try:'p-'+POST,start:'p-'+POST,
   steps:async h=>{await h.tap('شارك',{exact:true,within:'.ptools',after:1400});await h.tap('لقطة للشاشة',{after:2600});await h.tap('#snapview .snapin',{after:2000})}},
  {id:'journey',title:'رحلتك',text:'ما قرأته من الكتاب وحال كل باب، وأسبوعك وشهرك، وما بقي معك من فوائد وتظليل. لا شيء فيها يُحسب عليك.',try:'journey',start:'journey',
   steps:async h=>{await h.W(1200);await h.scroll(700,600);await h.W(900);await h.scroll(800,600);await h.W(900)}},
  {id:'verses',title:'الآيات',text:'كل آية استشهد بها الشيخ بترتيب المصحف، وتحتها المنشورات التي ذكرتها.',try:'verses',start:'verses',
   steps:async h=>{await h.W(1200);await h.scroll(800,600);await h.W(900);await h.scroll(900,700);await h.W(800)}},
  {id:'me',title:'حسابي والمزامنة',text:'ادخل ببريدك ورمز من ستة أرقام، فيبقى تقدّمك محفوظًا ويصل إلى أجهزتك. ومنها المظهر والقراءة دون اتصال.',try:'me',start:'me',
   steps:async h=>{await h.W(1400);await h.scroll(600,600);await h.W(900);await h.scroll(700,600);await h.W(900)}},
];
