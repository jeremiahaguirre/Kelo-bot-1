export NODE_PATH=$(npm root -g); cd /tmp/claude-0/s/0/scratchpad/t
(LATE= MAX=2000 bash run.sh p4j7 j7 0 xp4 x4.cjs) & (LA=1; LATE= MAX=2000 bash run.sh p4j7la j7 1 xp4 x4.cjs) &
(LA=1; LATE= MAX=2000 bash run.sh p4drvla drv 1 xp4 x4.cjs) & wait; python3 res.py p4j7 p4j7la p4drvla | cut -c1-260
