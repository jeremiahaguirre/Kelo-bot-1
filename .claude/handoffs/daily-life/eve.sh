#!/bin/bash
# eve.sh <site> <name> <game s> [hour]
S=${OUT:?a folder with <site> and runs/ in it}; cd /home/user/Kelo-bot-1
node scripts/play-check.cjs --site $S/$1 --out $S/runs/$2 --size 240x160 --level fast --mode follow --day 200 --hour ${4:-20.9} --seed 7 --save .claude/handoffs/daily-life/seed7-evening-now.json --game $3 --every $3 --diary > $S/runs/$2.out 2>&1
node scripts/day-table.mjs $S/runs/$2 > $S/runs/$2-sum.txt; node scripts/day-table.mjs $S/runs/$2 --rows > $S/runs/$2-rows.txt
cut -c1-260 $S/runs/$2-rows.txt; grep -hE "same pastime|slept|standing free|cards over" $S/runs/$2-sum.txt | cut -c1-400; grep -c "PAGE ERROR" $S/runs/$2/log.txt
