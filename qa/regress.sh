#!/bin/bash
# Run the six regression scenarios one after another; print each exit code and page errors
cd "$(dirname "$0")"
for s in reload ui chat vehicle haul basement; do
  KELO_ROOT="$1" PORT=${PORT:-8765} timeout 1500 node harness.js $s > "$2/reg-$s.log" 2>&1
  echo "SCEN $s exit $? errors: $(grep -a -iE 'pageerror|page errors' "$2/reg-$s.log" | grep -v 'none' | head -3 | tr '\n' ' ')"
done
echo REGRESS_DONE
