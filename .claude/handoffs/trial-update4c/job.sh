#!/bin/bash
# job.sh <list name> : lines "out|site|la|seed|jmax|prep|job|RUN|PUTS" ; runs up to 4 at once
S=/tmp/claude-0/s/0/scratchpad; export NODE_PATH=$(npm root -g); P=${P:-4}
one(){ IFS='|' read -r out site la seed jm prep job run puts <<<"$1"; export DAY; export J="$job" PREP="$prep" JMAX="$jm" RUN="$run" PUTS="$puts" SEED="$seed" LATE=${LT-1} MAX=${MAX:-3000}; s=$(date +%s); $S/t/run.sh $out $site $la jt jt.cjs; echo "$out exit $? $(($(date +%s)-s)) s" >> $S/o/done.txt; }
export -f one; export S
while IFS= read -r l; do while [ $(jobs -rp | wc -l) -ge $P ]; do wait -n; done; [ -n "$l" ] && { one "$l" </dev/null & }; done < $1; wait
