# grid.sh <site> <out> <hours> <levels> <areas> [frames] [copies]
S=/tmp/claude-0/s/214614720166/scratchpad; cd /home/user/Kelo-bot-1; export REST=1500 SETTLE=${SETTLE:-400} SAVE=$S/farm.json; : > $2
for h in $3; do for l in $4; do echo "# $l $h h" >> $2; HOUR=$h timeout 900 node scripts/perf-same.cjs $S/live/_site $1 $l $5 ${6:-100} ${7:-2} 2>&1 | sed -E 's/, worst.*draws/; draws/' >> $2; done; done; echo done >> $2
