import zipfile,re,sys,os,html
src,dst=sys.argv[1],sys.argv[2]
for f in sorted(os.listdir(src)):
    z=zipfile.ZipFile(os.path.join(src,f))
    x=z.read('word/document.xml').decode()
    paras=[]
    for p in re.findall(r'<w:p[ >].*?</w:p>',x,re.S):
        t=''.join(re.findall(r'<w:t(?: [^>]*)?>([^<]*)</w:t>|<w:(br)/>',p) and [a if a else '\n' for a,b in re.findall(r'<w:t(?: [^>]*)?>([^<]*)</w:t>|<w:(br)/>',p)])
        paras.append(html.unescape(t))
    open(os.path.join(dst,f+'.txt'),'w').write('\n'.join(paras))
    print(f,len(paras),sum(len(p) for p in paras), [n for n in z.namelist() if 'media' in n][:3])
