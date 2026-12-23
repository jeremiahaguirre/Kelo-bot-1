// fresh
await FREE();for(let i=0;i<4000&&!vsMap.round;i++)await C.go(33);
const ll=state.vehicles.find(q=>q.kind==='lowloader');state.riding=null;
const put=(x,z,r)=>{ll.x=x;ll.z=z;ll.rotY=r;ll.trailerYaw=0;const U=vehicleMeshes[ll.id].userData;U.llAxle=null;U.llArtic=0;renderVehicles3D();};
put(-5,-84,0);for(let i=0;i<10;i++)await C.go(33);const o=[],F={x:-5,z:-84,h:Math.PI/2},A=LL_ARTIC;
let R;state.riding=ll.id;state.ridingMode='land';state.botPos={x:-5,z:-84};state.botRotY=Math.PI/2;const nn=drvState.noLeadIn;drvState.noLeadIn=true;try{R=drvGridRoute({x:-5,z:-84},{x:-11,z:-161.3});}catch(e){R=null;o.push('E'+(e&&e.message||e));}drvState.noLeadIn=nn;
state.riding=null;state.ridingMode=null;
o.push('route '+(R||[]).map(p=>p.x.toFixed(0)+','+p.z.toFixed(0)).join(' '));
const T=(g,f)=>{const q=articRoute(ll,A,f||F,{x:g[0],z:g[1],h:g[2]});return g.map(k=>k.toFixed(1))+' '+q.length+(q.tight?'t':'');};
for(const g of [[68.5,-120,Math.PI],[68.5,-128,Math.PI],[68,-116,Math.PI],[92,-89,-Math.PI/2],[92,-95,-Math.PI/2],[100,-80,-Math.PI/2],[-24,-120,Math.PI],[-40,-120,Math.PI],[-40,-140,Math.PI]])o.push(T(g));
o.push('from 92: '+[T([68.5,-120,Math.PI],{x:100,z:-85,h:-Math.PI/2}),T([68.5,-125,Math.PI],{x:100,z:-85,h:-Math.PI/2}),T([68.5,-125,Math.PI],{x:85,z:-85,h:-Math.PI/4*3}),T([68.5,-135,Math.PI],{x:68.5,z:-80,h:Math.PI})].join(' | '));
const h=vsHigh(ll),g=[];for(let z=-150;z<=-84;z+=2)g.push(String(z).padStart(5)+' '+[...Array(34)].map((_,k)=>{const x=54+k*1;return drvBadGround(x,z)?'~':worldObstacles.some(q=>q.parkedMachine!==ll.id&&obstacleProbe(q,x,z).d<LL_ROUND)?'o':llDrawnNear(ll,x,z,LL_ROUND)?'#':'.';}).join(''));
return o.join('\n')+'\nx 54.. step 1\n'+g.join('\n');
