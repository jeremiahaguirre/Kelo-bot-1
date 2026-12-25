#!/bin/bash
# table.sh site : the 24, four browsers at once -> o/tb/cabN-site.json
S=/tmp/claude-0/s/754610191338/scratchpad; mkdir -p $S/o/tb; cd $S/t; export EXTRA=$S/t/solid-cabs.cjs LATE=1 SEED=7 LOG=1 TOP=20 MAX=1500 SITE=$S/$1 JOBS=1
for i in ${2:-0 1 2 3 4 5 6 7}; do node solid-high.cjs cab$i $S/o/tb/cab$i-$1.json > $S/o/tb/cab$i-$1.txt 2>&1 & [ $(jobs -r | wc -l) -ge 4 ] && wait -n; done; wait
