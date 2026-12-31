# table.sh <build> <build> <job>...: seconds his head and hands are hidden in one job each, both builds, two at a time (High, seed 7)
S=SCRATCH; A=$1 B=$2; shift 2; cd /home/user/Kelo-bot-1; export NODE_PATH=$(npm root -g); mkdir -p $S/tb
for j in "$@"; do for b in $A $B; do echo "$j $b"; done; done | xargs -P2 -L1 sh -c 'node scripts/play-check.cjs --site SCRATCH/b/$1 --out SCRATCH/tb/$0-$1 --do SCRATCH/job-$0.x.js --game 900 --every 15 --sight --catch --hour 9 --day 200 --mode follow --seed 7 --size 480x300 --level high > SCRATCH/tb/$0-$1.out 2>&1'
python3 SCRATCH/table.py $A $B "$@"
