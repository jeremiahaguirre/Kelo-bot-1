#!/bin/bash
# S=<folder: built sites, farm.json, dayA.x.js, dayB.x.js> trace.sh <site> <prefix> [days: 23 7 A B]: the days with a line on the lens ten times a second (trace.js), for pumps.cjs
: "${S:?}"; H=$(cd "$(dirname "$0")" && pwd); cd "$H/../../.."; site=$1; p=$2; shift 2
for d in ${@:-23 7 A B}; do o=$p$d; rm -rf $S/$o; case $d in A|B) seed=7; [ $d = B ] && seed=23; M=(--game 3000 --every 3000 --do $S/day$d.x.js --level high --hour 7 --day 200 --seed $seed);; *) M=(--game 2700 --every 2700 --seed $d --save $S/farm.json --level fast);; esac
node scripts/play-check.cjs --site $S/$site --out $S/$o --mode follow --sight --catch --watch "$(cat $H/trace.js)" --watch-every 3 "${M[@]}" > $S/$o.txt 2>&1; grep SIGHT $S/$o.txt | cut -c1-420; tail -2 $S/$o.txt; done
