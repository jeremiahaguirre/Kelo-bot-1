import json,re,sys
def rd(t):
    s=open('../o/w-cnt-%s-7.json'%t).read(); j=json.loads(s); e=' '.join(l['end'] for l in j[0]['log']); return json.loads(re.search('CNT(.*)TNC',e.replace('\\"','"')).group(1))
a,b=rd('main'),rd('w'); T=[0,0,0,0]
for k in b:
    x,y=a.get(k,[0,0,{}]),b[k]; T=[T[0]+x[0],T[1]+y[0],T[2]+x[1],T[3]+y[1]]
    d=[(n,y[2].get(n,0)-x[2].get(n,0)) for n in sorted(set(x[2])|set(y[2])) if y[2].get(n,0)!=x[2].get(n,0)]
    print(k.ljust(27),x[0],'->',y[0],'shadow',x[1],'->',y[1],' '.join('%s%+d'%q for q in d)[:230])
print('all',T)
