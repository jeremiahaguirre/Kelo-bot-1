# plays.sh <build> <out>: step 2's plays, two pages at a time, each entry a game of its own; then find-a-way's ten, two at a time
cd SCRATCH; export NODE_PATH=$(npm root -g); rm -rf $2 $2-faw; mkdir -p $2-faw
XJ=t4/join13.js timeout 7000 node t4/all-jobs.cjs --site b/$1 --la 1 --touch 1 --jobs 2 --group 1 --cap2 3000 --trace 1 --out $2 --only '^(west:|farmland:lane$|drive:KX308|round:farm|q:(mixer|pickup|trailer|fuelless|wall|wallshut)$)' > $2.log 2>&1; echo "jobs exit $?"; grep -E "LET THROUGH|touches|jobs, listed" $2.log
python3 - $2 <<'P'
import json,sys
for k,v in json.load(open(sys.argv[1]+'/results.json')).items():
    b=v['build']; t=b.get('touch') or {}; print(k,'|',b['r'][:130],'|',b['s'],'s he',t.get('he'),'veh',t.get('veh'),'let',b.get('let'),b.get('errs',''))
P
