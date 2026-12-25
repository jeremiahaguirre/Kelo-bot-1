#!/bin/bash
# hv.sh tag site [part]: the paver's haul, seeds 7 and 11, with and without LA, four at once
cd /tmp/claude-0/s/664362937282/scratchpad/t; export NODE_PATH=$(npm root -g) LATE= MAX=2000; T=$1; P=${3:-p4}
for sd in 7 11; do for la in 0 1; do (export SEED=$sd; [ $la = 1 ] && export LA=1; bash run.sh $T-$sd-$la $2 $la x$P x4.cjs) & done; done; wait
python3 res.py $T-7-0 $T-7-1 $T-11-0 $T-11-1 | cut -c1-240
