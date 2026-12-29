import json,sys,re
d=json.load(open(sys.argv[1])); full=sys.argv[2] if len(sys.argv)>2 else None
for k,v in d.items():
  for side in ('build','main'):
    b=v.get(side)
    if not b: continue
    t=b.get('touch') or {}; print(f"{k} [{side}] {b['r'][:60]} {b['s']}s he {t.get('he')} veh {t.get('veh')} @{b.get('at')} | {b.get('says','')[:90]} {b.get('errs','')}")
    if full and re.search(full,k) and b.get('trace'):
      by={}
      for n,q in b['trace']['by'].items():
        n=re.sub(r'^\[Step \d+/\d+\] | · .*$','',n); o=by.setdefault(n,dict.fromkeys(q,0))
        for f in q: o[f]+=q[f]
      tot={f:round(sum(q[f] for q in by.values())) for f in ('walk','ride','stand')}; print('    ',tot)
      print('     '+'; '.join(f"{n} {q['s']:.0f}" for n,q in sorted(by.items(),key=lambda x:-x[1]['s']) if q['s']>=12))
    if t.get('he',0)>0.5 or t.get('veh',0)>0.5: print('     TOUCH','; '.join(t['ev'][:4]),'\n       ','\n        '.join(t['on'][:3]))
