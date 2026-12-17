import zipfile,re,sys,os,html,json,hashlib,collections
SRC='drive/docx'; OUT=sys.argv[1]
TOPICS=['الإباحية شر كبير','التكتيكات في التعامل مع الحربايات','المرار الطافح','قطوف حول الأخلاق','قطوف حول البيوت','قطوف في الخصومات','قطوف منوعة']
os.makedirs(OUT+'/books',exist_ok=True); os.makedirs(OUT+'/img',exist_ok=True)
SEP=[('sheikh',re.compile(r'^#{5,}$')),('sheikh',re.compile(r'^[ـ_]{5,}$')),('follower',re.compile(r'^\*{3,}$')),('reply',re.compile(r'^[.….]{6,}$'))]
TAG=re.compile(r'#[^\s#]+')
def paras(f):
    z=zipfile.ZipFile(os.path.join(SRC,f))
    x=z.read('word/document.xml').decode()
    rels=dict(re.findall(r'Id="([^"]+)"[^>]*?Target="([^"]+)"',z.read('word/_rels/document.xml.rels').decode()))
    sizes={i.filename:i.file_size for i in z.infolist()}
    out=[]
    for p in re.findall(r'<w:p[ >].*?</w:p>|<w:p/>',x,re.S):
        t=''
        for m in re.finditer(r'<w:t(?: [^>]*)?>([^<]*)</w:t>|<w:br/>|r:embed="([^"]+)"',p):
            if m.group(1) is not None: t+=html.unescape(m.group(1))
            elif m.group(2):
                tgt='word/'+rels.get(m.group(2),'')
                if sizes.get(tgt,0)>3000:
                    name=f.replace('_','-')+'-'+os.path.basename(tgt)
                    open(OUT+'/img/'+name,'wb').write(z.read(tgt))
                    out.append('\x00IMG:'+name)
            else: t+='\n'
        out.append(t.rstrip())
    return out
stats={}; index=[]
for part in (1,2):
  for ti,topic in enumerate(TOPICS):
    f=f'p{part}_{ti+1:02d}'; L=paras(f); f=f.replace('_','-')
    # group into posts on >=4 blanks
    posts=[];cur=[];blank=0
    for l in L+['']*5:
        if l.strip()=='':
            blank+=1
            if blank>=4 and cur: posts.append(cur);cur=[]
            continue
        blank=0; cur.append(l.strip())
    book=[]; seen=collections.Counter()
    for pl in posts:
        blocks=[{'t':'post','p':[]}]; tags=[]
        for l in pl:
            hit=next((k for k,r in SEP if r.match(l)),None)
            if hit: blocks.append({'t':hit,'p':[]}); continue
            toks=TAG.findall(l)
            if re.fullmatch(r'(#[^\s#]+\s*)+',l) and not any(t.endswith(':') for t in toks): tags+=toks; continue
            if toks and not l.startswith('\x00'): tags+=[t for t in toks if not t.endswith(':')]
            blocks[-1]['p'].append(l)
        blocks=[b for b in blocks if b['p']]
        if not blocks: continue
        first=next((x for x in blocks[0]['p'] if not x.startswith('\x00')),'')
        key=hashlib.sha1(('\n'.join(blocks[0]['p'])[:400]).encode()).hexdigest()[:10]
        seen[key]+=1
        if seen[key]>1: key+=f'-{seen[key]}'
        chars=sum(len(x) for b in blocks for x in b['p'])
        title=re.sub(r'\s+',' ',first)[:110]
        book.append({'id':key,'tags':sorted(set(re.sub(r'[).:،,]+$','',t.replace('_',' ').strip('#')).strip() for t in tags)-{''}),'b':blocks})
        index.append({'id':key,'k':f,'ti':title,'tags':book[-1]['tags'],'n':chars,'c':sum(1 for b in blocks if b['t']!='post')})
    json.dump(book,open(f'{OUT}/books/{f}.json','w'),ensure_ascii=False,separators=(',',':'))
    stats[f]=(topic,len(book))
json.dump({'topics':TOPICS,'posts':index},open(OUT+'/index.json','w'),ensure_ascii=False,separators=(',',':'))
for k,v in stats.items(): print(k,v)
print('total',len(index))
