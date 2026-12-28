import json,sys
r=json.load(open(sys.argv[1]))[0]; a,b=float(sys.argv[2]),float(sys.argv[3])
t=[l for l in r['log'] if l['what']=='TRACE'][0]['end']
for l in str(t).split('\n'):
    try: s=float(l.split()[0])
    except: continue
    if a<=s<=b: print(l[:230])
