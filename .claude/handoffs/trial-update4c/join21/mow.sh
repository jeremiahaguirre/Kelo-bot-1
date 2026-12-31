S=SCRATCH; cd $S/j; m() { node scripts/hitches.cjs --sites $1=$S/b/$2 --scene farm --only 'field mow' --level fast --hour 9 --min 9 --out $S/mow-$3 > $S/mow-$3-$1.txt 2>&1; }
m live live ab; m ours r14 ab; m ours r14 ba; m live live ba
timeout 1500 node .claude/handoffs/smooth-play8/routes.cjs $S/b/r14 'farm:field harvest' > $S/harvest.txt 2>&1
