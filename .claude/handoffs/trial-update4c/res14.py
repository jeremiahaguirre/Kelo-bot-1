import json,sys,os
for f in sys.argv[1:]:
    if not os.path.exists(f): print(f,'none'); continue
    for k,v in json.load(open(f)).items():
        b=v['build']; t=b.get('touch') or {}; print(k[:44],'|',str(b['r'])[:120],'|',b['s'],'s he',t.get('he'),'veh',t.get('veh'),'let',b.get('let'),str(b.get('errs',''))[:160],str(t.get('on',''))[:200] if t.get('veh') else '')
