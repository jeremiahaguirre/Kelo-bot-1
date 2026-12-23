#!/bin/bash
# Two built sites, the same welding scene, which one is dearer to draw: fresh browsers every round, the one started first changing with the round
# (the same site against itself read 5 to 10 % dearer when it was started second). Nothing else may run.
#   scripts/weld-perf-rounds.sh <site A> <site B> [rounds=4] [pairs=30] [level=fast] [process=mig] [hour=13]
cd "$(dirname "$0")/.."; A=$1 B=$2 N=${3:-4} P=${4:-30} L=${5:-fast} K=${6:-mig} O=${7:-13} T=$(mktemp -d)
one() { W=${W:-640} H=${H:-360} PERFAB=1 SEAM=1 HOT=$1 SITE=$2 node scripts/weld-look.cjs $T/$1 $K $O $L eyes > $T/$1.log 2>&1 & }
up() { for ((s = 0; s < 400; s++)); do curl -s --data-binary 1 localhost:$1 > /dev/null && return; sleep 1; done; echo "no scene at $1 in 400 s"; }   # (it waited for ever for one that did not start)
for ((i = 0; i < N; i++)); do
  if ((i % 2)); then one 7102 "$B"; up 7102; one 7101 "$A"; up 7101; else one 7101 "$A"; up 7101; one 7102 "$B"; up 7102; fi
  echo "round $((i + 1)), started first: $( ((i % 2)) && echo B || echo A)"; PIC=$T node scripts/weld-perf-parts.mjs 7101,7102 $P; echo "pictures: $T/perf-7101.png perf-7102.png"
  for j in $(jobs -p); do for c in $(pgrep -P $j); do kill -9 $c 2>/dev/null; done; kill -9 $j 2>/dev/null; done; wait 2>/dev/null; sleep 1
done
