#!/bin/bash
S=SCRATCH; export KNOWN=$S/known-r12-la1.json S
P() { rm -rf $S/$2; $S/xj.sh r12 "$@" --looks 1; echo "$2 done"; }; export -f P
printf '%s\n' 'ITEM=sunsetThreads:st-jacket-denim LIKE=0 PICS=1 BOOTH=1 NEAR=1 PEV=900 P sc/la-clothes.xj.js p-back 0 ^lc: --hands 1 --grips 1 --tools 1' 'P misc.x.js p-shut 1 ^ms:shut' 'P misc.x.js p-heli 1 ^ms:heli' 'P misc.x.js p-plasma 1 ^ms:plasma' 'ITEM=sunsetThreads:st-jacket-denim LIKE=1 PICS=1 BOOTH=1 NEAR=1 PEV=1200 P sc/la-clothes.xj.js p-keep 0 ^lc: --hands 1 --grips 1 --tools 1' | xargs -P2 -d '\n' -I{} bash -c '{}'
