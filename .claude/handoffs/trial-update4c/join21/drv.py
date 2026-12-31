import json,sys
q=json.load(open(sys.argv[1]+'/results.json'))[sys.argv[2]]['build'];t=q['trace']
print(q['r'][:600]); n=int(sys.argv[3]) if len(sys.argv)>3 else 40
print({k:v for k,v in t.items() if k not in('drv','tl','by')}.__repr__()[:500])
for l in t['drv'][-n:]: print(l[:200])
