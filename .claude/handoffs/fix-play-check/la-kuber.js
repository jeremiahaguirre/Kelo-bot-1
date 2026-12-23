// LA activities at their full length, one after the other (LIST), as his day there runs them: --do this --day 200 --game 300
const LIST=['city:bank','city:cafe'];
await ensureLaLoaded(); laSetUnlocked(true,'test'); laLife=async()=>{}; walletEarn(500,'test','test');
await laTripTeleport(); state.isPracticing=false;
const probe=setInterval(()=>{ if(!keloReach.fn) return; const w=keloReach.fn(); if(!w) return; const q=[keloLeftHand,keloRightHand].map(h=>h.getWorldPosition(new THREE.Vector3())), c=[w.l,w.r].filter(Boolean).map(t=>(Math.min(...q.map(h=>h.distanceTo(t)))/1.6*100).toFixed(1)); window.__notes.push('HANDS '+c.join(' ')+' cm | '+state.moodTitle); },4000);
for(const k of LIST){ const a=LA_ACTIVITIES.find(q=>q.key===k); const t=Date.now(); let r; try{ r=(k==='x'?0:await laGoTo(a.place,laWorld,{kuber:true}));}catch(e){r=e.message;} window.__notes.push('ACT '+k+' '+r+' '+((Date.now()-t)/1000).toFixed(0)+' s'); }
window.__notes.push('CARS '+laWorld.kuberDrives.length+' '+laWorld.traffic.others.length); await wait(70000);clearInterval(probe); window.__notes.push('CARS '+laWorld.kuberDrives.length+' '+laWorld.traffic.others.length); return 'over';
