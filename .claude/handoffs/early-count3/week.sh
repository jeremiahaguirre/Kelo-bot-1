#!/bin/bash
# week.sh <site> <name> <seed> <new|grown|save.json> [days 5] [game s a day 30600 = 7:00 to 24:00]: his week, a day at a time, each going on from the save of the day before (as the player who
# comes back the next morning: the clock goes on 24 h), letters answered after an hour of his day. Goes on where it stopped. OUT=<scratch, with runs/ in it>. A day is in $OUT/runs/<name>-d<i>
R=/home/user/Kelo-bot-1; H=$R/.claude/handoffs; D=${OUT:?a folder with runs/ in it}; site=$1 name=$2 seed=$3 from=$4 days=${5:-5} G=${6:-30600}; cd $R
[ $from = grown ] && from=$H/watch/grown-at-home.json
for i in $(seq 1 $days); do n=$name-d$i; [ -s $D/runs/$n.json ] && continue; rm -rf $D/runs/$n; X="--save $D/runs/$name-d$((i-1)).json"
  if [ $i = 1 ]; then if [ $from = new ]; then X="--do $H/fresh-eyes3b/la-on.x.js"; else X="--save $from"; fi; fi
  echo "$(date -u +%H:%M) $n"; node scripts/play-check.cjs --site $site --out $D/runs/$n --size 240x160 --level fast --mode follow --day $((199+i)) --hour 7 --seed $seed --later $(((i-1)*43200)) $X --keep $D/runs/$n.json --game $G --every $G --diary --answer 1 > $D/runs/$n.out 2>&1
  node scripts/day-table.mjs $D/runs/$n > $D/runs/$n-sum.txt; node scripts/day-table.mjs $D/runs/$n --rows > $D/runs/$n-rows.txt; [ -s $D/runs/$n.json ] || { echo "$n broke"; tail -3 $D/runs/$n.out; exit 1; }; done; echo "$(date -u +%H:%M) $name done"
