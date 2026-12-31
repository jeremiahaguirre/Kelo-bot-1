S=SCRATCH; cd /home/user/Kelo-bot-1; H=.claude/handoffs; cat $H/camera-out3/cost.js $H/la-check/lib.js $S/walkcost.js > $S/wc.x.js
O=$S/tb/wc-$1-$2-$3; rm -rf $O; node scripts/play-check.cjs --site $S/b/$1 --out $O --do $S/wc.x.js --game 60 --every 60 --level $2 --hour 11 --day 200 --mode follow --seed 7 > $O.txt 2>&1; echo "$1 $2 $3 $(grep -h COST $O/log.txt | tail -1 | cut -c1-260)"
