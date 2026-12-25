import json,re,sys
for n in sys.argv[1:]:
    e=' '.join(l.get('end') or '' for l in json.load(open('../o/w-%s-w-7.json'%n))[0]['log']).replace('\\\\"','"').replace('\\"','"')
    m=re.search('LV(.*?)VL"?(.{0,160})',e)
    if not m: print(n,e[:300]); continue
    print('==',n,m.group(2)[:150]); d=json.loads(m.group(1))
    if 'err' in d: print(d['err'])
    for v in d:
        if v=='err': continue
        print(' ',v,'seated frames',d[v]['frames'])
        for k,E in d[v]['k'].items(): print('    %-14s moved %4d max %5.1f cm  over5 %d over20 %d %s  %s'%(k,E['n'],E['max'],E['o5'],E['o20'],E['who'],E['ex']))
