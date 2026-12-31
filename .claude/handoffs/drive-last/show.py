import json,sys
R=json.load(open(sys.argv[1]));
for k,v in R.items():
    if len(sys.argv)>2 and sys.argv[2] not in k: continue
    b=v['build']; print('##',k,b.get('s'),'touch',(b.get('touch') or {}).get('he'),(b.get('touch') or {}).get('veh'),'let',b.get('let'),b.get('says'))
    try: q=json.loads(b['r'])
    except Exception: print(b['r'][:300]); continue
    print(q['r'],q['s'],'climbs in seated:',q['recl'])
    for g in q['segs']:
        if g[1]>=float(sys.argv[3] if len(sys.argv)>3 else 0.8): print(*g)
