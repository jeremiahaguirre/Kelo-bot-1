# pj2.sh build max name.. : plays side by side, the short result of each
cd /tmp/claude-0/s/707322566509/scratchpad/t; b=$1; m=$2; shift 2
for k in "$@"; do (TAG=$k JMAX=$m MAX=$((m+400)) PREP=$PREP bash pj.sh kp-$k kp-$k.js $b ${LA1:-1} > ../o/kp-$k.out 2>&1) & done; wait
for k in "$@"; do echo "== $k"; grep PROG ../o/kp-$k.txt | grep -v "blocked{\|SAYS While" | sed 's/ scooter:.*lowloader/ ../'| cut -c1-${W:-300} | head -${H:-45}; tail -2 ../o/kp-$k.out | cut -c1-200; done
