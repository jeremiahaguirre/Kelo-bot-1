#!/bin/bash
# run two shop proofs side by side: run2.sh tagA argsA... -- tagB argsB...
cd /home/user/Kelo-bot-1; Q=/tmp/claude-0/s/503718637233/scratchpad/qa
run() { local tag=$1 port=$2; shift 2; timeout 2400 node $Q/shop.cjs $PWD/_site $tag $port "$@" > $Q/$tag.log 2>&1; echo exit $? >> $Q/$tag.log; }
run $1 $2 $3 $4 $5 $6 & run $7 $8 $9 ${10} ${11} ${12} & wait
