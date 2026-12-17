import sys,collections,re,zipfile,os
for f in sys.argv[1:]:
    L=open(f).read().split('\n')
    runs=collections.Counter();r=0
    for l in L:
        if l.strip()=='' : r+=1
        else:
            if r: runs[r]+=1
            r=0
    print(os.path.basename(f),sorted(runs.items())[:15])
