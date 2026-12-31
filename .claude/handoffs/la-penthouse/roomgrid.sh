#!/bin/bash
# r.sh out hours viewsA viewsB : room pictures (rooms.py names) on both servers, one grid
H=/home/user/Kelo-bot-1/.claude/handoffs/la-penthouse; o=$S/$1; mkdir -p $o
(timeout 280 python3 $H/rooms.py 7301 $o $2 $3 2>&1|tail -1|cut -c1-200)& (timeout 280 python3 $H/rooms.py 7302 $o $2 $4 2>&1|tail -1|cut -c1-200)& wait
F=(); for v in $(echo $3,$4|tr ',' ' '); do for h in $(echo $2|tr ',' ' '); do F+=($(ls $o/$v-$h*.jpg|head -1)); done; done; python3 -I $H/grid.py $o.jpg ${W:-700} ${F[@]}; echo ${F[@]##*/}
