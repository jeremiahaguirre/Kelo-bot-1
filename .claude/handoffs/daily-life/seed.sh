#!/bin/bash
# seed.sh <site> <name> <hour> <game s>
S=/tmp/claude-0/s/676805052774/scratchpad; R=/home/user/Kelo-bot-1; cd $R
node scripts/play-check.cjs --site $1 --out $S/runs/$2 --size 240x160 --level fast --mode follow --day 110 --hour $3 --seed 23 --save .claude/handoffs/daily-life/farm-year-110.json --do $S/x/seed.x.js --game $4 --every $4 --diary > $S/runs/$2.out 2>&1
grep -h 'SEED' $S/runs/$2/log.txt | cut -c1-230
