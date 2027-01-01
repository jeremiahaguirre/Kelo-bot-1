#!/bin/bash
# week.sh <site> <name> <seed> <new|grown|save.json> [days 5] [minutes 55: no new piece is begun after so many]: his week in half days (7:00 to 15:30, 15:30 to 24:00), each going on from the save of
# the half before (as the player who comes back: the clock goes on, 24 h from one morning to the next), letters answered after an hour of his day. A half takes 45 to 55 min: a whole day does not fit twice into
# the two hours a background call may take. Goes on where it stopped (a <name>-d1.json of a whole day counts as its two halves). OUT=<scratch, with runs/ in it>; pieces in $OUT/runs/<name>-d<i>a and b
R=/home/user/Kelo-bot-1; H=$R/.claude/handoffs; D=${OUT:?a folder with runs/ in it}; site=$1 name=$2 seed=$3 from=$4 days=${5:-5} most=${6:-55}; cd $R; T0=$SECONDS
[ $from = grown ] && from=$H/watch/grown-at-home.json; last=$from; [ $from = new ] && last=
for i in $(seq 1 $days); do [ -s $D/runs/$name-d$i.json ] && { last=$D/runs/$name-d$i.json; continue; }
  for h in a b; do n=$name-d$i$h; if [ -s $D/runs/$n.json ]; then last=$D/runs/$n.json; continue; fi
  [ $((SECONDS-T0)) -gt $((most*60)) ] && { echo "$(date -u +%H:%M) enough, next is $n"; exit 0; }
  rm -rf $D/runs/$n; X="--save $last"; [ -z "$last" ] && X="--do $H/fresh-eyes3b/la-on.x.js"; hour=7 o=0; [ $h = b ] && hour=15.5 o=15300
  echo "$(date -u +%H:%M) $n"; node scripts/play-check.cjs --site $site --out $D/runs/$n --size 240x160 --level fast --mode follow --day $((199+i)) --hour $hour --seed $seed --later $(((i-1)*43200+o)) $X --keep $D/runs/$n.json --game 15300 --every 15300 --diary --answer 1 > $D/runs/$n.out 2>&1
  [ -s $D/runs/$n.json ] || { echo "$n broke"; tail -n 3 $D/runs/$n.out; exit 1; }; last=$D/runs/$n.json
  node scripts/day-table.mjs $D/runs/$n > $D/runs/$n-sum.txt; node scripts/day-table.mjs $D/runs/$n --rows > $D/runs/$n-rows.txt; done; done; echo "$(date -u +%H:%M) $name done"
