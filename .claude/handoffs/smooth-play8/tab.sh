#!/bin/bash
# The 21-minute tables, live beside ours: tab.sh <live _site> <our _site> <out> <jobs, as "level:order:scene:hour">   (order ab: live first, ba: ours first)
# A job that is done is passed over: started again it goes on. Nothing may run beside it. The table: tab.mjs <out>
cd "$(dirname "$0")/../../.."; export NODE_PATH=$(npm root -g); O=$3
for j in $4; do IFS=: read l d s h <<< $j; T=$O/$l-$d-$s-$h; mkdir -p $T; for n in $([ $d = ab ] && echo live ours || echo ours live); do [ -e $T/$n.done ] && continue; p=$1; [ $n = ours ] && p=$2
t=$(date +%s); timeout 2400 node scripts/hitches.cjs --sites $n=$p --scene $s --hour $h --level $l --min ${MIN:-21} ${X:-} --out $T > $T/$n.txt 2>&1 && touch $T/$n.done; echo "$j $n $(($(date +%s)-t)) s: $(grep -h '^==' $T/$n.txt | cut -c1-330)"; done; done
