#!/bin/bash
# pp.sh tag site seed part  -> r<seed>/a-<tag>.json
S=/tmp/claude-0/s/463513974989/scratchpad; mkdir -p $S/r$3; SEED=$3 timeout 420 $S/t/run.sh $1-$3 $2 0 $4 solid-cabs.cjs; cp $S/o/$1-$3.json $S/r$3/a-$1.json
