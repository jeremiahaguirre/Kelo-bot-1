#!/bin/bash
# S=<folder> la.sh <site> <out> <kuber|train> <game s> [play-check's more]: a ride in LA, ten looks a second by boxwatch.js; <out>/rig.json for drive.cjs --table
: "${S:?}"; H=$(cd "$(dirname "$0")" && pwd); cd "$H/../../.."; s=$1 o=$2 k=$3 g=$4; shift 4; rm -rf $S/$o
(cat $H/boxwatch.js; [ $k = kuber ] && cat .claude/handoffs/la-check/lib.js; echo "$PRE"; cat $H/$k.js) > $S/$o.x.js
node scripts/play-check.cjs --site $S/$s --out $S/$o --do $S/$o.x.js --game $g --every ${EVERY:-$g} --level ${LEVEL:-fast} --hour 11 --day 200 --mode follow --seed 7 --size 1280x800 --watch "window.__box ? JSON.stringify(window.__box()) : null" --watch-every 3 "$@" > $S/$o.txt 2>&1
node -e "const fs=require('fs'),L=fs.readFileSync('$S/$o/log.txt','utf8').split('\n').map(l=>{const m=l.match(/WATCH .*?(\{.*\})/);try{return m?JSON.parse(m[1].replace(/\\\\\"/g,'\"')):null}catch(e){return null}}).filter(Boolean);fs.writeFileSync('$S/$o/rig.json',JSON.stringify([{name:'$k',log:L}]))"; tail -2 $S/$o.txt | cut -c1-200
