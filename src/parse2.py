import zipfile,re,sys,os,html,json,hashlib,collections
SRC='drive/docx'; OUT=sys.argv[1]
TOPICS=['الإباحية شر كبير','التكتيكات في التعامل مع الحربايات','المرار الطافح','قطوف حول الأخلاق','قطوف حول البيوت','قطوف في الخصومات','قطوف منوعة']
os.makedirs(OUT+'/books',exist_ok=True); os.makedirs(OUT+'/img',exist_ok=True)
HR='\x00HR'
TAG=re.compile(r'#[^\s#]+')
def is_tagline(l):
    toks=TAG.findall(l)
    return bool(toks) and re.fullmatch(r'(#[^\s#]+\s*)+',l) and not any(t.endswith(':') for t in toks)
def paras(f):
    z=zipfile.ZipFile(os.path.join(SRC,f))
    x=z.read('word/document.xml').decode()
    rels=dict(re.findall(r'Id="([^"]+)"[^>]*?Target="([^"]+)"',z.read('word/_rels/document.xml.rels').decode()))
    sizes={i.filename:i.file_size for i in z.infolist()}
    out=[]
    for p in re.findall(r'<w:p(?: [^>]*)?/>|<w:p[ >].*?</w:p>',x,re.S):
        if p.endswith('/>') and '</w:p>' not in p: out.append(''); continue
        t=''; imgs=[]
        for m in re.finditer(r'<w:t(?: [^>]*)?>([^<]*)</w:t>|<w:br/>|<w:drawing>.*?</w:drawing>|<w:pict>.*?</w:pict>',p,re.S):
            g=m.group(0)
            if m.group(1) is not None: t+=html.unescape(m.group(1))
            elif g.startswith('<w:br'): t+='\n'
            else:
                emb=re.search(r'r:(?:embed|id)="([^"]+)"',g); descr=re.search(r'descr="([^"]*)"',g)
                tgt='word/'+rels.get(emb.group(1),'') if emb else ''
                if sizes.get(tgt,0)>3000:
                    name=f.replace('_','-')+'-'+os.path.basename(tgt)
                    open(OUT+'/img/'+name,'wb').write(z.read(tgt)); imgs.append('\x00IMG:'+name)
                elif descr and descr.group(1).strip() and len(descr.group(1))<=8: t+=html.unescape(descr.group(1))
        out.extend(imgs); out.append(t.rstrip())
    return out
def letters(s): return re.sub(r'[^ء-ي]','',s)
def make_id(k,body):
    txt=''.join(l for l in body if not l.startswith('\x00') and not is_tagline(l))
    return hashlib.sha1((k+'|'+letters(txt)[:300]).encode()).hexdigest()[:10]
def title_of(body):
    lines=[re.sub(r'\s+',' ',l).strip() for l in body if not l.startswith('\x00') and not is_tagline(l) and l.strip()]
    if not lines: return '(بدون عنوان)'
    t=lines[0]
    if (len(t)<25 or t.endswith(':')) and len(lines)>1: t=t+' — '+lines[1]
    return t if len(t)<=110 else t[:110].rsplit(' ',1)[0]+'…'
index=[];stats={}
for part in (1,2):
  for ti,topic in enumerate(TOPICS):
    f=f'p{part}_{ti+1:02d}'; L=paras(f); k=f.replace('_','-')
    posts=[];cur=[];blank=0
    for l in L+['']*5:
        if l.strip()=='':
            blank+=1
            if blank>=3 and cur: posts.append(cur);cur=[]
            continue
        blank=0; cur.append(l.strip())
    book=[];seen=collections.Counter()
    for pl in posts:
        blocks=[{'t':'post','p':[]}]; started=False
        for l in pl:
            if re.fullmatch(r'#{5,}',l): blocks.append({'t':'sheikh','p':[]}); started=True; continue
            if re.fullmatch(r'\*{3,}',l): blocks.append({'t':'follower','p':[]}); started=True; continue
            if re.fullmatch(r'[ـ_]{5,}',l):
                if started: blocks.append({'t':'sheikh' if blocks[-1]['t'] in('sheikh','post') else 'sheikh','p':[]})
                else: blocks[-1]['p'].append(HR)
                continue
            if re.fullmatch(r'[.….]{6,}',l):
                if blocks[-1]['t']=='follower': blocks.append({'t':'reply','p':[]})
                else: blocks[-1]['p'].append(HR)
                continue
            if re.fullmatch(r'[-=\s]{3,}',l) and re.search(r'[-=]{3}',l): blocks[-1]['p'].append(HR); continue
            blocks[-1]['p'].append(l)
        tags=[]
        for b in blocks:
            # trailing hashtag-only lines become tags; others stay in text
            while b['p'] and (is_tagline(b['p'][-1]) or b['p'][-1]==HR):
                l=b['p'].pop()
                if l!=HR and b['t'] in('post','sheikh'): tags+=TAG.findall(l)
            while b['p'] and b['p'][0]==HR: b['p'].pop(0)
            if b['t'] in('post','sheikh'):
                for l in b['p']:
                    if not l.startswith('\x00'): tags+=[t for t in TAG.findall(l) if not t.endswith(':')]
        blocks=[b for b in blocks if b['p']]
        if not blocks: continue
        if blocks[0]['t']!='post': blocks[0]['t']='post'
        pid=make_id(k,blocks[0]['p']); seen[pid]+=1
        if seen[pid]>1: pid+=f'-{seen[pid]}'
        tg=sorted(set(re.sub(r'[).:،,؛]+$','',t.replace('_',' ').strip('#')).strip() for t in tags)-{''})
        chars=sum(len(x) for b in blocks for x in b['p'] if not x.startswith('\x00'))
        book.append({'id':pid,'tags':tg,'b':blocks})
        index.append({'id':pid,'k':k,'ti':title_of(blocks[0]['p']),'tags':tg,'n':chars,'c':sum(1 for b in blocks if b['t']!='post')})
    json.dump(book,open(f'{OUT}/books/{k}.json','w'),ensure_ascii=False,separators=(',',':'))
    stats[k]=len(book)
json.dump({'topics':TOPICS,'posts':index},open(OUT+'/index.json','w'),ensure_ascii=False,separators=(',',':'))
print(stats,'total',len(index))
