import json,sys,re
r=json.load(open(sys.argv[1]));r=r[0] if isinstance(r,list) else r
print({k:(str(v)[:150]) for k,v in r.items() if k!='log'})
for l in r['log']:
    if l['what'] in('TRACE','list','prepare'):continue
    print({k:str(v)[:400] for k,v in l.items() if k!='end'}); print(str(l['end'])[:5000].replace(' ; ','\n'))
