# chain5.sh <build>: la-days' plays two at a time (coaster, coffee, Kuber, the way home at night, a home morning), then west and every round, drive and fuel entry
cd /home/user/Kelo-bot-1; export NODE_PATH=$(npm root -g) OUT=SCRATCH; mkdir -p SCRATCH/runs SCRATCH/lap; R=.claude/handoffs/la-days/run.sh; B=SCRATCH/b/$1
printf '%s\n' "bash $R SCRATCH/lap ride ride 420 5 $B high 11 7" "bash $R SCRATCH/lap cafe cafe 240 4 $B high 11 7" "bash $R SCRATCH/lap kuber kuber 900 6 $B high 11 7" "bash $R SCRATCH/lap nightway nightway 900 6 $B high 22 7" "bash .claude/handoffs/daily-life/day.sh $B m7 7 3600" | xargs -P2 -d '\n' -I{} bash -c '{}'
touch SCRATCH/chain5.la; bash SCRATCH/chain4.sh $1
