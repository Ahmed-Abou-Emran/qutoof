# Build the standalone web-app copy of the reader (GitHub Pages) from site/ into the repo dir.
import json,os,re,shutil,sys,hashlib
S='/private/tmp/claude-501/-Users-abouemran-Projects-tazakka/f11a4281-2d85-4ec4-8be4-07fe7c3756fa/scratchpad/'
SITE=S+'site/';OUT=sys.argv[1]
ICON=os.path.join(OUT,'src/icons/') if os.path.isdir(os.path.join(OUT,'src/icons')) else S+'pwa/'   # icons and og.png live in the repo (src/icons, rendered by render.sh)
os.makedirs(OUT,exist_ok=True)
for d in ['books','img','audio']:
  shutil.rmtree(OUT+'/'+d,ignore_errors=True);os.makedirs(OUT+'/'+d)
ix=json.load(open(SITE+'index.json'))
need={p.get('f') or p['k'] for p in ix['posts']}
for f in need:shutil.copy(SITE+'books/'+f+'.json',OUT+'/books/')
for d in ['img','audio']:
  for f in os.listdir(SITE+d):shutil.copy(SITE+d+'/'+f,OUT+'/'+d+'/')
for f in ['index.json','orgs.json','ayat.json','vindex.json']:shutil.copy(SITE+f,OUT+'/')
for f in ['icon-192.png','icon-512.png','apple-touch-icon.png','favicon-32.png','og.png']:shutil.copy(ICON+f,OUT+'/')
page=open(SITE+'index.html').read()
_h=hashlib.sha1((page+open(SITE+'index.json').read()+open(SITE+'ayat.json').read()+open(SITE+'vindex.json').read()).encode())
for f in sorted(need):_h.update(open(SITE+'books/'+f+'.json','rb').read())
ver=_h.hexdigest()[:10]
def _imgd(): # pixel size of each post image, so the page reserves the space before it loads
  import subprocess;d={}
  for f in sorted(os.listdir(OUT+'/img')):
    o=subprocess.run(['sips','-g','pixelWidth','-g','pixelHeight',OUT+'/img/'+f],capture_output=True,text=True).stdout
    m=re.findall(r'pixel(?:Width|Height): (\d+)',o)
    if len(m)==2:d[f]=[int(m[0]),int(m[1])]
  return d
for f in ['index.json','orgs.json']: # the app checks both carry the same build version (one from an old cache is fetched again)
  j=json.load(open(OUT+'/'+f,encoding='utf-8'));j['ver']=ver
  if f=='index.json':j['imgd']=_imgd()
  json.dump(j,open(OUT+'/'+f,'w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
head='''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="description" content="١٬٢٨٣ منشورًا للشيخ أحمد سالم وتعليقاته (٢٠٢٣–٢٠٢٦)، مرتّبة كتابًا من اثني عشر بابًا للقراءة على مهل.">
<meta property="og:type" content="website">
<meta property="og:site_name" content="القطوف">
<meta property="og:title" content="القطوف — منشورات الشيخ أحمد سالم">
<meta property="og:description" content="١٬٢٨٣ منشورًا للشيخ أحمد سالم وتعليقاته، مرتّبة كتابًا من اثني عشر بابًا للقراءة على مهل.">
<meta property="og:url" content="https://ahmed-abou-emran.github.io/qutoof/">
<meta property="og:image" content="https://ahmed-abou-emran.github.io/qutoof/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="القطوف: منشورات الشيخ أحمد سالم وتعليقاته">
<meta property="og:locale" content="ar_AR">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="https://ahmed-abou-emran.github.io/qutoof/">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="favicon-32.png" sizes="32x32">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<meta name="theme-color" content="#F7F2E8" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#171511" media="(prefers-color-scheme: dark)">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="apple-mobile-web-app-title" content="القطوف">
'''
# move the page's own <title>/<link>/<meta> lines into <head>
lines=page.split('\n');hp=[];i=0
while i<len(lines) and not lines[i].startswith('<style'):hp.append(lines[i]);i+=1
body='\n'.join(lines[i:])
noscript='<noscript><p style="padding:24px;font-family:serif">القطوف يحتاج إلى تفعيل JavaScript في المتصفح.</p></noscript>'
reg='<script>if("serviceWorker" in navigator)addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}))</script>'
html=head+'\n'.join(hp)+'\n</head>\n<body>\n'+noscript+'\n'+body+'\n'+reg+'\n</body>\n</html>\n'
open(OUT+'/index.html','w').write(html)
man={"name":"القطوف — منشورات الشيخ أحمد سالم","short_name":"القطوف","lang":"ar","dir":"rtl","start_url":"./#home","scope":"./","display":"standalone",
 "background_color":"#F7F2E8","theme_color":"#2E5B45",
 "icons":[{"src":"icon-192.png","sizes":"192x192","type":"image/png","purpose":"any"},{"src":"icon-512.png","sizes":"512x512","type":"image/png","purpose":"any"},{"src":"icon-512.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]}
json.dump(man,open(OUT+'/manifest.webmanifest','w'),ensure_ascii=False,indent=1)
_hs={}
for d in ['books','img']:
  for f in sorted(os.listdir(OUT+'/'+d)):_hs[d+'/'+f]=hashlib.sha1(open(OUT+'/'+d+'/'+f,'rb').read()).hexdigest()[:10]
sw=open(S+'scripts/sw_template.js').read().replace('__VER__',ver).replace('__HASHES__',json.dumps(_hs,separators=(',',':')))
open(OUT+'/sw.js','w').write(sw)
open(OUT+'/.nojekyll','w').write('')
print('built',ver,len(need),'book files')
