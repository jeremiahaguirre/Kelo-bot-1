#!/bin/bash
# six.sh tag prefile names(; separated groups) : tries marks on site w, prints touches
S=/tmp/claude-0/s/463513974989/scratchpad; cd $S; rm -f try/a-$1-*.json; export PRE="$(cat $2)"; IFS=';' read -ra G <<< "$3"; i=0
for g in "${G[@]}"; do echo "$1-$i|$g"; i=$((i+1)); done | xargs -P 4 -d '\n' -I{} bash -c 'x="{}"; ONLY="${x#*|}" SEED=${SEED:-7} timeout 280 '$S'/t/run.sh "try-${x%%|*}" ${SITE_:-w} 0 pre pre.cjs; cp '$S'/o/try-${x%%|*}.json '$S'/try/a-${x%%|*}.json'
mkdir -p tt; rm -f tt/*; for k in $(seq 0 $((${#G[@]}-1))); do cp try/a-$1-$k.json tt/$k-$1.json; done; node t/det.cjs tt $1 A
