#!/bin/bash
# THE FINAL CHECK in four equal parts, one machine each: bash final.sh <1|2|3|4> <scratchpad>   (from the repository; goes on where it stopped when started again)
# Before: the build to be tested in <scratchpad>/b/new, live (origin/main) in <scratchpad>/b/live, tools in <scratchpad>/t4 (see the handoff, "Set up").
# To try it: FIRST=10 (the first ten entries of the part), TRIPS=v1a, SAVES=X=1, WAYS=ab1 AREAS=town; PAGES=2: fewer pages (3 is the default: on 4 cores ten entries took 314 s with 4 pages, 292 with 3, 344 with 2, seconds and touches the same to the digit). Each step is a call of its own: STEP=jobs (longest), then trips, saves (machine 1 only), frames (nothing else may run). Without STEP: all of them in turn.
# EACH BUILD IS COUNTED BY ITSELF: WHO=live (only live), WHO=new (only the new build), WHO='live new' (both, the default). Live does not change: its counts are in ../live-count/ and need no second play.
# After every step the counts go, small, to COUNTS=<dir> (default <scratchpad>/counts): <who>-<part>.json with the checker's mark. Side by side, with live's own files beside the new ones:
#   node .claude/handoffs/trial-update4c/final/count.cjs table .claude/handoffs/live-count <counts> <table.md>   (refuses two checkers; says which entries one build does not have)
# (the combine's spout is measured as it lies in this checker, whole-roads2 c303b810d: live's counts have it too, no second count is needed)
# Every entry in a game of its own (--group 1), so that its count hangs on nothing played before it. A PAGE that broke is played once more.
# SHARED OUT over 2 or 3 machines (split.cjs <machines> writes the lists): LIST=share-<i>.txt GROWN=share-grown-<i>.txt WHO=new PAGES=2 bash final.sh <i> <scratchpad>; STEP=grown: only the grown game's.
LIST=${LIST:-part$1.txt}
P=$1; export S=$2 NODE_PATH=$(npm root -g); D=$(cd "$(dirname "$0")" && pwd); O=$S/final$P; mkdir -p $O; run() { [ -z "$STEP" ] || [ "$STEP" = $1 ]; }; WHO=${WHO:-live new}; COUNTS=${COUNTS:-$S/counts}
# One checker for both builds: this branch's (live's own scripts are never used). t4 is copied anew; results counted with another checker are not gone on with
mkdir -p $S/t4; cp scripts/*.cjs scripts/*.js .claude/handoffs/trial-update4c/*.py $S/t4/
C=$(cat scripts/solid-page.js scripts/solid-page-out.js scripts/solid-check.cjs | sha1sum | cut -c1-10); for w in $WHO; do [ -f $S/b/$w/index.html ] || { echo "no build in $S/b/$w"; exit 2; }; f=$O/checker-$w; if [ -f $f ] && [ "$(cat $f)" != $C ]; then echo "$w in $O was counted with checker $(cat $f), now it is $C: take a new scratchpad folder, or move $O away"; exit 2; fi; echo $C > $f; [ -f $S/b/$w.sha ] && cp $S/b/$w.sha $O/build-$w; done; echo "checker $C, $WHO"
save() { node $D/count.cjs save $1 $P $O $COUNTS; }
T="${TRIPS:-v1a,v1b,v2a,v2b,v3a,v3b,v3c,v4a,v4b,v4c,v4d,v5a,v5b,v6,v7,v8,v9,v10,drive1,drive2}"
if run jobs; then
  RE="^($(sed 's/[][().*+?^$|\\/{}]/\\&/g' $D/$LIST | head -n ${FIRST:-999} | paste -sd'|'))\$"
  for w in $WHO; do grep -q "jobs, listed in" $O/list-$w.txt 2>/dev/null || node $S/t4/all-jobs.cjs --site $S/b/$w --la 1 --list 1 --out $O/jobs-$w > $O/list-$w.txt 2>&1; grep -q "jobs, listed in" $O/list-$w.txt || { echo "the entries of $w could not be listed"; exit 2; }
    for again in 1 2; do node $S/t4/all-jobs.cjs --site $S/b/$w --la 1 --touch 1 --jobs ${PAGES:-3} --group 1 --cap2 6000 --out $O/jobs-$w --only "$RE" > $O/jobs-$w.log 2>&1
      [ $again = 1 ] && node -e 'const fs=require("fs"),f=process.argv[1],R=JSON.parse(fs.readFileSync(f));let n=0;for(const k in R)if(/^PAGE/.test(R[k].build.r)){delete R[k];n++}fs.writeFileSync(f,JSON.stringify(R,null,1));process.exit(n?0:1)' $O/jobs-$w/results.json || break; done
    save $w; done
  # (let through something as the last way out: only the new build can; has to be 0)
  [ -s $O/jobs-new/results.json ] && { python3 $D/let.py $O/jobs-new/results.json $D/$LIST | tee $O/let.txt; [ ${PIPESTATUS[0]} = 0 ] || echo 'NOT PASSED: he was let through something, or the count could not be read'; }
fi
# the grown game's entries (a player far on), in games of their own: results in jobs-grown-<who>, not mixed with the ordinary game's
if run grown && [ -n "$GROWN" ]; then RG="^($(sed 's/[][().*+?^$|\\/{}]/\\&/g' $D/$GROWN | grep -v '^# ' | paste -sd'|'))\$"
  # (a page that broke, or was cut off, counts as not played: dropped before, and once more after)
  drop() { [ -s $1 ] && node -e 'const fs=require("fs"),f=process.argv[1],R=JSON.parse(fs.readFileSync(f));let n=0;for(const k in R)if(!R[k].build||/^PAGE/.test(R[k].build.r)){delete R[k];n++}fs.writeFileSync(f,JSON.stringify(R,null,1));process.exit(n?0:1)' $1; }
  for w in $WHO; do F=$O/jobs-grown-$w/results.json; drop $F; for again in 1 2; do node $S/t4/all-jobs.cjs --site $S/b/$w --la 1 --grown 1 --touch 1 --jobs ${PAGES:-3} --group 1 --cap2 6000 --out $O/jobs-grown-$w --only "$RG" > $O/jobs-grown-$w.log 2>&1; [ $again = 1 ] && drop $F || break; done; tail -n 2 $O/jobs-grown-$w.log; done; fi
# the 80 trips' touches: 20 trips, live and new, without LA (machine 1) and with it (machine 2)
if run trips && [ $P -le 2 ]; then for w in $WHO; do for t in ${T//,/ }; do echo $t; done | SITE=$S/b/$w JOBS=1 MAX=3000 LA=$([ $P = 2 ] && echo 1) xargs -P ${PAGES:-3} -I{} sh -c '[ -s '$O/trips-$w'-{}.json ] || node scripts/solid-check.cjs {} '$O/trips-$w'-{}.json > '$O/trips-$w'-{}.log 2>&1'; save $w; done; fi
# live's saves in the new build
if run saves && [ $P = 1 ]; then for e in ${SAVES:-X=1 IN_LA=1 FARM=whole FARM=half QUARRY=1}; do echo "== $e"; env $e node scripts/live-old-save.cjs $S/b/live $S/b/new; done > $O/saves.txt 2>&1; node scripts/live-old-save-park.cjs $S/b/live $S/b/new $O/park >> $O/saves.txt 2>&1; tail -5 $O/saves.txt; fi
# frame times, live against new, both ways round, 6 copies: 1 High by day, 2 High at night, 3 Balanced, 4 Low
if run frames; then case $P in 1) L="high-12";; 2) L="high-22";; 3) L="balanced-12 balanced-22";; 4) L="fast-12 fast-22";; esac; export REST=3600 DOY=180
  for l in $L; do for w in ${WAYS:-ab2 ba2 ab1 ba1}; do o=$O/ft-$l-$w.txt; grep -q DONE $o 2>/dev/null && continue
    if [ ${w%?} = ab ]; then a=$S/b/live b=$S/b/new; else a=$S/b/new b=$S/b/live; fi
    HOUR=${l#*-} node scripts/perf-same.cjs $a $b ${l%-*} ${AREAS:-town,yard,workshop,north,farm,quarry,street,beach} 200 ${w#??} > $o 2>&1 && echo DONE >> $o; done; done; fi
