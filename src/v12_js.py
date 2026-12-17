import sys
p=sys.argv[1]; s=open(p,encoding='utf8').read()
def R(a,b):
    global s
    n=s.count(a); assert n==1,(n,a[:90]); s=s.replace(a,b)
lines=s.split('\n')
i=next(k for k,l in enumerate(lines) if l.startswith('function addHL('))
assert lines[i+4].startswith('  b.h[id]=out;') and lines[i+5].startswith('function removeHL(')
lines[i:i+6]=["""// Highlights: [block, para, start, end, text, group]. One selection = one group, so it is removed as a whole.
const sortHL=l=>l.sort((a,c)=>a[0]-c[0]||a[1]-c[1]||a[2]-c[2]);
const postOf=id=>BOOKS[kOf(id)]&&BOOKS[kOf(id)].find(x=>x.id===id);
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
function removeHL(id,groups){const k=kOf(id),b=bk(k);const list=fillGroups(id,(b.h[id]||[]).map(x=>x.slice())).filter(x=>!groups.includes(x[5]));if(list.length)b.h[id]=list;else delete b.h[id];markDirty(k+'-h')}"""]
s='\n'.join(lines)

# re-anchor keeps the group, then fill legacy groups
R("""  return hlOf(id).map(x=>{const para=post.b[x[0]]&&post.b[x[0]].p[x[1]];if(para&&para.slice(x[2],x[3])===x[4])return x;
    for(let bi=0;bi<post.b.length;bi++)for(let pi=0;pi<post.b[bi].p.length;pi++){const at=post.b[bi].p[pi].indexOf(x[4]);if(at>=0)return [bi,pi,at,at+x[4].length,x[4]]}return null}).filter(Boolean);""",
"""  return fillGroups(id,hlOf(id).map(x=>{const para=post.b[x[0]]&&post.b[x[0]].p[x[1]];if(para&&para.slice(x[2],x[3])===x[4])return x.slice();
    for(let bi=0;bi<post.b.length;bi++)for(let pi=0;pi<post.b[bi].p.length;pi++){const at=post.b[bi].p[pi].indexOf(x[4]);if(at>=0)return [bi,pi,at,at+x[4].length,x[4],x[5]]}return null}).filter(Boolean));""")

# marks carry their group(s)
R("""  const rs=ranges.map(r=>[Math.max(0,r[2]),Math.min(text.length,r[3])]).filter(r=>r[1]>r[0]).sort((a,b)=>a[0]-b[0]);
  const merged=[];for(const r of rs){const l=merged[merged.length-1];if(l&&r[0]<=l[1])l[1]=Math.max(l[1],r[1]);else merged.push(r.slice())}
  let pos=0;
  for(const [s,e] of merged){p.append(text.slice(pos,s));p.append(el('mark',{class:'hlt',tabindex:'0',role:'button','aria-label':'تظليل؛ اضغط لإزالته','data-s':s,'data-e':e},text.slice(s,e)));pos=e}""",
"""  const rs=ranges.map(r=>[Math.max(0,r[2]),Math.min(text.length,r[3]),[String(r[5])]]).filter(r=>r[1]>r[0]).sort((a,b)=>a[0]-b[0]);
  const merged=[];for(const r of rs){const l=merged[merged.length-1];if(l&&r[0]<=l[1]){l[1]=Math.max(l[1],r[1]);for(const g of r[2])if(!l[2].includes(g))l[2].push(g)}else merged.push([r[0],r[1],r[2].slice()])}
  let pos=0;
  for(const [s,e,gs] of merged){p.append(text.slice(pos,s));p.append(el('mark',{class:'hlt',tabindex:'0',role:'button','aria-label':'تظليل؛ اضغط لإزالته','data-g':gs.join(',')},text.slice(s,e)));pos=e}""")

# selection: clamp to the article, snap to whole words, one group per selection
R("""  if(!art.contains(range.commonAncestorContainer))return;
  const pieces=[];""","""  const pieces=[],gid=Date.now().toString(36);""")
R("""    const t=p.textContent.slice(s,e);if(t.trim())pieces.push([+p.dataset.b,+p.dataset.i,s,e,t]);""",
"""    const [ws,we]=snapWords(p.textContent,s,e);const t=p.textContent.slice(ws,we);if(t.trim())pieces.push([+p.dataset.b,+p.dataset.i,ws,we,t,gid]);""")
R("""const offsetIn=""","""const WB=/[\\s\\u060C\\u061B\\u061F.,!?:;«»"()\\[\\]﴿﴾=]/;
function snapWords(text,s,e){ // never cut a word: a partial mark breaks Arabic letter joining and misses what was meant
  while(s>0&&!WB.test(text[s-1]))s--;while(e<text.length&&!WB.test(text[e]))e++;
  while(s<e&&/\\s/.test(text[s]))s++;while(e>s&&/\\s/.test(text[e-1]))e--;return [s,e]}
const offsetIn=""")

# tap a mark: show the whole highlight it belongs to, remove it as one
R("""  showBar('إزالة هذا التظليل',()=>{removeHL(id,+p.dataset.b,+p.dataset.i,+m.dataset.s,+m.dataset.e);hideBar();redrawArticle(id);toast('أُزيل التظليل')});""",
"""  const gs=(m.dataset.g||'').split(',');
  const all=[...art.querySelectorAll('mark.hlt')].filter(x=>(x.dataset.g||'').split(',').some(g=>gs.includes(g)));
  art.querySelectorAll('mark.pick').forEach(x=>x.classList.remove('pick'));all.forEach(x=>x.classList.add('pick'));
  showBar(all.length>1?'إزالة هذا التظليل كاملًا':'إزالة هذا التظليل',()=>{removeHL(id,gs);hideBar();redrawArticle(id);toast('أُزيل التظليل')});""")
R("""function hideBar(){hlBar.hidden=true;""","""function hideBar(){document.querySelectorAll('mark.pick').forEach(x=>x.classList.remove('pick'));hlBar.hidden=true;""")

# lists and counts use whole highlights
R("""hl.length?el('div',{class:'quotes'},hl.map(x=>el('blockquote',{style:""","""hl.length?el('div',{class:'quotes'},hlQuotes(id).map(x=>el('blockquote',{style:""")
R("""overflow-wrap:anywhere'},x[4]))):null,""","""overflow-wrap:anywhere'},x))):null,""")
R("""    for(const x of hl.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]))out.push('  «'+x[4].trim()+'»');""","""    for(const q of hlQuotes(id))out.push('  «'+q+'»');""")
R("""cloze(hl[0][4])""","""cloze(hlQuotes(id)[0])""")
R("""hl.length?el('div',{class:'quotes'},hl.map(x=>el('blockquote',{class:'q'},x[4]))):null,""","""hl.length?el('div',{class:'quotes'},hlQuotes(id).map(x=>el('blockquote',{class:'q'},x))):null,""")
open(p,'w',encoding='utf8').write(s);print('ok')
