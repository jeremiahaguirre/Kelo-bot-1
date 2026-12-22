// materials and tools given by hand
module.exports=async({p,log})=>{await p.waitForFunction(()=>keloIsFree(),null,{timeout:90000});
 const iv=setInterval(async()=>{try{log('..',await p.evaluate(()=>[state.moodTitle,indoorTrip.active,Math.round(state.botPos.x),Math.round(state.botPos.z)]));}catch(e){}},25000);
 log(await p.evaluate(async()=>{projectStepMs=()=>0;const plan=BUILD_PLANS.find(q=>!q.inTree&&!q.mega&&!q.beach);state.projects=[{id:'p1',key:plan.key,status:'gathering'}];plan.materials.forEach(m=>state.belongings.push({name:m.ask,category:'material'}));plan.tools.forEach(t=>state.toolInventory.push(BUILD_TOOLS[t].ask));
  const mats=()=>missingFor(plan).materials.length;const q=state.projects[0];
  let n=0;let iv=setInterval(()=>{if(/^Building/.test(state.moodTitle)&&n<2&&state.isWalking){n++;walkGiveUp('test');}},700);const r=await buildProject('p1');clearInterval(iv);
  const a={plan:plan.key,r,giveUps:n,status:q.status,missing:mats(),mood:state.moodTitle};
  const r2=await buildProject('p1');return {blocked:a,real:{r:r2,status:q.status,fromBuild:q.x==null?null:+Math.hypot(state.botPos.x-q.x,state.botPos.z-q.z).toFixed(1),drawn:!!projectMeshes.p1}};}));clearInterval(iv);};