#!/bin/bash
# part.sh name build part [extra play-check args]
S=/tmp/claude-0/s/258945514140/scratchpad; cd /home/user/Kelo-bot-1; export NODE_PATH=$(npm root -g):$PWD/node_modules; n=$1; b=$2; p=$3; shift 3
rm -rf $S/runs/$n; node $S/t/scripts/play-check.cjs --out $S/runs/$n --site $S/b/$b --part $p --level balanced --seed 7 --mode follow --size 480x300 --every ${EVERY:-50} --game ${GAME:-1300} --from ${FROM:-10} --sight "$@" > $S/runs/$n.out 2>&1
echo "== $n"; tail -2 $S/runs/$n.out | cut -c1-200; grep -E "^SIGHT|ERR" $S/runs/$n/log.txt | cut -c1-900; python3 - $S/runs/$n/sight.json <<'P'
import json,sys
s=json.load(open(sys.argv[1]))
for q in s.get('spells',[]):
    if q.get('k') in('head','off','full','near') and (q.get('s') or q.get('len') or q.get('to',0)-q.get('from',0))>=0.5: print({k:v for k,v in q.items() if k!='why'})
P
