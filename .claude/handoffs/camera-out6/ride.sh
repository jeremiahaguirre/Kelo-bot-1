#!/bin/bash
# S=<folder> ride.sh <_site> <out> part:<name>|<scene.js> <game s> [play-check's more]: any ride of the game (a part of scripts/solid-parts*.cjs, or a scene), ten looks a second by boxwatch.js -> <out>/rig.json; the table's line at the end
: "${S:?}"; H=$(cd "$(dirname "$0")" && pwd); cd "$H/../../.."; s=$1 o=$S/$2 k=$3 g=$4; shift 4; rm -rf $o; mkdir -p $o
W="(window.__box||($(grep -v '^//' $H/boxwatch.js | sed '$ s/;[[:space:]]*$//')), window.__say=1, (b => b && JSON.stringify(b))(window.__box()))"
if [[ $k == part:* ]]; then D=(--part ${k#part:}); else D=(--do $k); fi
node scripts/play-check.cjs --site $s --out $o "${D[@]}" --game $g --every ${EVERY:-$g} --level ${LEVEL:-fast} --mode follow --seed 7 --size ${SIZE:-1280x800} --hour ${HOUR:-11} --day ${DAY:-200} --watch "$W" --watch-every 3 "$@" > $o.txt 2>&1
node -e "const fs=require('fs'),L=fs.readFileSync('$o/log.txt','utf8').split('\n').map(l=>{const m=l.match(/WATCH .*?(\{.*\})/);if(!m)return null;for(const t of [m[1],m[1].replace(/\\\\\"/g,'\"')])try{return JSON.parse(t)}catch(e){}return null}).filter(Boolean);const by={};L.forEach(q=>(by[q.id]=by[q.id]||[]).push(q));fs.writeFileSync('$o/rig.json',JSON.stringify(Object.entries(by).map(([id,log])=>({name:id,log}))))"
grep -h 'PAGE ERROR\|Error' $o.txt | head -3 | cut -c1-200; node $H/drive.cjs --table $o | tail -n +2
