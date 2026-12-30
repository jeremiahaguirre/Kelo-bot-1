# last.sh <build>: his seat at home (pictures), the bale wagon and the baler, after the gates
S=SCRATCH; cd $S; export NODE_PATH=$(npm root -g); cp /home/user/Kelo-bot-1/scripts/*.cjs /home/user/Kelo-bot-1/scripts/*.js t4/; rm -rf seat-$1 lw-$1
XJ=t4/seat.js node t4/all-jobs.cjs --site b/$1 --jobs 1 --cap2 400 --known known-$1.json --chains seat-chain.json --shots 'lake@6000@4@3.2,1.1,0.6;;Sitting@6000@4@2.4,1.1,2.4' --out seat-$1 > seat-$1.log 2>&1; tail -2 seat-$1.log | cut -c1-300; ls seat-$1
node t4/all-jobs.cjs --site b/$1 --la 1 --touch 1 --jobs 2 --group 1 --known known-$1.json --cap2 1500 --trace 1 --out lw-$1 --only '^round:farm (tractor with baler|compact with balewagon)$' > lw-$1.log 2>&1
python3 -c "
import json
for k,v in json.load(open('lw-$1/results.json')).items(): b=v['build'];print(k,b['r'][:100],b['s'],'he',b['touch']['he'],'veh',b['touch']['veh'],'let',b.get('let'),b.get('errs',''))"
