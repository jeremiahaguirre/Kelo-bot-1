# part.sh <build> <part> <suffix> <game s> <from-to|-> <watch-at> [options]: a part of solid-check seen by Follow
S=SCRATCH; cd /home/user/Kelo-bot-1; b=$1 j=$2 x=$3 g=$4 p=$5 w=$6; shift 6; O=$S/tb/$j-$b-$x; rm -rf $O
pp="--every $g"; [ "$p" != - ] && pp="--from ${p%-*} --to ${p#*-} --every ${EV:-0.5}"
node scripts/play-check.cjs --site $S/b/$b --out $O --part $j --game $g $pp --sight --hour 9 --day 200 --mode follow --seed 7 --size ${SZ:-480x300} --level high --watch "(()=>{ if(!window.__why){ $(cat $S/why.js) } return ${WF:-window.__why()} })()" --watch-at $w "$@" > $O.out 2>&1; tail -3 $O.out | cut -c1-200
