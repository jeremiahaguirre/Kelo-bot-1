import json,sys
O='/tmp/claude-0/s/394423734197/scratchpad/o/'
for n in sys.argv[1:]:
  r=json.load(open(O+n+'.json'))[0]; print('==',n)
  D={}
  for h in r['hits']:
    if h.get('vehicle') or 'KX308' not in h['what'] and 'roller' not in h['what']: continue
    k=(h['what'][:40],h['how'][:34],h.get('part'),tuple(round(q) for q in h['at'])); D[k]=(h['cm'],h['s'])
  for k,q in sorted(D.items(),key=lambda x:-x[1][0])[:12]: print(q,k)
