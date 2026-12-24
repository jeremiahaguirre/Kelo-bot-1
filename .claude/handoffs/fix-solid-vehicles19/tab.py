import json,re,glob
O='/tmp/claude-0/s/503790009883/scratchpad/o/'
def rd(t):
    D={}
    for f in sorted(glob.glob(O+'cb*-'+t+'.json')):
        r=json.load(open(f))[0]
        if r['errors']: print('ERR',f,r['errors'][:1])
        for l in r['log']:
            e=l['end'].split('@he')[0]; o=[]
            for part in e.split('||'):
                q=re.findall(r'climbing (?:in|out) (\w+) ([^;]*?) ([\d.]+)cm ([\d.]+)s@',part); m=max(q,key=lambda x:float(x[3])*float(x[2]),default=None)
                o.append('%4.1f cm %.2f s %s'%(max([float(x[2]) for x in q] or [0]),max([float(x[3]) for x in q] or [0]),m[0]+' '+m[1][:18] if m else ''))
            D[l['what'].strip()]=(e[:5],o[0],o[-1])
    return D
a,b=rd('live'),rd('w6')
for k in b: print(k[:30],'\n  live',a.get(k),'\n  new ',b[k])
