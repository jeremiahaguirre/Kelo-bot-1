# two.sh views nameA hourA levelA nameB hourB levelB : two browsers at once
D=$(dirname "$0")
( GAME=60 $D/look.sh $2 $3 $4 "$1" --big | grep -i "error" & GAME=60 $D/look.sh $5 $6 $7 "$1" --big | grep -i "error" & wait )
