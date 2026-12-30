#!/bin/bash
# S=<folder> scene.sh <site> <out> <scene.js> <game> [play-check's more]: a scene with the trace (pumps.cjs reads it)
: "${S:?}"; H=$(cd "$(dirname "$0")" && pwd); cd "$H/../../.."; s=$1 o=$2 f=$3 g=$4; shift 4; rm -rf $S/$o
node scripts/play-check.cjs --site $S/$s --out $S/$o --do $f --game $g --every $g --mode follow --sight --level fast --seed 7 --save $S/farm.json --watch "$(cat $H/trace.js)" --watch-every 3 "$@" > $S/$o.txt 2>&1; grep -h SIGHT $S/$o.txt | cut -c1-330; tail -2 $S/$o.txt | head -1; node $H/pumps.cjs $S/$o 0.25
