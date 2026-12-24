state.unlockedFeatures={...(state.unlockedFeatures||{}),laExpansion:{at:Date.now(),via:'test'}}; await wait(4000);
state.isPracticing=true; put(60,-60); await wait(1500); const I=railHomeStationInfo(true); const to={x:127,z:-68}, tr=[]; const t0=Date.now();
for(let i=0;i<3&&Math.hypot(state.botPos.x-to.x,state.botPos.z-to.z)>2;i++){ state.targetPos={...to}; await Promise.race([waitForArrival(40000),wait(40000)]); tr.push(state.botPos.x.toFixed(0)+','+state.botPos.z.toFixed(0)); }
state.isPracticing=false; return ((Date.now()-t0)/1000).toFixed(0)+' s, '+tr.join(' | ');
