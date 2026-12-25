cd /tmp/claude-0/s/928866087322/scratchpad
q() { while read -r o s l p; do MAX=1500 TOP=8 ./run.sh t-$o-$p $s $l $p; done; }
for l in 0 1; do for p in drive1 drive2 v1a v1b v2a v2b v3a v3b v3c v4a v4b v4c v4d v5a v5b v6 v7 v8 v9 v10 v11 v12 v13 v14 v15 v16 v17 v18; do for s in fin live; do t=$s; [ $s = fin ] && d=/tmp/claude-0/s/928866087322/scratchpad/fin || d=l; echo "$s$l $d $l $p"; done; done; done > jobs.txt
xargs -P 3 -L 1 bash -c 'MAX=1500 TOP=8 ./run.sh t-$0-$3 $1 $2 $3' < jobs.txt
echo done > table.done
