#!/bin/bash
# all.sh site outdir skins [cabs]
S=/tmp/claude-0/s/888242481385/scratchpad; cd /home/user/Kelo-bot-1; mkdir -p $S/o/$2
C=${4:-dozer grader combine dumptruck mixer tractor roller paver tandemroller excavator pickup lowloader wrecker graintruck tractor4wd compact forklift helicopter crusher screenplant}
echo $C | tr ' ' '\n' | HANDS=1 xargs -P4 -I{} sh -c "timeout ${LIM:-400} node scripts/cab-skins.cjs $1 $S/o/$2 {} $3 > $S/o/$2/{}.txt 2>&1"
grep -hv 'real s' $S/o/$2/*.txt | cut -c1-${CUT:-230}
