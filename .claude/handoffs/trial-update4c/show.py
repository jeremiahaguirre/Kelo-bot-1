import json,sys
for k,q in json.load(open(sys.argv[1]+'/results.json')).items():
  for s,r in q.items(): print(k,'|',s,'|',r['r'][:120],'|',r['s'],'|',r.get('title','')[:45],'|',r.get('says','')[:120],'|',r.get('at'),{x:r.get('touch',{}).get(x) for x in('he','veh')})
