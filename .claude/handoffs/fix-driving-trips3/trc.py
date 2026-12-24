import json,sys,re
r=json.load(open('/tmp/claude-0/s/762956306477/scratchpad/o/%s.json'%sys.argv[1]))[0]; pat=sys.argv[2] if len(sys.argv)>2 else ' T |GIVEUP|still'; lo=float(sys.argv[3]) if len(sys.argv)>3 else 0; hi=float(sys.argv[4]) if len(sys.argv)>4 else 1e9
last=None
for l in r['log']:
  if l['what']=='TRACE':
    for q in str(l['end']).split('\n'):
      try: t=float(q.split()[0])
      except: continue
      if lo<=t<=hi and re.search(pat,q): print(q[:int(sys.argv[5]) if len(sys.argv)>5 else 130])
