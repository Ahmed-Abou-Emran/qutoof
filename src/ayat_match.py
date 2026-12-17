# Map each ﴿...﴾ quote (per post) to Quran verse refs SSSAAA for recitation audio.
# Output ayat.json {"<postId>|<skeleton>": "SSSAAA,..."} only for quotes that are most of their verse(s).
import json,glob,re,bisect,sys
Q=json.load(open(sys.argv[1]))['data']['surahs']
DIA=re.compile(r'[ؐ-ًؚ-ٰٟۖ-ۭـ﻿]')
def sk(t):
  t=DIA.sub('',t);t=re.sub(r'[أإآٱءؤئاىيوة]','',t);return re.sub(r'[^ء-ي]','',t)
big=[];starts=[];refs=[];pos=0;AY={}
for s in Q:
  for a in s['ayahs']:
    r='%03d%03d'%(s['number'],a['numberInSurah']);x=sk(a['text'])
    starts.append(pos);refs.append(r);big.append(x);AY[r]=x;pos+=len(x)
B=''.join(big)
def nm(t):return re.sub(r'\s|سورة|ال','',DIA.sub('',t)).replace('ة','ه').replace('أ','ا').replace('إ','ا').replace('ى','ي')
SUR={nm(s['name']):s['number'] for s in Q}
AR=str.maketrans('٠١٢٣٤٥٦٧٨٩','0123456789')
def span(i,n):a=bisect.bisect_right(starts,i)-1;b=bisect.bisect_right(starts,i+n-1)-1;return refs[a:b+1]
def cands(k):
  out=[];i=B.find(k)
  while i>=0:out.append(span(i,len(k)));i=B.find(k,i+1)
  return out
WORDS={}
for su in Q:
  for a in su['ayahs']:
    r='%03d%03d'%(su['number'],a['numberInSurah']);WORDS[r]=[w for w in a['text'].replace('\ufeff','').split() if re.search(r'[\u0621-\u064A]',w)]
def clip(k,rs):
  # quote skeleton k spans ayahs rs; return [[ref,firstWord,lastWord],...] (1-based word numbers)
  joined=''.join(AY[r] for r in rs);i=joined.find(k);e=i+len(k);out=[];off=0
  for r in rs:
    ws=WORDS[r];cum=[];c=0
    for w in ws:c+=len(sk(w));cum.append(c)
    a0=max(i-off,0);a1=min(e-off,cum[-1] if cum else 0)
    if a1>a0:
      fw=next(j for j,x in enumerate(cum) if x>a0)+1;lw=next(j for j,x in enumerate(cum) if x>=a1)+1
      out.append([r,fw,lw,len(ws)])
    off+=len(AY[r])
  return out
def num(r):return int(r[:3]),int(r[3:])
res={};stat={}
for f in sorted(glob.glob(sys.argv[2]+'/books/p?-0?.json')):
  for p in json.load(open(f)):
    occ=[]
    for b in p['b']:
      for l in b['p']:
        if l.startswith('\x00'):continue
        for m in re.finditer(r'﴿([^﴾]*)﴾',l):occ.append((m.group(1),l[m.end():m.end()+40]))
    got={}
    for q,after in occ:   # pass 1: citations + unique
      k=sk(q)
      if len(k)<6:continue
      cs=cands(k)
      if not cs:continue
      c=re.match(r'\s*[\[(]\s*([^\]:)]+?)\s*[:،]\s*([0-9٠-٩]+)',after)
      if c:
        sn=SUR.get(nm(c.group(1)));an=int(c.group(2).translate(AR))
        hit=[x for x in cs if sn and any(num(r)==(sn,an) for r in x)]
        if hit:got[k]=(hit[0],'cite');continue
      if len(cs)==1:got[k]=(cs[0],'ok')
    near=[num(r) for v,_ in got.values() for r in v]
    for q,after in occ:   # pass 2: repeated phrases resolved by a nearby verse in the same post
      k=sk(q)
      if k in got or len(k)<6:continue
      cs=cands(k)
      hit=[x for x in cs if any(num(r)[0]==s0 and abs(num(r)[1]-a0)<=5 for r in x for s0,a0 in near)]
      if len(hit)>=1:got[k]=(hit[0],'near')
    for k,(rs,how) in got.items():
      stat[how]=stat.get(how,0)+1
      res[p['id']+'|'+k]=clip(k,rs)
json.dump(res,open(sys.argv[3],'w'),ensure_ascii=False,separators=(',',':'))
allr=sorted({x[0] for v in res.values() for x in v})
open(sys.argv[4],'w').write('\n'.join(allr))
print(stat,'playable quotes',len(res),'ayahs',len(allr))
