export NODE_PATH=$(npm root -g) KNOWN=SCRATCH/known-bp-la1.json; rm -rf SCRATCH/p-far SCRATCH/p-air2
SCRATCH/xj.sh bp far.x.js p-far 1 '^sk:' & SCRATCH/xj.sh bp air.x.js p-air2 1 '^air:' --grown 1 & wait
for k in p-far p-air2; do node -e 'const R=JSON.parse(require("fs").readFileSync(process.argv[1]));for(const k in R)console.log(k,R[k].build.s,"let",R[k].build.let,JSON.stringify(R[k].build.touch.ev),R[k].build.r)' SCRATCH/$k/results.json | cut -c1-3500; done
none=SCRATCH/none.x.js; echo 'module.exports={}' > $none; rm -rf SCRATCH/p-wl SCRATCH/p-wn
SCRATCH/xj.sh live none.x.js p-wl 1 '^do:waterPlants$' & SCRATCH/xj.sh bp none.x.js p-wn 1 '^do:waterPlants$' & wait
for k in p-wl p-wn; do node -e 'const R=JSON.parse(require("fs").readFileSync(process.argv[1]));for(const k in R){const b=R[k].build;console.log(process.argv[1].split("/").slice(-2)[0],k,b.s,b.r,JSON.stringify(b.touch))}' SCRATCH/$k/results.json | cut -c1-1800; done
