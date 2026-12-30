# live15.py <results.json> <folder with live-1..4.json> [all]: ours beside live's count; without "all" only what is worse
import json,sys,re
L={}
for i in range(1,5): L.update(json.load(open(f'{sys.argv[2]}/live-{i}.json'))['entries'])
R=json.load(open(sys.argv[1])); every=len(sys.argv)>3; n=bad=0; tot=[0,0,0,0]
no=re.compile(r'^(false|still at it|turned-back|machine out of reach|failed|ERROR|PAGE|undefined$|null$|"?not[- ]|"?no[- ]|"?cannot|"?busy|"?truck-|"?control|"?needs|"?stopped|"?learning|"?nothing|"?interrupted|not in)')
for k,v in R.items():
    b=v['build']; t=b.get('touch') or {}; l=L.get(k); n+=1; good=not no.match(str(b['r'])) or bool(b.get('no')); he,ve=t.get('he') or 0,t.get('veh') or 0
    w=[]
    if not good: w.append('NOT DONE' if not l or l['k']!='bad' else 'not done, live neither')
    if l:
        tot=[a+c for a,c in zip(tot,(l['he'],l['veh'],he,ve))]
        if ve>l['veh']+.05: w.append('VEH MORE')
        if he>l['he']+.05: w.append('he more')
        if good and l['k']!='bad' and b['s']>1.3*l['s'] and b['s']>20: w.append('slower')
    elif ve: w.append('VEH, not in live\'s table')
    if b.get('let'): w.append('LET THROUGH')
    if b.get('errs'): w.append('ERR '+str(b['errs'])[:120])
    bad+=bool(w)
    if w or every: print(k[:46],'|',f"live {l['r'][:24]} {l['s']} s he {l['he']} veh {l['veh']}" if l else 'live -','|',str(b['r'])[:60],b['s'],'s he',he,'veh',ve,'|',', '.join(w))
print(n,'played,',bad,'named; live he %.2f veh %.2f, ours he %.2f veh %.2f (entries in both)'%tuple(tot))
