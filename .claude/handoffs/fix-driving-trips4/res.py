import json,sys,re
for f in sys.argv[1:]:
  try: r=json.load(open('/tmp/claude-0/s/379164612281/scratchpad/o/%s.json'%f))[0]
  except Exception as e: print('==',f,'NONE',open('/tmp/claude-0/s/379164612281/scratchpad/o/%s.txt'%f).read()[-300:]); continue
  print('==',f,'game',r.get('game'),'fail',str(r.get('fail'))[:150],'err',r['errors'][:1])
  for l in r['log']:
    if l['what']!='TRACE': print('  ',l['what'],l.get('s'),'|',str(l.get('end'))[:260])
  G={}
  for h in r['hits']:
    if h.get('vehicle') and 'Glove' not in h['what']:
      k=re.sub(r':.*','',h['what'])[:40]+' by '+h['vehicle'][:18]; g=G.setdefault(k,[0,0,h['at']]); g[0]=max(g[0],h['cm']); g[1]=max(g[1],h['s'])
  for k,g in G.items(): print('   HIT',k,g)
