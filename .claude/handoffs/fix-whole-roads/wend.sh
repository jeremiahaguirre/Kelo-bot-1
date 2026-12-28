#!/bin/bash
# wend.sh secs file...: waits for a failed drive, an unreachable step or the end of one of these runs
cd /tmp/claude-0/s/838953736098/scratchpad/R/o; T=$1; shift; n() { cat "$@" 2>/dev/null | grep -cE ":unreachable|out-of-reach|:ERR|stripe:true|roll:true|:controls|GAVE UP|^job: "; }; a=$(n "$@"); e=$((SECONDS+T)); while [ $SECONDS -lt $e ] && [ "$(n "$@")" = "$a" ]; do sleep 5; done; sleep 10
for f in "$@"; do echo "== $f"; grep -E '^PROG [0-9]+ s [a-z]+:' $f | grep -v ':false' | tail -2 | cut -c1-200; grep -E 'PROG   (drive|hits)|^job:' $f | tail -3 | cut -c1-600; grep 'PROG   ~' $f | tail -1 | cut -c1-170; done
