import json,glob,re,os
ok=lambda l: l and l.get('end') is not None and not re.search(r'NOT REACHED|MARK \d+ x WRONG|time up|^error|^false|^waiting|^not-ready|^no visit|^\{|^undefined|^0 \{',l['end'])
def s(f):
  r=json.load(open(f)); r=r[0] if isinstance(r,list) else r
  h=[q for q in r['hits'] if not re.match('seated|lying|boarding',q['how'])]
  return r,sum(q['s'] for q in h if q.get('vehicle')),sum(q['s'] for q in h if not q.get('vehicle'))
for f in sorted(glob.glob('t-fin*.json')):
  g=f.replace('t-fin','t-live'); 
  try: a,av,ah=s(f)
  except Exception as e: print(f,'bad'); continue
  line=f"{f[5:-5]}: here steps {sum(map(ok,a['log']))}/{len(a['log'])} veh {av:.1f} he {ah:.1f} err {len(a['errors'])}"
  if os.path.exists(g):
    try:
      b,bv,bh=s(g); line+=f" | live {sum(map(ok,b['log']))}/{len(b['log'])} veh {bv:.1f} he {bh:.1f} err {len(b['errors'])}"
      L={l['what']:ok(l) for l in b['log']}
      line+=' | lost '+str([l['what'][:60]+' => '+l['end'][:80] for l in a['log'] if not ok(l) and L.get(l['what'])])
    except Exception: line+=' | live bad'
  print(line)
