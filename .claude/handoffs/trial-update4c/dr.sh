# dr.sh: the driving and quarry entries of tested sha 0a9988a60 (b/n19) beside live. Started again it goes on where it was
S=/tmp/claude-0/s/934258737002/scratchpad; cd $S; export NODE_PATH=$(npm root -g); C="--site b/n19 --main b/live --la 1 --touch 1 --jobs 4"
node t4/all-jobs.cjs $C --cap2 5000 --out dB --only '^(round|trip|drive|garage|fuel|farm|farmland):|^farm2:haul|^do:(digAt|paveWithOwnAsphalt|runBatchPlant|servicePlant|farmHaulSupplies)$' > dB.log 2>&1
