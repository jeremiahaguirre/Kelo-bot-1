#!/bin/bash
cd /tmp/claude-0/s/303689759710/scratchpad/r54; n=$1-$5-la$2-s$3-$4; [ $2 = 1 ] && export LA=1; [ $3 != 0 ] && export SEED=$3
LEVEL=$5 LOG=1 MAX=900 GAME=900 SITE=$PWD/$1 node scripts/solid-check.cjs $4 out2/$n.json > out2/$n.txt 2>&1
