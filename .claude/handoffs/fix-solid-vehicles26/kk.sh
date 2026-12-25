#!/bin/bash
# kk.sh tag key vehicle marks : one try, short
cd /tmp/claude-0/s/976325986505/scratchpad/t; P0="{const K=KELO_DOORS['$2'];$4}" N=600 ./trace.sh $1 "$3" > ../o/$1.sum 2>&1; echo "== $1 $(grep past ../o/$1.sum | sed 's/\([0-9]\)\.[0-9]\{6,\}/\1/g; s/"//g')"; grep "^   " ../o/$1.sum | sort -k1,1 | cut -c1-110 | head -${M:-9}; grep -h "FREE" ../o/$1.sum | cut -c1-140; ./parts.sh $1 | cut -c1-260
