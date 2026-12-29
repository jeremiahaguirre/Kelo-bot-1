# go.sh <build> <out> <script> <pattern> [jobs]
cd /tmp/claude-0/s/970415417331/scratchpad; export NODE_PATH=$(npm root -g)
XJ=t4/$3.js node t4/all-jobs.cjs --site b/$1 --la 1 --jobs ${5:-1} --group 1 --cap 3000 --out $2 --only "$4" --trace 1 > $2.log 2>&1; echo "=== $2"; tail -1 $2.log; python3 t4/res.py $2/results.json | cut -c1-600
