#!/bin/bash
# sum1.sh tag "vehicle" [every] : sums, the coarse trace, the worst touches
cd /tmp/claude-0/s/270393804225/scratchpad/t; N=600 ./trace.sh $1 "$2" > ../o/$1.sum; echo "== $1 $(grep past ../o/$1.sum | sed 's/\([0-9]\)\.[0-9]\{6,\}/\1/g; s/"//g')"
[ "${3:-0}" -gt 0 ] && grep -E "^(in|out) " ../o/$1.sum | awk -v k=$3 '{s=$1$2; if(s!=p||n%k==0)print; if(s!=p)n=0; p=s; n++}' | sed 's/"//g;s/console_/c_/g;s/paint_white/paint/g;s/paint_red/paint/g;s/forearm/fore/g' | cut -c1-${W:-150}
grep -E "FREE" ../o/$1.sum | cut -c1-160; grep "^   " ../o/$1.sum | head -${M:-6}
