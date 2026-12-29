import json,sys
new=json.load(open(sys.argv[1]+'/results.json'));old=json.load(open('/home/user/Kelo-bot-1/.claude/handoffs/trial-update4c/drive-42d5e53.json'))
f=lambda v:'-' if not v else f"{v['r'][:44]} {v['s']}s he{(v.get('touch')or{}).get('he')} v{(v.get('touch')or{}).get('veh')}"
cab=lambda v:'; '.join(' '.join(x.split()[:4])+' '+' '.join(x.split()[-2:]) for x in ((v or {}).get('touch')or{}).get('cab',[])[:3])
for k,q in new.items():
  o=old.get(k,{});n=q.get('build');print(k,'\n  new ',f(n),n.get('errs') or '','|',cab(n),'\n  was ',f(o.get('build')),'\n  live',f(o.get('main')))
