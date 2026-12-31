#!/bin/bash
# start.sh A B level name: stop this name's old session, open a new one, return when it is ready
cd /tmp/claude-0/s/253283726129/scratchpad; [ -f pid-$4 ] && kill -- -$(cat pid-$4) 2>/dev/null; sleep 1; rm -rf repl-$4
setsid nohup ./open.sh $1 $2 $3 $4 >/dev/null 2>&1 & echo $! > pid-$4; until [ -d repl-$4 ] || ! kill -0 $(cat pid-$4) 2>/dev/null; do sleep 0.5; done; tail -2 repl-$4.log
