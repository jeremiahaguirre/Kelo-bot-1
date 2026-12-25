// fresh
const L0=[];const mn=maintNote;maintNote=function(w,e){if(!/artic-route|lead-in/.test(w))L0.push((C.now/1000).toFixed(0)+' '+w+' '+JSON.stringify(e||{}).replace(/"(id|ll)":"[^"]*",?/g,'').slice(0,170));return mn.apply(this,arguments);};

await FREE();for(let i=0;i<4000&&!vsMap.round;i++)await C.go(33);const ex=state.vehicles.find(q=>q.kind==='excavator'),ll=state.vehicles.find(q=>q.kind==='lowloader');const o=[];
state.vehicles.forEach(q=>{q.fuel=100;const r=knowHowRule(q.name);if(r)state.knowHow[r.key]=state.knowHow[r.key]||{at:1};});
{const to={x:60,z:-60,label:'to the north yard'};globalThis.TO=to;}
const vs=state.vehicles;state.vehicles=vs.filter(q=>q!==ll);{const p=planTrip(ex,null);o.push('no rig: '+JSON.stringify({ok:p.ok,mode:p.mode,missing:p.missing}));}state.vehicles=vs;
const h=[ex.x,ex.z];const r=await JOB(()=>takeTrip(ex,globalThis.TO),1500,ll);
return o.join('\n')+'\nhome '+h+'\n'+r+'\nex '+[ex.x,ex.z]+' '+JSON.stringify(state.trips&&state.trips.last)+'\n'+L0.join('\n');
