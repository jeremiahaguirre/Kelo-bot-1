
import json,sys
S='/tmp/claude-0/s/219113854769/scratchpad/o/'
def L(f):
    d=json.load(open(S+f)); o={}
    for k,v in d['rows']:
        o[k]=(v[0]/d['n'],v[1]/d['n'])
    return o
a,b=L(sys.argv[1]),L(sys.argv[2])
r=sorted(((b.get(k,(0,0))[1]-a.get(k,(0,0))[1],b.get(k,(0,0))[0]-a.get(k,(0,0))[0],k) for k in set(a)|set(b)),key=lambda q:-abs(q[0]))
print('tris',round(sum(q[0] for q in r)),'draws',round(sum(q[1] for q in r),1))
for q in r[:14]: print(round(q[0]),round(q[1],1),q[2][:150])
print('by draws'); [print(round(q[0]),round(q[1],1),q[2][:150]) for q in sorted(r,key=lambda q:-abs(q[1]))[:6]]
