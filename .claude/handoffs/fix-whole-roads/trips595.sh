#!/bin/bash
cd /tmp/claude-0/s/838953736098/scratchpad/R/t; for s in 7 11; do for b in live:../../8/b/live new:../w9; do rm -rf ../o/t5-${b%%:*}-$s; node all-jobs-lp.cjs --site ${b#*:} --out ../o/t5-${b%%:*}-$s --jobs 1 --group 1 --only '^trip:(bike|scooter|pickup|dump truck)$' --seed $s > ../o/t5-${b%%:*}-$s.txt 2>&1; done; done
