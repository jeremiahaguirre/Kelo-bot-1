import json,re,os
S='/tmp/claude-0/s/834254377606/scratchpad/o/'; T={'live':[0,0,0,0],'n5':[0,0,0,0]}
base=os.path.getmtime(S+'late0-n5.json')-4000
for h in range(24):
 row=[]
 for b in ('live','n5'):
  f=S+f'late{h}-{b}.json'
  if not os.path.exists(f) or os.path.getmtime(f)<base: row.append(b+' -'); continue
  r=json.load(open(f))[0]
  if 'game' not in r: row.append(b+' FAIL '+str(r.get('fail'))[:80]); continue
  B=[q for q in r['hits'] if not re.match('seated|lying|boarding',q['how'])]; m=[q for q in B if not q.get('vehicle')]; v=[q for q in B if q.get('vehicle')]
  s=lambda l:round(sum(q['s'] for q in l),2); c=lambda l:max([q['cm'] for q in l] or [0]); e=str(r['log'][0].get('end')); st=re.search(r'way to go: (\d+)',e); rl=r.get('rolled'); rl=round(sum(rl.values())) if isinstance(rl,dict) else rl
  t=T[b]; t[0]+=s(m); t[1]+=s(v); t[2]+=r['walked']; t[3]+=rl or 0
  top=max(m,key=lambda q:q['s'],default=None)
  row.append(f"{b} he {s(m)}s/{c(m)} veh {s(v)}s/{c(v)} walk {r['walked']} drive {rl} stood {st and st[1]} err {len(r['errors'])}{'' if r.get('whole') else ' CUT'} {top and (top['what'][:22]+' ['+top['how'][:12]+']')}")
 print(h,' | '.join(row))
print(T)
