S=SCRATCH; export NODE_PATH=$(npm root -g); while pgrep -f "^bash $S/slot2b.sh" >/dev/null; do sleep 3; done
bash $S/walks3.sh j22; (cd $S/w/nav; LA=1 node scripts/planner-knows.cjs $S/b/j22 | cut -c1-250)
PAR=1 bash $S/play19h.sh j22
cd /home/user/Kelo-bot-1; node scripts/play-check.cjs --size 480x300 --mode follow --day 200 --site $S/b/j22 --out $S/rain22 --hour 10 --seed 23 --level high --do $S/x20/rain.x.js --game 2600 --every 20 > $S/rain22.out 2>&1; tail -2 $S/rain22.out | cut -c1-250
