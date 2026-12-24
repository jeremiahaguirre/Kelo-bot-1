import json,re,sys,glob,os
# per vehicle: seconds x of 'climbing' touches, deepest three; base | live
O='/tmp/claude-0/s/503790009883/scratchpad/o/'
def rd(tag):
    D={}
    for f in sorted(glob.glob(O+'c*-'+tag+'.json')):
        for l in json.load(open(f))[0]['log']:
            e=l['end']; m=re.search(r'\[([\d.]+)s\] IN (.*?) \|\| \[([\d.]+)s\] OUT (.*?)(?: @he|$)',e)
            if not m: D[l['what']]=e[:60]; continue
            def q(t):
                r=[re.match(r'climbing (?:in|out) (\w+) (.*?) ([\d.]+)cm ([\d.]+)s@(.*)',x) for x in t.split('; ')]; r=[(float(a[4]),float(a[3]),a[1],a[2][:18],a[5]) for a in r if a]; return r
            a,b=q(m[2]),q(m[4]); D[l['what']]=(e[:5]=='false',m[1],a,m[3],b)
    return D
T={t:rd(t) for t in sys.argv[1:]}
for k in T[sys.argv[1]]:
    for t in sys.argv[1:]:
        v=T[t].get(k)
        if not isinstance(v,tuple): print(k[:26],t,v); continue
        f=lambda r: 'worst %.1f cm, longest %.2f s: '%(max([x[1] for x in r] or [0]),max([x[0] for x in r] or [0]))+', '.join('%s %s %.1f/%.2f'%(x[2][:3],x[3],x[1],x[0]) for x in r[:3])
        print(k[:26],t,'NO BOARD' if v[0] else '','\n    IN',v[1],f(v[2]),'\n    OUT',v[3],f(v[4]))
