# cmp.sh out regex build : each entry alone, on the build and on live, two pages, High
S=/tmp/claude-0/s/379526251066/scratchpad; export NODE_PATH=$(npm root -g):/home/user/Kelo-bot-1/node_modules
LEVEL=${LEVEL:-high} node $S/t/tj.cjs --site $S/b/$3 --main $S/b/live --la ${LA:-1} --touch 1 --jobs 2 --group 1 --cap2 ${CAP:-3000} --out $S/o/$1 --only "$2" > $S/o/$1.log 2>&1
