# line-times.py <log of income.cjs> <hours of the save>: when each board line machine reached each step, clock hours from the game's start
import sys,re,json
off=float(sys.argv[2]); was={}
for l in open(sys.argv[1],errors='ignore'):
    m=re.match(r'([\d.]+) h LINE (\{.*)',l)
    if not m: continue
    for k,at in re.findall(r'"(reflow|pnp|paste|aoi|pcbmill|laser)":\{"at":"(\w+)"',m[2]):
        if was.get(k)!=at: print(f'{off+float(m[1]):.2f} {k} {at}'); was[k]=at
