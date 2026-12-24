#!/bin/bash
# parts.sh tag... : seconds in each part of getting in and out, and the times and sums
cd /tmp/claude-0/s/270393804225/scratchpad/o; for t in $*; do echo "$t $(head -1 $t.sum | grep -o 'sec [0-9.]* [0-9.]*' | awk '{printf "in %.2f out %.2f", $2,$3}') $(grep -E '^(in|out) ' $t.sum | awk '{split($7,u,"u"); k=$1$2; if($2 ~ /^c/) k=k (u[2]<0.6?"a":"b"); if(!(k in n)) o[++m]=k; n[k]++} END{for(i=1;i<=m;i++) printf "%s %.1f, ", o[i], n[o[i]]/6}')"; done
