#!/bin/bash
# day.sh <site> <name> <seed> <game s> [more play-check options]
R=/home/user/Kelo-bot-1; D=${OUT:-/tmp/claude-0/s/676805052774/scratchpad}; H=$R/.claude/handoffs/fresh-eyes3b
site=$1 name=$2 seed=$3 game=$4; shift 4
if [ $seed = 23 ]; then X="--save ${FARM:-$H/farm.json}"; else X="--do $H/la-on.x.js"; fi
cd $R && node scripts/play-check.cjs --site $site --out $D/runs/$name --size 240x160 --level fast --mode follow --day ${DAY:-200} --hour 7 --seed $seed $X --game $game --every $game --diary "$@" > $D/runs/$name.out 2>&1
node scripts/day-table.mjs $D/runs/$name > $D/runs/$name-sum.txt; node scripts/day-table.mjs $D/runs/$name --rows > $D/runs/$name-rows.txt; tail -3 $D/runs/$name.out
