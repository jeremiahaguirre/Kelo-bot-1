# ft.sh: frame times, live (A) against ours (B), both ways round, 6 copies in all (2 and 1 a way: at most four browsers open), nothing else running. Goes on where it stopped
S=/tmp/claude-0/s/934258737002/scratchpad; cd /home/user/Kelo-bot-1; export NODE_PATH=$(npm root -g) REST=3600 DOY=180; mkdir -p $S/ft17
for w in ab2 ba2 ab1 ba1; do for lv in high balanced fast; do for h in 12 22; do o=$S/ft17/$lv-$h-$w.txt; grep -q DONE $o 2>/dev/null && continue
 if [ ${w%?} = ab ]; then a=$S/b/live b=$S/b/n17; else a=$S/b/n17 b=$S/b/live; fi
 HOUR=$h node scripts/perf-same.cjs $a $b $lv town,yard,workshop,north,farm,quarry,street,beach 200 ${w#??} > $o 2>&1 && echo DONE $(date +%T) >> $o; done; done; done
