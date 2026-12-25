cd /tmp/claude-0/s/664362937282/scratchpad/t; export NODE_PATH=$(npm root -g) LATE= MAX=600; T=$1; ( bash run.sh $T-0 $2 0 ly ly.cjs & (export LA=1; bash run.sh $T-1 $2 1 ly ly.cjs) & wait )
python3 res.py $T-0 $T-1 | cut -c1-${W:-330}
