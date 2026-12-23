if(1)state.unlockedFeatures={...(state.unlockedFeatures||{}),laExpansion:{at:Date.now(),via:'test'}};await wait(6000);
const home={x:-9.6,z:-146.9},back={x:20,z:-20};
for(const [x,z] of [[196,-83],[196,-68],[142,-16],[134,-12],[57,-23]]){
 let sp=null;if(typeof solidFree==='function'){}state.botPos={x,z};state.targetPos={x,z};state.isBusy=true;state.currentLocKey='custom';state.customPlaceName='w';await wait(2500);
 const s0={...state.botPos},to=back;let i=0,t0=window.__clock.now;for(;i<2&&Math.hypot(state.botPos.x-to.x,state.botPos.z-to.z)>2.2;i++){state.targetPos={...to};await waitForArrival(100000)}
 say('LA1',x,z,'stood',s0.x.toFixed(1),s0.z.toFixed(1),((window.__clock.now-t0)/1000).toFixed(0)+' s off',Math.hypot(state.botPos.x-to.x,state.botPos.z-to.z).toFixed(1),'at',state.botPos.x.toFixed(1),state.botPos.z.toFixed(1),'blocked',Boolean(state.walkBlocked),'tries',i)}
