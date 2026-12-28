#!/bin/bash
# slot4.sh n cmd...: runs cmd while holding slot n of the trips
n=$1; shift; exec 9>/tmp/claude-0/s/838953736098/scratchpad/8/slot/$n; flock 9; "$@"
