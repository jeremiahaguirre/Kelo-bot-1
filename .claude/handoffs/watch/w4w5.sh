#!/bin/bash
# w4w5.sh save|jump: day 1 again to 6:47 and the game's own save there (BUG-786), or to the jump at 1738.8 s, pictures and heights each frame (BUG-785). Same options as home.sh, so it plays the same
S=SCRATCH; C="--site $S/b/${2:-r14} --save $S/saves/grown.json --level fast --day 250 --seed 23 --hour 6 --mode follow --size 480x300 --diary --touch"
if [ $1 = save ]; then node $S/t4/play-check.cjs --out $S/runs/w5-save $C --game 1440 --every 20 --big --raw --keep $S/saves/bug786-before-turn.json > $S/runs/w5-save.out 2>&1
else node $S/t4/play-check.cjs --out $S/runs/w4-${2:-r14} $C --from 1700 --to 1760 --game 1760 --every 2 --big --watch-at 1730-1745 --watch-every 1 --watch "(v => v && [v.name.slice(0,12), v.x.toFixed(2), v.z.toFixed(2), vehicleMeshes[v.id].position.y.toFixed(2), getAnalyticalGroundHeight(v.x, v.z).toFixed(2), vehicleMeshes[v.id].rotation.x.toFixed(2)].join(' '))(state.vehicles.find(q => q.id === state.riding))" > $S/runs/w4.out 2>&1; fi
