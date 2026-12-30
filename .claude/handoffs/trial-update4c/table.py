import json,sys,re
S='SCRATCH/tb/'; A,B,*J=sys.argv[1:]
for j in J:
  for b in (A,B):
    try:
      t=open(S+f'{j}-{b}/log.txt').read(); d=json.load(open(S+f'{j}-{b}/sight.json')); s=d.get('sum',d); m=re.search(r'JOB .*',t)
      print(f"{j:8}{b:6} s {s['seconds']:6} head {s['head']:5} hands {s['hands']:5} off {s['offPicture']} gone {s['hisThingGone']} jumps {s['jumps']} pumps {s['pumps']} near {s['lensNear']} full {s['halfFilled']} err {t.count('PAGE ERROR')} | {m[0][:90] if m else 'NO END'} | {list(s['by'].items())[:4]}")
    except Exception as e: print(j,b,'?',e)
