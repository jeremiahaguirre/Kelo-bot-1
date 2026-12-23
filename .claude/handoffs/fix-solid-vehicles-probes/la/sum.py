import json,sys,re
def ok(e): e=str(e); return bool(re.match(r'^(\[?true|towed\b)',e))
def there(l):
    a=re.search(r' to (-?[\d.]+),(-?[\d.]+)',l['what']); b=re.search(r' u at (-?[\d.]+), (-?[\d.]+)',str(l.get('end','')))
    return not a or not b or ((float(a[1])-float(b[1]))**2+(float(a[2])-float(b[2]))**2)**.5<12
def load(f): return {r['name'] if 'name' in r else r.get('part'):r for r in json.load(open(f))}
fs=sys.argv[1:]; R=[load(f) for f in fs]; T=[[0,0,0,0,0] for _ in R]
sk=re.compile(r'^(seated|lying|boarding|on stairs)')
for p in sorted(set().union(*R)):
    n=max(len(r[p]['log']) for r in R if p in r)
    for k,r in enumerate(R):
        if p in r:
            h=[x for x in r[p]['hits'] if not sk.match(x['how'])]
            T[k][2]+=sum(x['s'] for x in h if x.get('vehicle')); T[k][3]+=sum(x['s'] for x in h if not x.get('vehicle')); T[k][4]+=len(r[p]['errors'])
            if r[p].get('fail') or not r[p].get('done'): print(p,fs[k][-9:],'CUT/FAIL',r[p].get('fail'))
    for i in range(n):
        c=[]
        for k,r in enumerate(R):
            l=r[p]['log'][i] if p in r and i<len(r[p]['log']) else None
            if l is None: c.append(('-',None)); continue
            o=ok(l.get('end','cut')) and there(l); T[k][1]+=1; T[k][0]+=o
            m=re.search(r'\{(\d+) m\}',str(l.get('end',''))); c.append((f"{'ok' if o else 'NO'} {l.get('s','?')}s {m.group(1) if m else '?'}m",o))
        w=next((r[p]['log'][i]['what'] for r in R if p in r and i<len(r[p]['log'])),'')
        oks=[x[1] for x in c]
        fl='WORSE' if len(oks)>1 and oks[0] and oks[-1] is False else ('diff' if len(set(oks))>1 else '')
        print(f"{p:7}{fl:6}{w[:52]:53}"+' | '.join(f'{x[0]:18}' for x in c))
for k,f in enumerate(fs): print(f.split('/')[-1],f'{T[k][0]} of {T[k][1]}, vehicles {T[k][2]:.1f} s, he {T[k][3]:.1f} s in things, errors {T[k][4]}')
