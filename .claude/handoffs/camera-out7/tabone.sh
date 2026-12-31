# tabone.sh <build> <job>...: as table.sh, one build
S=SCRATCH; b=$1; shift; cd /home/user/Kelo-bot-1; printf '%s\n' "$@" | xargs -P2 -I{} sh -c "node scripts/play-check.cjs --site $S/b/$b --out $S/tb/{}-$b --do $S/job-{}.x.js --game 900 --every 15 --sight --hour 9 --day 200 --mode follow --seed 7 --size 480x300 --level high > $S/tb/{}-$b.out 2>&1"
for j in "$@"; do python3 $S/table.py $b $b $j | head -1; done
