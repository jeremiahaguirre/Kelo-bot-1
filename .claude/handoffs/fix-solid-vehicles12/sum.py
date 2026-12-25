import json,sys
for n in sys.argv[1:]:
  print('==',n)
  try:
    d=json.load(open(n+'.json')); r=d[0] if isinstance(d,list) else d
  except Exception as e: print(e); continue
  for l in r['log']:
    if l['what']!='dig': print(l['s'],'s',l['what'],str(l.get('end'))[:260],'|', str(l.get('end')).split('<<')[-1][-330:])
  for m in r['ml']:
    if any(k in str(m) for k in ('drop','unload','arrive','failed','moved')): print('  ',str(m)[:170])
  for h in [q for q in r['hits'] if not str(q.get('how')).startswith(('boarding','seated','lying'))]: print('  HIT',h.get('cm',h.get('d')),h.get('s'),h.get('vehicle'),h.get('how'),h.get('step'),str(h)[:200])
