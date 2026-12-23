# S=<scratch> bash field-all.sh <tag> <_site> <trace>  < jobs   A job a line: <save> <start> <op,op,...>; four browsers at a time; results: grep '##' $S/w/<tag>-*.all
R=$(cd "$(dirname "$0")/../../.." && pwd); H=$R/.claude/handoffs/fix-solid-la; export R H S TAG=$1 SITE=$2 TR=$3
xargs -P 4 -L 1 bash -c 'n=$TAG-$0-$1-${2//,/_}; sed "s/@OPS@/$2/g;s/@START@/$1/g;s/@TRACE@/$TR/g;s/@TO@/${TO:-84,30}/g" $H/${PLAY:-field-work}.play.js > $S/w/$n.js; GAME=2000 MAX=1500 SAVE=$S/saves/$0.json timeout ${T:-1500} node $H/dbg.cjs $SITE $S/w/$n.js > $S/w/$n.all 2>&1'
grep -ah "^[0-9]* ##\|^FAIL" $S/w/$1-*.all
