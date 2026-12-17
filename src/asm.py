import shutil
d='/private/tmp/claude-501/-Users-abouemran-Projects-tazakka/f11a4281-2d85-4ec4-8be4-07fe7c3756fa/scratchpad/site2/'
txt=open(d+'index.html').read()
head='\n'.join(txt.split('\n')[:6])
mid=txt[txt.index('</style>'):txt.index('<script>')]
out=head+'\n'+open(d+'css_new.css').read()+'\n'+mid+'<script>\n'+open(d+'app.js').read()+'\n</script>\n'
open(d+'index.html','w').write(out)
shutil.copy(d+'index.html',d+'../site/index.html')
print(len(txt),len(out))
