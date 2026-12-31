#!/bin/bash
# prog.sh <run> ... : how far each run is, new sheets, what the log found
S=SCRATCH; date +%T; for k in "$@"; do python3 $S/x/sheets.py $S/runs/$k $S/runs/s-$k $END | cut -d/ -f8-; grep -E '^[0-9.]+s ' $S/runs/$k/log.txt | tail -n 1 | cut -c1-110; grep -hE 'PAGE ERROR|STOOD|JUMP|LET THR|HELD' $S/runs/$k/log.txt | cut -c1-190 | tail -n ${N:-15}; done
