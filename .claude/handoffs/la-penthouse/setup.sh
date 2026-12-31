#!/bin/bash
# setup.sh : a new machine ready to bake, about 1 minute: S=<work folder> (numpy, OIDN, Poly Haven's models), then all pieces of all rooms into $S/raw. Afterwards git status must show no change in assets/.
#   Then: S=$S RAW=$S/raw SCANS=$S/scans/ph ROOM=<name> SIZE=2560 FINE=1.0 SPP=64 bash bl.sh tools/blender/penthouse/bake.py   (LOOK=<dir> VIEWS=<name>,<name>@n SPP=20: pictures only)
set -e; export S=${S:-/tmp/ph}; cd "$(dirname "$0")/../../.."; H=$PWD/.claude/handoffs/la-penthouse; mkdir -p $S/npy $S/oidn/w $S/dl $S/t $S/scans
[ -d $S/npy/numpy ] || (cd $S/dl; python3 -m pip download numpy==1.26.4 --python-version 3.12 --only-binary=:all: --no-deps -q; python3 -m pip download pyoidn --no-deps -q; python3 -m zipfile -e numpy*.whl $S/npy; python3 -m zipfile -e pyoidn*.whl $S/oidn/w)
[ -d $S/scans/ph/wooden_bowl_01 ] || (cd $S/scans; python3 -I $H/phget.py m 1k brass_vase_02 ceramic_vase_01 ceramic_vase_03 ceramic_vase_04 pachira_aquatica_01 potted_plant_04 wooden_bowl_01)
export RAW=${RAW:-$S/raw} SCANS=$S/scans/ph; mkdir -p $RAW; rm -f $RAW/*.blend $RAW/glows-*.json
bash $H/bl.sh tools/blender/penthouse/salon.py | grep pieces; for f in shell upper main roof way; do bash $H/bl.sh tools/blender/penthouse/$f.py | grep pieces & done; wait; git status --short assets
