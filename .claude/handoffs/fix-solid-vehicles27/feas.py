import glob,math,sys
R=.42
def reach(a,way,L,sh,yaw,hand,back):
    # points on the door turned a: (p*cos, -p*sin) for back hinge (way=1: opens outward to -z); returns whether any p is within reach
    s=1 if way>0 else -1
    best=9
    for i in range(int((L-.08)/.03)+1):
        p=.05+i*.03; x=s*p*math.cos(a); z=-p*math.sin(a)-0.0
        dx,dz=x-sh[0],z-sh[2]; d=math.hypot(dx,dz)
        f=dx*math.sin(yaw)+dz*math.cos(yaw)      # how far in front
        if d<=R and f>-back: best=min(best,d)
    return best<9
for back in (.16,.32):
  print('hand at most',back,'m behind his shoulder')
  for f in sorted(glob.glob('/tmp/claude-0/s/019887288051/scratchpad/o/P-*.txt')):
    for dr in ('in','out'):
        F=[]
        for l in open(f):
            w=l.split()
            if w[1]!=dr: continue
            v=lambda s:[float(q) for q in s.split(',')]
            F.append((float(w[2]),float(w[3]),float(w[4]),int(w[5]),v(w[6]),v(w[7]),float(w[10])))
        if not F: continue
        OP=(0.8 if 'KX' in f else 1.25); N=26; A=[OP*i/(N-1) for i in range(N)]
        S=[]
        for u,least,L,way,l,r,yaw in F:
            S.append([ (a>=min(least,OP)-.06) and (reach(a,way,L,l,yaw,'l',back) or reach(a,way,L,r,yaw,'r',back)) for a in A])
        FF=F if dr=='in' else F[::-1]; SS=S if dr=='in' else S[::-1]
        # moving the door from OP to 0 (in), hand on it all along, at most .16 rad a sample, he may wait (stay) at a cost: fewest waits
        INF=9e9; cost=[INF]*N; bestend=INF
        cost0=None
        for i,ok in enumerate(SS):
            least=FF[i][1]
            new=[INF]*N
            free=True
            if ok[N-1] and free: new[N-1]=0
            for j in range(N):
                if ok[j]:
                    c=min(cost[j:min(N,j+4)]) if True else INF
                    new[j]=min(new[j],c)
            # waits
            for j in range(N-2,-1,-1):
                if ok[j] and new[j+1]<INF and ok[j+1]: new[j]=min(new[j],new[j+1]+.022*1)
            cost=new; bestend=min(bestend,cost[0])
        reachspan=[]
        for i in range(0,len(FF),max(1,len(FF)//9)):
            g=[A[j] for j in range(N) if SS[i][j]]
            reachspan.append('u%.2f>%.2f:%s'%(FF[i][0],FF[i][1],('%.2f-%.2f'%(min(g),max(g)) if g else '-')))
        print(' ',f.split('P-')[1][:12],dr,'len %.2f'%F[0][2],'CAN, waits %.2f s'%bestend if bestend<INF else 'CANNOT', ' '.join(reachspan) if back>.2 else '')
