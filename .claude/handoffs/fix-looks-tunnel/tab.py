import json,glob,statistics as st,collections
PH=['riding-out','tunnel-out','arriving-la','la','riding-back','tunnel-back','arriving','home']
for b in ['main','new']:
    pool=collections.defaultdict(list)
    for f in sorted(glob.glob(f'r/{b}-?.json')):
        r=json.load(open(f)); C=collections.Counter(m['f'] for m in r['made'])
        by=collections.defaultdict(list); n=collections.defaultdict(int)
        first=next(i for i,x in enumerate(r['gaps']) if x['ph']=='riding-out')
        for x in r['gaps'][first:]: by[x['ph']].append(x['ms']); pool[x['ph']].append(x['ms']); n[x['ph']]=max(n[x['ph']],C[x['i']])
        tm=dict((p[0],p[1]) for p in r['phases'])
        print(f[2:-5],'err',len(r['errs']),{p:(sorted([v for v in by[p] if v>100],reverse=True),n[p]) for p in PH if any(v>100 for v in by[p]) or n[p]>6},'tunnel s',round(sum(by['tunnel-out'])/1000,1),round(sum(by['tunnel-back'])/1000,1))
    print(' ',b,'median/mean/n>100',{p:(st.median(pool[p]),round(st.mean(pool[p]),1),sum(v>100 for v in pool[p])) for p in PH})
