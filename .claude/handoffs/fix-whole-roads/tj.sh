# tj.sh out regex site.. : one entry traced, each site a page (at most two)
S=/tmp/claude-0/s/822212442991/scratchpad; export NODE_PATH=$(npm root -g):/home/user/Kelo-bot-1/node_modules; o=$1; r=$2; shift 2
for s in "$@"; do rm -rf $S/o/$o-$s; node $S/t/tj.cjs --site $S/b/$s --la 1 --jobs 1 --group 1 ${X:+--x $X} ${PROF:+--prof 1} --cap2 ${CAP:-1500} --inj $S/t/${INJ:-trace.js} --out $S/o/$o-$s --only "$r" > $S/o/$o-$s.log 2>&1 & done; wait
