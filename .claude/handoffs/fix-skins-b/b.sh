# b.sh id...: build in parallel, then attach check
cd /home/user/Kelo-bot-1; S=/tmp/claude-0/s/096143892404/scratchpad
for i in "$@"; do blender -b --python-exit-code 1 --python tools/blender/kelo/skins/$i.py > $S/b_$i.log 2>&1 & done; wait
for i in "$@"; do grep -E "^KELO (.*)|Error|line [0-9]+|KELO_BURIED" $S/b_$i.log | tail -6; node tests/skin-attach.js $i; done
