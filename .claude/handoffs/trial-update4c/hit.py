import json,sys
r=json.load(open('/tmp/claude-0/s/0/scratchpad/o/%s.json'%sys.argv[1]))[0]
print(sys.argv[1],[l for l in r['log'] if l['what']=='probe'][0].get('end','')[:60],r['events'][:0])
for h in sorted(r['hits'],key=lambda h:-h['s'])[:int(sys.argv[2])]: print(json.dumps({k:h.get(k) for k in('what','kind','mat','size','chain','how','part','at','thing','cm','s','doing','floor')})[:620])
