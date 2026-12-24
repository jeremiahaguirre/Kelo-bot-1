#!/bin/bash
# sh.sh name [n]: short view of a rig's trace
cd /tmp/claude-0/s/762956306477/scratchpad; python3 t/res.py $1 | grep -vE "prepare|list|Glove" | cut -c1-300; python3 t/trc.py $1 "${3:-.}" 5 9999 200 | grep -vE " foot |wide-same" | awk '{k=$2; if(k==q){c++; if(c>2) next} else c=0; q=k; print}' | tail -${2:-40}
