#!/bin/bash
# sh.sh outname hours viewsA viewsB : two servers at once, one grid
S=${S:-/tmp/ph}; H=/home/user/Kelo-bot-1/.claude/handoffs/la-penthouse; o=$S/$1; mkdir -p $o
(timeout 110 python3 $H/great-views.py 7301 $o $2 $3 2>&1 | tail -1) & (timeout 110 python3 $H/great-views.py 7302 $o $2 $4 2>&1|tail -1) & wait
F=(); for v in $(echo $3,$4 | tr ',' ' '); do for h in $(echo $2 | tr ',' ' '); do F+=($(ls $o/$v-$h*.jpg | head -1)); done; done
python3 -I $H/grid.py $o.jpg ${W:-960} ${F[@]}
