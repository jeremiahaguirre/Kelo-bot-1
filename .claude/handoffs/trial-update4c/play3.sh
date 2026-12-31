# play3.sh <build>: driving-last5's: low-loader to (100,-22) with LA, there and home; costume to station by Kuber
S=SCRATCH; cd $S; export NODE_PATH=$(npm root -g):/home/user/Kelo-bot-1/node_modules; cp /home/user/Kelo-bot-1/scripts/*.cjs /home/user/Kelo-bot-1/scripts/*.js t4/; rm -rf p3-ll p3-la
printf '%s\n' "XJ=$S/ll18.js node t4/all-jobs.cjs --site b/$1 --la 1 --touch 1 --jobs 1 --group 1 --cap2 4000 --trace 1 --out p3-ll --only '^q18:' > p3-ll.log 2>&1" "XJ=/home/user/Kelo-bot-1/.claude/handoffs/la-days/ways-list.cjs node t4/all-jobs.cjs --site b/$1 --la 1 --touch 1 --jobs 1 --group 1 --cap2 1500 --trace 1 --out p3-la --only '^la way:costume to station by Kuber' > p3-la.log 2>&1" | xargs -P2 -d '\n' -I{} bash -c '{}'
python3 - <<'P'
import json
for f in ('p3-ll','p3-la'):
  for k,v in json.load(open(f+'/results.json')).items():
    b=v['build']; t=b.get('touch') or {}; print(k,'|',b['r'][:300],'|',b['s'],'s he',t.get('he'),'veh',t.get('veh'),'let',b.get('let'),'errs',b.get('errs',''),'at',b.get('at'),b.get('says')); print([x[:140] for x in (b.get('trace') or {}).get('drv',[])[-6:]])
P
