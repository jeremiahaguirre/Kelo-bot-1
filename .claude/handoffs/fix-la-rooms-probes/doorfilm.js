// Doors filmed with js/roomsight.js on and off (POST to larig.cjs /eval): every shop's own door, both lifts at the top and Tower B's landing door, moved in
// steps; the lens inside, two places looking at the door; the same frame with it, without it and without it again. Channels that differ.
const gl=renderer.getContext(),W=innerWidth?renderer.domElement.width:480,H=renderer.domElement.height,O=LA_ORIGIN,out=[];
__setHour(13);await new Promise(r=>setTimeout(r,5000));   // (by day: at night a room he is not in is black and the film shows nothing)
window.__v=null;exploreCameraUpdate=window.exploreCameraUpdate=()=>{};laWorld.interiors.forEach(g=>g.visible=true);
const shot=off=>{window.KELO_SIGHT_OFF=off;chunkFrame(performance.now());__r();const a=new Uint8Array(W*H*4);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,a);return[a,sight.on,sight.skipped]};
const cmp=(a,b)=>{let n=0;for(let i=0;i<a.length;i++)if(i%4<3&&Math.abs(a[i]-b[i])>1)n++;return n};
const film=(name,set,views,dg)=>{let on=0,n=0,worst=0,ctl=0,skip=0,moved=0,last=null;for(const v of views){camera.position.set(...v.p);camera.fov=60;camera.updateProjectionMatrix();camera.lookAt(...v.t);camera.updateMatrixWorld();last=null;
 for(let k=0;k<=5;k++){set(k/5);if(dg)dg.traverse(o=>o.updateMatrix());laWorld.group.updateMatrixWorld(true);shot(true);const a=shot(true),b=shot(false),c=shot(true);n++;if(b[1])on++;skip+=b[2];worst=Math.max(worst,cmp(a[0],b[0]));ctl=Math.max(ctl,cmp(a[0],c[0]));if(last)moved=Math.max(moved,cmp(last,a[0]));last=a[0]}}
 set(0);out.push(`${name}: on in ${on}/${n}, left out ${skip}, differs ${worst} (same frame twice ${ctl}), the door itself moves ${moved}`)};
const only=typeof ONLYDOOR==='string'?new RegExp(ONLYDOOR):/./;
for(const s of Object.values(laWorld.shops))if(s.doorCtrl&&only.test(s.id)){const at=(x,z)=>{const p=laShopToLocal(s,x,z);return[p.x+O.x,p.z+O.z]},t=at(0,0),a=at(1.5,-5),b=at(-3,-8);laInteriorLight(s);film(s.id,k=>s.doorCtrl.setOpen(k),[a,b].map(q=>({p:[q[0],3,q[1]],t:[t[0],2.4,t[1]]})),s.g)}
const lift=(name,L,box)=>{if(!only.test(name)||!L||!L.doors)return;const D=L.doors,y=box.y0+2.2,x=O.x+L.x,z=O.z+L.frontZ;const set=(ls,f,x0)=>(ls||[]).forEach((m,i)=>{m.position.x=x0+(i?1:-1)*(D.leafW/2+D.slide*f)});L.cab.position.y=box.y0;film(name,k=>{set(D.cab,k,0);set(D.top,k,D.cx)},[{p:[x+1.5,y,z+5],t:[x,y-.4,z]},{p:[x-2.5,y+.4,z+3.5],t:[x,y-.4,z]}])};
lift('penthouse lift',laWorld.penthouse.lift,laWorld.penthouse.viewBox);lift('lounge lift',laWorld.skyLift,laWorld.skyLounge.viewBox);
window.KELO_SIGHT_OFF=false;return out.join('\n');
