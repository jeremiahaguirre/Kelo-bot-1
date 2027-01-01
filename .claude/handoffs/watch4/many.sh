# many.sh build hour every game part...: two at a time
S=/tmp/claude-0/s/258945514140/scratchpad; export S B=$1 H=$2 E=$3 G=$4; shift 4
one(){ GAME=$G EVERY=$E $S/t/part.sh y-$1 $B $1 --touch --catch --hour $H > $S/o/y-$1 2>&1; }; export -f one
printf '%s\n' "$@" | xargs -P2 -I{} bash -c 'one {}'; for p in "$@"; do python3 $S/t/sum.py y-$p | cut -c1-300; done
