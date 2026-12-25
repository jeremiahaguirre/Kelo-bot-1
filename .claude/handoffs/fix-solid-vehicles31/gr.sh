# gr.sh tag [AT] : build and play the grader
cd /home/user/Kelo-bot-1
if [ -n "$BL" ]; then PYTHONPATH=/tmp/claude-0/s/955042618968/scratchpad/py blender -b --python-use-system-env -P tools/blender/vehicles/grader.py -- 2>&1 | grep -E "Error|BUDGET|clash" | cut -c1-200; fi
npm run build:site > /tmp/claude-0/s/955042618968/scratchpad/o/bld.txt 2>&1 || tail -3 /tmp/claude-0/s/955042618968/scratchpad/o/bld.txt; rm -rf /tmp/claude-0/s/955042618968/scratchpad/g; cp -r _site /tmp/claude-0/s/955042618968/scratchpad/g; cd /tmp/claude-0/s/955042618968/scratchpad/t
ONLY='A motor grader with a 14 ft moldboard' EXTRA=/home/user/Kelo-bot-1/scripts/solid-cabs.cjs SITE=/tmp/claude-0/s/955042618968/scratchpad/g timeout 200 node solid-high.cjs one /tmp/claude-0/s/955042618968/scratchpad/o/tryd-$1.json > /tmp/claude-0/s/955042618968/scratchpad/o/$1.txt 2>&1; python3 li.py $1 2>&1 | cut -c1-1500; python3 fr.py $1 2>&1 | tail -5 | cut -c1-600
