#!/bin/bash
# FR=1440 for play_ scenes: whole walks there and back (town about 720 frames), else each build is caught looking another way
# Frame times, build B against live, pairs in turns, nothing else running: ft.sh <scratchpad> <build name> <rounds> [areas] [levels]; goes on where it stopped. sum: ft.py
B=${BASE:-live}   # (BASE=<build>: beside that one, not live; its own folder)
S=$1 W=$2 N=$3 AR=${4:-town,farm,street,workshop} LV=${5:-high balanced fast}; O=$S/ft/$W$([ $B = live ] || echo -beside-$B); mkdir -p $O; cd "$(dirname "$0")/../../.."
export NODE_PATH=$(npm root -g) REST=${REST:-3600} DOY=180 HOUR=${HOUR:-12} LOG=1
one() { o=$O/$1-$2-$3-h$HOUR-${AR//,/_}.txt; grep -q DONE $o 2>/dev/null || { node scripts/perf-same.cjs $4 $5 $1 $AR ${FR:-200} $6 > $o 2>&1 && echo DONE >> $o; }; }
for r in $(seq 1 $N); do for l in $LV; do c=1; [ $l != high ] && c=2
  if [ $((r % 2)) = 1 ]; then one $l $r ab $S/b/$B $S/b/$W $c; else one $l $r ba $S/b/$W $S/b/$B $c; fi
  [ -n "$NULL" ] && [ $r -le $NULL ] && one $l $r null $S/b/$B $S/b/$B $c; done; done; echo ALL DONE
