# run.sh out regex build [x.json] : env SEED CAP SAVE INJ LEVEL LA GROUP JOBS MAIN
S=/tmp/claude-0/s/437574612153/scratchpad; export NODE_PATH=$(npm root -g):/home/user/Kelo-bot-1/node_modules
rm -rf $S/o/$1; LEVEL=${LEVEL:-high} node $S/t/tj.cjs --site $S/b/$3 ${MAIN:+--main $S/b/$MAIN} ${4:+--x $S/t/$4} --la ${LA:-1} --touch 1 --jobs ${JOBS:-1} --group ${GROUP:-1} --seed ${SEED:-7} --cap ${CAP:-3000} --cap2 ${CAP:-3000} ${SAVE:+--save $SAVE} ${INJ:+--inj $S/t/$INJ} --out $S/o/$1 --only "$2" > $S/o/$1.log 2>&1
