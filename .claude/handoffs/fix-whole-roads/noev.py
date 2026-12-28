import json,sys,re
r=json.load(open('/tmp/claude-0/s/838953736098/scratchpad/R/o/%s.json'%sys.argv[1]))[0]
for l in r['log']:
  if l['what']!='TRACE': print(l['what'],l.get('s'),str(l.get('end'))[:160]); continue
  n=0
  for q in str(l['end']).split('\n'):
    if re.search(r'M:(lowl|artic)|far-places|load-place',q) and n<int(sys.argv[2]): print('  ',q[:230]); n+=1
