#!/bin/bash
# S=<folder with the built sites> spots.sh <site> <out> [level]: what the camera costs before every place of LA (cost.js, spots.js), GAME=101 for all 34 places. Nothing else may run
: "${S:?}"; H=$(cd "$(dirname "$0")" && pwd); cd "$H/../../.."; cat $H/cost.js .claude/handoffs/la-check/lib.js $H/spots.js > $S/$2.x.js; rm -rf $S/$2
node scripts/play-check.cjs --site $S/$1 --out $S/$2 --do $S/$2.x.js --game ${GAME:-60} --every ${GAME:-60} --level ${3:-high} --hour 11 --day 200 --mode follow --seed 7 > $S/$2.txt 2>&1; echo "== $2"; grep -h -E 'COST|SUM|ERR' $S/$2/log.txt | cut -c1-430; tail -2 $S/$2.txt
