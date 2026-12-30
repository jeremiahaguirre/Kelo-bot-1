#!/bin/bash
# sc.sh <site> <out> <keys json> <game> [more]; the LA tour; a picture at each fault and each faded thing in a room
: "${S:?a folder of your own with the built sites, farm.json, dayA.x.js, dayB.x.js}"; H=$(cd "$(dirname "$0")" && pwd)
cd "$H/../../.."; site=$1; o=$2; g=$4; (echo "const KEYS = $3;"; cat .claude/handoffs/la-check/lib.js $H/tour.js) > $S/$o.x.js; shift 4; rm -rf $S/$o
node scripts/play-check.cjs --site $S/$site --out $S/$o --do $S/$o.x.js --game $g --every $g --level high --hour ${HOUR:-11} --day 200 --mode follow --seed ${SEED:-7} --sight --catch --watch "$(cat $H/${W:-catch}.js)" --watch-every 1 "$@" > $S/$o.txt 2>&1
echo "== $o"; grep -E "^SIGHT|page errors" $S/$o.txt | cut -c1-620; grep -E "CAUGHT|SUM [dln]|ERR" $S/$o/log.txt | cut -c1-230
