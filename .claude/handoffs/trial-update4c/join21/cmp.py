import json,re
S='SCRATCH/'
A,B=[json.load(open(S+'gr-%s/results.json'%w)) for w in('live','new')]
bad=re.compile(r'^(false|still at it|turned-back|machine out|failed|ERROR|PAGE|undefined$|null$|"?not[- ]|"?no[- ]|"?cannot|"?busy|"?truck-|"?control|"?needs|"?stopped|"?learning|"?nothing|"?interrupted|not in)')
g=lambda r:not bad.match(r) and not(r[:1]=='{' and '"ok":true' not in r)
n=0
for k in A:
    if k not in B: continue
    a,b=A[k]['build'],B[k]['build']; n+=1; ga,gb=g(a['r']),g(b['r']); t=lambda q,w:(q.get('touch') or {}).get(w,0)
    f=[]
    if ga and not gb: f.append('LOSS')
    if gb and not ga: f.append('better')
    if not ga and not gb: f.append('neither')
    if ga and gb and b['s']>20 and b['s']>1.3*a['s']: f.append('slower')
    if t(b,'he')>t(a,'he')+.3 or t(b,'veh')>t(a,'veh')+.3: f.append('touches')
    if b.get('let'): f.append('LET')
    if b.get('errs'): f.append('ERR '+str(b['errs'])[:120])
    if f: print(','.join(f),'|',k,'| live',a['r'][:70],a['s'],t(a,'he'),t(a,'veh'),'| ours',b['r'][:90],b['s'],t(b,'he'),t(b,'veh'))
print('both played',n,'live',len(A),'ours',len(B))
