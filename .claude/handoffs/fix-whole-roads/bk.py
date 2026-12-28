import json,sys
for f in sys.argv[1:]:
  try: r=json.load(open(f'/tmp/claude-0/s/687330603560/scratchpad/T/o/{f}.json'))[0]
  except Exception as e: print(f,'none'); continue
  print('==',f,[(l['what'][:32],l.get('s'),str(l['end'])[:40]) for l in r['log'] if 'ountain' in l['what']],[(h['what'][:20],h['cm'],h['s'],h['at']) for h in r['hits'] if h.get('vehicle') and h['cm']>=2][:5])
