#!/bin/bash
# bl.sh script args : blender headless; everything in $S/log-<script>.txt, short output
S=/tmp/claude-0/s/969193121103/scratchpad; f=$1; shift; L=$S/log-$(basename $f .py)${TAG}.txt
PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=$S/npy OIDN=$S/oidn/w/pyoidn/oidn/lib blender -b --python-exit-code 1 --python $f -- "$@" > $L 2>&1; r=$?
grep -a "^\[bake\|rror\|^  File\|^great\|MB$\|^T \|^M " $L; exit $r
