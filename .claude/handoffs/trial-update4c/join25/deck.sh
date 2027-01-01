export NODE_PATH=/opt/node22/lib/node_modules; cd SCRATCH; rm -rf p-make p-later; B=${1:-r19}
bash xj.sh $B deck.cjs p-make 1 '^try:make' --grown 1
node -e "const r=Object.values(require('./p-make/results.json'))[0].build;const i=r.r.indexOf('STORE');if(i<0){console.log(r.r.slice(0,1500));process.exit(1)}require('fs').writeFileSync('deck-store.json',r.r.slice(i+5));console.log('store',r.r.length)" || exit 1
STORE=SCRATCH/deck-store.json bash xj.sh $B deck.cjs p-later 1 '^try:later' --shots 'low-loader|[Ll]etting|[Rr]amp|[Uu]nload|own tracks|paver@6000@12@20,14,16;;low-loader|[Ll]etting|[Rr]amp|[Uu]nload|own tracks|paver@6000@12@-20,14,-16'
node -e "const r=Object.values(require('./p-later/results.json'))[0].build;console.log(r.r.slice(0,9000));console.log(JSON.stringify({s:r.s,touch:r.touch,errs:r.errs}).slice(0,1500))"; ls p-later
