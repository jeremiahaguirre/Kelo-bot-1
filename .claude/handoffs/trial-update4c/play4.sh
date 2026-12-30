# play4.sh <build>: la-days4 + smooth-play5 + hands-mind11 + the low-loader seen: two at a time
export S=SCRATCH; cd /home/user/Kelo-bot-1; export NODE_PATH=$(npm root -g):/home/user/Kelo-bot-1/node_modules OUT=$S; O=$S/p4; mkdir -p $O; B=$S/b/$1; L=.claude/handoffs/la-days4; J="node scripts/all-jobs.cjs --site $B --la 1 --touch 1 --hands 1 --looks 1 --jobs 1 --group 1 --cap2 3000 --trace 1 --known $O/known.json"
printf '%s\n' "bash .claude/handoffs/la-days2/run.sh $O dayown la2h 4000 10 $B fast 7 7 > $O/la2h.sum 2>&1"  "$J --out $O/oil --only '^garage:oil pickup$' > $O/oil.log 2>&1"  "XJ=.claude/handoffs/hands-mind/scenes/sheet12.xj.js $J --out $O/s12 --known $O/known12.json --only '^s12:(2 weld|6 can|7 birdhouse)$' > $O/s12.log 2>&1"  "node scripts/play-check.cjs --site $B --out $O/ll --do $S/lldrive.x.js --game 400 --every 6 --hour 9 --day 200 --mode follow --seed 7 --size 480x300 --level fast > $O/ll.out 2>&1"  "bash $L/run.sh $O lift lift 400 4 $B high 12 7 > $O/lift.sum 2>&1" \
 "bash $L/run.sh $O knots knots 420 30 $B fast 17.8 7 > $O/knots.sum 2>&1" | xargs -P2 -d '\n' -I{} bash -c '{}'
grep -h SUM $O/knots.sum; tail -2 $O/la2h.sum $O/lift.sum $O/ll.out; grep "^.* LL " $O/ll/log.txt; python3 -c "
import json
for f in ('oil','s12'):
  for k,v in json.load(open('$O/'+f+'/results.json')).items():
    b=v['build']; t=b.get('touch') or {}; print(k,'|',b['r'][:80],'|',b['s'],'he',t.get('he'),'let',b.get('let'),b.get('errs',''))"
