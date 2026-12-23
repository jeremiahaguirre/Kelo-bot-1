S=/tmp/claude-0/s/947839156395/scratchpad; cd /home/user/Kelo-bot-1; H=.claude/handoffs/fix-airplane-trailer; export NODE_PATH=$(npm root -g); F=$1; T=$2; O=$3; mkdir -p $S/$O
SITE=${SITE:-$S/wt-me/_site} OUT=$S/$O FROM=$F TO=$T SET="$(cat $S/road-$F.txt)" DBG=$S/road.js LA=1 MEASURE=1 UNTIL=back-in MAX=600 node $H/haul.cjs $4 > $S/$O/log.txt 2>&1
