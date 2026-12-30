#!/bin/bash
# day.sh <site> <out> <A|B> <game> [more]: an LA day by his own choice, a picture at every fault
: "${S:?a folder of your own with the built sites, farm.json, dayA.x.js, dayB.x.js}"; H=$(cd "$(dirname "$0")" && pwd)
cd "$H/../../.."; site=$1; o=$2; d=$3; g=$4; shift 4; seed=7; [ "$d" = B ] && seed=23; rm -rf $S/$o
node scripts/play-check.cjs --site $S/$site --out $S/$o --do $S/day$d.x.js --game $g --every $g --level ${LEVEL:-high} --hour 7 --day 200 --mode follow --seed $seed --sight --catch "$@" > $S/$o.txt 2>&1
echo "== $o"; grep -E "^SIGHT|page errors" $S/$o.txt | cut -c1-760; grep -E "CAUGHT|PAGE ERR" $S/$o/log.txt | cut -c1-200
