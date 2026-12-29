# chains out of all-jobs.cjs --chains: python3 chain.py <out dir> [name regex] [v: what each left, touches; t: where he stood longest]
import json,sys,re
R=json.load(open(sys.argv[1]+'/results.json')); w=re.compile(sys.argv[2] if len(sys.argv)>2 else '.'); v=sys.argv[3] if len(sys.argv)>3 else ''
def still(T):   # the longest stretches in which neither his title and words nor his place changed
    t=[(float(a[0]),a[1],' '.join(a[3:])) for a in (l.split(' ') for l in T.get('tl',[]))]; return sorted(((round(b[0]-a[0]),a[0],a[1],a[2][:110]) for a,b in zip(t,t[1:])),reverse=True)
for k,q in R.items():
    if not w.search(k): continue
    q=q['build']; t=q.get('touch') or {}; print(k,'|',q['r'][:140].replace('\n',' '),'|',q['s'],'s | he',t.get('he'),'veh',t.get('veh'),'other',t.get('other'),'| free',q.get('free'),'| ERR '+q['errs'][0][:200] if q.get('errs') else '')
    if 'v' in v:
        print('   says',q.get('title'),':',q.get('says')); print('   ev',t.get('ev')); print('   on',t.get('on')); print('   left',q.get('left'))
    if 't' in v and q.get('trace'):
        for a in still(q['trace'])[:4]:
            if a[0]>45: print('   still',a)
