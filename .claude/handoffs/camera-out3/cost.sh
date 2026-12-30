#!/bin/bash
# S=<folder with the built sites and dayA.x.js> cost.sh <site> <out> <A|B> <game> [level]: what the camera costs in a day in LA (cost.js). Nothing else may run
: "${S:?}"; H=$(cd "$(dirname "$0")" && pwd); cd "$H/../../.."; cat $H/cost.js $S/day$3.x.js > $S/$2.x.js; seed=7; [ "$3" = B ] && seed=23; rm -rf $S/$2
node scripts/play-check.cjs --site $S/$1 --out $S/$2 --do $S/$2.x.js --game $4 --every $4 --level ${5:-high} --hour 7 --day 200 --mode follow --seed $seed > $S/$2.txt 2>&1; echo "== $2"; grep -h COST $S/$2/log.txt | cut -c1-560; tail -2 $S/$2.txt
