const { loadBundle } = require('/home/user/Kelo-bot-1/tests/bundle-sandbox');
const { run } = loadBundle();
console.log(run(`(()=>{const Q=quarryState();Object.assign(Q,{stage:5,face:4,benches:3,shifts:12});const o=[];for(let z=-196;z<=-140;z+=4){const r=[];for(const x of[-182,-178,-174,-170,-166,-162,-158,-154])r.push(getAnalyticalGroundHeight(x,z).toFixed(2));o.push(z+' '+r.join('  '));}return o.join('\\n')})()`));
