import json,sys
S='/tmp/claude-0/s/896673208829/scratchpad/'
for f in sys.argv[1:]:
  try: d=json.load(open(S+f+'.json'))
  except Exception as e: print(f,e,open(S+f+'.txt').read()[-600:]);continue
  rs=(d if isinstance(d,list) else d.get('parts') or d.get('out') or [d])
  for r in rs:
    print('==',f,r['name'],'game',r['game'],'real',r['real'],'whole',r['whole'],'fail',r.get('fail'),'err',len(r['errors']))
    for l in r['log']: print('  *',l['what'],l.get('s'),str(l.get('end'))[:int(1e4 if '-v' in sys.argv else 500)])
    for e in r['events']: print('   EV',e['who'],e['at'],e['s'],'s',e['cm'],'cm',e['step'][:40])
