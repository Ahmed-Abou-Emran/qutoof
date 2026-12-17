import json,collections
CH={1:'فهم النفوس: فطرة الرجل والمرأة',2:'الأخلاق وتزكية النفس',3:'قبل الزواج: الاختيار والخطبة',4:'الأصهار والأهل',5:'القوامة وصلاح الأزواج',6:'العلاقة الزوجية',7:'حماية البيت والزوجة',8:'الأبناء والتربية',9:'الخصومات وإصلاح ذات البين',10:'مفاسد العصر: الإباحية والشذوذ',11:'ردود ونقد: النسوية والريدبيل',12:'متفرقات'}
chap={};moves={}
for g in ['5','2','3','7','8','11','1-4-6','9-10-12']:
    o=json.load(open(f'order/out_{g}.json'))
    for c,secs in o['chapters'].items(): chap[int(c)]=[{'title':s['title'],'ids':list(s['ids'])} for s in secs]
    moves.update(o['move'])
DEST={'eb5277f0a3':(12,'فساد العصر'),'f47c9733f9':(12,'فساد العصر'),'db13c4e798':(12,'فساد العصر'),'55d3dfe7a5':(12,'فساد العصر'),'e4c142d94e':(12,'فساد العصر'),'49e14f9983':(12,'فساد العصر'),'e18b51383f':(12,'فساد العصر'),'f0f416f9a6':(12,'فساد العصر'),'6f521ce318':(12,'فساد العصر'),'b68d3da377':(12,'فساد العصر'),
'c133224a07':(12,'عن الصفحة'),'3af7a16740':(3,'اختيار الزوج ودور'),'f890e888c1':(11,'الرد على النسوية'),'cc11d85a4c':(11,'الرد على النسوية'),'831dc8ec33':(5,'معنى القوامة'),'5d1194695d':(3,'الزواج: مقاصده'),'16ea8419fa':(3,'الرؤية الشرعية'),'86ddeda032':(2,'الفهم والاحتكاك'),'0d12c18ec0':(2,'الفهم والاحتكاك'),'ba25c91442':(7,'حماية الزوجة من صحبة'),'aba78de4d7':(8,'من منهجي')}
assert set(DEST)==set(moves),(set(moves)^set(DEST))
for pid,(c,sec) in DEST.items():
    assert moves[pid]==c,(pid,moves[pid],c)
    s=[s for s in chap[c] if s['title'] and s['title'].startswith(sec)]; assert len(s)==1,(pid,sec)
    s[0]['ids'].append(pid)
idx=json.load(open('site2/index.json'));P={p['id']:p for p in idx['posts']}
allids=[i for c in sorted(chap) for s in chap[c] for i in s['ids']]
assert sorted(allids)==sorted(P) and len(allids)==len(set(allids)),len(allids)
M=json.load(open('classify/merged.json'))
home={i:c for c in chap for s in chap[c] for i in s['ids']}
book=[]
for c in range(1,13):
    also=[i for i in allids if c in (M[i].get('also') or []) and home[i]!=c]
    book.append({'key':str(c),'title':CH[c],'sections':chap[c],'also':also})
T=idx['topics'];byk=collections.defaultdict(list)
for p in idx['posts']: byk[p['k']].append(p['id'])
time=[{'key':pt,'title':'الجزء الأول · ٢٠٢٣–٢٠٢٥' if pt=='p1' else 'الجزء الثاني · ٢٠٢٦','sections':[{'title':T[i],'ids':byk[f'{pt}-{i+1:02d}']} for i in range(7) if byk[f'{pt}-{i+1:02d}']]} for pt in ('p1','p2')]
PRI=['قطوف حول العلاقة','قطوف في حماية الزوجة','قطوف في حماية المرأة','قطوف حول الأصهار','قطوف حول الخطبة','قطوف حول الأبناء','قطوف في النفوس السوية','قطوف حول الوعي','قطوف في صلاح الأزواج','التكتيكات في التعامل مع الحربايات','المرار الطافح','الإباحية شر كبير','قطوف حول الأخلاق','قطوف في الخصومات']
grp=collections.defaultdict(list);untag=collections.defaultdict(list)
for i in allids:
    t=next((x for x in PRI if x in P[i]['tags']),None)
    if t: grp[t].append(i)
    else: untag[home[i]].append(i)
tags=[]
for n,t in enumerate([x for x in PRI if len(grp[x])>=5]):
    tags.append({'key':str(n+1),'title':t,'sections':[{'title':None,'ids':grp[t]}]})
small=[i for x in PRI if 0<len(grp[x])<5 for i in grp[x]]
untag_secs=[{'title':CH[c],'ids':untag[c]} for c in range(1,13) if untag[c]]
if small: untag_secs.append({'title':'وسوم أخرى','ids':small})
tags.append({'key':'none','title':'منشورات بلا وسم','sections':untag_secs})
src=[{'key':k,'title':T[int(k[3:])-1]+' · '+('الجزء الأول' if k[:2]=='p1' else 'الجزء الثاني'),'sections':[{'title':None,'ids':byk[k]}]} for pt in ('p1','p2') for k in sorted(byk) if k[:2]==pt]
orgs={'orgs':[
 {'key':'book','name':'ترتيب الكتاب','hint':'رتّبناه كتابًا يُقرأ من أوله: من فهم النفوس والأخلاق، إلى الخطبة والزواج والأبناء، ثم الخصومات والردود. لكل منشور باب واحد، ويظهر في الأبواب القريبة منه تحت «انظر أيضًا».','groups':book},
 {'key':'time','name':'زمن النشر','hint':'ترتيب تقريبي: المنشورات بلا تواريخ، فهذا ترتيب الجامع داخل كل قسم، والجزء الأول (٢٠٢٣–٢٠٢٥) قبل الثاني (٢٠٢٦).','groups':time},
 {'key':'tags','name':'الموضوعات','hint':'حسب وسوم الشيخ نفسه في منشوراته، والمنشورات التي بلا وسم مجمّعة حسب أبواب الكتاب.','groups':tags},
 {'key':'src','name':'أقسام الجامع','hint':'كما رتّبها جامع الملفات: سبعة أقسام، لكل قسم جزآن.','groups':src}]}
for o in orgs['orgs']:
    ids=[i for g in o['groups'] for s in g['sections'] for i in s['ids']]
    assert sorted(ids)==sorted(P),(o['key'],len(ids))
json.dump(orgs,open('site2/orgs.json','w'),ensure_ascii=False,separators=(',',':'))
idx['alias']=json.load(open('alias.json'))
json.dump(idx,open('site2/index.json','w'),ensure_ascii=False,separators=(',',':'))
for g in book: print(g['key'],g['title'],sum(len(s['ids']) for s in g['sections']),'also',len(g['also']),[ (s['title'],len(s['ids'])) for s in g['sections']])
print([ (g['title'],sum(len(s['ids']) for s in g['sections'])) for g in tags])
