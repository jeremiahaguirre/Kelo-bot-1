# draws.py <out of perf-same.cjs with SEE=draws.js>: what is drawn in one build and not in the other, from the same lens spot
import json,sys,collections
for l in open(sys.argv[1]):
    if not l.startswith('[{'): print(l[:200].strip()); continue
    a,b=json.loads(l)
    for n,q in(('live',a),('ours',b)): print(n,q['T'],'each 6th frame',q['draws'],'median ms',round(q['ms'],1),'he',q['him'])
    G=collections.defaultdict(lambda:[0,0,0,0])
    for i,q in enumerate((a,b)):
        for k,(d,t) in q['M'].items():
            w,o,m=k.split(' | ');g=G[w+' | '+'/'.join(o.split('/')[:3])];g[i]+=d;g[i+2]+=t
    r=sorted(G.items(),key=lambda x:x[1][0]-x[1][1])
    print('draws a frame, live > ours (thousand triangles)')
    for k,g in r[:40]: print(f'{g[1]-g[0]:+.1f}  {g[0]:.1f} > {g[1]:.1f} ({g[2]/1000:.0f} > {g[3]/1000:.0f}) {k[:130]}')
    print('less in ours:')
    for k,g in r[::-1][:15]: print(f'{g[1]-g[0]:+.1f}  {g[0]:.1f} > {g[1]:.1f} {k[:130]}')
