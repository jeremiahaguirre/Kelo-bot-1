#!/bin/bash
# try.sh tag "vehicle" [site] : only the sums and touches
cd /tmp/claude-0/s/270393804225/scratchpad/t; SITE_=${3:-w} N=${N:-400} ./trace.sh $1 "$2" | grep -vE "^(in|out) " | cut -c1-300
