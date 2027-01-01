#!/bin/bash
# fly.sh name build script maxgame [prelude]: a scene on a small picture, ends when DONE
S=/tmp/claude-0/s/258945514140/scratchpad; cd /home/user/Kelo-bot-1; export NODE_PATH=$(npm root -g):$PWD/node_modules
{ echo "$5"; cat $S/t/$3; } > $S/t/.$1.js; rm -rf $S/runs/$1; mkdir -p $S/runs/$1
node $S/t/scripts/play-check.cjs --site $S/b/$2 --out $S/runs/$1 --size ${SIZE:-240x160} --level ${LEVEL:-fast} --day 200 --hour ${HOUR:-12} --seed ${SEED:-7} ${SAVE:+--save $SAVE} --game $4 --every ${EVERY:-30} --do $S/t/.$1.js $X > $S/runs/$1.out 2>&1 & P=$!
for i in $(seq ${MAX:-900}); do sleep 1; kill -0 $P 2>/dev/null || break; grep -q " DONE " $S/runs/$1/log.txt 2>/dev/null && break; done; kill $P 2>/dev/null; wait $P 2>/dev/null
echo "== $1 after ${i}s"; grep -E "FLY|LEAP|ERR|PAGE ERROR" $S/runs/$1/log.txt | cut -c1-${WIDE:-330}; tail -2 $S/runs/$1.out | cut -c1-300
