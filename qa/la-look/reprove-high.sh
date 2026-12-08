#!/bin/bash
cd "$(dirname "$0")"
echo "=== high2 la $(date +%T)"
ONLY=la PORT=8961 SCALE=2 GFX=high OUT=$PWD/re/high2/la timeout 3600 node ../vehicles/dev.js larig.js > re/high2/la.log 2>&1
grep -E "^LEVEL|^VIEW|page errors|STEP ERROR" re/high2/la.log | cut -c1-200
sleep 3
echo "=== high2 fount $(date +%T)"
PORT=8962 SCALE=2 GFX=high OUT=$PWD/re/high2/fount timeout 3600 node ../vehicles/dev.js fountainrig.js > re/high2/fount.log 2>&1
grep -E "^LEVEL|^FON|^PUMP|page errors|STEP ERROR" re/high2/fount.log | cut -c1-220
echo "=== done $(date +%T)"
