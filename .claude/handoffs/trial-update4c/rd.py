import json,re,sys
R=json.load(open(sys.argv[1])); bad=re.compile(r'^(false|still at it|turned-back|machine out of reach|failed|ERROR|PAGE|undefined$|null$|"?not[- ]|"?no[- ]|"?cannot|"?busy|"?truck-|"?control|"?needs|"?stopped|"?learning|"?nothing|"?interrupted|not in)')
good=lambda q: bool(q) and not bad.match(q['r']) and not (q['r'][0]=='{' and '"ok":true' not in q['r'])
only=re.compile(sys.argv[2]) if len(sys.argv)>2 else None; n=0
for k,v in sorted(R.items()):
    if only and not only.search(k): continue
    b,m=v.get('build'),v.get('main'); n+=1
    if not b or not m: print('ONE SIDE',k,list(v)); continue
    gb,gm=good(b),good(m); t='LOST' if gm and not gb else 'WON' if gb and not gm else 'SLOW' if gb and b['s']>1.1*m['s']+5 else ''
    if not t and gb and gm and (max(b['s'],m['s'])>10) and (b['s']>1.3*m['s'] or m['s']>1.3*b['s']): t='DIFFERS'
    tb,tm=b.get('touch'),m.get('touch')
    if not t and tb and tm and max(tb['walked'],tm['walked'])>20 and (tb['walked']>1.3*tm['walked'] or tm['walked']>1.3*tb['walked']): t='METRES %s %s'%(tb['walked'],tm['walked'])
    if t: print(t,k,'| build',b['r'][:60],b['s'],b.get('alone'),'| main',m['r'][:60],m['s'],m.get('alone'),b.get('errs',[''])[0][:80])
print(n)
