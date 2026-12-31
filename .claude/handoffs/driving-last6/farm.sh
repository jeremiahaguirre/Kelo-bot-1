# farm.sh OUT BUILD PART SEED SECS
S=/tmp/claude-0/s/356850653684/scratchpad; export NODE_PATH=$(npm root -g):/home/user/Kelo-bot-1/node_modules
cd /home/user/Kelo-bot-1; EVAL="$(cat $S/t/farmeval.js)" SITE=$S/b/$2 SEED=$4 SECS=$5 GAME=$(($5+300)) MAX=6000 LOG=1 JOBS=1 node scripts/solid-check.cjs $3 $S/o/$1.json > $S/o/$1.log 2>&1
