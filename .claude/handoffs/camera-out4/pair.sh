#!/bin/bash
# S=<folder> pair.sh <name> <scene.js> <game> <every> <from> [more]: the same scene on live and new side by side, every picture a file (1280x800, High)
: "${S:?}"; cd "$(dirname "$0")/../../.."; n=$1 f=$2 g=$3 e=$4 b=$5; shift 5
for s in ${SITES:-live n9}; do (rm -rf $S/x-$n-$s; node scripts/play-check.cjs --site $S/$s --out $S/x-$n-$s --do $f --game $g --every $e --from $b --big --size 1280x800 --level high --mode follow --seed 7 "$@" > $S/x-$n-$s.txt 2>&1) & done; wait; for s in ${SITES:-live n9}; do echo "$n $s $(ls $S/x-$n-$s | grep -c '^p-') $(tail -2 $S/x-$n-$s.txt | head -1 | cut -c1-120)"; done
