#!/bin/bash
# bakeall.sh <samples> <room...> : the rooms' light, one after the other, each at its own picture size; S, RAW, SCANS as in setup.sh. 64 samples: hall 8, kitchen 5, master 10, gallery 11, great 40 minutes
H=$PWD/.claude/handoffs/la-penthouse; spp=$1; shift
declare -A Z=([great]=2560:1.0 [master]=1248:.4875 [gallery]=1440:.5625 [hall]=1200:.469 [kitchen]=768:.3 [dressing]=1392:.544 [bath]=1104:.431 [lounge]=1104:.431 [media]=1200:.469 [guest]=1464:.572 [guesttwo]=1296:.506 [bar]=1296:.506 [family]=1464:.572 [spa]=1296:.506 [study]=1392:.544 [wine]=1536:.6 [drum]=1392:.6)
for r in "$@"; do echo "== $r $(date +%T)"; q=${Z[$r]}; ROOM=$r SIZE=${q%:*} FINE=${q#*:} SPP=$spp TAG=-bk$r bash $H/bl.sh tools/blender/penthouse/bake.py | grep "rror\|needs\|triang\|done" | cut -c1-230; done; echo ALLDONE
