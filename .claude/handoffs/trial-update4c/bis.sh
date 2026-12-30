# bis.sh <sha> <sha>: build each in a worktree of its own, then farmland:lane on both, side by side
S=SCRATCH; cd /home/user/Kelo-bot-1; export NODE_PATH=$(npm root -g)
for c in "$@"; do ( [ -d $S/w-$c ] || git worktree add -f --detach $S/w-$c $c >/dev/null 2>&1; cd $S/w-$c; ln -sfn /home/user/Kelo-bot-1/node_modules node_modules; [ -f $S/b/$c/index.html ] || { npm run build:site > $S/b-$c.log 2>&1 && rm -rf $S/b/$c && cp -r _site $S/b/$c; } ) & done; wait
cd $S; for c in "$@"; do rm -rf dbi-$c; timeout 540 node t4/all-jobs.cjs --site b/$c --jobs 1 --group 1 --cap ${CAP:-700} --cap2 ${CAP:-700} --trace 1 --out dbi-$c --only '^farmland:lane$' > dbi-$c.log 2>&1 & done; wait
for c in "$@"; do python3 -c "
import json;b=json.load(open('dbi-$c/results.json'))['farmland:lane']['build'];t=b['trace'];print('$c',b['r'][:90],b['s'],b['at'],'|',[x[:60] if isinstance(x,str) else x for x in t['tl'][-3:]])"; done
