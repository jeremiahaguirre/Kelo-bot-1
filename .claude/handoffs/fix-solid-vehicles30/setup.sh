#!/bin/bash
# setup.sh <scratchpad> : all the plays and tools into <scratchpad>/t, this build into <scratchpad>/start and /w
S=$1; R=/home/user/Kelo-bot-1; H=$R/.claude/handoffs; mkdir -p $S/t $S/o/tb $S/b; for d in 26 27 28 29 30; do cp -r $H/fix-solid-vehicles$d/* $S/t/; done
cp $R/scripts/*.cjs $R/scripts/solid-page*.js $S/t/; cp $H/fix-solid-vehicles8/pc-{jobs,list}.cjs $H/trial-eightysixth/last-round/solid-high.cjs $S/t/; cp $H/fix-solid-vehicles29/{pre,job2,film}.cjs $S/t/
find $S/t -type f \( -name '*.sh' -o -name '*js' -o -name '*.py' -o -name '*.pre' \) | xargs sed -i "s#/tmp/claude-0/s/[0-9]*/scratchpad#$S#g"; chmod +x $S/t/*.sh; ln -sfn $S/w $S/b/w
/usr/bin/python3 -c "import numpy" 2>/dev/null || apt-get install -y python3-numpy   # (Blender's glTF export needs it)
cd $R && npm run build:site > $S/o/bld.txt 2>&1; cp -r _site $S/start; cp -r _site $S/w
