import json,sys,re
for f in sys.argv[1:]:
  try: r=json.load(open('/tmp/claude-0/s/727570460354/scratchpad/o/'+f+'.json'))[0]
  except Exception as e: print(f,'NONE',open('/tmp/claude-0/s/727570460354/scratchpad/o/'+f+'.txt').read()[-300:]); continue
  v=[h for h in r['hits'] if h.get('vehicle')]; print('==',f,'fail',str(r.get('fail'))[:150],'err',r['errors'][:1],'veh touches',[(h['cm'],h['s'],h['what'][:30],h['at']) for h in v][:4])
  for l in r['log']:
    if l['what'] in('about',): continue
    e=str(l['end']); head,_,n=e.partition(' << '); head=re.sub(r' said .*','',head)
    notes=[q for q in re.sub(r' @he .*','',n).split(' | ') if 'route{' not in q]; print('  ',l['what'],l.get('s'),'s |',head[:90],'|',' | '.join(q[:85] for q in notes[:7]),'...' if len(notes)>10 else '',' | '.join(q[:85] for q in notes[7:][-4:]))
