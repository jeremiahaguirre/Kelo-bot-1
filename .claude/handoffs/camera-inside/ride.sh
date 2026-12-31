#!/bin/bash
# S=<folder> ride.sh <_site> <out> <heli|train> <game s> [play-check's more]: the view inside on a whole ride. PRE='<js>' runs before it
: "${S:?}"; H=$(cd "$(dirname "$0")" && pwd); cd "$H/../../.."; s=$1 o=$2 k=$3 g=$4; shift 4; rm -rf $S/$o; mkdir -p $S/$o
(cat $H/look.js; echo "$PRE"; cat $H/$k.js) > $S/$o.x.js
node scripts/play-check.cjs --site $s --out $S/$o --do $S/$o.x.js --game $g --every ${EVERY:-20} --level ${LEVEL:-balanced} --hour ${HOUR:-11} --day ${DAY:-200} --mode ${MODE:-follow} --seed ${SEED:-7} --size ${SIZE:-640x400} --watch "window.__inside && JSON.stringify(window.__inside())" --watch-every ${WE:-150} "$@" > $S/$o.txt 2>&1
grep -h 'PAGE ERROR' $S/$o/log.txt | head -3 | cut -c1-300; grep -h "DID\|did\|true," $S/$o/log.txt | tail -2 | cut -c1-1500; tail -2 $S/$o.txt | cut -c1-1500
