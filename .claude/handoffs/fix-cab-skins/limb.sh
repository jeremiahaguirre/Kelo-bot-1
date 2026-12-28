#!/bin/bash
# limb.sh site outdir skins [cabs]
cd /home/user/Kelo-bot-1; rm -rf /tmp/claude-0/s/631783120724/scratchpad/o/$2; mkdir -p /tmp/claude-0/s/631783120724/scratchpad/o/$2; C=${4:-dozer grader combine dumptruck mixer tractor roller paver tandemroller excavator pickup lowloader wrecker graintruck tractor4wd compact forklift helicopter crusher screenplant}
echo $C | tr ' ' '\n' | LIMBS=1 xargs -P4 -I{} sh -c "timeout 300 node scripts/cab-skins.cjs $1 /tmp/claude-0/s/631783120724/scratchpad/o/$2 {} $3 > /tmp/claude-0/s/631783120724/scratchpad/o/$2/{}.txt 2>&1"
