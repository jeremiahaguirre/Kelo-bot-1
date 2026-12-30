# looks18.sh <build> <prefix> <key>...: jobs with pictures and touches, two at a time
S=SCRATCH; cd $S; export NODE_PATH=$(npm root -g):/home/user/Kelo-bot-1/node_modules; cp /home/user/Kelo-bot-1/scripts/*.cjs /home/user/Kelo-bot-1/scripts/*.js t4/
B=$1 P=$2; shift 2; printf '%s\n' "$@" | B=$B P=$P xargs -P2 -I{} sh -c 'n=$(echo {} | tr -c "a-z\n" -); rm -rf $P-$n; node t4/all-jobs.cjs --site b/$B --la 1 --touch 1 --hands 1 --looks 1 --jobs 1 --group 1 --cap2 3000 --trace 1 --out $P-$n --only "^{}$" > $P-$n.log 2>&1'
