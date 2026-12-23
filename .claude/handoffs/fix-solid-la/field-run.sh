# bash field-run.sh <tag> <_site> <save.json> <start> <trace: 0, or every n-th step of his way> <op list>...   One browser a list, side by side, each at most T s; out in $S/w
R=$(cd "$(dirname "$0")/../../.." && pwd); tag=$1 site=$2 sv=$3 st=$4 tr=$5; shift 5
for o in "$@"; do n=$tag-${o//,/_}; sed "s/@OPS@/$o/g;s/@START@/$st/g;s/@TRACE@/$tr/g;s/@TO@/${TO:-84,30}/g" $R/.claude/handoffs/fix-solid-la/${PLAY:-field-work}.play.js > $S/w/$n.js
(SAVE=$sv timeout ${T:-110} node $R/.claude/handoffs/fix-solid-la/dbg.cjs $site $S/w/$n.js > $S/w/$n.all 2>&1; grep -av "pid=\|^ *at \|^$" $S/w/$n.all > $S/w/$n.out) & done; wait; for o in "$@"; do n=$tag-${o//,/_}; echo "== $n"; cut -c1-${W:-900} $S/w/$n.out | head -${N:-40}; done
