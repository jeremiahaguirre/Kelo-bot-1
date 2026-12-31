# tl.sh <build> <regex> [seed]
S=SCRATCH; cd $S; export NODE_PATH=$(npm root -g):$S/t/node_modules
XJ=$S/tl.x.js timeout ${T:-1500} node t/scripts/all-jobs.cjs --site b/$1 --la 1 --grown 1 --trace 1 --touch 1 --jobs 1 --group 1 --cap2 2000 --known none.json --seed ${3:-7} --out o/tl-$1-${4:-a} --only "$2" > o/tl-$1-${4:-a}.log 2>&1
