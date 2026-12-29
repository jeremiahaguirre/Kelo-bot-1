#!/bin/bash
# run.sh <out dir> <name> <game s> <every s> [size] [level] [hour] [seed]: one scene of this folder through play-check
D=$(dirname "$0"); S="$1"; k="$2"; mkdir -p "$S"
cat "$D/lib.js" "$D/${k%%@*}.js" > "$S/$k.x.js"
node "$D/../../../scripts/play-check.cjs" --out "$S/$k" --do "$S/$k.x.js" --game "$3" --every "$4" --size "${5:-480x300}" --level "${6:-balanced}" --hour "${7:-11}" --seed "${8:-7}" --day 200 --mode follow $PLAY > "$S/$k.out" 2>&1
echo "=== $k"; tail -2 "$S/$k.out" | cut -c1-200
grep -E "TYPED|KELO SAYS|THERE|SUM|JUMP|STOOD|ERR|DONE|SHOPS|PLACES|MOVED|shut|NOTE" "$S/$k/log.txt" | cut -c1-330
