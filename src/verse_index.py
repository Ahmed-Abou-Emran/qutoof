# Build vindex.json: every Qur'an verse a post quotes (with or without ﴿﴾), verse ref -> [post ids].
# Unbracketed quotes count only when a run of >=5 words matches >=60% of one verse (>=24 letters), to avoid common phrases.
import json,glob,re,bisect,sys,collections
Q=json.load(open(sys.argv[1]))['data']['surahs']
DIA=re.compile('[ؐ-ًؚ-ٰٟۖ-ۭـ﻿]')
def sk(t):
  t=DIA.sub('',t);t=re.sub('[\u0623\u0625\u0622\u0671\u0621\u0624\u0626\u0627\u0649\u064A\u0648\u0629]','',t);return re.sub('[^\u0621-\u064A]','',t)
starts=[];refs=[];big=[];AY={};pos=0;NAME={}
for s in Q:
  NAME[s['number']]=s['name']
  for a in s['ayahs']:
    r='%03d%03d'%(s['number'],a['numberInSurah']);x=sk(a['text'])
    starts.append(pos);refs.append(r);big.append(x);AY[r]=x;pos+=len(x)
B=''.join(big)
def span(i,n):a=bisect.bisect_right(starts,i)-1;b=bisect.bisect_right(starts,i+n-1)-1;return refs[a:b+1]
STOP={sk(x) for x in ['بسم الله الرحمن الرحيم','الحمد لله رب العالمين','إنا لله وإنا إليه راجعون','لا حول ولا قوة إلا بالله','حسبنا الله ونعم الوكيل','والله أعلم','إن شاء الله']}
idx=collections.defaultdict(set);how=collections.Counter();samples=[]
for f in sorted(glob.glob(sys.argv[2]+'/p?-0?.json')):
  d=json.load(open(f));P=d['posts'] if isinstance(d,dict) else d
  for p in P:
    for b in p['b']:
      if b['t'] not in('post','sheikh','reply'):continue
      for l in b['p']:
        if l[:1]=='\x00':continue
        found=set()
        for m in re.findall(r'﴿([^﴾]+)﴾|\{([^{}]{6,400})\}',l):
          m=m[0] or m[1]
          k=sk(m)
          if len(k)>=8:
            i=B.find(k)
            if i>=0 and len(k)<20 and B.find(k,i+1)>=0:i=-1   # a short phrase found in several verses can't name one
            if i>=0:
              for r in span(i,len(k)):found.add(r)
              how['bracket']+=1
        rest=re.sub(r'﴿[^﴾]+﴾|\{[^{}]{6,400}\}',' ',l);w=rest.split()
        i=0
        while i<len(w):
          best=None
          for j in range(min(len(w),i+60),i+4,-1):
            k=sk(' '.join(w[i:j]))
            if len(k)<24 or k in STOP:continue
            pos_=B.find(k)
            if pos_<0:continue
            rs=span(pos_,len(k))
            cover=len(k)/sum(len(AY[r]) for r in rs)
            if cover>=0.6 or len(k)>=60:best=(j,rs,k);break
          if best:
            j,rs,k=best;found.update(rs);how['plain']+=1
            if len(samples)<25:samples.append((' '.join(w[i:j])[:90],rs))
            i=j
          else:i+=1
        for r in found:idx[r].add(p['id'])
out={r:sorted(v) for r,v in sorted(idx.items())}
TXT={}
for su in Q:
  for a in su['ayahs']:
    r='%03d%03d'%(su['number'],a['numberInSurah'])
    if r in out:TXT[r]=re.sub('[\u06D6-\u06ED]','',a['text'].replace('\ufeff','')).replace('  ',' ').strip()
nm=lambda t:DIA.sub('',t).replace('\u0671','\u0627').replace('ال عمران','آل عمران')
json.dump({'names':{str(k):nm(v) for k,v in NAME.items() if any(r.startswith('%03d'%k) for r in out)},'v':out,'t':TXT},open(sys.argv[3],'w'),ensure_ascii=False,separators=(',',':'))
print('verses',len(out),'post refs',sum(len(v) for v in out.values()),dict(how))
for s in samples:print(s)
