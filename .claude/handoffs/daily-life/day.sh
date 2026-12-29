#!/bin/bash
# day.sh <site> <name> <seed> [game]
cd $D/run
if [ "$3" = 23 ]; then X="--save /home/user/Kelo-bot-1/.claude/handoffs/fresh-eyes3b/farm.json"; else X="--do $D/la-on.x.js"; fi
node scripts/play-check.cjs --site $1 --out $D/runs/$2 --size 240x160 --level fast --mode follow --day 200 --hour 7 --seed $3 $X --game ${4:-30000} --every ${4:-30000} --diary > $D/runs/$2.out 2>&1
