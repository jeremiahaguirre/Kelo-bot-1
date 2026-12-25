const x=require('./extra.cjs'); let s=x.towjob.play.toString();
const i=s.indexOf("await step('towed in',");
s=s.slice(0,i)+`
 const gh=[]; { const w=wnDriveAlong; wnDriveAlong=async function(q,p){ const r=await w.apply(this,arguments); gh.push('along '+p[p.length-1].x.toFixed(0)+','+p[p.length-1].z.toFixed(0)+'='+r+'@'+state.botPos.x.toFixed(1)+','+state.botPos.z.toFixed(1)+' '+((window.__clock.now)/1000|0)); return r; }; const d=hallDriveUp; hallDriveUp=async function(){ const a=window.__clock.now, r=await d.apply(this,arguments); gh.push('up='+JSON.stringify(r&&r.at)+' '+((window.__clock.now-a)/1000|0)+'s@'+v.x.toFixed(1)+','+v.z.toFixed(1)+','+(v.rotY||0).toFixed(2)+(r?'':' said '+String(state.speechBubble).slice(0,80))); return r; }; const g=walkGiveUp; walkGiveUp=function(why){ gh.push('GIVEUP '+why+'@'+state.botPos.x.toFixed(1)+','+state.botPos.z.toFixed(1)+' to '+state.targetPos.x.toFixed(1)+','+state.targetPos.z.toFixed(1)+' riding '+!!state.riding+' '+state.moodTitle.slice(0,40)); return g.apply(this,arguments); }; }
 Object.assign(v,{service:Object.assign(v.service||{},{battery:100})}); try{ maintService(v).battery=100; }catch(e){}
 const said=()=>' BROKEN '+JSON.stringify(v.broken)+' wear '+maintService(v).battery+' '+at()+' ROT '+(v.rotY||0).toFixed(2)+' GH '+gh.splice(0).slice(-26).join(' | ');
 const rest=()=>' EASTREST '+[tow,v].map(q=>{const m=vehicleMeshes[q.id];return Math.max(...vsPlace(vsBoxes(q.id,m).out,m.position.x,0,m.position.z,m.rotation.y).map(b=>b.x+Math.abs(b.ux)*b.hl+Math.abs(b.uz)*b.hw)).toFixed(2);}).join('/');
 const ti=maintTowIn; let TI=''; maintTowIn=async function(){ const a=window.__clock.now, r=await ti.apply(this,arguments); TI=' TOWED '+r+' '+((window.__clock.now-a)/1000|0)+'s '+at()+' rot '+(v.rotY||0).toFixed(2)+rest(); return r; };
 forkliftChance=()=>0; forkliftWanted=()=>false; await step('by himself', () => own(async()=>{ const d=garageServiceDue(); let r='due '+(d&&d.job.vehicle.name+' '+d.job.service)+' started '; for(let k=0;k<5&&!workshopJobRunning&&v.broken;k++){ r+=workshopOnMyOwn()+','; await wait(3000); if(v.broken&&(state.isPracticing||state.isBusy||workshopJobRunning)) break; } for(let i=0;i<14000&&(v.broken||workshopJobRunning||state.isPracticing);i++) await wait(100); return JSON.stringify(r)+TI+said(); }),1500000);
 await free(); for(let k=0;k<3&&(v.broken||!gh.length&&k<1&&v.broken);k++){ await step('again '+k,()=>own(async()=>{ const r=await runMachineJob('garage',{vehicle:v,service:'battery'}); return JSON.stringify(r)+said()+' '+String(state.speechBubble).slice(0,100); }),900000); await free(); }
 await step('the wrecker home', () => own(async () => (await returnVehicleHome(tow)) + ' ' + at()), 400000); await free();
 await step('the pickup home', () => own(async () => (await returnVehicleHome(v)) + ' ' + at()), 400000);
}`;
s=s.replace('=> {','=> { window.__cut=3000;');
module.exports={self:{...x.towjob,play:{toString:()=>s}}};
