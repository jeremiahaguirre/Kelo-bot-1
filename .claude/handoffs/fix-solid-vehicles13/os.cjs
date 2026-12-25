const x=require('./extra.cjs'); const src=x.dirt.play.toString(); const i=src.indexOf("  const spot = arg.at");
const mk=src.slice(0,i)+`
  window.__cut=2e7; await REG('A pickup truck'); await REG('A tandem-axle grain truck with a 20 ft box and roll tarp');
  await step('SAVE',async()=>{ const p=state.vehicles.find(v=>/pickup/.test(v.name)); Object.assign(p,{x:100,z:-79,rotY:0}); state.unlockedFeatures={...(state.unlockedFeatures||{}),laExpansion:{at:Date.now(),via:'test'}}; state.walletBalance=1234;
    state.toolInventory.push('A sturdy shovel','A jackhammer');
    state.digSites=[{id:'o1',x:84,z:-28,depth:2.2,dirt:5,finds:[],startedAt:1,sessions:2,pile:pileSideFor(84,-28)},{id:'o2',x:14,z:-38,depth:3,dirt:6.5,finds:[],startedAt:1,sessions:3,pile:pileSideFor(14,-38)}]; state.plantings.push({id:'pl1',x:102,z:-82,name:'a rose'});
    savePersistentBrainStateNow(); await wait(500); const o={}; for(let k=0;k<localStorage.length;k++){const n=localStorage.key(k); o[n]=localStorage.getItem(n);} return 'JSONSAVE'+btoa(unescape(encodeURIComponent(JSON.stringify(o)))); },9000);
}`;
const chk=`async ({ step, arg, wait, free, own })=>{ readyToOperate = () => true; startLandFill = () => {}; tipDugAggregateAtPlant = async () => false; getStuckInSnow = async () => {}; checkSnowStuck = () => {}; noticeNewPlaces = async () => {};
  await wait(6000); await free(); const S=()=>JSON.stringify({la:laExpansionOn(),wallet:state.walletBalance,tip:typeof dirtTipAt!=='undefined'?dirtTipAt:0,digs:state.digSites.map(d=>[d.x,d.z,d.dirt]),veh:state.vehicles.map(v=>v.name.slice(0,16)+' '+v.x.toFixed(0)+','+v.z.toFixed(0)),pl:state.plantings.map(p=>[p.x,p.z]),inv:state.toolInventory.length,tipped:state.dirtTipped});
  await step('loaded',async()=>S()); state.vehicles.forEach(v=>{v.fuel=100;}); state.knowHow=state.knowHow||{}; for (const v of state.vehicles) { const r=knowHowRule(v.name); if (r) state.knowHow[r.key]={at:1}; }
  await step('haul',async()=>{ state.isPracticing=true; const r=await haulDirt(state.digSites.find(d=>d.x===84)); return r+' '+S(); },900000); await free();
  await step('picks',async()=>JSON.stringify(Array.from({length:8},()=>{const q=chooseDigSpot(); return [q.x,q.z];})));
}`;
module.exports={mk:{...x.dirt,play:{toString:()=>mk},arg:{},game:300},ck:{...x.dirt,play:{toString:()=>chk},arg:{},game:1200}};
