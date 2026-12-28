#!/bin/bash
# fr.sh tag "where:seed ..." site : whole roads side by side, short summary
cd /tmp/claude-0/s/841371753983/scratchpad/t; for q in $2; do (TAG=${q/:/-} LAX=$([[ $q = la* ]] && echo 1 || echo 0) GAME=${GAME:-15000} CAP=${CAP:-14500} MAX=${MAX:-10000} ./whole.sh froad-${q%:*} ${3:-w} ${q#*:} >/dev/null 2>&1) & done; wait
for q in $2; do node rep.cjs ../o/w-froad-${q%:*}-${3:-w}-${q#*:}.txt; done
