# places.sh SITE 'OTHER json' 'tools|PLACES json' ...
cd "$(dirname "$0")/../../.."; SITE=$1; O=$2; shift 2; i=0; for g in "$@"; do i=$((i+1)); python3 - "$g" "$O" $S/r$i.js <<'P'
import sys
t,p=sys.argv[1].split('|'); s=open('.claude/handoffs/fix-farm-work9/routes.play.js').read()
open(sys.argv[3],'w').write(s.replace('@OPS@',t).replace('@START@','none').replace('/*PLACES*/{}',p or '{}').replace('/*OTHER*/{}',sys.argv[2] or '{}'))
P
(GAME=900 MAX=250 SAVE=$S/farm.json timeout 280 node .claude/handoffs/fix-solid-la/dbg.cjs $SITE $S/r$i.js > $S/r$i.txt 2>&1) & done; wait; for k in $(seq 1 $i); do cat $S/r$k.txt; done | cut -c1-200 | grep "in:\|out:\|back:\|FAIL\|rror\|now in it"
