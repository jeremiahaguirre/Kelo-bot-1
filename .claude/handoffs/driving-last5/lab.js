// the way home from (100,-22) searched in node, on the room lldump.js brought: node lab.js [json opts]
const fs=require('fs'),{loadBundle}=require('/home/user/Kelo-bot-1/tests/bundle-sandbox');const {run,sandbox,ctx}=loadBundle();
const S=__dirname+'/../o/lldump/results.json';const raw=JSON.parse(fs.readFileSync(S))['q:lldump'].build.r;
const o=JSON.stringify(JSON.parse(process.argv[2]||'{}'));
console.log(run(`(()=>{const D=${raw},O=${o};const n=(D.x1-D.x0)*2+1,ix=(x,z)=>{const i=Math.round((x-D.x0)*2),j=Math.round((z-D.z0)*2);return i<0||j<0||i>=n||j>(D.z1-D.z0)*2?-1:j*n+i;};
const room=(x,z)=>{const i=ix(x,z);return i<0?0:+D.s[i];};drvRoads=()=>null;
const V={id:'rig',kind:'lowloader',name:'A low-loader'};vehicleMeshes.rig={userData:{llAxle:D.ax,llArtic:D.art}};
const notes=[];maintNote=(w,x)=>notes.push([w,x]);let f=O.from||D.from;if(O.from)vehicleMeshes.rig.userData.llAxle=null;let B=articBody(V,f);const box=O.box||[];const room1=room;const roomB=(x,z)=>box.some(b=>Math.hypot(x-b[0],z-b[1])<b[2]+2.35)?0:room1(x,z);
Object.assign(ARTIC_SHUNT,O.S||{});const goal={...(O.to||D.goal),...(O.goal||{shunt:true})};const t=Date.now();let c=0;const j=articWayJob(V,LL_ARTIC,f,goal,[goal],roomB,B,O.looks);let q;do{q=j.next();c++;}while(!q.done);const w=q.value;
const legs=[];for(const p of w.before||[]){const l=legs[legs.length-1];if(!l||l.b!==p.back)legs.push({b:p.back,n:1,to:[Math.round(p.x),Math.round(p.z)]});else{l.n++;l.to=[Math.round(p.x),Math.round(p.z)];}}
return JSON.stringify({from:f,goal,ms:Date.now()-t,yields:c,len:w.length,dense:w.dense&&w.dense.length,legs,hair:w.hair,end:w.dense&&w.dense[w.dense.length-1],notes});})()`));
