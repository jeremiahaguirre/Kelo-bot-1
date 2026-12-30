#!/bin/bash
# ev17.sh <site dir> <name> [game s]: a new game, seed 7, from 17:00 to 0:55
S=${OUT:?a folder with runs/ in it}; cd /home/user/Kelo-bot-1; G=${3:-14250}
node scripts/play-check.cjs --site $1 --out $S/runs/$2 --size 240x160 --level fast --mode follow --day 200 --hour 17 --seed 7 --do .claude/handoffs/fresh-eyes3b/la-on.x.js --game $G --every $G --diary > $S/runs/$2.out 2>&1
node scripts/day-table.mjs $S/runs/$2 > $S/runs/$2-sum.txt; node scripts/day-table.mjs $S/runs/$2 --rows > $S/runs/$2-rows.txt; tail -1 $S/runs/$2.out
