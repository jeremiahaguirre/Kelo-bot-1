# rows.py <run>...: each rest with its length, and what came between it and the one before
import sys,json,re
for r in sys.argv[1:]:
    E=[]
    for l in open(r+'/log.txt'):
        m=re.search(r' DAY CARD (\{.*)$',l)
        if m:
            try:E.append(json.loads(m[1]))
            except Exception:pass
    row=0;same=0;out=[];last=None;btw=[]
    for a,b in zip(E,E[1:]):
        c=a['c'];d=(b['t']-a['t'])/30
        if c.startswith('Taking it easy') or c.startswith('Sitting in the cafe'):
            real=[x for x in btw if not re.match(r'(Walking to|At |Off to|Going to)',x)]
            if last and not real: (same:=same+1) if last==c else (row:=row+1)
            out.append(f"{a['h']} {'S' if 'sofa' in c else 'L' if 'lake' in c else 'C'}{d:.0f}{'' if real else '!'}");last=c;btw=[]
        else: btw.append(c)
    print(r[-12:],'to another seat with nothing between:',row,'| back to the same:',same,'|',' '.join(out))
