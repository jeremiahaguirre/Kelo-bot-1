# chain4.sh <build>: west and every round, drive and fuel entry, each alone, two browsers; goes on where it was stopped
cd SCRATCH; export NODE_PATH=$(npm root -g); cp /home/user/Kelo-bot-1/scripts/*.cjs /home/user/Kelo-bot-1/scripts/*.js t4/
XJ=t4/join13.js node t4/all-jobs.cjs --site b/$1 --la 1 --touch 1 --jobs 2 --group 1 --cap2 3000 --trace 1 --known known-$1.json --out pl-$1 --only '^(west:|round:|drive:|fuel:)' > pl-$1.log 2>&1
