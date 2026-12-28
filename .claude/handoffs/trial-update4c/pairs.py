import json,sys
E=json.load(open('/tmp/claude-0/s/0/scratchpad/e3/results.json')); rows=[]; T={'build':[0,0],'main':[0,0]}; n=0
for k,v in E.items():
    if not all(s in v and 'touch' in v[s] for s in('build','main')): continue
    n+=1; b,m=v['build']['touch'],v['main']['touch']
    for s in T: T[s][0]+=v[s]['touch']['he'];T[s][1]+=v[s]['touch']['veh']
    if b['he']>m['he']+.05 or b['veh']>m['veh']+.05: rows.append((round(b['he']+b['veh']-m['he']-m['veh'],2),k,m['he'],m['veh'],b['he'],b['veh'],b['ev'][:3],b['on'][:2]))
if len(sys.argv)>1: print(n); sys.exit()
print(n,'pairs; [he, vehicles] s',{s:[round(x,2) for x in T[s]] for s in T},len(rows),'worse')
for r in sorted(rows,reverse=True)[:25]: print(str(r)[:480])
