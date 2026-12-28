# sm.py results.json [seen.txt]: every pair played on both builds, only what is lost, won, slower or shorter/longer over 30 %, or touches more; with seen.txt only what is new
import json,sys,os,re
bad=re.compile(r'^(false|still at it|turned-back|machine out of reach|failed|ERROR|PAGE|undefined$|null$|"?not[- ]|"?no[- ]|"?cannot|"?busy|"?truck-|"?control|"?needs|"?stopped|"?learning|"?nothing|"?interrupted|not in)')
g=lambda q: not bad.match(q['r']) and not(q['r'][:1]=='{' and '"ok":true' not in q['r'])
R=json.load(open(sys.argv[1])); sf=sys.argv[2] if len(sys.argv)>2 else None
seen=set(open(sf).read().split('\n')) if sf and os.path.exists(sf) else set(); n=0;one=0;out=[];new=[]
T={'build':[0,0],'main':[0,0]}
for k,q in R.items():
  if not('build' in q and 'main' in q): one+=1; continue
  n+=1; b,m=q['build'],q['main']; f=[]
  tb,tm=b.get('touch') or {},m.get('touch') or {}
  for s,t in(('build',tb),('main',tm)): T[s][0]+=t.get('he',0);T[s][1]+=t.get('veh',0)
  if g(b)!=g(m): f.append('LOST' if g(m) else 'won')
  elif not g(b): f.append('both fail')
  if g(b) and g(m):
    if b['s']>20 and b['s']>1.3*m['s']: f.append('SLOWER')
    w,v=tb.get('walked') or 0,tm.get('walked') or 0
    if max(w,v)>20 and (w>1.3*v or v>1.3*w): f.append('METRES')
  if tb.get('he',0)>tm.get('he',0)+.05: f.append('HE TOUCHES')
  if tb.get('veh',0)>tm.get('veh',0)+.05: f.append('VEHICLE TOUCHES')
  if b.get('errs'): f.append('ERR '+b['errs'][0][:100])
  if not f: continue
  id=k+'/'+str(b.get('alone'))+str(m.get('alone'))+','.join(f)
  if id in seen: continue
  new.append(id)
  l=lambda q,t:f"{q['r'][:90]} {q['s']}s w{t.get('walked')} he{t.get('he')} v{t.get('veh')}{' ALONE' if q.get('alone') else ''}"
  out.append(f"{k} [{', '.join(f)}]\n   ours {l(b,tb)} @{b.get('at')} \"{b.get('says','')[:90]}\"\n   live {l(m,tm)} @{m.get('at')}"+('\n   on '+'; '.join(tb.get('on',[])[:2])[:260] if any('TOUCH' in x for x in f) else ''))
print(n,'pairs,',one,'one side only; touches ours he %.2f veh %.2f, live he %.2f veh %.2f'%(*T['build'],*T['main'])); print('\n'.join(out))
if sf: open(sf,'a').write('\n'.join(new)+'\n')
