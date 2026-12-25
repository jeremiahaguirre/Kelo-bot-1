import json,re
S='/tmp/claude-0/s/0/scratchpad/o/aj/results.json';r=json.load(open(S))
bad=re.compile(r'^(false|still at it|ERROR|PAGE|undefined$|null$|"?not[- ]|"?no[- ]|"?cannot|"?busy|"?truck-|"?control|"?needs|"?stopped|"?learning|"?nothing|"?interrupted|not in)')
def good(q): return not bad.match(q['r']) and not (q['r'][:1]=='{' and '"ok":true' not in q['r'])
n=sum(len(v) for v in r.values());b=[k for k in r if len(r[k])==2];print(n,'plays',len(b),'on both')
for k in b:
    B,M=r[k]['build'],r[k]['main'];g,m=good(B),good(M)
    t='LOST' if m and not g else 'better' if g and not m else 'SLOWER' if g and B['s']>20 and B['s']>1.1*M['s'] else 'errs' if B.get('errs') and not M.get('errs') else None
    if t: print(t,k,'| live',M['r'][:45],M['s'],'| join',B['r'][:45],B['s'],(B.get('errs') or [''])[0][:80])
