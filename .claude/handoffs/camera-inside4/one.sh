# one.sh <build name> <out> <drive args..>: build the tree and play
S=SCRATCH; cd /home/user/Kelo-bot-1; export NODE_PATH=$(npm root -g); B=$S/b/$1; O=$2; shift 2; [ -n "$NOBUILD" ] || KELO_SITE_DIR=$B npm run build:site 2>&1 | tail -1; node .claude/handoffs/camera-inside4/drive.cjs $B $S/$O --say 1 "$@" > $S/$O.log 2>&1; tail -n 2 $S/$O.log | cut -c1-260; node $S/pumps.cjs $S/$O
