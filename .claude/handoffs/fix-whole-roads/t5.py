import json,os
for s in(7,11):
  D={}
  for b in('live','new'):
    f='../o/t5-%s-%d/results.json'%(b,s)
    if os.path.exists(f):
      for k,v in json.load(open(f)).items(): D.setdefault(k,{})[b]=v['build']
  for k,q in D.items(): print(s,k,{b:(x['r'][:40] if isinstance(x['r'],str) else x['r'],x['s'],'man',sum('manoeuvre-planning' in str(l) for l in x.get('lg',[])),x.get('at')) for b,x in q.items()})
