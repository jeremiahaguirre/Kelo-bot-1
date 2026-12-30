import sys,re,math
for f in sys.argv[1:]:
    A=[];
    for l in open(f):
        m=re.match(r'([\d.]+) T (\S+) (\S+) (\S+) (\S+) g \S \| (.*)',l)
        if m: A.append((float(m[1]),float(m[2]),float(m[3]),float(m[4]),m[5],m[6]))
    # take one of two interleaved plays: time goes back
    B=[]
    for r in A:
        if not B or 0.5<r[0]-B[-1][0]<1.6 and math.hypot(r[1]-B[-1][1],r[2]-B[-1][2])<25: B.append(r)
    W=[r for r in B if r[4]!='foot']; far=min(W,key=lambda r:r[1]); 
    for n,P in (('out',[r for r in W if r[0]<=far[0]]),('home',[r for r in W if r[0]>=far[0]])):
        d=sum(math.hypot(b[1]-a[1],b[2]-a[2]) for a,b in zip(P,P[1:]) if b[0]-a[0]<2); st=sum(1 for a,b in zip(P,P[1:]) if math.hypot(b[1]-a[1],b[2]-a[2])<0.3 and b[0]-a[0]<2); slow=sum(1 for a,b in zip(P,P[1:]) if 0.3<=math.hypot(b[1]-a[1],b[2]-a[2])<3 and b[0]-a[0]<2)
        print(f.split('/')[-1],n,'from s',P[0][0],'to',P[-1][0],'units',round(d),'standing',st,'under 3 u/s',slow,'turned at',f'{far[1]:.0f},{far[2]:.0f}')
