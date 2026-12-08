#!/bin/bash
# After the shot set: the six browser scenarios, the brain test and an old save, on the trial merge
Q=/tmp/claude-0/-home-user-Kelo-bot-1/f44bdf08-6f35-5fd7-855a-dda89e4c39b3/scratchpad/qa
T=/tmp/claude-0/-home-user-Kelo-bot-1/f44bdf08-6f35-5fd7-855a-dda89e4c39b3/scratchpad/wt-la-trial
L=$Q/la/gate; mkdir -p $L
until grep -q "=== done" $Q/la/finalset.log 2>/dev/null; do sleep 30; done
cd $Q
for s in reload ui chat vehicle haul basement; do
  echo "=== $s $(date +%T)"
  KELO_ROOT=$T PORT=8771 timeout 2400 node harness.js $s > $L/$s.log 2>&1; echo "exit $?" >> $L/$s.log
  grep -E "page errors|exit" $L/$s.log | tail -2
done
echo "=== brain $(date +%T)"
KELO_ROOT=$T PORT=8772 timeout 2400 node brain.js > $L/brain.log 2>&1; echo "exit $?" >> $L/brain.log
tail -3 $L/brain.log | cut -c1-300
echo "=== oldsave $(date +%T)"
cd $Q/vehicles && KELO_ROOT=$T PORT=8773 STORAGE=$Q/vehicles/oldsave.json OUT=$L/old timeout 1500 node dev.js loadold.js > $L/oldsave.log 2>&1; echo "exit $?" >> $L/oldsave.log
grep -vE "^console.error: Failed" $L/oldsave.log | tail -4 | cut -c1-300
echo "=== gates done $(date +%T)"
