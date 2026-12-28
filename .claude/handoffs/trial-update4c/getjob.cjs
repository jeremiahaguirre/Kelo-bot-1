// prints the run string of a garage job
const s=require('fs').readFileSync('/home/user/Kelo-bot-1/scripts/all-jobs-list.cjs','utf8').split('\n')[81];const out={};
new Function('GARAGE_SERVICES','add',s)({oil:1},(k,r)=>{out[k]=r});process.stdout.write(out[process.argv[2]]);
