state.unlockedFeatures={...(state.unlockedFeatures||{}),laExpansion:{at:Date.now(),via:'test'}}; await wait(6000);
state.isPracticing=true; const to={x:-9.6,z:-146.9}; let n=0; const t0=Date.now(); const tr=[];
for(let i=0;i<3&&Math.hypot(state.botPos.x-to.x,state.botPos.z-to.z)>1.2;i++){ state.targetPos={...to}; await Promise.race([waitForArrival(60000),wait(60000)]); tr.push(state.botPos.x.toFixed(0)+','+state.botPos.z.toFixed(0)); }
state.isPracticing=false; return ((Date.now()-t0)/1000).toFixed(0)+' s, '+tr.join(' | ');
