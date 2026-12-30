for(let i=0;i<200&&!keloIsFree();i++)await wait(200); Object.assign(state,{hydration:100,fullness:100,health:100,sleptAt:Date.now(),knowsRain:true});
const note=(k,o)=>window.__notes.push('RAIN '+k+' '+JSON.stringify(o)); lastRainReaction=Date.now()+1e9; isRaining=()=>true;
state.toolInventory=state.toolInventory.filter(n=>!/umbrella/i.test(n)); state.toolInventory.unshift('A red umbrella','A torn umbrella'); invalidateStoreCache(); storedItems(); note('owned',[ownedItemNames().filter(n=>/umbrella/i.test(n)),rainUmbrella()]);
const S=TOWN_LOCATIONS.storehouse; put(S.x-2,S.z+8); await wait(1500); note('near',rainUmbrella());
let was='',seen=[]; setInterval(()=>{const h=jobToolInHand()||'-',c=h+' | '+state.moodTitle;if(c!==was){was=c;seen.push([+(window.__clock.now/1000).toFixed(1),c]);note('hand',seen[seen.length-1]);}},200);
await reactToRain(); note('over',jobToolInHand()); for(let i=0;i<300&&(jobToolInHand()||!keloIsFree());i++){if(keloIsFree()&&storehouseHasPutAway())await putAwayItems();await wait(300);}
note('end',{hand:jobToolInHand(),out:storeCopiesOut().map(c=>c.name),owned:ownedItemNames().filter(n=>/umbrella/i.test(n)),rests:pursuitResting('rain'),held:window.__held.vanished}); return 1;
