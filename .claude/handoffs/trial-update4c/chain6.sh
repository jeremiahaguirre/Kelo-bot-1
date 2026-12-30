# chain6.sh <build> <build before>: plays for hands-mind6, la-studio, update4-proof, camera-out3 (Kuber, tower, forklift in the lift), two at a time: two mornings, the dog's balls, KX308 fuelled, the way home at night, the yard after LA on both builds
cd /home/user/Kelo-bot-1; S=SCRATCH; export NODE_PATH=$(npm root -g) OUT=$S; mkdir -p $S/runs $S/lap; cp scripts/*.cjs scripts/*.js $S/t4/; R=.claude/handoffs/la-days/run.sh; B=$S/b/$1; X="--touch 1 --jobs 1 --group 1 --cap2 3000 --trace 1"
printf '%s\n' "bash .claude/handoffs/daily-life/day.sh $B hm7 7 5400 --answer 1" "bash .claude/handoffs/daily-life/day.sh $B hm23 23 5400 --answer 1" "bash $R $S/lap nightway nightway 900 6 $B high 22 7" \
 "cd $S && node t4/all-jobs.cjs --site b/$1 --la 1 $X --known known-$1.json --out kx-$1 --only '^fuel:KX308' > kx-$1.log 2>&1" \
 "cd $S && XJ=/home/user/Kelo-bot-1/.claude/handoffs/hands-mind/scenes/dog-forty-balls.xj.js node t4/all-jobs.cjs --site b/$1 --la 1 $X --known known-dog.json --out dog-$1 --only '^(xd:dog|do:playFetch)' > dog-$1.log 2>&1" \
 "bash $R $S/lap yardafter yard-new 700 10 $B high 11 7" "bash $R $S/lap yardafter yard-old 700 10 $S/b/$2 high 11 7" \
 "bash $R $S/lap kuber kuber 900 6 $B high 11 7" \
 "bash $R $S/lap tower tower 500 4 $B high 14 7" \
 "node scripts/play-check.cjs --site $B --part l2 --out $S/lap/lift --game 400 --every 5 --size 640x400 --level high --mode follow --seed 7 --sight > $S/lap/lift.out 2>&1" | xargs -P2 -d '\n' -I{} bash -c '{}'
touch $S/chain6.done
