const o=[];for(let i=0;i<400;i++)await C.go(33);
const ex=state.vehicles.find(q=>q.kind==='excavator'),ll=state.vehicles.find(q=>q.kind==='lowloader');const dest={x:-150,z:-100};
const rail=worldObstacles.filter(q=>q.x>69&&q.x<110&&q.z>-101&&q.z<-86).map(q=>[q.x.toFixed(0),q.z.toFixed(0),(q.hw||0).toFixed(1),(q.hd||0).toFixed(1)].join()).join(' ');o.push('rail '+rail.slice(0,300));
const ar=articRouteSlow,wo=llWayOn;let R=[];articRouteSlow=async(...a)=>{const t=C.real(),p=await ar(...a);R.push('via '+[a[3].x,a[3].z,a[3].h].map(q=>q.toFixed(1))+' plan '+a[1].planWidth.toFixed(1)+' n '+p.length+(p.tight?'t':'')+' '+(C.real()-t).toFixed(0)+'ms');return p;};
llWayOn=async(...a)=>{const r=await wo(...a);R.push('   on '+r);return r;};
let d=0,r;const t0=C.now;llLoadPlace(ex,ll,dest).then(q=>{r=q;d=1},e=>{r=String(e.stack);d=1});while(!d)await C.go(33);articRouteSlow=ar;llWayOn=wo;
o.push(JSON.stringify(r)+' '+(C.now-t0)+' ms, asked '+R.length);o.push(R.slice(0,45).join('\n'));return o.join('\n');
