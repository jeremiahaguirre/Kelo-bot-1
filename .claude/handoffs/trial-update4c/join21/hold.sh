#!/bin/bash
# hold.sh <command...>: the long runs (HOLD=$S/HOLD) finish the entry they are at, wait meanwhile, then go on
S=SCRATCH; touch $S/HOLD; trap 'rm -f $S/HOLD' EXIT
while :; do n=0; for f in $S/HOLD.*; do [ -e $f ] && kill -0 ${f##*.} 2>/dev/null && n=1; done; [ $n = 0 ] && break; sleep 2; done; "$@"
