export NODE_PATH=/opt/node22/lib/node_modules; S=SCRATCH; N=${1:-r19}; O=$S/speed-$N; mkdir -p $O
for l in fast balanced high; do for w in 0 1; do env $([ $w = 1 ] && echo SWAP=1) node /home/user/Kelo-bot-1/.claude/handoffs/home-draw/home-times.cjs $S/b/live $S/b/$N $l all 6 > $O/home-$l-$w.txt 2>&1; done; done
cd $S/j; for l in fast balanced high; do for w in "live $N" "$N live"; do set -- $w; DRAWN=1 DOY=180 HOUR=12 REST=600 WARM=8 node scripts/perf-drawn.cjs $S/b/$1 $S/b/$2 $l street,beach,station,studio,backlot 30 1 > $O/la-$l-$1.txt 2>&1; done; done
tail -n 20 $O/*.txt | cut -c1-260
