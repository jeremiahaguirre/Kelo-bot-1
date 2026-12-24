import json,re
P="drive1,drive2,v1a,v1b,v2a,v2b,v3a,v3b,v3c,v4a,v4b,v4c,v4d,v5a,v5b,v6,v7,v8,v9,v10,v11,v12,v13,v14,v15,v16,v17,v18".split(',')
bad=re.compile(r'NOT REACHED|MARK \d+ x WRONG|time up|^error|^false|^waiting|^not-ready|^no visit|^\{|^undefined|^tow-failed|^no-')
def g(s,l,p):
    try: return json.load(open(f't-{s}{l}-{p}.json'))[0]
    except Exception as e: return None
def sec(r):
    a=[0,0]
    for h in r['hits']:
        if not re.match('seated|lying|boarding',h['how']): a[1 if h.get('vehicle') else 0]+=h['s']
    return a
for l in (0,1):
    T=[0]*8
    print('=== LA' if l else '=== no LA')
    for p in P:
        a,b=g('live',l,p),g('fin',l,p)
        if not a or not b: print(p,'MISSING',bool(a),bool(b)); continue
        la=[(x['what'],not bad.search(x['end'] or '')) for x in a['log']]; lb=[(x['what'],not bad.search(x['end'] or '')) for x in b['log']]
        sa,sb=sec(a),sec(b); ea,eb=len(a['errors']),len(b['errors'])
        for i,v in enumerate([sum(k for _,k in la),sum(k for _,k in lb),sa[1],sb[1],sa[0],sb[0],ea,eb]): T[i]+=v
        fl='' if not(a.get('fail') or b.get('fail') or not a.get('done') or not b.get('done')) else f" FAIL/CUT live {a.get('fail')} {a.get('done')} mine {b.get('fail')} {b.get('done')}"
        n=f"{p}: {T and sum(k for _,k in la)}/{len(la)} | {sum(k for _,k in lb)}/{len(lb)} veh {sa[1]:.1f}|{sb[1]:.1f} he {sa[0]:.1f}|{sb[0]:.1f} s {a.get('game')}|{b.get('game')}{fl}"
        lost=[(i,w) for i,(w,k) in enumerate(la) if k and not(i<len(lb) and lb[i][1])]; won=[(i,w) for i,(w,k) in enumerate(lb) if k and not(i<len(la) and la[i][1])]
        if lost or won or sb[1]>sa[1]+.3 or sb[0]>sa[0]+.3 or fl: print(n)
        for i,w in lost: print('   LOST',w,'->',(b['log'][i]['end'] if i<len(b['log']) else 'not come to')[:170],'| live',a['log'][i]['end'][:90])
        for i,w in won: print('   won',w)
        if sb[1]>.4: 
            for h in sorted(b['hits'],key=lambda h:-h['s'])[:3]:
                if h.get('vehicle'): print('     in',h['what'][:60],h['size'],'at',h['at'],h['s'],'s',h['cm'],'cm',h['step'][:40])
    print('TOTAL steps %d|%d vehicles %.1f|%.1f he %.1f|%.1f errors %d|%d (live|mine)'%tuple(T))
