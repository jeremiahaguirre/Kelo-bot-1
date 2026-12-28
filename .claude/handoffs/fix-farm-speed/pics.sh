# pics.sh <siteA> <siteB> <level> <hour> <outdir> [extra env]
S=/tmp/claude-0/s/214614720166/scratchpad; cd /home/user/Kelo-bot-1; mkdir -p $5
export SAVE=${SAVE:-$S/farm.json} HOUR=$4 REST=1500 SETTLE=300
export SEE='(async()=>{if(window.__rail)__rail(0);await __frames(60,1000/60);__nodraw=false;await __frames(3,1000/60);const c=renderer.domElement;renderWorld();const d=c.toDataURL("image/png");__nodraw=true;return d})()'
timeout 900 node scripts/perf-same.cjs $1 $2 $3 ${AREAS:-by_well,by_shed,by_hayshed,by_coop} 10 1 > $5/$3_$4.txt 2>&1
