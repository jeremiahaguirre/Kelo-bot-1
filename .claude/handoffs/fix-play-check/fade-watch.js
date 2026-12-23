// What fades before him while he works (js/followcam.js fcamFades), job JOB: each mesh with its name, from when to when, how far he stood from it.
// JOB: a machine of WORKSHOP_MACHINES, or 'cook', 'garage:<ask>'. LIST=1 only names the machines.
const JOB='woodturning'; const note=s=>window.__notes.push(s);
buildWorkshop3D(); if(!wnBuilt.north) buildNorthBuilding3D(); walletEarn(20000,'test','test');
state.placesNoticed=Object.assign(state.placesNoticed||{},{workshop:Date.now(),plant:Date.now()});
if(JOB==='LIST'){ const L=Object.values(WORKSHOP_MACHINES).filter(d=>d.plan).map(d=>d.key+'@'+(d.building||'shop')+(d.floor||1)); for(let i=0;i<L.length;i+=8) note(L.slice(i,i+8).join(' ')); return 'list'; }
const w=workshopState(); w.kept=w.kept||{}; const s=workshopSite(),o=siteToWorld(s,s.outside.x,s.outside.z,0); state.botPos={x:o.x,z:o.z}; state.targetPos={...state.botPos};
const nameOf=q=>{const L=[];for(let p=q;p&&p!==scene&&L.length<5;p=p.parent){const n=p.name||p.userData.label||p.userData.plantLabel||'';if(n)L.push(n);}return (L.join('<')||q.type+' '+(q.material&&q.material.name||''))+(q.isInstancedMesh?' x'+q.count:'');};
const on=new Map(),count=new Map(),t0=Date.now(),sec=()=>((Date.now()-t0)/1000).toFixed(1); let work=0,frames=0;
const iv=setInterval(()=>{ for(const [m,f] of fcamFades){ if(f.k>0.02&&!on.has(m)) on.set(m,{t:sec(),k:0,title:state.moodTitle}); const r=on.get(m); if(r) r.k=Math.max(r.k,f.k); }
  for(const [m,r] of on) if(!fcamFades.has(m)||fcamFades.get(m).k<=0.02){ const n=(count.get(m)||0)+1; count.set(m,n); const b=new THREE.Box3().setFromObject(m),q=b.getSize(new THREE.Vector3()),d=b.distanceToPoint(keloGroup.position.clone().setY(keloGroup.position.y+1.2)); note('FADE '+r.t+'-'+sec()+' k'+r.k.toFixed(1)+' #'+n+' '+nameOf(m).slice(0,90)+' '+[q.x,q.y,q.z].map(v=>v.toFixed(1)).join('x')+' d'+d.toFixed(1)+' | '+r.title.slice(0,40)); on.delete(m);} },33);
let r; for(let i=0;i<200&&!keloIsFree();i++)await wait(200);
if(JOB==='cook'){ state.toolInventory.push('A loaf of bread','A frying pan','A dozen eggs','A bag of rice','A saucepan','A chef knife','A cutting board'); r=await cookAMeal(); }
else { const def=WORKSHOP_MACHINES[JOB]; if(!def) return 'no '+JOB; w.known[def.learnAs||JOB]=w.known[JOB]={at:Date.now(),from:[]}; for(const k of jobNeeds(def,{})){const q=WORKSHOP_SUPPLIES[k]; if(q&&!supplyOwned(k)){state.toolInventory.push(q.ask); w.kept[q.ask.toLowerCase()]=1;}} wsHeavyForJob(def,{}).forEach(h=>{wsUpstairs()[h.name.toLowerCase()]=1;}); r=await runMachineJob(JOB,{}); }
clearInterval(iv); for(const [m,q] of on) note('FADED AT END since '+q.t+' '+nameOf(m)); return JOB+' '+JSON.stringify(r);
