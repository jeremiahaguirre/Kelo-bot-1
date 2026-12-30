#!/bin/bash
# S=<dir> look.sh <name> <hour> <level> '[[x,y,z,tx,ty,tz,fov],...]': the lot from these places, all models in, nothing faded; about 40 s
S=${S:?a folder for the pictures}; cd "$(dirname "$0")/../../.."
PRE="const READY = W => { fcamFadeable = () => false; return laStreetRooms(W); }; const AT = ${AT:-null}; const VIEWS = $4;" SIZE=${SIZE:-1000x560} .claude/handoffs/la-studio/run.sh $S/pics look $1 ${GAME:-400} ${EVERY:-1} _site $3 $2 7 ${@:5}
ls $S/pics/$1 | head -30
