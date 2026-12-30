#!/bin/bash
# S=<folder: the built sites, farm.json, dayA.x.js, dayB.x.js> days.sh <site> <prefix> [days: A B 23 7]: the four days one after the other in one browser, sight.json in $S/<prefix><day>
: "${S:?}"; H=$(cd "$(dirname "$0")/../camera-out2" && pwd); site=$1; p=$2; shift 2
for d in ${@:-A B 23 7}; do case $d in A|B) bash $H/day.sh $site $p$d $d 3000 > $S/$p$d.sum 2>&1;; *) sed "s/--seed 23/--seed $d/" $H/pc.sh > $S/pc$d.sh; sed -i "s#H=\$(cd.*pwd)#H=$H#" $S/pc$d.sh; bash $S/pc$d.sh $site $p$d 2700 - > $S/$p$d.sum 2>&1;; esac; done; echo over > $S/$p.over
