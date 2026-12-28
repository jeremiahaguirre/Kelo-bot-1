# ga.sh out jobs regex [more options]
S=/tmp/claude-0/s/866506765340/scratchpad; cd /home/user/Kelo-bot-1; export NODE_PATH=$(npm root -g); o=$1 j=$2 re=$3; shift 3
node $S/t/all-jobs-tr.cjs --site $S/b/${SITE:-n10} --la 1 --touch 1 --group 1 --jobs $j --out $S/$o --only "$re" "$@" > $S/$o.log 2>&1; echo EXIT $?; python3 $S/t/show.py $S/$o
