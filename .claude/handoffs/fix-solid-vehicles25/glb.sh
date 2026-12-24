#!/bin/bash
cd /home/user/Kelo-bot-1; for f in $*; do (blender -b --python tools/blender/vehicles/$f.py 2>&1 | grep -E "Traceback|Error:" | cut -c1-120) & done; wait
