import sys
p=sys.argv[1]; s=open(p,encoding='utf8').read()
def R(a,b):
    global s
    n=s.count(a); assert n==1,(n,a[:80]); s=s.replace(a,b)

# --- theme (per device) ---
R("function applySize(){","""const THEMES=[['','تلقائي'],['light','ورقي'],['sepia','بنّي دافئ'],['dark','داكن']];
function applyTheme(){const t=ls.get('qutoof-theme')||'';if(t)document.documentElement.setAttribute('data-theme',t);else document.documentElement.removeAttribute('data-theme')}
function themeBtn(){return el('button',{class:'themebtn','aria-label':'مظهر القراءة',title:'مظهر القراءة',onclick:()=>{const t=ls.get('qutoof-theme')||'';const i=(THEMES.findIndex(x=>x[0]===t)+1)%THEMES.length;ls.set('qutoof-theme',THEMES[i][0]);applyTheme();toast('المظهر: '+THEMES[i][1])}},'◐')}
function applySize(){""")
R("$('#app').append(hlBar,toastEl,progEl);\napplySize();","$('#app').append(hlBar,toastEl,progEl);\napplySize();applyTheme();")

# --- home: calmer stats + warm-up recall ---
R("""      el('a',{class:'stat',href:'#saved'},el('b',null,AR(savedN)),'مهم'),
      el('a',{class:'stat',href:'#saved'},el('b',null,AR(hlN)),'تظليل'),
      el('a',{class:'stat',href:'#saved'},el('b',null,AR(notesN)),'ملاحظة')),""","""      (savedN||hlN||notesN)?el('a',{class:'stat small',href:'#saved'},el('b',null,AR(savedN)+' · '+AR(hlN)+' · '+AR(notesN)),'مهم · تظليل · ملاحظة'):null),""")
R("""  const nxt=nextUnreadAfter(org,S.meta.last);""","""  {const re=readEntries()[0];if(re&&takeOf(re[0])&&Date.now()-re[1]>3*3600e3){
    const ans=el('p',{class:'takeaway',hidden:true},takeOf(re[0]));
    const b=el('button',{class:'iconbtn',onclick:()=>{ans.hidden=false;b.remove()}},'اكشف فائدتك');
    v.append(el('section',{class:'recall'},el('span',{class:'eyebrow'},'قبل أن تتابع'),
      el('p',null,'آخر ما قرأت: ',el('a',{href:'#p-'+re[0]},BYID[re[0]].ti),'. ماذا بقي معك منه؟'),ans,b));}}
  const nxt=nextUnreadAfter(org,S.meta.last);""")
R("""      el('span',{class:'meter','aria-hidden':'true'},el('i',{style:'width:'+(st.tot?st.rd/st.tot*100:0)+'%'})),
      secs.length""","""      st.rd?el('span',{class:'meter','aria-hidden':'true'},el('i',{style:'width:'+(st.tot?st.rd/st.tot*100:0)+'%'})):null,
      secs.length""")

# --- group: chapter opener + your takeaways ---
R("""    el('h1',null,(O.num?O.num(g,gi):'')+g.title),""","""    el('div',{class:'opener'},O.num?el('span',{class:'eyebrow orn-t'},O.num(g,gi).replace(/:\\s*$/,'')):null,el('h1',null,g.title),el('div',{class:'orn','aria-hidden':'true'},el('i'))),""")
R("""  let num=0,shown=0;
  for(const sec of g.sections){""","""  {const fw=groupIds(g).filter(id=>takeOf(id));
    if(fw.length)v.append(el('details',{class:'fawaid'},el('summary',null,'فوائدك من '+(org==='book'?'هذا الباب':'هذا القسم')+' ('+AR(fw.length)+')'),
      el('p',{class:'muted',style:'margin:0 0 8px;font-size:.82rem'},'اقرأها معًا: ما الذي يجمعها؟'),
      el('ol',null,fw.map(id=>el('li',null,el('span',{class:'takeaway'},takeOf(id)),' ',el('a',{href:'#p-'+id,class:'m'},'المنشور ←'))))))}
  let num=0,shown=0;
  for(const sec of g.sections){""")

# --- reader: finish flow with a gentle takeaway nudge ---
R("""function postTools(id){""","""const nudged=new Set();
function finish(id,next,re){
  setRead(id,true);
  if(!takeOf(id)&&!nudged.has(id)&&BYID[id].n>=1500){nudged.add(id);
    const f=$('#take-'+id);if(f){const box=f.closest('.note');box.classList.add('nudge');const h=box.querySelector('.hint');if(h)h.textContent='قبل أن تمضي: الفكرة في سطر، بكلماتك؟ أو اضغط «تمّ» مرة أخرى للمتابعة.';box.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}
    if(re)re();return}
  if(next)location.hash='p-'+next;else{toast('أنهيت كل المنشورات في هذا الترتيب');if(!re)location.hash='home';else re()}
}
function postTools(id){""")
R("""()=>{setRead(id,true);if(next)location.hash='p-'+next;else{re();toast('أنهيت كل المنشورات في هذا الترتيب')}})));""","""()=>finish(id,next,re))));""")
R("""el('button',{class:'primary',onclick:()=>{setRead(id,true);if(next)location.hash='p-'+next;else{toast('أنهيت كل المنشورات في هذا الترتيب');location.hash='home'}}},next?'تمّ — التالي':'تمّ'),""","""el('button',{class:'primary',onclick:()=>finish(id,next,()=>{const t=$('#tools');if(t)t.replaceWith(postTools(id))})},next?'تمّ — التالي':'تمّ'),""")
R("""placeholder:'ما الفكرة التي خرجت بها؟ بكلماتك أنت',""","""placeholder:id.charCodeAt(0)%2?'ما الفكرة التي خرجت بها؟ بكلماتك أنت':'لماذا يصحّ هذا؟ وأين تراه في يومك؟',""")

