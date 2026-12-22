#!/bin/bash
# A live run, nothing drawn: ROOT=<_site> .claude/handoffs/fix-tow-probes/run.sh <job|tow|hook|ll|bow|boat|home> <name> '<json>' <seconds>
#   job '{"x":63.5,"z":-44,"r":1.776}'  a pickup breaks down there: towed in, repaired in the garage hall, wrecker home (tow: without the repair)
#   ll '{"x":-150,"z":-100,"from":[104.7,-110.2,-1.53]}'   bow '{}'   boat '{}'   home '{"runs":[["A pickup truck",102,-98,0]]}'
cd "$(dirname "$0")/../../.." || exit 1
P=$(mktemp /tmp/tow-XXXX.page); python3 - "$2" "$3" ".claude/handoffs/fix-tow-probes/$1.tpl" "$P" <<'PY'
import sys,json
p=json.loads(sys.argv[2]);p['id']=sys.argv[1];open(sys.argv[4],'w').write(open(sys.argv[3]).read().replace('__PL__',json.dumps(p)))
PY
SEED=7 SECS=$4 node .claude/handoffs/fix-driving-next2-live.cjs "$P"; rm -f "$P"
