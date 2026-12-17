import sys
p=sys.argv[1]; s=open(p,encoding='utf8').read()
def R(a,b):
    global s
    n=s.count(a); assert n==1,(n,a[:80]); s=s.replace(a,b)
lines=s.split('\n')
st=next(i for i,l in enumerate(lines) if l.strip()=='let nt;')
en=next(i for i,l in enumerate(lines) if "el('label',{for:'note-'+id},'ملاحظتك'),ta));" in l)
lines[st:en+1]=["""  let nt;
  const ta=el('textarea',{id:'note-'+id,placeholder:'سؤال بقي معك، أو ما تريد أن تعود إليه…',oninput:e=>{setNote(id,e.target.value);clearTimeout(nt);nt=setTimeout(()=>markDirty(p.k+'-n'),600)},onblur:()=>{clearTimeout(nt);markDirty(p.k+'-n')}});
  ta.value=noteOf(id);
  v.append(reflectCard(id,p,org,g));
  v.append(el('div',{class:'note'},el('label',{for:'note-'+id},'ملاحظة أو سؤال (اختياري)'),ta));"""]
s='\n'.join(lines)

R("""const nudged=new Set();""","""const nudged=new Set(), understood=new Map(), editing=new Set();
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
      oninput:e=>{setTake(id,e.target.value.replace(/\\n/g,' '));clearTimeout(ft);ft=setTimeout(()=>markDirty(p.k+'-n'),600)},onblur:()=>{clearTimeout(ft);markDirty(p.k+'-n')}});
    fi.value=t;
    const save=el('button',{type:'button',class:'primary',onclick:()=>{if(!fi.value.trim()){fi.focus();toast('اكتب ولو كلمات قليلة');return}setTake(id,fi.value.trim());markDirty(p.k+'-n');editing.delete(id);nudged.add(id);draw();toast('حُفظت فائدتك')}},'احفظ الفائدة');
    box.append(el('label',{for:'take-'+id,class:'ask'},R.ask),
      el('div',{class:'starts','aria-label':'ابدأ بـ'},R.starts.map(sx=>el('button',{type:'button',class:'chip soft',onclick:()=>{if(!fi.value.trim()){fi.value=sx}fi.focus();fi.setSelectionRange(fi.value.length,fi.value.length)}},sx.trim()+'…'))),
      fi,el('div',{class:'row'},save,t?null:el('span',{class:'meta'},'تظهر لك في المراجعة بعد يوم.')));
    if(focus)setTimeout(()=>fi.focus({preventScroll:false}),0);
  };
  draw();box.redraw=draw;return box;
}""")
R("""    const f=$('#take-'+id);if(f){const box=f.closest('.note');box.classList.add('nudge');const h=box.querySelector('.hint');if(h)h.textContent='قبل أن تمضي: الفكرة في سطر، بكلماتك؟ أو اضغط «تمّ» مرة أخرى للمتابعة.';box.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}""",
"""    const box=$('#reflect');if(box){box.classList.add('nudge');if(!box.querySelector('.skip'))box.append(el('p',{class:'meta skip'},'أو اضغط «تمّ» مرة أخرى للمتابعة دون كتابة.'));box.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}""")
R("""btn('notes',null,'فائدة',gl('✎'),()=>{const f=$('#take-'+id);if(f){f.scrollIntoView({block:'center'});f.focus({preventScroll:true})}}),""",
"""btn('notes',null,'فائدة',gl('✎'),()=>{const b=$('#reflect');if(!b)return;if(takeOf(id)&&!editing.has(id)){b.scrollIntoView({block:'center'});return}if(!understood.get(id))understood.set(id,'clear');b.redraw();b.scrollIntoView({block:'center'});const f=$('#take-'+id);if(f)f.focus({preventScroll:true})}),""")
open(p,'w',encoding='utf8').write(s); print('ok')
