import json,sys
for o in sys.argv[1:]:
    for k,q in json.load(open('/tmp/claude-0/s/379526251066/scratchpad/o/%s/results.json'%o)).items():
        for w in ('build','main'):
            b=q.get(w)
            if b: t=b.get('touch') or {}; print(k[:36],'|','ours' if w=='build' else 'LIVE','|',str(b['r'])[:120],'|',b['s'],'s | veh',t.get('veh'),'oth',t.get('other'),'|',b.get('at'),'|',('; '.join(t.get('on',[])[:2]))[:200] if t.get('veh') or t.get('other') else '')
