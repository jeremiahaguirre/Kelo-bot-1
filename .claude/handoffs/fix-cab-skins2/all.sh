# all.sh <site> <out>: 18 cabs, 30 skins, two browsers of two pages
S=/tmp/claude-0/s/569413962350/scratchpad; cd /home/user/Kelo-bot-1; mkdir -p $2
printf '%s\n' dozer,forklift grader,compact combine,helicopter dumptruck,mixer tractor,pickup roller,paver tandemroller,excavator lowloader,wrecker graintruck,tractor4wd | LIMBS=1 xargs -P2 -I{} sh -c "timeout 1500 node $S/own/cs.cjs $1 $2 {} > $2/{}.txt 2>&1"
