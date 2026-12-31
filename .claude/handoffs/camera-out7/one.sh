# one.sh <build> <job> <out suffix> <game s> <from-to for pictures|-> <watch-at> [more play-check options]
S=SCRATCH; cd /home/user/Kelo-bot-1; b=$1 j=$2 x=$3 g=$4 p=$5 w=$6; shift 6
cat $S/why.js $S/job-$j.x.js > $S/w-$j.x.js; O=$S/tb/$j-$b-$x; rm -rf $O
pp="--every $g"; [ "$p" != - ] && pp="--from ${p%-*} --to ${p#*-} --every ${EV:-0.5}"
node scripts/play-check.cjs --site $S/b/$b --out $O --do $S/w-$j.x.js --game $g $pp --sight --hour 9 --day 200 --mode follow --seed 7 --size ${SZ:-480x300} --level high --watch "${WA:-window.__why && window.__why()}" --watch-at $w "$@" > $O.out 2>&1; tail -3 $O.out | cut -c1-300
