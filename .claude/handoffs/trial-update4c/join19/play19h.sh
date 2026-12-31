# play19h.sh <build>: the kerb outside Bright Byte (the lens in a wall?) beside live, the farmhouse meal, the fence's later seconds
S=SCRATCH; cd /home/user/Kelo-bot-1; export NODE_PATH=$(npm root -g); O=$S/p19h-$1; mkdir -p $O
P="node scripts/play-check.cjs --sight --catch --day 200 --mode follow --seed 7 --size 480x300"
printf '%s\n' "$P --site $S/b/live --out $O/kerb-live --do $S/kerb.x.js --game 400 --every 3 --hour 11 --level fast > $O/kerb-live.out 2>&1" \
 "$P --site $S/b/$1 --out $O/kerb --do $S/kerb.x.js --game 400 --every 3 --hour 11 --level fast > $O/kerb.out 2>&1" \
 "$P --site $S/b/$1 --out $O/meal --do $S/job-fmeal.x.js --game 700 --every 8 --hour 12 --level high > $O/meal.out 2>&1" \
 "XJ=.claude/handoffs/hands-mind/scenes/fence-post.xj.js node scripts/all-jobs.cjs --site $S/b/$1 --only ^f:1 --group 1 --jobs 1 --cap 75 --cap2 75 --out $O/fence --known $O/fence.k.json --hands 1 --looks 1 --sides 1 --wide 480 --at 9,10,11,12,14,16 --card Fencing > $O/fence.out 2>&1" | xargs -P${PAR:-2} -d '\n' -I{} sh -c '{}'
tail -qn2 $O/*.out | cut -c1-300; grep -h SUM $O/*/log.txt | cut -c1-200
