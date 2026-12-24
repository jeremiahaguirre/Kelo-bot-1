# many.sh <file of lines: NAME SITE LA TRIPS PUT DAY SAVE>  4 side by side
xargs -P${P:-3} -L1 sh -c 'n=$0; [ "$4" != - ] && export PUT=$4 || unset PUT; [ "$5" != - ] && export DAY=$5 || unset DAY; [ "$6" != - ] && export SAVE=$6 || unset SAVE; export TRIPS=$3; [ -n "$7" ] && export V="$7" FULL="$8"; timeout ${TO:-420} ./run.sh $n $1 $2 ll ll.cjs' < $1
