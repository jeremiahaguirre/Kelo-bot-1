#!/bin/bash
# rcab.sh out site...: what each build's own pieces of the finished road cost a frame, at three levels, alone
cd /tmp/claude-0/s/197756556343/scratchpad/R/t; P=$(ps -eo pid,args | grep -E 'solid-hig[h]|chrom[e]|q\.s[h] ' | awk '{print $1}'); [ -n "$P" ] && kill -STOP $P; O=$1; shift
for l in ${LV:-high balanced fast}; do for s in "$@"; do echo "$s"; LEVEL=$l N=${N:-10} timeout 300 node rc.cjs $s x ../o/snap-home-11-22-stripe.json; done; done > $O
[ -n "$P" ] && kill -CONT $P; echo FERTIG >> $O
