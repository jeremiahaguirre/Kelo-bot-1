#!/bin/bash
# plays13.sh <build>: round 13's plays, two games at a time
S=SCRATCH; B=$1; export NODE_PATH=$(npm root -g); export S B; export KNOWN=$S/known-$B-la1.json
P() { f=$1; o=$2; la=$3; re=$4; shift 4; rm -rf $S/$o; $S/xj.sh $B $f $o $la "$re" "$@"; echo "$o done $(date +%T)"; }; export -f P
[ -s $KNOWN ] || P bp.x.js p-known 1 '^nothing'
printf '%s\n' 'P kept.x.js p-kept 1 ^sk:' 'P bp.x.js p-bp 1 ^bp: --grown 1' 'P heli13.x.js p-heli 1 ^hb: --looks 1' 'OWN=1 MS=16000 AT=3000,7000,11000,15000 P hs/pastime-strip.xj.js p-skate 1 ^pt:skate --looks 1' 'JOB=do:pickUpMail P hs/take-probe.xj.js p-t1 0 ^tp: --looks 1' 'JOB=do:waterPlants P hs/take-probe.xj.js p-t2 0 ^tp: --looks 1' 'JOB="garage:tires mountain bike" P hs/take-probe.xj.js p-t3 0 ^tp: --looks 1' | xargs -P${N:-2} -d '\n' -I{} bash -c '{}'
