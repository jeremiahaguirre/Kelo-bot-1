#!/bin/bash
# ask.sh <session> <json>
R=/tmp/claude-0/s/253283726129/scratchpad/repl-$1; n=j$(date +%s%N); until [ -d $R ]; do sleep 0.5; done
printf '%s' "$2" > $R/$n.tmp; mv $R/$n.tmp $R/$n.json; until [ -s $R/$n.out ]; do sleep 0.3; done; sleep 0.2; cat $R/$n.out
