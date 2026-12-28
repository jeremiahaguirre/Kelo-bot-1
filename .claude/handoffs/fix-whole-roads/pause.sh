#!/bin/bash
# pause.sh <part of a run's name> cmd...: that run (its browser too) stands still while cmd plays, so there are never more than four
k=$1; shift; p=$(pgrep -f "^node.*R/t/solid-high.*$k" | head -1); kids(){ echo $1; for c in $(pgrep -P $1); do kids $c; done; }; L=$(kids $p); kill -STOP $L; "$@"; kill -CONT $L; echo "paused and resumed $p, $(echo $L | wc -w) processes"
