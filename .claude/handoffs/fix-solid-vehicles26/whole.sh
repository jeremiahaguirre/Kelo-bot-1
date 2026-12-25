#!/bin/bash
# whole.sh job site [seed] : one whole job (j/job.js) as he does it; prints its end, door seconds and touches
cd /tmp/claude-0/s/976325986505/scratchpad/t; J= JOB= JF=j/$1.js GAME=${GAME:-2400} SEED=${3:-7} TOP=8 ./run.sh w-$1-$2-${3:-7} $2 0 job job2.cjs
