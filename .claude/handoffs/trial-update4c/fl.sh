# fl.sh <out dir> <A> <B> [levels]: LA street and beach at noon, A against B, both ways round, 2 copies each
S=/tmp/claude-0/s/355356560436/scratchpad; cd /home/user/Kelo-bot-1; export NODE_PATH=$(npm root -g) REST=3600 DOY=180 HOUR=12; mkdir -p $S/$1
for lv in ${4:-fast high}; do for w in ab ba; do o=$S/$1/$lv-$w.txt; grep -q DONE $o 2>/dev/null && continue; if [ $w = ab ]; then a=$S/b/$2 b=$S/b/$3; else a=$S/b/$3 b=$S/b/$2; fi
 s=$(date +%s); node scripts/perf-same.cjs $a $b $lv ${AR:-street,beach} 200 2 > $o 2>&1; echo DONE $(( $(date +%s)-s )) s >> $o; done; done
for f in $S/$1/*.txt; do echo "== $(basename $f)"; tail -6 $f | cut -c1-330; done
