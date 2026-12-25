#!/bin/bash
# par.sh jobsfile : lines "out site la part EXTRA"
cd $(dirname $0); xargs -P 3 -L 1 bash -c 'EXTRA=$PWD/$4 MAX=${MAX:-1500} ./run.sh $0 $1 $2 $3' < $1
