#!/bin/bash
# setup.sh <scratch folder>: makes <scratch>/t (the plays) and <scratch>/b, <scratch>/o. Then: copy the _site of the new build to <scratch>/b/<name>, of live to <scratch>/b/live
# q.sh <list> <how many at once, at most 4>; a line of the list: "<out> <site name> <LA 0|1> <part> <file.cjs> <seed> <late 0|1> <most real seconds>"
R=/home/user/Kelo-bot-1; H=$R/.claude/handoffs; N=$1; mkdir -p $N/t $N/b $N/o; cp -r $R/scripts/* $N/t/
cp $H/fix-solid-vehicles8/{pc-jobs,pc-list}.cjs $H/fix-solid-vehicles16/*.cjs $H/fix-solid-vehicles13/{hk,wt,hh}.cjs $H/trial-eightysixth/{solid-parts-late,board-parts}.cjs $H/trial-eightysixth/last-round/*.{cjs,js,sh,py} $N/t/
echo 'module.exports={};' > $N/t/none.cjs
cat > $N/t/run.sh <<X
#!/bin/bash
S=$N; export EXTRA=\$S/t/\${5:-extra.cjs}; [ "\$3" = 1 ] && export LA=1; export LATE=\${LATE-1} SEED=\${SEED:-7} LOG=1 TOP=\${TOP:-20} MAX=\${MAX:-1500} SITE=\$S/b/\$2 JOBS=1
node \$S/t/solid-high.cjs \$4 \$S/o/\$1.json > \$S/o/\$1.txt 2>&1
X
for f in q.sh sum.py lsum.py; do sed -i "s#/tmp/claude-0/s/[0-9]*/scratchpad#$N#g" $N/t/$f; done; chmod +x $N/t/*.sh
