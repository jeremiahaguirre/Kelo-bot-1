# laj.sh <build> <name> <suffix> <game s> <from-to|-> <watch-at> "<js: W, wait, near, N>" ; env EV SZ WA LV HR
S=SCRATCH; cd /home/user/Kelo-bot-1; b=$1 j=$2 x=$3 g=$4 p=$5 w=$6
(cat $S/why.js .claude/handoffs/la-check/lib.js; echo "if (!await enter(false)) return 'never in LA'; const W = laWorld; let r; try { r = await (async () => { $7 })(); } catch (e) { r = 'ERROR ' + e.stack; } N('JOB', JSON.stringify(r === undefined ? 'ran' : r), state.moodTitle); setTimeout(() => { window.__over = true; }, 2000); return 'over';") > $S/job-$j.x.js
pp="--every $g"; [ "$p" != - ] && pp="--from ${p%-*} --to ${p#*-} --every ${EV:-0.5}"; O=$S/tb/$j-$b-$x; rm -rf $O
node scripts/play-check.cjs --site $S/b/$b --out $O --do $S/job-$j.x.js --game $g $pp --sight --hour ${HR:-9} --day 200 --mode follow --seed 7 --size ${SZ:-480x300} --level ${LV:-high} --watch "${WA:-window.__tr && window.__tr()}" --watch-at $w > $O.out 2>&1; tail -1 $O.out | cut -c1-200; grep -a "JOB\|PAGE ERR" $O/log.txt | cut -c1-200
