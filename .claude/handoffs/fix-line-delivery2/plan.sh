# The planners of #6 (who pushes from where) and #7 (the pallet truck's way) for the order of standing-set.js: sh plan.sh push|roll
cd "$(dirname "$0")"; f=$([ "$1" = push ] && echo ../fix-factory-line6/line-push.cjs || echo ../fix-factory-line7/line-roll.cjs); t=../fix-factory-line6/tmp-plan-$1.cjs
sed "s|savePersistentBrainState = () => {};');|savePersistentBrainState = () => {};'); run(require('fs').readFileSync('$PWD/standing-set.js', 'utf8'));|" "$f" > $t; node $t 2>/dev/null; rm -f $t
