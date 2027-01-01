#!/bin/bash
# play.sh name site save extra...
S=/tmp/claude-0/s/965647170112/scratchpad; n=$1; b=$2; sv=$3; shift 3
NODE_PATH=/opt/node22/lib/node_modules:/home/user/Kelo-bot-1/node_modules node $S/t/scripts/play-check.cjs --out $S/runs/$n --site $S/b/$b --save $S/saves/$sv.json "$@" > $S/runs/$n.out 2>&1; tail -3 $S/runs/$n.out | cut -c1-300
