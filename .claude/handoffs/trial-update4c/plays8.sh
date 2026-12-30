# plays8.sh <build>: what join #15 left, two browsers at a time (the LA save is made on live first; its shoot needs it)
S=SCRATCH; cd /home/user/Kelo-bot-1; export NODE_PATH=$(npm root -g) OUT=$S; O=$S/st; H=.claude/handoffs/la-studio; L=.claude/handoffs/la-check/lib.js; B=$S/b/$1; F=$PWD/.claude/handoffs/fresh-eyes3b/farm.json; mkdir -p $O $S/runs
for f in savela loadla; do cat $L $H/$f.js > $O/$f.x.js; done
P="--every 4 --hour 12 --day 200 --mode follow --seed 7 --size 640x400"
printf '%s\n' "node scripts/play-check.cjs --site $S/b/live --out $O/savela --do $O/savela.x.js --game 60 $P --level high --keep $O/live-la.json > $O/savela.out 2>&1; node scripts/play-check.cjs --site $B --out $O/loadla --do $O/loadla.x.js --save $O/live-la.json --game 420 $P --level high > $O/loadla.out 2>&1" \
 "PRE=\"const ROLE='cereal'; const ONLY=[null,'side','behind','hall','door','crew'];\" bash $H/run.sh $O take cereal 240 4 $B fast 12 7" \
 "bash $H/run.sh $O yardafter yard 1500 100 $B high 12 7 --save $F" \
 "bash .claude/handoffs/daily-life/day.sh $B m7-$1 7 10800 --answer 1" "bash .claude/handoffs/daily-life/day.sh $B m23-$1 23 10800 --answer 1" | xargs -P2 -d '\n' -I{} bash -c '{}'
grep -h "SUM\|ROW\|page error" $O/{savela,loadla,cereal,yard}.out | cut -c1-240 | head -60; for m in m7 m23; do echo "== $m"; tail -3 $S/runs/$m-$1.out | cut -c1-300; echo "shut: $(grep 'DAY CARD' $S/runs/$m-$1/log.txt | grep -c 'is shut')"; done
