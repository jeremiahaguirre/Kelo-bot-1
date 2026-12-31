# latime.sh <A> <B>: LA against live: five places, Low and High, noon and night, both orders; nothing else may run
S=SCRATCH; cd /home/user/Kelo-bot-1; export NODE_PATH=$(npm root -g) DOY=180; export EYE='-228,2.4,74,-221,1.2,85'
for l in fast high; do for h in 12 22; do for d in ab ba; do for ar in street,beach,station,spot lot; do a=$1 b=$2; [ $d = ba ] && { a=$2; b=$1; }; s=$(date +%s)
HOUR=$h timeout 900 node scripts/perf-same.cjs $S/b/$a $S/b/$b $l $ar 200 2 2>&1 | sed "s/^/$d $h /" >> $S/latime.txt; echo "# $d $h $l $ar $(($(date +%s)-s)) s" >> $S/latime.txt; done; done; done; done
