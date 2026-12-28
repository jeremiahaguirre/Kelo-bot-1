# cmp.py <folder> : every trip of the table, live beside new, each by itself: true or not, seconds and metres 30 % apart either way (and more than 8 s / 8 m), vehicle touches, page errors
import json,glob,os,re,sys
O=sys.argv[1]; n=both=tn=0; tot=[0,0,0,0]
def one(f):
  try: return json.load(open(f))[0]
  except Exception: return None
def rows(r):
  c={}; out={}
  for l in r['log']:
    if l['what']=='TRACE': continue
    k=l['what']; c[k]=c.get(k,0)+1; e=str(l.get('end')); m=re.search(r'\{(\d+) m\}',e)
    out[k+('#%d'%c[k] if c[k]>1 else '')]=(e.split(' ')[0],float(l.get('s') or 0),float(m.group(1)) if m else None,e)
  return out
for f in sorted(glob.glob(O+'/B*-new.json')):
  k=os.path.basename(f)[:-9]; a,b=one(f.replace('-new','-live')),one(f)
  if not a or not b: print('NONE',k); continue
  n+=1; A,B=rows(a),rows(b)
  if b['errors'] or b.get('fail'): print('FAIL',k,str(b.get('fail'))[:100],b['errors'][:1])
  for w in A:
    if w not in B: print('GONE',k,w); continue
    p,q=A[w],B[w]; both+=1; tot[0]+=p[1]; tot[1]+=q[1]; tot[2]+=p[2] or 0; tot[3]+=q[2] or 0
    if p[0]!=q[0]: print('LOST' if p[0]=='true' else 'WON ',k,w,'|',p[3][:60],'|',q[3][:130]); continue
    for i,u in((1,'s'),(2,'m')):
      x,y=p[i],q[i]
      if x is None or y is None or max(x,y)-min(x,y)<=8: continue
      if y>x*1.3: print('MORE',u,k,w,x,y)
      elif x>y*1.3: print('less',u,k,w,x,y)
  h=lambda r:[(q['what'][:38],q['vehicle'][:16],q['cm'],q['s']) for q in r.get('hits',[]) if q.get('vehicle') and 'Glove' not in q['what'] and q['cm']>=2]
  s=lambda r:sum(q[3] for q in h(r))
  if s(b)>s(a)+0.05: print('TOUCH',k,round(s(a),2),round(s(b),2),h(b)[:3])
print(n,'parts',both,'trips; s live/new %d %d; m %d %d'%tuple(tot))