# post header: remaining-in-chapter, theme button, ornament
R("""el('span',{class:'num'},AR(gi+1)+' من '+AR(gids.length)+(p.n>6000?' · نحو '+AR(mins(p.n))+' دقيقة':''))),
    el('h1',{class:'sr',tabindex:'-1'},p.ti),
    el('div',{class:'row'},sizeTools())));""","""el('span',{class:'num'},AR(gi+1)+' من '+AR(gids.length)+(p.n>6000?' · نحو '+AR(mins(p.n))+' دقيقة':'')+(()=>{const left=gids.filter(x=>x!==id&&!isRead(x)).length;return left>0&&left<=5?' · بقي '+AR(left)+(org==='book'?' في هذا الباب':' هنا'):''})())),
    el('h1',{class:'sr',tabindex:'-1'},p.ti),
    el('div',{class:'row ptools'},sizeTools(),themeBtn())),
    el('div',{class:'orn','aria-hidden':'true'},el('i')));""")
R("""if(line==='\\x00HR'){txt.append(el('hr',{class:'div'}));return}""","""if(line==='\\x00HR'){txt.append(el('div',{class:'orn',role:'separator'},el('i')));return}""")
# full-verse paragraph
R("""  if(RX_LI.test(text))p.classList.add('li');else if(RX_H.test(text))p.classList.add('h');""","""  if(RX_LI.test(text))p.classList.add('li');else if(RX_H.test(text))p.classList.add('h');else if(RX_AYAH_P.test(text))p.classList.add('ayah-p');""")
R("""const RX_H=/""","""const RX_AYAH_P=/^\\s*﴿[^﴾]{8,}﴾\\s*(?:\\[[^\\]]{0,40}\\]|\\([^)]{0,40}\\))?[\\s.،]*$/;
const RX_H=/""")

# resume by paragraph, not by fraction (survives font-size changes)
R("""  clearTimeout(posT);posT=setTimeout(()=>{const id=current.slice(2);if(BYID[id]&&BYID[id].n>4000){readPos[id]=f;ls.set('qutoof-pos',JSON.stringify(readPos))}},400);""","""  clearTimeout(posT);posT=setTimeout(()=>{const id=current.slice(2);if(!(BYID[id]&&BYID[id].n>4000))return;
    const ps=art.querySelectorAll('p');let i=0;for(;i<ps.length;i++)if(ps[i].getBoundingClientRect().bottom>8)break;
    readPos[id]={i,f};ls.set('qutoof-pos',JSON.stringify(readPos))},400);""")
R("""  const f=readPos[id];
  if(f>0.03&&f<0.97&&!isRead(id)){requestAnimationFrame(()=>{scrollTo(0,f*(document.documentElement.scrollHeight-innerHeight));toast('تابعت من حيث توقفت')})}else scrollTo(0,0);""","""  const rp=readPos[id],f=typeof rp==='number'?rp:rp&&rp.f;
  if(f>0.03&&f<0.97&&!isRead(id)){requestAnimationFrame(()=>{const p=rp&&rp.i!=null&&art.querySelectorAll('p')[rp.i];if(p)p.scrollIntoView({block:'start'});else scrollTo(0,f*(document.documentElement.scrollHeight-innerHeight));toast('تابعت من حيث توقفت')})}else scrollTo(0,0);""")

# --- review: optional typed recall + highlight cloze ---
R("""let reviewQueue=null; const revealed=new Set();""","""let reviewQueue=null; const revealed=new Set(), typed=new Map();
function cloze(t){const w=t.trim().split(/\\s+/);if(w.length<4)return null;const k=Math.min(6,Math.max(2,Math.ceil(w.length*.3)));return w.slice(0,k).join(' ')+' ……'}""")
R("""      open?null:el('p',{class:'muted',style:'margin:0'},'ما الفكرة التي تذكرها من هذا المنشور؟'),
      open?[takeOf(id)?""","""      open?null:(()=>{const cz=!takeOf(id)&&hl.length?cloze(hl[0][4]):null;return el('p',{class:'muted',style:'margin:0'},cz?['أكمل ما ظلّلته: ',el('q',{class:'cz'},cz)]:'ما الفكرة التي تذكرها من هذا المنشور؟')})(),
      open?null:el('input',{class:'take',type:'text',maxlength:'220','aria-label':'اكتب ما تذكره (اختياري)',placeholder:'اكتب ما تذكره (اختياري)',value:typed.get(id)||'',oninput:e=>typed.set(id,e.target.value)}),
      open&&typed.get(id)?el('p',{class:'mine'},'ما كتبتَ: '+typed.get(id)):null,
      open?[takeOf(id)?""")
R("""open?[takeOf(id)?el('p',{class:'takeaway'},'الفائدة: '+takeOf(id)):null,""","""open?[takeOf(id)?el('p',{class:'takeaway'},(typed.get(id)?'قارن بما حفظت: ':'الفائدة: ')+takeOf(id)):null,""")
open(p,'w',encoding='utf8').write(s)
print('ok')
