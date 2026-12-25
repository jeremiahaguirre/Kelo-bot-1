#!/bin/bash
# setup.sh <scratchpad>: puts the play tools together in <scratchpad>/t (builds go to <scratchpad>/b/<name>, results to <scratchpad>/o). From the repository's root, after npm ci
S=$1; mkdir -p $S/t $S/o $S/b $S/slot; H=.claude/handoffs
cp scripts/{perf-lib,solid-parts,solid-parts-out,solid-parts-vehicles,solid-parts-moves,solid-parts-lifts,solid-parts-airplane,solid-check,all-jobs-list,all-jobs,live-clock}.cjs scripts/solid-page.js scripts/solid-page-out.js $S/t/ 2>/dev/null
cp $H/trial-eightysixth/last-round/solid-high.cjs $H/fix-solid-vehicles8/pc-*.cjs $S/t/; cp $H/fix-driving-trips3/*.{cjs,py} $S/t/; cp $H/fix-driving-trips4/*.{cjs,py,sh,js} $S/t/; cp $H/trial-update4/* $S/t/
echo 'module.exports={};' > $S/t/none.cjs
grep -lE '/scratchpad' $S/t/* | xargs sed -i -E "s#/tmp/claude-0/s/[0-9]+/scratchpad#$S#g"
