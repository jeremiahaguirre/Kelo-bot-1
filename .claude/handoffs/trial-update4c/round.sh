# round.sh <base> <name>: all gates in one go
S=SCRATCH
bash $S/gate2.sh $1 $2; [ -f $S/b/$2/index.html ] || { echo NO BUILD; exit 1; }; bash $S/saves2.sh $2 > $S/saves-$2.txt 2>&1; bash $S/sum.sh $2
