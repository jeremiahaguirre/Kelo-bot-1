# ct.py: the a5 trips beside the table of #69 (live and ours)
import json,glob,re
T={}
for l in open('/tmp/claude-0/s/336960380036/scratchpad/T/tp/trips-table.txt'):
  q=[x.strip() for x in l.split('|')]
  if len(q)>4 and q[0].startswith('B7-'): T[(q[0][3:],q[1])]=(q[2],q[3],q[4])
for f in sorted(glob.glob('A7-*-a5.json')):
  r=json.load(open(f))[0]; k=f[3:-8]
  h=[(x['what'][:22],x['cm'],x['s']) for x in r['hits'] if x.get('vehicle') and x['cm']>=2]
  print('##',k,'veh hits',h[:4],'errors',len(r.get('errors') or []),r.get('fail') or '')
  for l in r['log']:
    t=next((v for (a,b),v in T.items() if a==k and b.strip()[-30:]==l['what'].strip()[-30:]),None)
    print('  ',l['what'][:46],'|',l['s'],str(l['end'])[:28],'| live',t and t[0],'| #69',t and t[1])
