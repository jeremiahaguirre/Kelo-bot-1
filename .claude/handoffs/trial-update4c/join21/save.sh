#!/bin/bash
# save.sh: the grown game's results so far, small, into the handoff
S=SCRATCH; for w in live new; do [ -s $S/gr-$w/results.json ] && python3 - $w <<'P'
import json,sys
w=sys.argv[1]; R=json.load(open('SCRATCH/gr-%s/results.json'%w))
open('/home/user/Kelo-bot-1/.claude/handoffs/trial-update4c/join21/grown-%s.txt'%w,'w').write(''.join('%s | %s | %s s | he %s veh %s | let %s | %s\n'%(k,str(R[k]['build']['r'])[:120].replace('\n',' '),R[k]['build']['s'],(R[k]['build'].get('touch') or {}).get('he'),(R[k]['build'].get('touch') or {}).get('veh'),R[k]['build'].get('let'),str(R[k]['build'].get('says'))[:100]) for k in R)); print(w,len(R))
P
done
H=/home/user/Kelo-bot-1/.claude/handoffs/trial-update4c/join21; for w in live new; do [ -s $S/gr-$w/results.json ] && node -e 'const fs=require("fs"),[,f,t]=process.argv,R=JSON.parse(fs.readFileSync(f));for(const k in R){const b=R[k].build;if(b.touch)b.touch={he:b.touch.he,veh:b.touch.veh,other:b.touch.other,town:{},ev:(b.touch.ev||[]).slice(0,2),on:[],cab:[]};delete b.climbs;if(b.errs)b.errs=b.errs.map(e=>e.slice(0,160))}fs.writeFileSync(t,JSON.stringify(R))' $S/gr-$w/results.json $H/grown-$w.json; done
cat > $H/grown-go-on.md <<'T'
To go on with the grown game: build live (dd79b23dd) and the trial (7a78394 or newer; then the entries after the change count for the newer), then for each, one game at a time, at most two hours a call:
mkdir -p OUT && cp .claude/handoffs/trial-update4c/join21/grown-live.json OUT/results.json     (ours: grown-new.json)
RE="^($(sed 's/[][().*+?^$|\\/{}]/\\&/g' .claude/handoffs/trial-update4c/final/grown.txt | paste -sd'|'))\$"
node scripts/all-jobs.cjs --site <build> --la 1 --grown 1 --touch 1 --jobs 1 --group 1 --cap2 4000 --known OUT/known.json --out OUT --only "$RE"
What is in results.json is passed over. A line that says PAGE is a broken browser: take it out and start again. Compare: cmp.py.
T
