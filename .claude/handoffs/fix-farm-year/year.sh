#!/bin/bash
# year.sh <site> <save.json> <name> <arg json>   (S=<scratch>): the year from that save on, its log in $S/run<name>.log, its saves in $S/d<name>/
cd "$(dirname "$0")/../../.."; export LEVEL=${LEVEL:-balanced} STEP=50 W=400 HH=225 NODRAW=1
SAVE=$2 OFFMS=$(cat "${2%.json}.off.json") DUMPS=$S/d$3 exec node .claude/handoffs/fix-farm-year/play.cjs $1 .claude/handoffs/fix-farm-year/year.play.js "$4" > $S/run$3.log 2>&1
