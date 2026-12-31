import json,sys,re
S='SCRATCH/tb/'
for a in sys.argv[1:]:
  b,j=a.split(':')[:2]; x=a.split(':')[2] if a.count(':')>1 else 'm'
  try:
    t=open(f'{S}{j}-{b}-{x}/log.txt').read(); d=json.load(open(f'{S}{j}-{b}-{x}/sight.json')); m=re.search(r'([\d.]+) JOB .*',t)
    print(f"{j:8}{b:5} s {d['seconds']:6} head {d['head']:4} hands {d['hands']:4} jumps {d['jumps']:3} pumps {d['pumps']:2} gone {d['hisThingGone']:4} full {d['halfFilled']:4} near {d['lensNear']:4} err {t.count('PAGE ERROR')} | {m[0][:75] if m else 'NO END'} | {list(d['by'].items())[:3]}")
  except Exception as e: print(j,b,'?',repr(e)[:100])
