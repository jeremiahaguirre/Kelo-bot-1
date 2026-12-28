#!/bin/bash
# ppgo.sh site: the pipe and the walls at home, farm, LA; two at once
cd $(dirname $0); s=$1
(C='{"dug":6}' node pp.cjs ../$s ../o/$s-h snaps/snap-home-11-07-base.json > ../o/$s-h.txt 2>&1; C='{"dug":6}' node pp.cjs ../$s ../o/$s-f snaps/snap-farm-8-06-base.json > ../o/$s-f.txt 2>&1) &
LA=1 C='{"dug":6}' node pp.cjs ../$s ../o/$s-l snaps/snap-la-9-11-prime.json > ../o/$s-l.txt 2>&1; wait
