#!/bin/bash
# look.sh out spp room:view,view room:view... : Blender pictures, two at a time, one sheet
o=$S/look-$1; spp=$2; shift 2; mkdir -p $o; F=(); i=0
for q in "$@"; do r=${q%%:*}; v=${q#*:}; (ROOM=$r LOOK=$o VIEWS=$v SPP=$spp TAG=-l$r bash $H/bl.sh tools/blender/penthouse/bake.py | grep "rror\|File\|needs\|triang" | cut -c1-240) & i=$((i+1)); [ $((i%2)) = 0 ] && wait; for n in ${v//,/ }; do F+=($o/${n/@/-}.jpg); done; done; wait
python3 -I $H/grid.py $o.jpg ${W:-760} ${F[@]}; echo $o.jpg
