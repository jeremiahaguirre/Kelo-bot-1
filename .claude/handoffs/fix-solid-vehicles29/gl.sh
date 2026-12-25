# gl.sh model... : the models again, side by side
cd /home/user/Kelo-bot-1; for f in $*; do (blender -b --python tools/blender/vehicles/$f.py 2>&1 | grep -E "^BUDGET|Error" | cut -c1-90) & done; wait
