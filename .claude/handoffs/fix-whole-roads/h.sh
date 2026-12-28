#!/bin/bash
# h.sh build la seed kind x z : one haul out and home, traced; o/h-<all>.txt
export NODE_PATH=$(npm root -g) RUN="$(node /tmp/claude-0/s/336960380036/scratchpad/T/tp/mkh.js $4 $5 $6)" J=haul PREP=$7 JMAX=2500 LATE=1 MAX=3000 SEED=$3; n=h-$4$5_$6-$2-$3-$1
/tmp/claude-0/s/336960380036/scratchpad/T/t/run.sh $n $1 $2 jt jt.cjs; echo "== $n: $(grep -aoE 'haul: .{0,330}' /tmp/claude-0/s/336960380036/scratchpad/T/o/$n.txt | head -1)"
