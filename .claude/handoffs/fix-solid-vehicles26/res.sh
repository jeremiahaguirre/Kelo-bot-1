#!/bin/bash
# res.sh tag... : a whole job's end, and each getting in/out: door s / s without a palm, past 3.5 cm
cd /tmp/claude-0/s/976325986505/scratchpad/o; for t in $*; do echo "== $t $(grep -oE '^job: .*' $t.txt | cut -c1-150)"; grep -oE "JOB \[[^]]*\]|job: error .{120}" $t.txt | head -1 | cut -c1-330; grep -oE "\[\"A [^]]*\]" $t.txt | tail -1 | tr ',' '\n' | grep "door" | cut -c1-210; echo "   by itself: $(grep -o 'door by itself' $t.txt | wc -l)"; done
