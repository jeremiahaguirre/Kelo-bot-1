#!/bin/bash
# the round's plays, two at a time
S=SCRATCH; export KNOWN=$S/known-r12-la1.json
P() { $S/xj.sh r12 "$1" "$2" "$3" "$4" --looks 1; echo "$2 done"; }; export -f P; export S
printf '%s\n' 'ITEM=sunsetThreads:st-jacket-denim LIKE=0 PICS=1 BOOTH=1 NEAR=1 PEV=900 P sc/la-clothes.xj.js p-back 0 ^lc:' 'ITEM=sunsetThreads:st-jacket-denim LIKE=1 PICS=1 BOOTH=1 NEAR=1 PEV=1200 P sc/la-clothes.xj.js p-keep 0 ^lc:' 'P train.x.js p-train 1 ^tr:' 'HOUR=21 AT=10,40,200 P sc/campfire.xj.js p-camp 1 ^cf:' 'P sc/beach-fire.xj.js p-beach 1 ^wf:' 'P misc.x.js p-plasma 1 ^ms:plasma' 'P misc.x.js p-shut 1 ^ms:shut' 'P misc.x.js p-heli 1 ^ms:heli' 'node $S/eyes-save.cjs $S/b/live $S/b/r12 > $S/p-eyes.txt 2>&1' 'P misc.x.js p-beachend 1 ^do:warmUpByFire' | xargs -P2 -d '\n' -I{} bash -c '{}'
