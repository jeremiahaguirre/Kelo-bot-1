#!/bin/bash
# ft.sh <scratch> <new> <rounds>: frame time of <new> beside live, each pair in both orders; nothing else may run
S=$1; N=$2; cd /home/user/Kelo-bot-1; export REST=3600 NODE_PATH=$(npm root -g); F=$S/o/ft.txt
for r in $(seq $3); do for l in high balanced fast; do for h in 12 22; do for sg in 1 -1; do A=$S/b/live; B=$S/b/$N; [ $sg = -1 ] && { A=$S/b/$N; B=$S/b/live; }
 HOUR=$h timeout 600 node scripts/perf-same.cjs $A $B $l town,quarry,street 240 2 2>&1 | grep -E "^$l |rror" | sed -E "s/^$l/sign $sg h$h-$l/" | cut -c1-230 >> $F; done; done; done; echo "round $r $(date +%T)" >> $F; done
python3 - $F <<'P'
import re,sys
G={}
for l in open(sys.argv[1]):
    m=re.match(r'sign (-?1) (h\d+-\w+) (\w+): B against A (-?[\d.]+) %',l)
    if m: G.setdefault((m[2],m[3]),[]).append(int(m[1])*float(m[4]))
for k in sorted(G): print(*k,'new against live %.1f %%'%(sum(G[k])/len(G[k])),G[k])
print('errors',[l.strip() for l in open(sys.argv[1]) if 'rror' in l and not re.search(r'page errors 0',l)][:3])
P
