import json,sys,re
for f in sys.argv[1:]:
    j=json.load(open(f))
    for l in j[0]['log']:
        m=re.search('CAB(.*)BAC',l['end'])
        if not m: print(f[-22:],l['what'][:20],l['end'][:200]); continue
        r=json.loads(m.group(1)); p=r['past']; L=[e for e in r['list'] if e[1]>3.5]; d=sorted(L,key=lambda e:-e[1])[:2]
        print(f.split('/')[-1][:16].ljust(17),l['what'].strip()[:18].ljust(19),'past','/'.join('%.2f'%(p[k][0]/1000) for k in('in','seat','out')),'s %.2f %.2f'%(r['sIn']/1000,r['sOut']/1000),'door/free',[round(x/1000,2) for x in r.get('door') or []],'deep',[' '.join(map(str,(e[0],e[1],e[5]))) for e in d],r.get('alien','')and 'ALIEN', j[0].get('errors') or '')
