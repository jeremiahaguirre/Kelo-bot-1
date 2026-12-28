#!/bin/bash
# pics.sh site outdir skins cabs : measures, then pictures at the worst moments (TIMES=<dir>: of that run instead)
S=/tmp/claude-0/s/631783120724/scratchpad; cd /home/user/Kelo-bot-1; T=${TIMES:-$S/o/$2-t}; [ -n "$TIMES" ] || $S/t/all.sh $1 $2-t $3 "$4" > /dev/null
for c in $4; do node -e "const r=JSON.parse(require('fs').readFileSync('$T/$c.json')).out;console.log(JSON.stringify(Object.fromEntries(r.map(q=>[q.skin,{in:q.at_in||3000,out:q.at_out||9000}]))))" > $S/o/$2-$c.auto; done
echo $4 | tr ' ' '\n' | xargs -P3 -I{} sh -c "AUTO=$S/o/$2-{}.auto W=640 H=480 CAM=${CAM:-0.5:1.0:5.5} timeout 500 node scripts/cab-skins.cjs $1 $S/o/$2 {} $3 > $S/o/$2-{}.log 2>&1"; ls $S/o/$2 | wc -l
