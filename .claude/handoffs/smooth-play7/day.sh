#!/bin/bash
# day.sh <1..4> <_site> <out dir> [level] [every s] [seed]: a day in LA in four parts (7 to 11 with the train there, 11 to 15, 15 to 19, 19 to 22 and the train home), asked every third frame by scripts/la-rest-day.js. Two at once at most
D=$(cd "$(dirname "$0")" && pwd)/..; R=$D/..; R=$(cd $R/.. && pwd); O=$3; mkdir -p $O; H=(0 7 11 15 19); T=(0 11 15 19 22); export NODE_PATH=$(npm root -g)
{ echo "const LA_UNTIL = ${T[$1]};"; cat $D/la-check/lib.js $R/scripts/la-rest-day.js
  if [ $1 = 1 ]; then sed "s/^N('NOTE leaves'/window.__over = true; await wait(1e6); &/" $D/la-days/day.js; elif [ $1 = 4 ]; then sed "s/laTripStart('LA check');/await enter(true);/; s/^(async () => { await until(() => tod() < 6.*/await wait(20000); window.__over = true; return 'home';/" $D/la-days/day.js
  else sed "s/laTripStart('LA check');/await enter(true);/; s/^N('NOTE leaves'/window.__over = true; await wait(1e6); &/" $D/la-days/day.js; fi; } > $O/part$1.x.js
node $R/scripts/play-check.cjs --out $O/part$1 --do $O/part$1.x.js --game 11000 --every ${5:-30} --site $2 --level ${4:-balanced} --hour ${H[$1]} --seed ${6:-7} --day 200 --mode follow --size 640x400 --big > $O/part$1.out 2>&1
tail -3 $O/part$1.out | cut -c1-300
