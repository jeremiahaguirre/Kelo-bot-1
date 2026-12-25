# S=<scratch, with farm.json> bash jobs.sh <tag> <_site> <op>...   One browser an op (at most three at a time), touches and jumps: jobs.play.js; out in $S/w
R=$(cd "$(dirname "$0")/../../.." && pwd); export R S TAG=$1 SITE=$2; shift 2; mkdir -p $S/w
printf '%s\n' "$@" | xargs -P ${P:-3} -I{} bash -c 'n=$TAG-{}; sed "s/@OPS@/{}/g;s/@START@/none/g;s/@TRACE@/${TR:-0}/g" $R/.claude/handoffs/fix-farm-work8/jobs.play.js > $S/w/$n.js; TOP=40 GAME=2000 MAX=1500 SAVE=$S/farm.json timeout ${T:-900} node $R/.claude/handoffs/fix-solid-la/dbg.cjs $SITE $S/w/$n.js > $S/w/$n.all 2>&1'
for o in "$@"; do echo "== $o"; grep -ah "^[0-9]* ##\|^FAIL\|^SUM" $S/w/$TAG-$o.all | cut -c1-260 | head -${L:-9}; done
