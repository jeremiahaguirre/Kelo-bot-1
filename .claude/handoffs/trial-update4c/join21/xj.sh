#!/bin/bash
# xj.sh <build> <file.x.js> <outname> <la 0|1> [regex] [more args]
S=SCRATCH; cd /home/user/Kelo-bot-1; R=${5:-^try:}; b=$1 x=$2 o=$3 la=$4; shift 5; mkdir -p $S/$o; k=$S/known-$b-la$la.json; [ -f $k ] || k=$S/known-$b-la1.json
XJ=$S/$x exec node $S/t4/all-jobs.cjs --site $S/b/$b $([ $la = 1 ] && echo --la 1) --touch 1 --trace 1 --jobs 1 --group 1 --cap2 4000 --known $k --out $S/$o --only "$R" "$@" > $S/$o.log 2>&1
