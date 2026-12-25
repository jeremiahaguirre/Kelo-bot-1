# tab.py <folder of results>: vehicles in things, he himself, trips lost, by part: live / u3 / new
import json,glob,re,os,sys
O=sys.argv[1]; T={}
def one(f):
  if not os.path.exists(f): return None
  try: r=json.load(open(f))[0]
  except Exception: return None
  H=r.get('hits',[]); v=[h for h in H if h.get('vehicle')]; m=[h for h in H if not h.get('vehicle') and not re.match('seated|lying|boarding|climbing',h['how'])]
  lost=[l['what'][:34]+'='+str(l.get('end'))[:46] for l in r.get('log',[]) if re.search(r'^false|NOT REACHED|time up|^error|^no |undefined',str(l.get('end'))[:60])]
  return dict(v=round(sum(h['s'] for h in v),2),vc=max([h['cm'] for h in v] or [0]),m=round(sum(h['s'] for h in m),2),mc=max([h['cm'] for h in m] or [0]),lost=lost,s=[l.get('s') for l in r.get('log',[])],t=r.get('game'),err=len(r.get('errors',[])),fail=(r.get('fail') or '')[:60])
for f in sorted(glob.glob(O+'/B*.json')):
  n=os.path.basename(f)[:-5]; k,s=n.rsplit('-',1); T.setdefault(k,{})[s]=one(f)
G={}
for k,q in T.items():
  g=k[:k.index('-',3)]; c={s:q.get(s) for s in('live','u3','new')}
  for s,a in c.items():
    if a: x=G.setdefault((g,s),[0,0,0,0,0]); x[0]+=1; x[1]+=a['v']; x[2]+=a['m']; x[3]+=len(a['lost']); x[4]+=a['t'] or 0
  L={s:set(x.split('=')[0] for x in a['lost']) for s,a in c.items() if a}
  worse=c['new'] and any(L['new']-L[s] for s in L if s!='new')
  if '-v' in sys.argv or worse or (c['new'] and c['u3'] and c['new']['v']>c['u3']['v']+0.05): print(k,{s:(a['v'],a['vc'],a['m'],a['mc'],a['t'],len(a['lost']),a['fail']) for s,a in c.items() if a}); print('    lost',{s:a['lost'] for s,a in c.items() if a and a['lost']}) if worse else None
for g,x in sorted(G.items()): print(g,'parts %d vehicles %.2f s he %.2f s lost %d game %d s'%tuple(x))
