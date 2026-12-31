# play20.sh <build>: the coordinator's plays for round 5: the garment hung back, the rain in LA, the evening at home; two at a time. Then play19h.sh (kerb, meal, fence)
S=SCRATCH; cd /home/user/Kelo-bot-1; export NODE_PATH=$(npm root -g); O=$S/p20-$1; mkdir -p $O
P="node scripts/play-check.cjs --size 480x300 --mode follow --day 200 --site $S/b/$1"
printf '%s\n' "$P --out $O/eve --hour 17 --seed 7 --level fast --do $S/x20/eve.x.js --game 13000 --every 45 --diary > $O/eve.out 2>&1; node scripts/day-table.mjs $O/eve > $O/eve-sum.txt" \
 "$P --out $O/hang --hour 11 --seed 7 --level high --do $S/x20/hang.x.js --game 500 --every 5 --sight > $O/hang.out 2>&1" \
 "$P --out $O/rain --hour 10 --seed 23 --level high --do $S/x20/rain.x.js --game 2600 --every 20 > $O/rain.out 2>&1" | xargs -P2 -d '\n' -I{} sh -c '{}'
tail -qn2 $O/*.out | cut -c1-250; grep -hE "SUM|NOTE|BEGINS|ENDS" $O/{hang,eve}/log.txt | cut -c1-200; bash $S/play19h.sh $1
