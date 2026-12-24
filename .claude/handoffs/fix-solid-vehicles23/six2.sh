#!/bin/bash
# six2.sh site outdir : the six changed vehicles, two seeds, four browsers
S=/tmp/claude-0/s/463513974989/scratchpad; cd $S
node -e 'const N=require("./t/solid-cabs.cjs").NAMES,f=r=>N.find(n=>r.test(n));const G=[[/grader/,/grain/],[/tandem/,/single-drum/],[/low-loader/,/paver/]];for(const s of [7,8])G.forEach((g,i)=>console.log([s,i,g.map(f).join("|")].join(";")))' |
 xargs -P 4 -d '\n' -I{} bash -c 'IFS=";" read s i g <<< "{}"; ONLY="$g" SEED=$s timeout 300 t/run.sh '$1'-f$i-s$s '$1' 0 one solid-cabs.cjs; cp o/'$1'-f$i-s$s.json '$2'/f$i-s$s.json'
