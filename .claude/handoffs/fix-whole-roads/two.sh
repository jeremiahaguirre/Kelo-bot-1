# two.sh out regex : entries alone, on ours ($B) and live side by side, one browser each
cd /tmp/claude-0/s/707322566509/scratchpad; for s in ${B:-a6} live; do (node t/all-jobs.cjs --site b/$s --la 1 --touch 1 --jobs 1 --group 1 --cap2 3000 --out o/$1-$s --only "$2" > o/$1-$s.log 2>&1) & done; wait
