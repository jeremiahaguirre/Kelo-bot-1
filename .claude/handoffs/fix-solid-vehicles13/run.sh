#!/bin/bash
# run.sh out site(m|l) la(0|1) part
R=/home/user/Kelo-bot-1; S=/tmp/claude-0/s/880665050749/scratchpad; site=$R/_site; case $2 in l) site=$S/live/_site;; m) ;; *) site=$S/$2;; esac; export EXTRA=${EXTRA:-/tmp/claude-0/s/880665050749/scratchpad/extra.cjs}
[ "$3" = 1 ] && export LA=1; export LATE=${LATE-1} SEED=${SEED:-7} LOG=1 TOP=${TOP:-20} MAX=${MAX:-560} SITE=$site
node $R/scripts/${HI:-solid-high.cjs} $4 $S/$1.json > $S/$1.txt 2>&1
