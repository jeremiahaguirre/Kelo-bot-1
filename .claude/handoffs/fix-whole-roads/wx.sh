#!/bin/bash
# wx.sh secs file... : waits until one of these runs has a new failed drive, an unreachable or its end, at most secs; prints the news
cd /tmp/claude-0/s/841371753983/scratchpad/o; T=$1; shift; n() { cat "$@" 2>/dev/null | grep -cE "PROG   drive|unreachable|^job: |JOB \["; }; a=$(n "$@"); e=$((SECONDS+T)); while [ $SECONDS -lt $e ] && [ "$(n "$@")" = "$a" ]; do sleep 4; done; sleep 3
for f in "$@"; do echo "== $f"; grep PROG $f | grep -vE "PROG   ~|survey|order|ON LINE.*false 0s" | grep -v ":false 0s" | tail -3 | cut -c1-800; grep "PROG   ~" $f | tail -1 | cut -c1-180; done
