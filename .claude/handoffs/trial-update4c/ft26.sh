# ft26.sh: frame times, the join (n24) against the join without fix/find-a-way (n25a), both ways round, 2 copies each
S=/tmp/claude-0/s/847149308007/scratchpad; cd /home/user/Kelo-bot-1; export NODE_PATH=$(npm root -g) REST=3600 DOY=180 HOUR=12; mkdir -p $S/ft26
for w in ab ba; do for lv in high fast; do o=$S/ft26/$lv-$w.txt; if [ $w = ab ]; then a=$S/b/n25a b=$S/b/n26; else a=$S/b/n26 b=$S/b/n25a; fi
 node scripts/perf-same.cjs $a $b $lv street,beach 200 2 > $o 2>&1; echo DONE $(date +%T) >> $o; done; done
echo done > $S/ft26/all.done
