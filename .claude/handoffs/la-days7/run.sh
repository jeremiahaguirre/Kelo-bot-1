#!/bin/bash
# run.sh <out dir> <scene> <name> <game s> <every s> <site> <level> <hour> <seed> [more for play-check]; PRE='const RICH = 1;' is put before the scene
D=$(cd "$(dirname "$0")" && pwd); O="$1"; mkdir -p "$O"; F=$D/$2.js; for d in la-days6 la-days5 la-days4 la-days3 la-days2 la-days; do [ -f "$F" ] || F=$D/../$d/$2.js; done
{ echo "try { return await (async () => {"; echo "$PRE"; cat "$D/../la-check/lib.js" "$F"; echo "})(); } catch (e) { window.__notes.push('SUM ERROR ' + (e && e.stack || e)); await new Promise(r => setTimeout(r, 4000)); window.__over = true; return 'failed'; }"; } > "$O/$3.x.js"
node "$D/../../../scripts/play-check.cjs" --out "$O/$3" --do "$O/$3.x.js" --game "$4" --every "$5" --site "$6" --level "$7" --hour "$8" --seed "$9" --day 200 --mode follow --size ${SIZE:-640x400} "${@:10}" > "$O/$3.out" 2>&1
tail -3 "$O/$3.out" | cut -c1-300 | grep -v '^0 things'; grep -h SUM "$O/$3/log.txt" | cut -c1-300
