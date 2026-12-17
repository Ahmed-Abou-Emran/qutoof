# Split large book files into ~250 KB parts; index.json posts get f="<k>.<n>". Re-run after every rebuild.
import json,os,sys
d=sys.argv[1]  # site dir
ix=json.load(open(d+'/index.json'))
LIM=250_000
F={}
for k in sorted({p['k'] for p in ix['posts']}):
  path=f'{d}/books/{k}.json';raw=open(path,'rb').read()
  if len(raw)<=400_000:continue
  posts=json.loads(raw);parts=[[]];size=0
  for p in posts:
    n=len(json.dumps(p,ensure_ascii=False).encode())
    if parts[-1] and size+n>LIM:parts.append([]);size=0
    parts[-1].append(p);size+=n
  for i,pt in enumerate(parts,1):
    json.dump(pt,open(f'{d}/books/{k}.{i}.json','w'),ensure_ascii=False,separators=(',',':'))
    for p in pt:F[p['id']]=f'{k}.{i}'
  print(k,len(raw),'->',len(parts),'parts')
for p in ix['posts']:
  if p['id'] in F:p['f']=F[p['id']]
  else:p.pop('f',None)
json.dump(ix,open(d+'/index.json','w'),ensure_ascii=False,separators=(',',':'))
