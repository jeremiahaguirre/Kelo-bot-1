# hp.sh <out> <level> <only> <name=site> ... : one build after the other, alone
S=SCRATCH; cd $S; export NODE_PATH=$(npm root -g); o=$1 l=$2 r=$3; shift 3; mkdir -p o/$o
for x in "$@"; do timeout 900 node t/scripts/hitches.cjs --sites $x --scene ${SC:-town} --only "$r" --level $l --min ${MIN:-21} --share 1 ${X:-} --out o/$o > o/$o/${x%%=*}.txt 2>&1; echo "$x $? $(grep -h '^==' o/$o/${x%%=*}.txt | cut -c1-250)"; done
