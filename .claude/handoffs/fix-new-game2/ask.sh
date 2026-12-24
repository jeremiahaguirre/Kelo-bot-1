#!/bin/bash
# ask.sh <folder> <js>
rm -f $1/answer.txt; mkdir -p $1; echo "$2" > $1/ask.js; for i in $(seq 200); do [ -f $1/answer.txt ] && break; sleep 0.2; done; cut -c1-${3:-2500} $1/answer.txt; echo
