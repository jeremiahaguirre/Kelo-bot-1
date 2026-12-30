# rounds.sh <build>: every round of the farm's tractors that goes out of the gate, two at a time, then the baler with two other seeds
S=SCRATCH; cd $S; export NODE_PATH=$(npm root -g); cp /home/user/Kelo-bot-1/scripts/*.cjs /home/user/Kelo-bot-1/scripts/*.js t4/; rm -rf rd-$1 rd-$1-*
node t4/all-jobs.cjs --site b/$1 --la 1 --touch 1 --jobs 2 --group 1 --known known-$1.json --cap2 1500 --trace 1 --out rd-$1 --only '^round:farm (bigtractor|tractor with (baler|plough|cart|spreader|mower|squarebaler)|compact with balewagon)$' > rd-$1.log 2>&1
printf '11\n23\n' | xargs -P2 -I{} sh -c 'node t4/all-jobs.cjs --site b/'$1' --la 1 --touch 1 --jobs 1 --group 1 --seed {} --known known-'$1'.json --cap2 1500 --trace 1 --out rd-'$1'-{} --only "^round:farm tractor with baler$" > rd-'$1'-{}.log 2>&1'
python3 - $1 <<'P'
import json,sys,os
for d in ('','-11','-23'):
    f=f'rd-{sys.argv[1]}{d}/results.json'
    if os.path.exists(f):
        for k,v in json.load(open(f)).items(): b=v['build']; t=b.get('touch') or {}; print(k,d,'|',b['r'][:100],'|',b['s'],'he',t.get('he'),'veh',t.get('veh'),'let',b.get('let'),b.get('errs',''),t.get('ev',[])[:1] if t.get('veh') else '')
P
