#!/bin/bash
# q.sh <jobs file> : lines "out site la part extra [seed]" four at a time
S=/tmp/claude-0/s/792433598853/scratchpad; xargs -P ${P:-4} -L1 bash -c 'SEED=${5:-7} '$S'/t/run.sh $0 $1 $2 $3 $4; echo "$0 $(date +%T)" >> '$S'/done.txt' < $1
