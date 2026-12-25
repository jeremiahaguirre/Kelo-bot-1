#!/bin/bash
# usage: ptest.sh <list file> : every test file, four at a time, off one queue
S=${S:-/tmp}; R=$S/tr; rm -rf $R; mkdir -p $R; export R
cd "$(git rev-parse --show-toplevel)"
grep -oE 'tests/[A-Za-z0-9._-]+\.test\.js' $1 | sort -u > $R.all
xargs -a $R.all -P4 -I{} bash -c 'n=$(basename {}); s=$(date +%s); if node --test --test-reporter=tap {} > $R/$n.log 2>&1; then r=ok; else r=FAIL; fi; echo "$r $(( $(date +%s)-s )) $n" >> $R.sum'
