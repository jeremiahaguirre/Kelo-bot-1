#!/bin/bash
# fr.sh tag "where:seed ..." site : whole roads side by side, short summary
cd /tmp/claude-0/s/041172474128/scratchpad/t; for q in $2; do (LAX=$([[ $q = la* ]] && echo 1 || echo 0) GAME=${GAME:-6000} MAX=${MAX:-3000} ./whole.sh froad-${q%:*} ${3:-w} ${q#*:} >/dev/null 2>&1) & done; wait
for q in $2; do node rep.cjs ../o/w-froad-${q%:*}-${3:-w}-${q#*:}.txt; done
