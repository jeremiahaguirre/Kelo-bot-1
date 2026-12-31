#!/bin/bash
# He on the same spot and heading in both builds, five stretches of one whole trip: rail.sh <live _site> <ours _site> <path.json of drive-setoff> <out>
cd "$(dirname "$0")/../../.."; export NODE_PATH=$(npm root -g) RAILFILE=$3 HOUR=11 DOY=200; mkdir -p $4
for l in fast high; do for o in "$1 $2" "$2 $1"; do echo "## $l $([ "$o" = "$1 $2" ] && echo 'A live, B ours' || echo 'A ours, B live')"; timeout 1500 node scripts/perf-same.cjs $o $l rail1,rail2,rail3,rail4,rail5 ${FRAMES:-240} ${COPIES:-2} 2>&1 | cut -c1-420; done; done | tee $4/rail.txt
