import json,sys,re
for f in sys.argv[1:]:
    j=json.load(open('../o/tryd-'+f+'.json')); r=json.loads(re.search('CAB(.*)BAC',j[0]['log'][0]['end']).group(1))
    print(f,{k:round(p[0]/1000,2) for k,p in r['past'].items()},'s',round(r['sIn']/1000,2),round(r['sOut']/1000,2),'free',(r.get('free') or [])[:4])
    print('  ','; '.join('%s %s@%s %s %.2f'%(e[0],e[4],e[5],e[1],e[2]/1000) for e in r['list'] if e[1]>3.5))
