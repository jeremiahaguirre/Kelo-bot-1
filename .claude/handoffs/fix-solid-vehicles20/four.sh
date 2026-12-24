#!/bin/bash
# four.sh site tag : the five of item 1, side by side
S=/tmp/claude-0/s/792433598853/scratchpad; P=(); 
$S/t/one.sh rc-$2 $1 'A 180 hp row-crop tractor with 3-point hitch and PTO' > $S/o/x1 & $S/t/one.sh ex-$2 $1 'A KX308 excavator' > $S/o/x2 & $S/t/one.sh dz-$2 $1 'A bulldozer' > $S/o/x3 & $S/t/one.sh pv-$2 $1 'A tracked asphalt paver with a heated screed' > $S/o/x4 & /tmp/claude-0/s/792433598853/scratchpad/t/one.sh cp-$2 $1 'A 55 hp compact utility tractor with front loader and 3-point hitch' > /tmp/claude-0/s/792433598853/scratchpad/o/x5 & wait; cat /tmp/claude-0/s/792433598853/scratchpad/o/x[1-5]
