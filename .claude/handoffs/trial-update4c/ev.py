import json,sys
S='/tmp/claude-0/s/0/scratchpad/o/'
for n in sys.argv[1:]:
    r=json.load(open(S+n+'.json'))[0]; e=r['events']; print(n,'total',round(sum(q['s'] for q in e),2),[(q['who'][-14:],q['at'],q['s'],q['cm']) for q in e])
    for h in sorted(r['hits'],key=lambda h:-h['s'])[:6]: print('   ',h['what'][:46],h.get('vehicle','he')[:16],h['at'],h['cm'],h['s'],h['how'][:40])
