import json,sys,os
S='/tmp/claude-0/s/147076944770/scratchpad/o/'
for o in sys.argv[1:]:
    f=S+o+'/results.json'
    if not os.path.exists(f): print(o,'none'); continue
    for k,q in json.load(open(f)).items():
        for w in ('build','main'):
            b=q.get(w)
            if b: t=b.get('touch') or {}; print(o,'|',k[:40],'|','ours' if w=='build' else 'LIVE','|',str(b['r'])[:170],'|',b['s'],'s | veh',t.get('veh'),'he',t.get('he'),'|',b.get('at'),'|',('; '.join(t.get('on',[])[:2]))[:220] if t.get('veh') else '',b.get('errs','') and str(b['errs'])[:150])
