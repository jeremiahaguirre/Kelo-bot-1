#!/bin/bash
# THE FINAL CHECK in four equal parts, one machine each: bash final.sh <1|2|3|4> <scratchpad>   (from the repository; goes on where it stopped when started again)
# Before: the build to be tested in <scratchpad>/b/new, live (origin/main) in <scratchpad>/b/live, tools in <scratchpad>/t4 (see the handoff, "Set up").
# To try it: FIRST=10 (the first ten entries of the part), TRIPS=v1a, SAVES=X=1, WAYS=ab1 AREAS=town; PAGES=2: fewer pages. Each step is a call of its own: STEP=jobs (longest), then trips, saves (machine 1 only), frames (nothing else may run). Without STEP: all of them in turn.
P=$1; export S=$2 NODE_PATH=$(npm root -g); D=$(cd "$(dirname "$0")" && pwd); O=$S/final$P; mkdir -p $O; run() { [ -z "$STEP" ] || [ "$STEP" = $1 ]; }
# One checker for both builds: this branch's (live's own scripts are never used). t4 is copied anew; results counted with another checker are not gone on with
mkdir -p $S/t4; cp scripts/*.cjs scripts/*.js .claude/handoffs/trial-update4c/*.py $S/t4/
C=$(cat scripts/solid-page.js scripts/solid-page-out.js scripts/solid-check.cjs | sha1sum | cut -c1-10); if [ -f $O/checker ] && [ "$(cat $O/checker)" != $C ]; then echo "$O was counted with checker $(cat $O/checker), now it is $C: take a new scratchpad folder, or move $O away"; exit 2; fi; echo $C > $O/checker; echo "checker $C, both builds"
T="${TRIPS:-v1a,v1b,v2a,v2b,v3a,v3b,v3c,v4a,v4b,v4c,v4d,v5a,v5b,v6,v7,v8,v9,v10,drive1,drive2}"
if run jobs; then
  RE="^($(sed 's/[][().*+?^$|\\/{}]/\\&/g' $D/part$P.txt | head -n ${FIRST:-999} | paste -sd'|'))\$"
  node $S/t4/all-jobs.cjs --site $S/b/new --main $S/b/live --la 1 --touch 1 --jobs ${PAGES:-4} --group ${GROUP:-5} --cap 3000 --cap2 6000 --out $O/jobs --only "$RE" > $O/jobs.log 2>&1
  python3 $S/t4/sm.py $O/jobs/results.json > $O/jobs.txt; head -1 $O/jobs.txt
  python3 $D/let.py $O/jobs/results.json $D/part$P.txt | tee $O/let.txt; [ ${PIPESTATUS[0]} = 0 ] || echo 'NOT PASSED: he was let through something, or the count could not be read'
fi
# the 80 trips' touches: 20 trips, live and new, without LA (machine 1) and with it (machine 2)
if run trips && [ $P -le 2 ]; then for b in live new; do [ -s $O/trips-$b.json ] || SITE=$S/b/$b JOBS=4 $([ $P = 2 ] && echo env LA=1) node scripts/solid-check.cjs $T $O/trips-$b.json > $O/trips-$b.log 2>&1; tail -3 $O/trips-$b.log; done; fi
# live's saves in the new build
if run saves && [ $P = 1 ]; then for e in ${SAVES:-X=1 IN_LA=1 FARM=whole FARM=half QUARRY=1}; do echo "== $e"; env $e node scripts/live-old-save.cjs $S/b/live $S/b/new; done > $O/saves.txt 2>&1; node scripts/live-old-save-park.cjs $S/b/live $S/b/new $O/park >> $O/saves.txt 2>&1; tail -5 $O/saves.txt; fi
# frame times, live against new, both ways round, 6 copies: 1 High by day, 2 High at night, 3 Balanced, 4 Low
if run frames; then case $P in 1) L="high-12";; 2) L="high-22";; 3) L="balanced-12 balanced-22";; 4) L="fast-12 fast-22";; esac; export REST=3600 DOY=180
  for l in $L; do for w in ${WAYS:-ab2 ba2 ab1 ba1}; do o=$O/ft-$l-$w.txt; grep -q DONE $o 2>/dev/null && continue
    if [ ${w%?} = ab ]; then a=$S/b/live b=$S/b/new; else a=$S/b/new b=$S/b/live; fi
    HOUR=${l#*-} node scripts/perf-same.cjs $a $b ${l%-*} ${AREAS:-town,yard,workshop,north,farm,quarry,street,beach} 200 ${w#??} > $o 2>&1 && echo DONE >> $o; done; done; fi
