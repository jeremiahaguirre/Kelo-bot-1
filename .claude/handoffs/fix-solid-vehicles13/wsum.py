import json,sys
for f in sys.argv[1:]:
  d=json.load(open(f+'.json'))[0]; bad=[h for h in d['hits'] if not h['how'].startswith(('boarding','seated','lying'))]
  print('==',f,d.get('fail'),'veh',round(sum(h['s'] for h in bad if h.get('vehicle')),1),'he',round(sum(h['s'] for h in bad if not h.get('vehicle')),1),'err',len(d['errors']),'|',' '.join(f"{l['what']}:{l['s']}s:{l['end'][:16]}" for l in d['log']))
  for h in bad: print('   ',h['how'][:28],h['cm'],h['s'],h['what'][:50],h['at'],h['step'])
