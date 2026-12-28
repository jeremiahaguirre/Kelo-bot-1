import json,sys
O='/tmp/claude-0/s/062756894468/scratchpad/T/o/'
la=sys.argv[1]; parts=sys.argv[2].split(','); bs=sys.argv[3].split(',')
for p in parts:
    R={}
    for b in bs:
      try: r=json.load(open(f'{O}t-{p}-{la}-{b}.json'))[0]
      except Exception: print(p,b,'none'); continue
      for l in r['log']:
        if l['what']!='TRACE': R.setdefault(l['what'][-22:],[]).append((b,round(float(l['s'])),str(l['end'])[:30]))
      h=[(x['what'][:24],x['cm'],x['s'],x['at']) for x in r['hits'] if x.get('vehicle') and x['cm']>=2 and 'Glove' not in x['what']]
      if h or r['errors'] : print('  HIT',p,b,h[:4],r['errors'][:1])
    for k in R: print(p,k,*R[k],sep=' | ')
