#!/bin/bash
# still.sh out level hour(s) views.. : stills of the hall by name
S=/tmp/claude-0/s/841346615150/scratchpad; cd /home/user/Kelo-bot-1; O=$1; L=$2; H=$3; shift 3
python3 - "$@" <<'P' > $S/views-$O.json
import json,sys
x0,cz=294.528,131.264
V={'side':(20,3,-10.5,18.6,2.9,-15.2,50),'rail':(25,3.2,14,28,1.6,8,46),'neup':(22,11.9,-19,30.4,11.5,-25.3,40),'nelow':(20,3.2,-19,30.4,4.5,-25.3,40),'nefar':(12,6,-4,30.4,9,-25.3,34),'rim':(24.5,12,-14.5,25.2,8.9,-17.6,45),'teeth':(16.5,3,-11.5,17.5,.9,-16.3,45),'bench':(8,3.2,13.5,15,1.2,7.5,45),'plamp':(36.8,11.9,4,34.4,13.6,-8,60),'sill':(25,11.7,-9.5,29.8,9.2,-7,55),'hall':(9,3.4,16.4,18.5,4.6,-23,58),'escalator':(15.2,3.1,14.6,27,5.4,-6,54),'doors':(23.6,11.9,-4.6,33.5,10.6,-12.5,60),'platform':(36.6,12.1,8.5,34.6,11.2,-22,58),'corner':(18.5,3.3,-4.5,8,5.6,-24,58),'front':(25,3.4,-14,3,5.4,15,60),'foot':(26.5,11.9,-7.4,24.6,8.9,-13.6,54),'steel':(37.4,11.4,2.2,33.4,12.6,-6,50),'desk':(20,3,-10,24.5,3,-25,50)}
print(json.dumps([[n,V[n][0]+x0,V[n][1],V[n][2]+cz,V[n][3]+x0,V[n][4],V[n][5]+cz,V[n][6]] for n in sys.argv[1:]]))
P
VIEWS="$(cat $S/views-$O.json)" TRAIN=1 VW=${VW:-1120} VH=${VH:-630} DPR=${DPR:-1} timeout ${T:-500} node scripts/la-still.cjs ${SITE:-_site} $L $S/$O $H all 2>&1 | tail -2 | cut -c1-3000
