import json,glob,re,os
O='/tmp/claude-0/s/784147890303/scratchpad/o/'
def one(f):
  if not os.path.exists(f): return None
  r=json.load(open(f))[0]
  v=[h for h in r.get('hits',[]) if h.get('vehicle')]; m=[h for h in r.get('hits',[]) if not h.get('vehicle') and not re.match('seated|lying|boarding',h['how'])]
  lost=[]
  for l in r.get('log',[]):
    e=str(l.get('end'))
    if re.search(r'^false|NOT REACHED|time up|^error|^no |undefined',e[:60]): lost.append(l['what'][:46]+' = '+e[:70])
  return dict(v=(round(sum(h['s'] for h in v),2),max([h['cm'] for h in v] or [0])),m=(round(sum(h['s'] for h in m),2),max([h['cm'] for h in m] or [0])),lost=lost,t=r.get('game'),err=len(r['errors']),fail=(r.get('fail') or '')[:100],whole=r.get('whole'),V=v)
T={}
for f in sorted(glob.glob(O+'T*-D.json')):
  n=os.path.basename(f)[:-7]; a=one(O+n+'-live.json'); b=one(f)
  if not a: print(n,'NO LIVE'); continue
  la=n[-1]; grp='nb' if '-nb' in n else 'T5b' if n.startswith('T5b') else 'table'
  g=T.setdefault((grp,la),[0,0,0,0]); 
  for i,q in enumerate((a['v'][0],b['v'][0],a['m'][0],b['m'][0])): g[i]+=q
  print(f"{n}: veh live {a['v']} new {b['v']} | he live {a['m']} new {b['m']} | {a['t']}/{b['t']} s err {a['err']}/{b['err']} whole {a['whole']}/{b['whole']} {a['fail']} {b['fail']}")
  if a['lost'] or b['lost']: print('    LOST live',a['lost'],'\n    LOST new ',b['lost'])
  if b['v'][0]>a['v'][0]:
    for h in b['V']: print('    +',h['cm'],h['s'],h['vehicle'][:26],h['what'][:46],h['at'],h['thing'],h['step'][:40])
for k,g in T.items(): print(k,'vehicles live/new %.2f/%.2f he %.2f/%.2f'%tuple(g))
