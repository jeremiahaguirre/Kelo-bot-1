# ab.py <live> <ours> <level> <rounds> <spots> [hour]: both orders, geometric mean of the least and of the medians
import subprocess,json,re,sys,math
S='/tmp/claude-0/s/253283726129/scratchpad/'; A,B,L,R,sp=sys.argv[1:6]; H=sys.argv[6] if len(sys.argv)>6 else '11'; J=sys.argv[7] if len(sys.argv)>7 else '0'; D={}
s=json.load(open(S+'spots2.json'))
for k,(x,y) in enumerate(((A,B),(B,A))):
    subprocess.run([S+'start.sh',x,y,L,'low'],capture_output=True)
    o=subprocess.run([S+'ask.sh','low',json.dumps({"js":f"window.__h={H};{J};0","at":{n:s[n] for n in sp.split(',')},"spots":sp.split(','),"rounds":int(R)})],capture_output=True,text=True).stdout
    for m in re.finditer(r'^(\w+): A (\d+) B (\d+) ms.*least (\d+) / (\d+)',o,re.M):
        v=[int(q) for q in m.groups()[1:]]; q=(v[1]/v[0],v[3]/v[2]); D.setdefault(m[1],[]).append(tuple(1/z for z in q) if k else q)
p=lambda q:f'{(q-1)*100:+.0f} %'
for n,v in D.items(): print(L,n,'least',p(math.prod(q[1] for q in v)**(1/len(v))),'('+', '.join(p(q[1]) for q in v)+')','median',p(math.prod(q[0] for q in v)**(1/len(v))),flush=True)
