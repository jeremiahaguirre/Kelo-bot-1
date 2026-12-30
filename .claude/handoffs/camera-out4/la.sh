#!/bin/bash
# S=<folder> la.sh <site> <out> <keys json> <game> [more]: camera-out2/tour.js (places in LA one after another) with the trace, for pumps.cjs
: "${S:?}"; H=$(cd "$(dirname "$0")" && pwd); cd "$H/../../.."; s=$1 o=$2 k=$3 g=$4; shift 4; (echo "const KEYS = $k;"; cat .claude/handoffs/la-check/lib.js $H/../camera-out2/tour.js) > $S/$o.x.js; rm -rf $S/$o
node scripts/play-check.cjs --site $S/$s --out $S/$o --do $S/$o.x.js --game $g --every $g --level ${LEVEL:-fast} --hour ${HOUR:-11} --day 200 --mode follow --seed 7 --sight --watch "$(cat $H/trace.js)" --watch-every 3 "$@" > $S/$o.txt 2>&1; grep -h SIGHT $S/$o.txt | cut -c1-330; node $H/pumps.cjs $S/$o 0.25 b | cut -c1-150; grep -hE "SUM|ERR" $S/$o/log.txt | cut -c1-900
