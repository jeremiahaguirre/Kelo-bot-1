# The long tables: bash tab.sh <1|2> <live _site> <trial _site> <our _site> <out dir>   (1: live, trial, ours; 2: the other way round. About an hour each, nothing beside it, a background command ends after two hours)
[ $1 = 1 ] && A=live=$2,trial=$3,ours=$4 || A=ours=$4,trial=$3,live=$2; O=$5/tab$1; mkdir -p $O
for s in town la farm haul; do node scripts/hitches.cjs --sites $A --scene $s --min 21 --out $O > $O/$s.txt 2>&1; done; grep -h '^==' $O/*.txt | cut -c1-330
