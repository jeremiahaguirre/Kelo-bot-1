# TAG SITE op...   jobs.play.js with trace.js before it, P at a time: touches, jumps, give-ups in one play
R=$(cd "$(dirname "$0")/../../.." && pwd); mkdir -p $S/w; export S R TAG=$1 SITE=$2; shift 2
printf '%s\n' "$@" | xargs -P ${P:-2} -I{} bash -c 'n=$TAG-{}; (cat $R/.claude/handoffs/fix-farm-work9/trace.js; echo; sed "s/@OPS@/{}/g;s/@START@/none/g;s/@TRACE@/0/g" ${PLAY:-$R/.claude/handoffs/fix-farm-work9/jobs.play.js}) > $S/w/$n.js; TOP=60 GAME=2000 MAX=1500 SAVE=${SV:-$S/farm.json} timeout ${T:-1500} node $R/.claude/handoffs/fix-solid-la/dbg.cjs $SITE $S/w/$n.js > $S/w/$n.all 2>&1'
for o in "$@"; do f=$S/w/$TAG-$o.all; echo "== $o, gave up $(grep -ac gave-up $f), jumps $(grep -ac JUMP $f)"; grep -ah "^[0-9]* ##\|^FAIL\|^SUM\|gave-up\|JUMP" $f | cut -c1-280 | head -${L:-14}; done
