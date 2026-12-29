import json,sys
for f in sys.argv[1:]:
  for k,v in json.load(open(f)).items():
    for s,b in v.items():
      if not isinstance(b,dict) or 's' not in b: continue
      t=b.get('trace') or {};print(f"{k} [{s}] {str(b.get('r'))[:60]} {b['s']} s, he {b.get('touch',{}).get('he')} veh {b.get('touch',{}).get('veh')}; still:",[(q['s'],q['at'],q['t'][:32]) for q in (t.get('still') or [])[:4]])
      for e in (b.get('touch',{}).get('ev') or [])[:3]: print('   ',e)
