import json,sys,re
for f in sys.argv[1:]:
  d=json.load(open(f+'.json'))[0]; o=[]
  for l in d['log']:
    m=re.search(r'FRAMES (\d+) mean ([\d.]+) p50 [\d.]+ p95 ([\d.]+) p99 ([\d.]+) max (\S+)',l['end'])
    if m: o.append(f"{l['what']}: {l['s']}s mean {m[2]} p95 {m[3]} p99 {m[4]} max {m[5].split('/')[-1]}")
    elif l['what']=='home': o.append(f"home {l['s']}s {l['end'][:16]}")
  print(f,'| '.join(o),'veh',round(sum(h['s'] for h in d['hits'] if h.get('vehicle')),2),'err',len(d['errors']),d.get('fail') or '')
