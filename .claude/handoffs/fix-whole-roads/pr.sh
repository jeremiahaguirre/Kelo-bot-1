#!/bin/bash
# pr.sh out build la puts file.js : a short play: vehicles put down, then the file's expression
export NODE_PATH=$(npm root -g) RUN="$(cat /tmp/claude-0/s/336960380036/scratchpad/T/tp/$5)" J=probe PUTS="$4" JMAX=${JM:-400} LATE=1 MAX=${MX:-600} SEED=${SEED:-7}
/tmp/claude-0/s/336960380036/scratchpad/T/t/run.sh $1 $2 $3 jt jt.cjs; grep -aE ' probe: ' /tmp/claude-0/s/336960380036/scratchpad/T/o/$1.txt | cut -c1-${W:-1500}
