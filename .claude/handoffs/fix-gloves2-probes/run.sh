#!/bin/bash
# run.sh <out dir> <machine key> ... : job.js for each machine, up to four side by side
O=$1; shift; mkdir -p "$O"; D=$(cd "$(dirname "$0")" && pwd); i=0; mkdir -p "$O"; TP="$O/probe-$RANDOM.js"; { echo "${PRE:-}"; cat "$D/${PROBE:-job.js}"; } > "$TP"
for k in "$@"; do i=$((i+1)); n=${k%%:*}; PORT=$((9000+RANDOM%9000)) MODE=$k timeout ${T:-170} node "$D/../fix-ws-plasma-probes/look.cjs" "$TP" "$O/$n" > "$O/$n.txt" 2>&1 & [ $((i%4)) = 0 ] && wait; done; wait
