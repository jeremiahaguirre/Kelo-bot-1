# then.sh <running script text> <base> <name>: waits for that script to end, then round.sh <base> <name>
while pgrep -f "^bash $1" > /dev/null; do sleep 2; done; bash SCRATCH/round.sh $2 $3 > SCRATCH/round-$3.txt 2>&1
