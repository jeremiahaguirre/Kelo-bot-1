import json,sys
for f in sys.argv[1:]:
    for l in open(f):
        if l.startswith('PAGE') or l.startswith('["floor'): print(l.strip()[:300]); continue
        try: d=json.loads(l)
        except Exception: print(l[:200]); continue
        R=[tuple(map(float,r.split('/'))) for r in d['rows'].split()]
        lo=min(r[2] for r in R if -0.6<r[0]<-0.1); hb=[r for r in R if r[0]<0 and r[2]<=lo+8]; top=min(r[0] for r in hb)
        sh=[r for r in R if top<=r[0]<=0.35]; w=max(sh,key=lambda r:r[1]); lb=max((r for r in R if .35<r[0]<.75),key=lambda r:r[1])
        print(f"{d['skin']:16s} tilt {d['tilt']:5} down {d['down']} board {d['board_cm']:5} worst head..shoulders {w[1]:5} at {w[0]:5}  waist {lb[1]} at {lb[0]}")
