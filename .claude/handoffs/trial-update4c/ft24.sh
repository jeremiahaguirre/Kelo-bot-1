# ft24.sh: frame times, the join (n24) against the join without fix/find-a-way (n24a), both ways round, 2 copies each
S=/tmp/claude-0/s/847149308007/scratchpad; cd /home/user/Kelo-bot-1; export NODE_PATH=$(npm root -g) REST=3600 DOY=180 HOUR=12; mkdir -p $S/ft24
for w in ab ba; do for lv in high fast; do o=$S/ft24/$lv-$w.txt; if [ $w = ab ]; then a=$S/b/n24a b=$S/b/n24; else a=$S/b/n24 b=$S/b/n24a; fi
 node scripts/perf-same.cjs $a $b $lv town,play_weld,street 200 2 > $o 2>&1; echo DONE $(date +%T) >> $o; done; done
echo done > $S/ft24/all.done
