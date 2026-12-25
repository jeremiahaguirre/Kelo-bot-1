#!/bin/bash
# all.sh site tag : all 24, two groups at a time, sums
S=/tmp/claude-0/s/270393804225/scratchpad; cd $S/t; mkdir -p $S/r; export EXTRA=$S/t/solid-cabs.cjs LATE=1 SEED=7 LOG=1 TOP=5 MAX=1500 SITE=$S/b/$1 JOBS=1
seq 0 7 | xargs -P 3 -I{} sh -c "node solid-high.cjs cab{} $S/r/cab{}-$2.json > $S/r/cab{}-$2.txt 2>&1"; EACH=1 node sums.cjs $S/r $2 > $S/r/table-$2.txt
