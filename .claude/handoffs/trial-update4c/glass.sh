# glass.sh <build>...: his job in the glass studio seen by Follow, how long his head and hands are hidden; two at a time
S=SCRATCH; cd /home/user/Kelo-bot-1; export NODE_PATH=$(npm root -g); printf '%s\n' "$@" | xargs -P${P:-2} -I{} sh -c "node scripts/play-check.cjs --site $S/b/{} --out $S/gl-{} --do $S/glass.x.js --game 760 --every 20 --sight --hour 9 --day 200 --mode follow --seed ${SEED:-7} --size 480x300 --level high > $S/gl-{}.out 2>&1"
for b in "$@"; do echo "== $b"; grep -h "GLASS\|PAGE ERROR" $S/gl-$b/log.txt; tail -2 $S/gl-$b.out | cut -c1-900; done
