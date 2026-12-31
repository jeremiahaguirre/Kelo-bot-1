# frames.sh <new> <level> <hour> <areas> <frames> <old> [<old>...]: the new build against each old one, then the other way round; nothing may run beside it
S=SCRATCH; cd /home/user/Kelo-bot-1; export NODE_PATH=$(npm root -g); N=$1 LV=$2 H=$3 AR=$4 F=$5; shift 5; mkdir -p $S/fr
for o in "$@"; do for d in ab ba; do a=$o b=$N; [ $d = ba ] && { a=$N; b=$o; }; s=$(date +%s)
DOY=180 HOUR=$H node scripts/perf-same.cjs $S/b/$a $S/b/$b $LV $AR $F ${COP:-2} > $S/fr/$LV-$H-${AR//,/_}-$o-$d.txt 2>&1; echo "== $LV $H h: A=$a B=$b exit $? $(($(date +%s)-s)) s"; tail -${TAIL:-8} $S/fr/$LV-$H-${AR//,/_}-$o-$d.txt | cut -c1-420; done; done
