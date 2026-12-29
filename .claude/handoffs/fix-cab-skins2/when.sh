S=/tmp/claude-0/s/569413962350/scratchpad; cd /home/user/Kelo-bot-1; SITE=${SITE:-$S/site1}
one(){ VARS=$S/own/two.v TAG=-w SOFT=4 TRACE=1 timeout 200 node $S/own/cs.cjs $SITE $S/own $1 $2 > /dev/null 2>&1; }
