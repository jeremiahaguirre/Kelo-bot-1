#!/bin/bash
# run.sh side level tag parts [seed]
cd /home/user/w; export NODE_PATH=$(npm root -g)
[ -n "$5" ] && export SEED=$5
SITE=/home/user/w/site-$1 LEVEL=$2 MAX=${MAX:-900} JOBS=${JOBS:-4} TOP=40 LOG=1 node chk2/scripts/solid-check.cjs "$4" $1-$2-$3.json > $1-$2-$3.log 2>&1
