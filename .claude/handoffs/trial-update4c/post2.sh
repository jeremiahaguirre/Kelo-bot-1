# after the hay plays: tests of the two joins, builds, smoke, then the weld and the LA button
S=/tmp/claude-0/s/847149308007/scratchpad; cd /home/user/Kelo-bot-1; export NODE_PATH=$(npm root -g)


node scripts/affected-tests.mjs --base a9b7e182b > $S/p2b.log 2>&1
npm run build:site > $S/p2c.log 2>&1; npm run build:web >> $S/p2c.log 2>&1; npm run smoke >> $S/p2c.log 2>&1; rm -rf $S/b/n26; cp -r _site $S/b/n26
cd $S; rm -rf dW; XJ=$S/t4/weldlack.js node t4/all-jobs-xj.cjs --site b/n26 --la 1 --touch 1 --jobs 1 --group 1 --cap 4000 --cap2 1 --out dW --only '^x:' > dW.log 2>&1; touch $S/post2.done
