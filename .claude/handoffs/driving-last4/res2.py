import json,sys,os
S='/tmp/claude-0/s/437574612153/scratchpad/o/'
for n in sys.argv[1:]:
  f=S+n+'/results.json'
  if not os.path.exists(f): print(n,'-'); continue
  for k,v in json.load(open(f)).items():
    for w,b in v.items():
      t=b.get('touch') or {}; print(n,w,k,'|',b['r'][:110],'|',b['s'],'s | he',t.get('he'),'veh',t.get('veh'),'|',b.get('at'),b.get('after',''),(b.get('errs') or [''])[0][:160],'|','; '.join(t.get('ev',[])[:3]) if (t.get('veh') or 0)>0 else '')
