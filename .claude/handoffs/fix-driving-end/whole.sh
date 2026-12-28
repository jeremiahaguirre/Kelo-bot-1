#!/bin/bash
# whole.sh job site [seed] : one whole job (j/job.js) as he does it; prints its end, door seconds and touches
cd /tmp/claude-0/s/041172474128/scratchpad/t; J= JOB= JF=j/$1.js GAME=${GAME:-2400} SEED=${3:-7} TOP=8 ./run.sh w-$1-$2-${3:-7} $2 ${LAX:-0} job job2.cjs
