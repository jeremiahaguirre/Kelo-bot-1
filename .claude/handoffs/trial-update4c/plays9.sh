# plays9.sh <build> [live build]: join #17: camera-out6's views and the train, the pail and what he carries, the cereal ad on live's save, a take on Low with the hall; two browsers at a time
export S=SCRATCH; cd /home/user/Kelo-bot-1; export NODE_PATH=$(npm root -g) OUT=$S; O=$S/st9; H=.claude/handoffs; B=$S/b/$1; C=$H/camera-out6; L=$H/la-check/lib.js; mkdir -p $O $S/runs
for f in savela loadla; do cat $L $H/la-studio/$f.js > $O/$f.x.js; done
(cat $C/boxwatch.js; cat $C/balloon.js) > $O/balloon.x.js
P="--every 4 --hour 12 --day 200 --mode follow --seed 7 --size 640x400"
printf '%s\n' "node scripts/play-check.cjs --site $S/b/live --out $O/savela --do $O/savela.x.js --game 60 $P --level high --keep $O/live-la.json > $O/savela.out 2>&1; node scripts/play-check.cjs --site $B --out $O/loadla --do $O/loadla.x.js --save $O/live-la.json --game 420 $P --level high > $O/loadla.out 2>&1" \
 "PRE=\"const ROLE='cereal'; const ONLY=[null,'side','hall','crew','door'];\" bash $H/la-studio/run.sh $O take cereal 240 4 $B fast 12 7" \
 "PRE=\"const NAMES=['Milk pail','Cardboard box'];const SIDE=1;\" bash $H/la-days2/run.sh $O carry carry 200 6 $B high 12 7" \
 "EVERY=20 bash $C/ride.sh $B st9/combine part:fieldharvest 300 > $O/combine.sum 2>&1" \
 "EVERY=15 bash $C/ride.sh $B st9/balloon $C/balloon.js 400 > $O/balloon.sum 2>&1" \
 "EVERY=40 bash $C/ride.sh $B st9/plane part:planehaul-ws-a 1500 > $O/plane.sum 2>&1" \
 "EVERY=15 PRE='window.__back=1;' bash $C/la.sh b/$1 st9/train train 760 > $O/train.sum 2>&1" | xargs -P2 -d '\n' -I{} bash -c '{}'
grep -h "SUM\|page error" $O/{savela,loadla,cereal,carry}.out | cut -c1-240 | head -60; cat $O/*.sum | cut -c1-260; node $C/work.cjs $O/combine $O/balloon $O/plane; grep -c "PAGE ERROR" $O/*.txt $O/*.out
