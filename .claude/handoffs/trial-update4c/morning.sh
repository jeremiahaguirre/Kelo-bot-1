# morning.sh <game s> <seed> <build> [<build>...]: the same answered morning on several builds, two at a time: which of them says a way is shut
S=SCRATCH; export NODE_PATH=$(npm root -g) OUT=$S; G=$1 D=$2; shift 2; mkdir -p $S/runs; cd /home/user/Kelo-bot-1
printf '%s\n' "$@" | xargs -P2 -I{} bash .claude/handoffs/daily-life/day.sh $S/b/{} m$D-{} $D $G --answer 1 > /dev/null
for b in "$@"; do echo "$b: cards of a shut way $(grep 'DAY CARD' $S/runs/m$D-$b/log.txt | grep -c 'is shut'), first $(grep 'DAY CARD' $S/runs/m$D-$b/log.txt | grep -m1 'is shut' | cut -c1-150)"; done
