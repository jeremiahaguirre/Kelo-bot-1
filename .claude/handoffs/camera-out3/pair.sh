#!/bin/bash
# S=<folder> pair.sh <name> <scene.js, its lib before it> <game> <every> <from> [play-check's more]: the same scene on live and new, every picture a file of its own (1280x800)
: "${S:?}"; cd "$(dirname "$0")/../../.."; n=$1 f=$2 g=$3 e=$4 b=$5; shift 5
for s in ${SITES:-live n1}; do rm -rf $S/x-$n-$s; node scripts/play-check.cjs --site $S/$s --out $S/x-$n-$s --do $f --game $g --every $e --from $b --big --size 1280x800 --level high --mode follow --seed 7 "$@" > $S/x-$n-$s.txt 2>&1; tail -2 $S/x-$n-$s.txt | head -1; done
