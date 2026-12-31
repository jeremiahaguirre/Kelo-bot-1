import json,sys
hook=open('/tmp/claude-0/s/253283726129/scratchpad/hook.js').read()
spots=sys.argv[1].split(','); rounds=int(sys.argv[2]); cuts={}
for a in sys.argv[3:]:
    n,r=a.split('=',1); cuts[n]=[f"window.__skip=(n,o,m)=>({r});0" if r.startswith('(') or '=>' in r or 'n.' in r or 'm.' in r else f"window.__skip=n=>/{r}/.test(n);0","window.__skip=null;0"]
print(json.dumps({"js":hook,"spots":spots,"rounds":rounds,"cutsOnly":True,"cuts":cuts}))
