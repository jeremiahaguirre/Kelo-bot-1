# loops.py <log of income.cjs>...: what he did over and over (cards seen most, with their hours), what stood longest, walks given up, work that said no
import sys,re,collections as C
for f in sys.argv[1:]:
    n=C.Counter(); long=C.Counter(); up=C.Counter(); no=C.Counter(); last=None; t=0
    for l in open(f,errors='ignore'):
        m=re.match(r'([\d.]+) h (\w+) (.*)',l)
        if not m: continue
        t=float(m[1])
        if m[2]=='CARD':
            c=re.sub(r'\s*\(\d+%\)','',re.sub(r' at -?[\d.]+,-?[\d.]+\s*$','',m[3]))[:60]
            if last: long[last[0]]+=t-last[1]
            if not last or last[0]!=c: n[c]+=1
            last=(c,t)
        elif 'GAVE UP' in l: up[re.sub(r' at .*\|',' |',m[3])[:90]]+=1
        elif m[2]=='TR' and '-> false' in l: no[m[3].split('(')[0]]+=1
    print('==',f.split('/')[-1],f'{t:.2f} h'); print(' often:',[f'{a} {b}' for a,b in n.most_common(9)]); print(' longest (h):',[f'{a} {b:.2f}' for a,b in long.most_common(7)]); print(' given up:',dict(up.most_common(6)),' no:',dict(no))
