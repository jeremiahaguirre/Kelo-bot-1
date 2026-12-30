# chain7.sh <build> <build before>: fix/la-studio's plays: live's save made in LA, a whole shoot of the cereal ad on it, then the hall, door, crew in pictures; last, alone, a frame of the take on Low against the build before
cd /home/user/Kelo-bot-1; S=SCRATCH; export NODE_PATH=$(npm root -g); O=$S/st; mkdir -p $O; H=.claude/handoffs/la-studio; L=.claude/handoffs/la-check/lib.js; B=$S/b/$1
for f in savela loadla; do cat $L $H/$f.js > $O/$f.x.js; done
P="--every 4 --hour 12 --day 200 --mode follow --seed 7 --size 640x400"
node scripts/play-check.cjs --site $S/b/live --out $O/savela --do $O/savela.x.js --game 60 $P --level high --keep $O/live-la.json > $O/savela.out 2>&1
printf '%s\n' "node scripts/play-check.cjs --site $B --out $O/loadla --do $O/loadla.x.js --save $O/live-la.json --game 420 $P --level high > $O/loadla.out 2>&1" \
 "PRE=\"const ROLE='cereal'; const ONLY=[null,'side','behind','hall','door','crew'];\" bash $H/run.sh $O take cereal 240 4 $B low 12 7" | xargs -P2 -d '\n' -I{} bash -c '{}'
node $H/perf.cjs $S/b/$2 $B low 3 > $O/perf-low.txt 2>&1; node $H/perf-in.cjs $B low 30 > $O/perf-in-low.txt 2>&1
