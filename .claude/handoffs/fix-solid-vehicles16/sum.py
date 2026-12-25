import json,sys
for f in sys.argv[1:]:
  d=json.load(open('/tmp/claude-0/s/700876559269/scratchpad/'+f+'.json'));r=(d if isinstance(d,list) else d.get('parts') or d.get('out') or [d])[0]
  print('==',f,'whole',r['whole'],'game',r['game'],'real',r['real'],'fail',r.get('fail'))
  for l in r['log']: print(' *',l['what'],l.get('s'),'s',str(l.get('end'))[:1900])
  t=open('/tmp/claude-0/s/700876559269/scratchpad/'+f+'.txt').read()
  print([l[:200] for l in t.split('\n') if 'touches,' in l])
