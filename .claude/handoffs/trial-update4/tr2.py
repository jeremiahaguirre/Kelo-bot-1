import json,re,sys
r=json.load(open('/tmp/claude-0/s/0/scratchpad/o/%s.json'%sys.argv[1]))[0]; lo,hi=float(sys.argv[2]),float(sys.argv[3]); mx=int(sys.argv[4]) if len(sys.argv)>4 else 40
t='\n'.join(str(l['end']) for l in r['log'] if l['what']=='TRACE').split('\n'); last='';c=0
for l in t:
    try: s=float(l.split()[0])
    except: continue
    if lo<=s<=hi and 'artic-route' not in l and 'manoeuvre-skip' not in l:
        k=re.sub('[-0-9.]+','#',l)[:50]
        if k==last: continue
        last=k; print(l[:165]); c+=1
        if c>=mx: break
