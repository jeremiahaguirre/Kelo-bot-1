# frame time grid, one at a time: nothing may run beside it
S=/tmp/claude-0/s/525500645107/scratchpad; cd /home/user/Kelo-bot-1; export SAVE=$S/farm.json; : > $S/grid.txt
for h in 12 22; do for l in fast high balanced; do echo "# $l $h h" >> $S/grid.txt; HOUR=$h timeout 900 node scripts/perf-same.cjs $S/live/_site $S/now6 $l barnyard,by_coop,by_hayshed,by_packshed,by_well,by_shed 100 2 2>&1 | grep -E 'against|errors' | sed "s/; solid.js mean.*draws/; draws/" | cut -c1-260 >> $S/grid.txt; done; done; echo done >> $S/grid.txt
