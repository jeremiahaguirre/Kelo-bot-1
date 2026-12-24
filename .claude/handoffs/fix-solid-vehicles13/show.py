import json,sys,re
for n in sys.argv[1:]:
  d=json.load(open(n+'.json'));r=d[0];print('==',n,r.get('fail'),r['game'],'s',r['errors'][:2])
  for l in r['log'][1:]:
    e=l['end']; m=re.match(r'(\S+) (\{.*?"poses":\d+)',e); print(l['s'],l['what'],(m.group(0) if m else e[:200]),'<<',e.split('<<')[-1][-700:]); print('  ',l['v'])
  last=''
  for q in r['trace']:
    if q[5]!=last and q[0]>0: print('  ',q[0],round(q[1],1),round(q[2],1),q[5]); last=q[5]
  for h in r['hits']:
    if not h['how'].startswith(('boarding','seated','lying')): print('  HIT',h['cm'],h['s'],h['how'][:45],h['what'][:60],h['at'],h.get('thing'))
  for m in r['ml']:
    m=re.sub(r'"id":"[^"]*",?','',m)
    if any(k in m for k in('fail','moved','home','held','short','drop','unload-place','not-there','no-')): print('  ',m[:200])
