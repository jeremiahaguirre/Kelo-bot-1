await FREE();if(!laExpansionOn()){state.unlockedFeatures={...(state.unlockedFeatures||{}),laExpansion:{at:Date.now(),via:'test'}};for(let i=0;i<900;i++)await C.go(33);}
const o=[];const tow=state.vehicles.find(q=>q.kind==='wrecker'),v=state.vehicles.find(q=>/pickup/i.test(q.name));
tow.x=60.7;tow.z=-57.6;tow.rotY=-2.94-Math.PI/2;v.x=63.5;v.z=-44;v.rotY=1.776;renderVehicles3D();
state.riding=tow.id;state.ridingMode='land';state.botPos={x:tow.x,z:tow.z};state.botRotY=-2.94;for(let i=0;i<5;i++)await C.go(33);
const tb=parkBody(tow,vehicleMeshes[tow.id]);const T=maintTow={tow,v,trail:[],following:true,lift:true,hitchOff:tb.cx-tb.len/2,rear:false,k:1};
const to=maintTowSpot(v,tow,'battery'),rig=maintTowRig(T,to).rig;const me=drvSize(tow,vehicleMeshes[tow.id]);
o.push(JSON.stringify({to,turnR:me.turnR,half:me.half,len:me.len,cx:me.cx,load:rig.load,h:rig.heading()}));
const start={x:60.7,z:-57.6,h:-2.94};const round=Math.max(me.half,rig.load.half)+0.15,room=articRoom(Object.assign({},tow,{load:v.id}),start,[{x:62,z:-105},{x:100,z:-105}],round);
{const gl=rig.goals[1],own=Object.assign({},me,{v:tow}),fit=rigFit(own,rig.load,rigGround(own,start,gl,rig.goals),drvOtherVehicles(own).filter(q=>q.v.id!==v.id),0.1);o.push('goal '+JSON.stringify(gl)+' fit '+fit({x:gl.x,z:gl.z,h:gl.h,l:gl.h})+' others '+drvOtherVehicles(own).length);
for(const x of [109,110,111,112,113,114,115])o.push(x+': '+[-106,-110,-114,-118,-124,-130,-140].map(z=>fit({x,z,h:Math.PI,l:Math.PI})).join(' ')+' room '+[-106,-110,-114,-118,-124,-130,-140].map(z=>room(x,z)).join(''));}
o.push('round '+round);let d=0,r;maintTowWhole(T,to,rig.goals,rig.load,{...start,l:rig.heading()}).then(q=>{r=q;d=1},e=>{r=String(e.stack);d=1});while(!d)await C.go(33);o.push('way '+(r&&r.length)+' '+(Array.isArray(r)?r.filter((q,i)=>i%6===0).map(q=>[q.x.toFixed(0),q.z.toFixed(0)]).join(' '):r));
maintTow=null;state.riding=null;return o.join('\n');
