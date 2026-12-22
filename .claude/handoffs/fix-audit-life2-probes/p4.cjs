module.exports=async({p,log})=>{await p.waitForFunction(()=>keloIsFree(),null,{timeout:60000});
 log(await p.evaluate(async()=>{const c=TOWN_LOCATIONS.cyber;state.knowHow={};const key=knowHowRule('A telescope').key;let at=null;
  // wikiSummary is asked for only once he counts as there: note where he is at that moment (no network here)
  wikiSummary=async()=>{const v=interiorVisitNow;at={inside:v?v.key:null,seated:!!(v&&v.readyAt),away:+Math.hypot(state.botPos.x-c.x,state.botPos.z-c.z).toFixed(1)};return null;};
  const from=+Math.hypot(state.botPos.x-c.x,state.botPos.z-c.z).toFixed(1);const r=await learnToUse('A telescope');return {from,r,knows:!!state.knowHow[key],at};}));};
