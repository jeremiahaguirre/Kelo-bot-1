cd /home/user/Kelo-bot-1; export NODE_PATH=$(npm root -g); S=SCRATCH
PC="--every 8 --hour 12 --day 200 --mode follow --seed 7 --size 640x400 --level high --game 40"
printf '%s\n' "PRE=\"const HOURS=[22],ONLY=['cafe'],HEADS=4;\" bash .claude/handoffs/la-days3/run.sh $S/st10 round cafe 60 4 $S/b/ld3 fast 12 7" "node scripts/play-check.cjs --site $S/b/dl4 --out $S/st10/home-dl4 --do $S/st10/home.js $PC > $S/st10/h1.out 2>&1" "node scripts/play-check.cjs --site $S/b/ld3 --out $S/st10/home-ld3 --do $S/st10/home.js $PC > $S/st10/h2.out 2>&1" | xargs -P2 -d '\n' -I{} bash -c '{}'
tail -qn 2 $S/st10/*.out | cut -c1-200; ls $S/st10/*/sheet*
