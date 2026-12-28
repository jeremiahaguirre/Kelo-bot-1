#!/bin/bash
# rcall.sh site: frame cost of the road's look and of the open trench at the three levels, alone (the trips stand still meanwhile)
cd /tmp/claude-0/s/197756556343/scratchpad/R/t; P=$(ps -eo pid,args | grep -E 'solid-hig[h]|chrom[e]|q\.s[h] ' | awk '{print $1}'); [ -n "$P" ] && kill -STOP $P
for o in 0 1; do for l in ${LV:-high balanced fast}; do OPEN=$o LEVEL=$l N=${N:-14} timeout 400 node rc.cjs $1 x ../o/snap-home-11-22-stripe.json; done; done
[ -n "$P" ] && kill -CONT $P; echo FERTIG
