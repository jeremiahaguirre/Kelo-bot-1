#!/bin/bash
# Live runs side by side: ROOT=<_site> SECS=200 OUT=<dir> par.sh <page> '<ONLY list>' ['<ONLY list>' ...]   (each list replaces __ONLY__ in the page)
cd "$(dirname "$0")/../../.." || exit 1; pg=$1; shift; i=0; mkdir -p "$OUT"
for o in "$@"; do i=$((i+1)); python3 -c "import sys;open(sys.argv[3],'w').write(open(sys.argv[1]).read().replace('__ONLY__',sys.argv[2]))" "$pg" "$o" "$OUT/$i.page"; SEED=$((i+${SEED0:-0})) node .claude/handoffs/fix-driving-next2-live.cjs "$OUT/$i.page" > "$OUT/$i.log" 2>&1 & done; wait
