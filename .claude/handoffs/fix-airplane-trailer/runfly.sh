# runfly.sh <out> <port> <dbg> [extra env]
cd /home/user/Kelo-bot-1; H=.claude/handoffs/fix-airplane-trailer; mkdir -p $1; export NODE_PATH=$(npm root -g)
OUT=$1 FROM=${FROM:-north} TO=${TO:-north} SET="$(cat ${SETF:-$H/north-fly.txt})" FLY=1 DBG=$3 MAX=${MAX:-900} node $H/haul.cjs $2 > $1/log.txt 2>&1 & P=$!
while kill -0 $P 2>/dev/null; do grep -qE "FLYDONE|CLIPDONE" $1/log.txt && sleep 1 && kill $P; sleep 1; done; true
