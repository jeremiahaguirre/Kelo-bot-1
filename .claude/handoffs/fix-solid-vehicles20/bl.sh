#!/bin/bash
cd /home/user/Kelo-bot-1; PYTHONPATH=/tmp/claude-0/s/792433598853/scratchpad/np/pkg blender -b --python-use-system-env --python tools/blender/vehicles/$1.py 2>&1 | grep -v "^$\|INFO" | tail -${2:-6} | cut -c1-300; ls -la assets/models/vehicles/$1.glb
