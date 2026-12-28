# dr.sh: the driving and quarry entries of tested sha 7fb634fa1 (b/n18) beside live. Started again it goes on where it was
S=/tmp/claude-0/s/934258737002/scratchpad; cd $S; export NODE_PATH=$(npm root -g); C="--site b/n18 --main b/live --la 1 --touch 1 --jobs 4"
node t3/all-jobs.cjs $C --group 1 --cap2 7500 --out dA --only '^quarry:|^haul:|^garage to the end:|^do:runAsphaltPlant|^do:paveRoad' > dA.log 2>&1
node t3/all-jobs.cjs $C --cap2 5000 --out dB --only '^(round|trip|drive|garage|fuel|farm|farmland):|^farm2:haul|^do:(digAt|paveWithOwnAsphalt|runBatchPlant|servicePlant|farmHaulSupplies)$' > dB.log 2>&1
