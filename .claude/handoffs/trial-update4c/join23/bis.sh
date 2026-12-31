# bis.sh <sha> <sha>: builds them and plays the orchard's spraying on each, side by side
export NODE_PATH=/opt/node22/lib/node_modules:/home/user/Kelo-bot-1/node_modules; cd /home/user/Kelo-bot-1
for c in "$@"; do rm -rf SCRATCH/bw_$c; git worktree add --detach SCRATCH/bw_$c $c > /dev/null 2>&1; ln -s $PWD/node_modules SCRATCH/bw_$c/node_modules; ( cd SCRATCH/bw_$c && KELO_SITE_DIR=SCRATCH/b/$c npm run build:site > /dev/null 2>&1 ) & done; wait
for c in "$@"; do rm -rf SCRATCH/bo_$c; node SCRATCH/t4/all-jobs.cjs --site SCRATCH/b/$c --la 1 --trace 1 --jobs 1 --group 1 --cap2 230 --out SCRATCH/bo_$c --only '^farm2:SprayOrchard.apple' > SCRATCH/bo_$c.log 2>&1 & done; wait
for c in "$@"; do node -e 'const R=JSON.parse(require("fs").readFileSync(process.argv[1]+"/results.json"));for(const k in R)console.log(process.argv[2],R[k].build.s,String(R[k].build.r).slice(0,90),R[k].build.at)' SCRATCH/bo_$c $c; git worktree remove --force SCRATCH/bw_$c; rm -rf SCRATCH/b/$c; done
