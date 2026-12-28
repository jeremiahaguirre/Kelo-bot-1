#!/bin/bash
# tw.sh tag site: both tows without LA, then what the tow and the rig noted
cd /tmp/claude-0/s/0/scratchpad/t; export NODE_PATH=$(npm root -g) LATE= MAX=1500
for p in t20 t40; do bash run.sh $1$p $2 ${3:-0} x$p x4.cjs >/dev/null 2>&1 & done; wait
python3 - $1 <<'P'
import json,re,sys
for p in ('t20','t40'):
    r=json.load(open(f'/tmp/claude-0/s/0/scratchpad/o/{sys.argv[1]}{p}.json'))[0]; print('==',p,r['game'],r['errors'][:1])
    for l in r['log']:
        s=str(l.get('end'))
        if '\n' in s: print('\n'.join(x[:200] for x in s.split('\n') if re.search('tow-(start|reach|failed|arrive|ends)|rig-no|towed-in|hooked|lift-',x) and ' T ' not in x)[:2600])
        else: print(l['what'],l.get('s'),s[:200])
P
