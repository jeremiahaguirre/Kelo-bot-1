# looks.sh <spots> <level> <build>...: LA at 9, 13, 17, 22 h, two browsers at a time
S=SCRATCH; cd /home/user/Kelo-bot-1; export NODE_PATH=$(npm root -g); W=$1 L=$2; shift 2
for b in "$@"; do for h in 9 13 17 22; do echo "$b $h"; done; done | xargs -P2 -L1 bash -c 'node scripts/la-look.cjs SCRATCH/b/$0 '$L' SCRATCH/look/$0-$1 $1 '$W' > SCRATCH/look-$0-$1.out 2>&1'
tail -qn1 SCRATCH/look-*.out | cut -c1-200
