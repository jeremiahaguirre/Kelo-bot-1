S=SCRATCH; cd $S/t; sleep 8
for l in high balanced fast; do node perf-quarry.cjs $S/b/u4d $S/b/w13 $l quarry 500 3 > $S/o/pq-$l.l 2>&1; done; tail -qn 2 $S/o/pq-*.l | cut -c1-250
for v in "7 0 s7d" "11 1 s11d"; do set -- $v; SEED=$1 LA=$2 OPT='{"shifts":2,"every":0,"max":3600,"stay":1}' W=640 H=360 timeout 5400 node boot.cjs $S/b/w13 $S/o/$3 shift.js > $S/o/$3.l 2>&1 & done
timeout 1800 node reload.cjs $S/b/w13 $S/b/w13 drill $S/o/rl-f > $S/o/rl-f.l 2>&1; timeout 1800 node reload.cjs $S/b/live $S/b/w13 haul $S/o/rl-g > $S/o/rl-g.l 2>&1; timeout 900 node boot.cjs $S/b/w13 $S/o/sheet sheet.js > $S/o/sheet.l 2>&1; wait
grep -aE '!!|===|errors|false' $S/o/s7d.l $S/o/s11d.l | sed "s#$S/o/##" | cut -c1-300; tail -qn 3 $S/o/rl-f.l $S/o/rl-g.l | cut -c1-200; tail -2 $S/o/sheet.l
cd /home/user/Kelo-bot-1; npm run -s test:affected -- --base origin/trial/update4c > $S/o/aff.l 2>&1; tail -1 $S/o/aff.l; grep -E "✖" $S/o/aff.l | cut -c1-160 | head; npm run -s build:site 2>&1 | tail -1; npm run -s smoke 2>&1 | tail -1 | cut -c1-200; npm run -s build:web 2>&1 | tail -1
