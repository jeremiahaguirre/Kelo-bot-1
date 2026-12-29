# one.sh out regex build group [inj] : one page, High
S=/tmp/claude-0/s/379526251066/scratchpad; export NODE_PATH=$(npm root -g):/home/user/Kelo-bot-1/node_modules
rm -rf $S/o/$1; LEVEL=${LEVEL:-high} node $S/t/tj.cjs --site $S/b/$3 --la ${LA:-1} --touch 1 --jobs 1 --group $4 --seed ${SEED:-7} --cap ${CAP:-2000} --cap2 ${CAP:-2000} ${5:+--inj $S/t/$5} --out $S/o/$1 --only "$2" > $S/o/$1.log 2>&1
