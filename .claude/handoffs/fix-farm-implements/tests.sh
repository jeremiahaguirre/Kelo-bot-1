#!/bin/bash
# tests.sh <file with test files> <out folder>: each file by itself, four at a time, 300 s at the most each; prints the failed ones and the sums
mkdir -p $2; rm -f $2/*.tap; export O=$2
xargs -P4 -I{} sh -c 'n=$(basename {}); s=$(date +%s); timeout 300 node --test --test-reporter=tap {} > $O/$n.tap 2>&1; c=$?; echo "$c $(( $(date +%s) - s )) {}"' < $1 > $O/sum.txt
echo "files $(wc -l < $O/sum.txt) failed $(grep -vc '^0 ' $O/sum.txt)"; grep -v '^0 ' $O/sum.txt; cat $O/*.tap | awk '/^# pass/{p+=$3}/^# fail/{f+=$3}/^# skipped/{s+=$3}END{print "pass",p,"fail",f,"skipped",s}'; sort -k2 -n -r $O/sum.txt | head -4
