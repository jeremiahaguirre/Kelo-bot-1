#!/bin/bash
# tab.sh <A> <B> <tag> <levels> <hours> <arealists, space> [orders]: every session into $S/t/<tag>.txt; nothing else may run
S=/tmp/claude-0/s/139822305636/scratchpad
cd /home/user/Kelo-bot-1; export NODE_PATH=$(npm root -g); mkdir -p $S/t
for l in $4; do for h in $5; do for ar in $6; do for d in ${7:-ab ba}; do a=$1 b=$2; [ $d = ba ] && { a=$2; b=$1; }
s=$(date +%s); DOY=180 HOUR=$h timeout 900 node scripts/perf-same.cjs $S/b/$a $S/b/$b $l $ar ${FR:-200} ${COP:-2} 2>&1 | sed "s/^/$d $h /" >> $S/t/$3.txt; echo "# $d $h $l $ar $(($(date +%s)-s)) s" >> $S/t/$3.txt; done; done; done; done
