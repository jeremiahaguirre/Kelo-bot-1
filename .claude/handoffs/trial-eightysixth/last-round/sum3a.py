import json,glob,re,os,sys
O='/tmp/claude-0/s/394423734197/scratchpad/o/'
pat=sys.argv[1] if len(sys.argv)>1 else ''
names=sorted({re.sub(r'-(new|live)\.json$','',os.path.basename(f)) for f in glob.glob(O+'*-new.json')+glob.glob(O+'*-live.json')})
def one(n,b):
  f=O+n+'-'+b+'.json'
  if not os.path.exists(f): return None
  r=json.load(open(f))[0]; bad=[h for h in r['hits'] if not re.match('seated|lying|boarding',h['how'])]
  v=[h for h in bad if h.get('vehicle')]; m=[h for h in bad if not h.get('vehicle')]
  sm=lambda l:(round(sum(h['s'] for h in l),2),max([h['cm'] for h in l] or [0]))
  no=[l['what']+'='+str(l.get('end'))[:60] for l in r['log'] if re.search(r'NOT REACHED|time up|^error|^false|^no |fail|undefined',str(l.get('end'))[:40])]
  return dict(v=sm(v),m=sm(m),no=no,t=r['game'],e=len(r['errors']),fail=(r.get('fail') or '')[:120],whole=r.get('whole'))
T={}
for n in names:
  if not re.search(pat,n): continue
  a,b=one(n,'live'),one(n,'new')
  if not a or not b: print(n,'MISSING',bool(a),bool(b)); continue
  g=T.setdefault(n.split('-')[0],[0]*4)
  for i,q in enumerate((a['v'][0],b['v'][0],a['m'][0],b['m'][0])): g[i]+=q
  if '-q' in sys.argv and a['no']==b['no'] and b['v'][0]<=a['v'][0] and b['m'][0]<=a['m'][0]: continue
  print(f"{n}: vehicles s/cm live {a['v']} new {b['v']}; he live {a['m']} new {b['m']}; {a['t']}/{b['t']} s; err {a['e']}/{b['e']}; whole {a['whole']}/{b['whole']}; not done live {a['no'][:4]} new {b['no'][:4]} {a['fail']} {b['fail']}")
for k,g in T.items(): print('SUM',k,'vehicles live/new %.2f/%.2f s, he %.2f/%.2f s'%tuple(g))
