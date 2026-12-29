# pf.sh regex group-out site main : list entries on two builds, two pages
S=/tmp/claude-0/s/783835717088/scratchpad; cd $S; export NODE_PATH=$(npm root -g); rm -rf $S/$2; node t/all-jobs.cjs --site b/$3 --main b/$4 --la 1 --touch 1 --jobs 2 --group 1 --cap2 5000 --out $2 --only "$1" > $2.log 2>&1
