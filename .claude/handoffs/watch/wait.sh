#!/bin/bash
# wait.sh <sheets together> <run> ...: ends when so many sheets are there or no run plays any more
S=SCRATCH; W=$1; shift; while :; do for k in "$@"; do python3 $S/x/sheets.py $S/runs/$k $S/runs/s-$k > /dev/null 2>&1; done; n=0; for k in "$@"; do n=$((n + $(ls $S/runs/s-$k 2>/dev/null | grep -c jpg))); done; [ $n -ge $W ] && break; pgrep -f 't4/play-check.cjs' > /dev/null || break; sleep 20; done; N=12 $S/x/prog.sh "$@"
