# play.sh name build script game [JS prelude]: ends as soon as the scene is DONE, 115 s at the most (MAX)
S=/tmp/claude-0/s/568792614855/scratchpad; cd /home/user/Kelo-bot-1; export NODE_PATH=$(npm root -g):$PWD/node_modules
{ echo "$5"; cat $S/t/$3; } > $S/t/.$1.js; rm -rf $S/runs/$1; mkdir -p $S/runs/$1
node scripts/play-check.cjs --site $S/b/$2 --out $S/runs/$1 --size 240x160 --level fast --day 200 --hour ${HOUR:-12} --seed ${SEED:-7} ${SAVE:+--save $SAVE} --game $4 --every ${EVERY:-30} --do $S/t/.$1.js > $S/runs/$1.out 2>&1 & P=$!
for i in $(seq ${MAX:-110}); do sleep 1; kill -0 $P 2>/dev/null || break; grep -q " DONE " $S/runs/$1/log.txt 2>/dev/null && break; done; kill $P 2>/dev/null; wait $P 2>/dev/null
{ echo "== $1 after ${i}s, last: $(grep -E '^[0-9.]+s ' $S/runs/$1/log.txt | tail -1 | cut -c1-160)"; grep -E "SHUT|PAGE ERROR|LET THR| DONE " $S/runs/$1/log.txt | grep -v " round " | cut -c1-${WIDE:-330}; } > $S/o/$1
