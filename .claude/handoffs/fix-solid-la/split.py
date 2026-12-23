# where a job's seconds go: phases by (implement on hitch, strip), with time standing, planned back
import re,sys
for f in sys.argv[1:]:
    rows=[]
    for l in open(f,errors='replace'):
        m=re.match(r'(\d+) (foot|.{1,10}?) (-?[\d.]+) (-?[\d.]+) (-?[\d.]+) (\S+) to (-?[\d.]+) (-?[\d.]+)',l)
        if m: rows.append((int(m[1]),m[2],float(m[3]),float(m[4]),float(m[5]),m[6],m[7]+'/'+m[8],'strip' in l))
    print('==',f.split('/')[-1]); s=None; import math
    seg=[]
    for i,r in enumerate(rows):
        k=(r[1],r[5],r[6],r[7])
        if k!=s: seg.append([k,r[0],r[0],r[2:4],r[2:4],0]); s=k
        g=seg[-1]; g[2]=r[0]; g[4]=r[2:4]
        if i:
            p=rows[i-1]; dx,dz=(r[2]-p[2]),(p[3]-r[3])
            if math.hypot(dx,dz)>.05 and dx*math.sin(r[4])+dz*math.cos(r[4])<0: g[5]+=r[0]-p[0]
    for i,g in enumerate(seg):
        e=seg[i+1][1] if i+1<len(seg) else g[2]
        if e-g[1]>=4: print('%4d +%3d back %3d %s hitch %s to %s %s  %s > %s'%(g[1],e-g[1],g[5],g[0][0][:6],g[0][1],g[0][2],'STRIP' if g[0][3] else '',g[3],g[4]))
