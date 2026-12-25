# cmpb.py <scratch> <new> <old>: plays of two builds side by side: touches, page errors, each step's time and end
import json,glob,re,os,sys
O=sys.argv[1]+'/o/'; A,B=sys.argv[2:4]; same=[]; wait=[]
def one(f):
  r=json.load(open(f))[0]
  if 'hits' not in r: return None
  bad=[h for h in r['hits'] if not re.match('seated|lying|boarding',h['how'])]
  sm=lambda l:(round(sum(h['s'] for h in l),2),max([h['cm'] for h in l] or [0]))
  st=[(l['what'],l.get('s',l.get('t')),str(l.get('end'))[:34]) for l in r['log']]
  return dict(veh=sm([h for h in bad if h.get('vehicle')]),he=sm([h for h in bad if not h.get('vehicle')]),t=r['game'],err=len(r['errors']),st=st,no=[s for s in st if re.search(r'NOT REACHED|time up|^error|^false|^no |fail|undefined',s[2])])
for f in sorted(glob.glob(O+'*-'+A+'.json')):
  n=os.path.basename(f)[:-len(A)-6]; g=O+n+'-'+B+'.json'
  if not os.path.exists(g): wait.append(n); continue
  a,b=one(f),one(g)
  if not a or not b: print(n,'NO RESULT',bool(a),bool(b)); continue
  d=[(x,y) for x,y in zip(a['st'],b['st']) if x!=y]
  if a==b: same.append(n+' '+str(a['t'])+'s'); continue
  print(n,'| t',a['t'],b['t'],'| veh',a['veh'],b['veh'],'| he',a['he'],b['he'],'| err',a['err'],b['err'],'| not done',len(a['no']),len(b['no']),'| first step apart',d[:1])
print('SAME in every step, time and touch:',len(same),same); print('no pair yet:',wait)
