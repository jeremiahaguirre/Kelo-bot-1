#!/bin/bash
# open.sh <A> <B> <level> <name>: both pages stay open, jobs go to repl-<name>
cd /tmp/claude-0/s/253283726129/scratchpad; rm -rf repl-$4
export NODE_PATH=/home/user/Kelo-bot-1/node_modules:$(npm root -g) SPOTS="$(cat spots.json)" REPL=$PWD/repl-$4
exec node /home/user/Kelo-bot-1/scripts/perf-drawn.cjs $1 $2 $3 "" 0 > repl-$4.log 2>&1
