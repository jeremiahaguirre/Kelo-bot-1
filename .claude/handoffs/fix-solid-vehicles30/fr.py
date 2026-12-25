import json,sys,re
for f in sys.argv[1:]:
    r=json.loads(re.search('CAB(.*)BAC',json.load(open('../o/tryd-'+f+'.json'))[0]['log'][0]['end']).group(1)); print(f,[x for x in r.get('alien',[]) if isinstance(x,list)])
