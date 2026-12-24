import json,sys,os
S='/tmp/claude-0/s/980192297893/scratchpad/o/'
for k in sys.argv[1:]:
  for b in ('base','w'):
    try: r=json.load(open(S+k+'-'+b+'.json'))[0]
    except Exception as e: print(k,b,'NO RESULT',open(S+k+'-'+b+'.txt').read()[-250:] if os.path.exists(S+k+'-'+b+'.txt') else ''); continue
    print('##',k,b,'keys' if 0 else '',' / '.join('%s %ss %s'%(l['what'][:26],l.get('s'),l['end'].split('@he')[0][:int(os.environ.get('C','170'))]) for l in r['log']))
    H=r.get('hits') or r.get('touches') or []
    A={}
    for h in H:
      a=h.get('how','')[:34]+'|'+str(h.get('part',''))+'|'+h.get('what','')[:44]; e=A.setdefault(a,[0,0]); e[0]=max(e[0],h.get('deep',h.get('cm',0))); e[1]+=h.get('ms',0)
    for a,e in sorted(A.items(),key=lambda q:-q[1][0]*q[1][1])[:int(os.environ.get('T','4'))]: print('    %.1f cm %.2f s %s'%(e[0]/1.6*100,e[1]/1000,a))
