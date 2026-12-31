# cards.py <run>: minutes by card, longest first (kinds merged)
import sys,json,re,collections
E=[]
for l in open(f'{sys.argv[1]}/log.txt'):
    m=re.search(r' DAY CARD (\{.*)$',l)
    if m:
        try:E.append(json.loads(m[1]))
        except Exception:pass
T=collections.Counter();N=collections.Counter()
for a,b in zip(E,E[1:]): T[a['c'][:48]]+=(b['t']-a['t'])/30;N[a['c'][:48]]+=1
print(sys.argv[1][-10:],' | '.join(f'{k} {v:.0f}m x{N[k]}' for k,v in T.most_common(45)))
