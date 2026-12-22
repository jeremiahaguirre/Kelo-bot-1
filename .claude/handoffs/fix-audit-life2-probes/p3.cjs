// a shovel given by hand and digging known; he walks near the dinosaur bone, then only the game's own glints send him digging
module.exports=async({p,log})=>{await p.waitForFunction(()=>keloIsFree(),null,{timeout:90000});
 log(await p.evaluate(async()=>{const f=HIDDEN_FINDS[4];state.knowsDigging=true;state.belongings.push({name:'A sturdy shovel',category:'tool',from:'test'});
  const kr=knowHowRule('A sturdy shovel');if(kr)state.knowHow[kr.key]={at:1};agendaLifeTick=()=>false;startProject=async()=>false;const T=Date.now(),ev=[];let last='';const iv=setInterval(()=>{const k=state.moodTitle+' | '+state.speechBubble.slice(0,60);if(k!==last){last=k;ev.push([Math.round((Date.now()-T)/1000),k,+Math.hypot(state.botPos.x-f.x,state.botPos.z-f.z).toFixed(1)]);}},200);
  await walkThere({x:f.x+3,z:f.z},'the hillside');const hold=setInterval(()=>{if(keloIsFree()&&!hasQueuedFreeJob()&&Math.hypot(state.botPos.x-f.x,state.botPos.z-f.z)>6)walkThere({x:f.x+3,z:f.z},'the hillside');},15000);
  while(!state.foundItems.some(g=>g.id===f.id)&&Date.now()-T<780000)await new Promise(r=>setTimeout(r,1000));
  await new Promise(r=>setTimeout(r,3000));clearInterval(iv);clearInterval(hold);const s=state.digSites[0];
  return {sec:Math.round((Date.now()-T)/1000),found:state.foundItems.map(g=>g.name),belongs:state.belongings.some(b=>b.name===f.name),site:s&&{x:s.x,z:s.z,depth:s.depth,sessions:s.sessions},ev:ev.slice(-30)};}));};
