S=/tmp/claude-0/s/569413962350/scratchpad; cd /home/user/Kelo-bot-1; mkdir -p $S/ws/w
LIMBS=1 TOPL=${TOPL:-3} SET="$(cat $S/ws/wall.js)" timeout 175 node scripts/cab-skins.cjs $S/site1 $S/ws/w $1 ${SK:-classic} > $S/ws/w/log-$1.txt 2>&1
grep -hE "^[a-z0-9]+ [a-z_]+ limbs|^[a-z0-9]+ ERR|no cab" $S/ws/w/log-$1.txt | cut -c1-${CUT:-250}
