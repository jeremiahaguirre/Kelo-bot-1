#!/bin/bash
# pc.sh <site> <out> <game> <watch-at or -> [more args]
: "${S:?a folder of your own with the built sites, farm.json, dayA.x.js, dayB.x.js}"; H=$(cd "$(dirname "$0")" && pwd)
cd "$H/../../.."; site=$1; out=$2; g=$3; w=$4; shift 4
W=(); [ "$w" != - ] && W=(--watch "$(cat $H/${w%%:*}.js)" --watch-at "${w##*:}" --watch-every ${WE:-3})
rm -rf $S/$out; node scripts/play-check.cjs --site $S/$site --out $S/$out --game $g --every $g --seed 23 --save $S/farm.json --mode follow --sight --catch --level fast "${W[@]}" "$@" > $S/$out.txt 2>&1
echo "== $out"; grep SIGHT $S/$out.txt | cut -c1-420; grep -E 'CAUGHT|JUMP|ERROR|let through' $S/$out/log.txt $S/$out.txt -h | cut -c1-260
