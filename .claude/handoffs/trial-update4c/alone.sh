# alone.sh: when the first round of dr.sh is over it stops dr.sh and plays the entries the coordinator named, each alone on both builds: the two possible losses first
S=/tmp/claude-0/s/847149308007/scratchpad; cd $S; export NODE_PATH=$(npm root -g); C="--site b/n22 --main b/live --la 1 --touch 1 --jobs 4 --group 1 --cap 5000 --cap2 5000 --out dA"
until grep -q 'to run again alone' dB.log; do kill -0 $1 2>/dev/null || break; sleep 5; done
kill $2 $1 2>/dev/null; sleep 5; cp dB/results.json dB/first-round.json
node t4/all-jobs.cjs $C --only '^(drive:mountain bike|round:heavy wrecker tow truck)$' > dA1.log 2>&1
node t4/all-jobs.cjs $C --only '^(fuel:tracked asphalt paver wi|garage:hydraulics dump truck|fuel:pickup truck|trip:canoe|trip:tow truck to mountain)$' > dA2.log 2>&1
echo done > dA.done
