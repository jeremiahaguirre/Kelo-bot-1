import json,sys,re
S='/tmp/claude-0/s/438609890387/scratchpad/o/'
top=int(sys.argv[3]) if len(sys.argv)>3 else 12
for site in sys.argv[2].split(','):
  for fam in sys.argv[1]:
    n=d=0;T=[];w=0;s=0;ev=[];pe=0;miss=[]
    for k in range(8):
      try: R=json.load(open(f'{S}{fam}{k}-{site}.json'))
      except Exception as e: miss.append(k);continue
      for r in R:
        pe+=len(r['errors']or[])
        if not r['whole']: miss.append(str(k)+str(r['fail']))
        for l in r['log']:
          n+=1;e=l.get('end','')
          if e.startswith('docked'): d+=1
          else: print('  NOT',l['what'],e[:260])
          m=re.search(r' ([\d.]+) s,',e)
          if m:T.append(float(m[1]))
          if 'poses' in sys.argv: print(l['what'][5:],e[7:150])
        for h in r['hits']:
          if re.match('seated|lying|boarding',h['how']) or h['step']=='setup': continue
          s+=h['s'];w=max(w,h['cm']);ev.append(h)
    T.sort()
    G={}
    for h in ev:
      g=G.setdefault((h['step'][5:],re.split('[ <]',h['what'])[0].split('_')[0]+'/'+h['part'],h['how'][:14],h['doing'][:9]),[0,0,0,h['at'],h['thing']]);g[0]=max(g[0],h['s']);g[1]=max(g[1],h['cm']);g[2]+=1
    print(site,fam,'homes',n,'docked',d,'touch s %.2f'%s,'worst',w,'n',len(ev),'mean s %.1f median %.1f'%(sum(T)/max(1,len(T)),T[len(T)//2] if T else 0),'max',max(T or [0]),'errors',pe,'missing',miss)
    for k,g in sorted(G.items(),key=lambda x:-x[1][0]*x[1][1])[:top]: print('   ','%.2f s %4.1f cm'%(g[0],g[1]),*k,g[3],g[4])
