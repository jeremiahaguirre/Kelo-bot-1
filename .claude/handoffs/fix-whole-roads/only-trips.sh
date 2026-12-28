#!/bin/bash
# only-trips.sh STOP|CONT: the trips' own processes and their browsers stand still or go on; nothing else is touched
t() { for c in $(pgrep -P $1); do echo $c; t $c; done; }
for r in $(pgrep -f 'T/t/q\.sh'); do kill -$1 $r $(t $r) 2>/dev/null; done
