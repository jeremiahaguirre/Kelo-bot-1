# alone.sh <pid of all-jobs> <pid of dr.sh>: when dr.sh's first round is over it stops dr.sh and plays join #8's suspects, each alone on both builds (Driving #73 has the bike, the wrecker's bay, fuel:pickup, paver's drive, dump truck's trip, KX308's round)
S=/tmp/claude-0/s/847149308007/scratchpad; cd $S; export NODE_PATH=$(npm root -g); C="--site b/n22 --main b/live --la 1 --touch 1 --jobs 4 --group 1 --cap 5000 --cap2 5000 --out dA"
until grep -q 'to run again alone' dB.log; do kill -0 $1 2>/dev/null || break; sleep 5; done
kill $2 $1 2>/dev/null; sleep 5; cp dB/results.json dB/first-round.json
node t4/all-jobs.cjs $C --only '^(fuel:tracked asphalt paver wi|garage:hydraulics dump truck|trip:canoe|trip:tow truck to mountain|trip:farm combine to anywhere|round:tractor and plough|round:tractor and cart|round:farm tractor with cart)$' > dA.log 2>&1
echo done > dA.done
