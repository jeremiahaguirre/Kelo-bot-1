#!/bin/bash
# k.sh tag key "vehicle" "K.x=..;" : try marks without a build
cd /tmp/claude-0/s/270393804225/scratchpad/t; P0="{const K=KELO_DOORS['$2'];$4}" M=${M:-5} ./sum1.sh $1 "$3" ${5:-0}; ./parts.sh $1 | cut -c1-32
