#!/bin/bash
# Pictures on two servers at once (the most allowed): two.sh <outdir> <hours> <room names of rooms.py...>; run it with setsid nohup, it writes <outdir>/done at the end.
# Before it, after EVERY build or new model: stop the old servers, else they go on showing the old models:
#   pkill -9 -f "^node scripts/la-live.cjs"; pkill -9 -f headless_shell; TMPDIR=<dir> VW=1280 VH=720 up.sh _site 7301 & ... up.sh _site 7302 & wait      (about 65 s; DPR has no effect, the canvas follows VW and VH)
o=$1; h=$2; shift 2; N=($(echo $* | tr ',' ' ')); m=$(( (${#N[@]}+1)/2 )); mkdir -p $o; H=$(dirname $0)
for i in 0 1; do L=$(IFS=,; echo "${N[*]:$((i*m)):$m}"); (python3 $H/rooms.py $((7301+i)) $o/x 13 bridge; python3 $H/rooms.py $((7301+i)) $o $h $L) > $o/log$i 2>&1 & done; wait; echo done > $o/done
