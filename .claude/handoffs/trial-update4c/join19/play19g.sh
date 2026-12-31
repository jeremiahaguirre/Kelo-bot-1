# play19g.sh <build>: one stretch of the farm's fence (f:1) and of the pasture's (f:2), his hands by card
S=SCRATCH; cd /home/user/Kelo-bot-1; export NODE_PATH=$(npm root -g) XJ=.claude/handoffs/hands-mind/scenes/fence-post.xj.js; O=$S/p19g-$1; mkdir -p $O
printf 'f:1\nf:2\n' | xargs -P2 -I{} sh -c 'n=$(echo {} | tr : _); node scripts/all-jobs.cjs --site '$S/b/$1' --only "^{}" --group 1 --jobs 1 --cap 75 --cap2 75 --out '$O'/$n --known '$O'/$n.k.json --hands 1 --looks 1 --sides 1 --wide 480 --at 2,3,4,5,6,8 --card Fencing > '$O'/$n.log 2>&1'
ls $O/f_1 $O/f_2; tail -qn2 $O/*.log | cut -c1-200
