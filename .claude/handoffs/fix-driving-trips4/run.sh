#!/bin/bash
# run.sh out site la part extra: waits for one of four slots (all lists together), then plays
S=/tmp/claude-0/s/379164612281/scratchpad; mkdir -p $S/slot
case "$1" in B*) [ -s $S/o/$1.json ] && exit 0;; esac   # (a play of the table already done)
while :; do for i in 1 2 3 4; do exec 9>$S/slot/$i; flock -n 9 && break 2; done; sleep 1; done
export EXTRA=$S/t/${5:-extra.cjs}; [ "$3" = 1 ] && export LA=1; export TL=${4#x}; export LATE=${LATE-1} SEED=${SEED:-7} LOG=1 TOP=${TOP:-20} MAX=${MAX:-1500} SITE=$S/b/$2 JOBS=1
timeout $((MAX+200)) node $S/t/solid-high.cjs $4 $S/o/$1.json > $S/o/$1.txt 2>&1
