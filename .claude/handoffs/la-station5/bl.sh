#!/bin/bash
S=/tmp/claude-0/s/841346615150/scratchpad; cd /home/user/Kelo-bot-1; export PYTHONPATH=$S/npy OIDN=$S/oidn/pyoidn/oidn/lib PYTHONDONTWRITEBYTECODE=1; exec blender -b --python-use-system-env --python-exit-code 3 --python tools/blender/la-station/inside.py 2>&1
