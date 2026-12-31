#!/bin/bash
# save.sh: the grown game's results so far, small, into the handoff
S=SCRATCH; for w in live new; do [ -s $S/gr-$w/results.json ] && python3 - $w <<'P'
import json,sys
w=sys.argv[1]; R=json.load(open('SCRATCH/gr-%s/results.json'%w))
open('/home/user/Kelo-bot-1/.claude/handoffs/trial-update4c/join21/grown-%s.txt'%w,'w').write(''.join('%s | %s | %s s | he %s veh %s | let %s | %s\n'%(k,str(R[k]['build']['r'])[:120].replace('\n',' '),R[k]['build']['s'],(R[k]['build'].get('touch') or {}).get('he'),(R[k]['build'].get('touch') or {}).get('veh'),R[k]['build'].get('let'),str(R[k]['build'].get('says'))[:100]) for k in R)); print(w,len(R))
P
done
