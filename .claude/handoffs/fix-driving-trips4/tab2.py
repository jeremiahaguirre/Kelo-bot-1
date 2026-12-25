# tab2.py <folder>: the table live / new, by seed and LA; lists the trips one loses and the other does not, and where a vehicle is in things more than live
import json,glob,re,os,sys
O=sys.argv[1]; R={}
def one(f):
  try: r=json.load(open(f))[0]
  except Exception: return None
  v=[h for h in r.get('hits',[]) if h.get('vehicle') and 'Glove' not in h['what']]; m=[h for h in r.get('hits',[]) if not h.get('vehicle') and not re.match('seated|lying|boarding|climbing',h['how'])]
  lost=[l['what'][-40:]+'='+str(l.get('end'))[:40] for l in r.get('log',[]) if re.search(r'^false|NOT REACHED|time up|^error|^no |undefined|tow-failed',str(l.get('end'))[:60])]
  return dict(v=round(sum(h['s'] for h in v),2),m=round(sum(h['s'] for h in m),2),lost=lost,t=r.get('game') or 0,fail=(r.get('fail') or '')[:60],err=len(r.get('errors',[])),vw=[(h['what'][:30],h['cm'],h['s'],[round(x) for x in h['at']]) for h in v if h['s']>=0.1])
for f in glob.glob(O+'/B*-live.json')+glob.glob(O+'/B*-new.json'):
  n=os.path.basename(f)[:-5]; a,b=n.rsplit('-',1); R.setdefault(a,{})[b]=one(f)
G={}
for k in sorted(R):
  q=R[k]
  if not(q.get('live') and q.get('new')): continue
  g='-'.join(k.split('-')[:2])
  for s in('live','new'):
    a=q[s]; x=G.setdefault(g,{}).setdefault(s,[0,0,0,0,0,0,0]); x[0]+=1; x[1]+=a['v']; x[2]+=a['m']; x[3]+=len(a['lost']); x[4]+=a['t']; x[5]+=a['err']; x[6]+=bool(a['fail'])
  L={s:set(x.split('=')[0] for x in q[s]['lost']) for s in q}
  if L['new']-L['live']: print('LOST',k,[x for x in q['new']['lost'] if x.split('=')[0] in L['new']-L['live']])
  if L['live']-L['new']: print('WON ',k,sorted(L['live']-L['new']))
  if q['new']['v']>q['live']['v']+0.05: print('MORE',k,q['live']['v'],q['new']['v'],q['new']['vw'][:3])
  for s in q:
    if q[s]['fail'] or q[s]['err']: print('FAIL',k,s,q[s]['fail'],q[s]['err'])
for g in sorted(G):
  for s in('live','new'): x=G[g][s]; print(g,s,'parts %d | vehicles %.2f s | he %.2f s | not finished %d | %d s | page errors %d | cut %d'%tuple(x))
