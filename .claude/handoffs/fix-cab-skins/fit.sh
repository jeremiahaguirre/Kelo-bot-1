#!/bin/bash
# fit.sh tag cabs...  : plain and big keys for each cab
S=/tmp/claude-0/s/602603442070/scratchpad; cd /home/user/Kelo-bot-1; T=$1; shift; BIG=ember,spark,sunset_studio,aurora_borealis; REST=$(node -e "const r=JSON.parse(require('fs').readFileSync('$S/o/bow/dozer.json'));console.log(Object.keys(r.hulls).filter(q=>!'$BIG'.split(',').includes(q)).join())")
for c in $@; do echo "$c rest $REST 1"; echo "$c big $BIG 0.86"; done | xargs -P4 -L1 sh -c "SZ=\$3 SZIDS=$BIG OUT=$S/o/bow/\$0.\$1.$T node --no-deprecation scripts/cab-bow-fit.cjs $S/o/bow/\$0.json \$2 > $S/o/bow/\$0.\$1.$T.txt 2>&1"
