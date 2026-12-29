S=/tmp/claude-0/s/847149308007/scratchpad; cd $S; export NODE_PATH=$(npm root -g); rm -rf hay; mkdir hay
R(){ node t4/all-jobs-rt.cjs --site b/$1 --la 1 --touch 1 --jobs 1 --group 5 --cap 1800 --cap2 1 --seed $2 --out hay/$1-$2 --only '^farm2:(mow|ted|rake|bale round|bale square)$' > hay/$1-$2.log 2>&1; }
R n23 7 & R n24 11 & R n24 23 & R n24 42 & wait; touch hay/done
