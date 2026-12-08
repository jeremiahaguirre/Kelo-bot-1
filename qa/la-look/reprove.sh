#!/bin/bash
# Re-proof on the fixed head: LA views (draw calls, fx) and fountains (pump, drops) at Low/Medium/High, real 2x
cd "$(dirname "$0")"
for lv in fast balanced high; do
  mkdir -p re/$lv/la re/$lv/fount
  echo "=== $lv la $(date +%T)"
  ONLY=la PORT=8941 SCALE=2 GFX=$lv OUT=$PWD/re/$lv/la timeout 3600 node ../vehicles/dev.js larig.js > re/$lv/la.log 2>&1
  grep -E "^VIEW|page errors|STEP ERROR|PAGEERROR" re/$lv/la.log | sed "s/^/$lv la: /" | cut -c1-200
  sleep 3
  echo "=== $lv fount $(date +%T)"
  PORT=8942 SCALE=2 GFX=$lv OUT=$PWD/re/$lv/fount timeout 3600 node ../vehicles/dev.js fountainrig.js > re/$lv/fount.log 2>&1
  grep -E "^FON|^PUMP|page errors|STEP ERROR" re/$lv/fount.log | sed "s/^/$lv fount: /" | cut -c1-260
  sleep 3
done
echo "=== done $(date +%T)"
