#!/bin/bash
# re.sh <tag> <build a> <build b> <regex> [more args]: the same entries once more, alone: one page of each build, traced
S=/tmp/claude-0/s/188484402033/scratchpad; export NODE_PATH=$(npm root -g); cd /home/user/Kelo-bot-1; t=$1 a=$2 b=$3 re=$4; shift 4
for w in $a $b; do node $S/t4/all-jobs.cjs --site $S/b/$w --la 1 --touch 1 --trace 1 --jobs 1 --group 1 --cap2 6000 --only "$re" --out $S/re/$t-$w "$@" > $S/re-$t-$w.log 2>&1 & done; wait
node -e 'const fs=require("fs"),[S,t,...w]=process.argv.slice(1);for(const x of w){const R=JSON.parse(fs.readFileSync(`${S}/re/${t}-${x}/results.json`));for(const k in R){const q=R[k].build;console.log(x,k,String(q.r).slice(0,300),q.s,"he",q.touch&&q.touch.he,"veh",q.touch&&q.touch.veh,"let",q.let||0,(q.errs||[]).join(" ").slice(0,300))}}' $S $t $a $b
