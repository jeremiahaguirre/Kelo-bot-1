#!/bin/bash
# one.sh out site names : measure in one run
cd /tmp/claude-0/s/792433598853/scratchpad; ONLY="$3" t/run.sh $1 $2 0 one climbs.cjs; python3 t/cs.py $1 | cut -c1-420; grep -m2 "Error\|Cannot" o/$1.txt | cut -c1-200
