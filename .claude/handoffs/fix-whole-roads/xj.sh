# xj.sh out x.json regex build
S=/tmp/claude-0/s/379526251066/scratchpad; export NODE_PATH=$(npm root -g):/home/user/Kelo-bot-1/node_modules
rm -rf $S/o/$1; LEVEL=${LEVEL:-high} node $S/t/tj.cjs --site $S/b/$4 --la ${LA:-1} --x $S/t/$2 --touch 1 --jobs 1 --group 1 --cap2 ${CAP:-2500} --inj $S/t/${INJ:-trace.js} --out $S/o/$1 --only "$3" > $S/o/$1.log 2>&1
