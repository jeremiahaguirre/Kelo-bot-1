# good.sh <name>: exit 0 only when every gate of round-<name>.txt is good
f=SCRATCH/round-$1.txt; bad() { echo "NOT GOOD: $1"; exit 1; }
grep -q "^tests exit 0" $f || bad tests; grep -q "^BUILT" $f || bad build; grep -q "^build:web exit 0" $f || bad web; grep -q "^smoke exit 0" $f && grep -q "page errors 0; local 4xx 0" $f || bad smoke
[ $(grep -cE "^(plain|la|half|whole|quarry) lost: nothing page errors 0" $f) = 5 ] || bad saves; grep -q "differs: [^n]" $f && bad differs; grep -q "not clear: 0 of 11" $f || bad park; grep -q "^new build.*vehicles lost 0 page errors 0" $f || bad "park save"; echo GOOD
