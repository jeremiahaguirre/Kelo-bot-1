// js/roomsight.js in LA's rooms, the Storehouse and the Museum: the same still frame drawn with it, without it and without it again (what the
// picture differs from itself by): pixels that differ, and the draw calls. WHERE=la|home LEVEL=high|fast VIEWS=10 HOUR=19 ONLY=regex SITE=_site node sightrooms.cjs
const {chromium}=require('playwright'),path=require('path'),fs=require('fs');const {serve}=require('../../../scripts/perf-lib.cjs');
(async()=>{
 const LA=(process.env.WHERE||'la')==='la',srv=await serve(path.resolve(process.env.SITE||'_site')),base='http://127.0.0.1:'+srv.address().port;
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const p=await(await b.newContext({viewport:{width:256,height:144}})).newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.fulfill({status:404,body:''}));
 await p.addInitScript(l=>{try{localStorage.setItem('kelo-graphics',l)}catch(e){}},process.env.LEVEL||'high');
 if(process.env.AA==='0')await p.addInitScript(()=>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,a){return g.call(this,t,/webgl/.test(t)?{...a,antialias:false}:a)}});
 await p.goto(base+'/',{waitUntil:'load',timeout:120000});
 await p.waitForFunction(()=>typeof renderer!=='undefined'&&renderer&&renderer.info.render.frame>5&&keloGroup,null,{timeout:120000});
 await p.evaluate(async([la,h])=>{decideNextAction=async()=>{};state.isBusy=true;window.__r=renderWorld;renderWorld=()=>{};const c=ensureCalendar();c.epoch-=((h-worldNow().hour+24)%24)/24*WORLD_DAY_MS;
  if(la){await ensureLaLoaded();laSetUnlocked(true,'test');laSceneEnter()}},[LA,+(process.env.HOUR||19)]);
 if(LA)await p.waitForFunction(()=>typeof laWorld!=='undefined'&&laWorld&&laWorld.shops&&laWorld.interiors,null,{timeout:120000});
 await p.waitForTimeout(LA?14000:12000);
 await p.evaluate(w=>{window.__who=w},!!process.env.WHO);const names=await p.evaluate(re=>sightRooms().map(r=>r.key).filter(k=>new RegExp(re).test(k)),process.env.ONLY||(LA?'^la:':'storehouse|museum'));
 console.log('rooms',names.length,names.join(' '));let bad=0;
 for(const k of names){
  const r=await p.evaluate(async([k,V])=>{
   window.exploreCameraUpdate=()=>{};updateSnowfall=()=>{};
   sight.rooms=null;let s=7;const rnd=()=>{s=s*16807%2147483647;return s/2147483647};
   const R=sightRooms().find(r=>r.key===k),B=R.box,W=256,H=144,gl=renderer.getContext(),out={on:0,diff:0,max:0,ctl:0,a:0,b:0,skip:0,worst:null};
   const open=['x','z'].flatMap(ax=>R.open.filter(o=>o.axis===ax&&o.r[2]<=B.y0+.01&&o.r[3]>=B.y1-.01));
   if(window.interiorsAll===undefined&&typeof laWorld!=='undefined'&&laWorld)laWorld.interiors.forEach(g=>g.visible=true);
   const shot=off=>{window.KELO_SIGHT_OFF=off;sight.skipped=0;renderer.info.autoReset=false;renderer.info.reset();chunkFrame(performance.now());__r();const n=renderer.info.render.calls,a=new Uint8Array(W*H*4);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,a);return[a,n,sight.on,sight.skipped]};
   const cmp=(a,b)=>{let n=0,m=0;for(let i=0;i<a.length;i++){const d=Math.abs(a[i]-b[i]);if(d>1&&i%4<3){n++;m=Math.max(m,d)}}return[n,m]};
   for(let v=0;v<V;v++){
    const y=B.y0+1+rnd()*Math.max(.5,Math.min(3,B.y1-B.y0-1.6));let x=B.x0+.6+rnd()*(B.x1-B.x0-1.2),z=B.z0+.6+rnd()*(B.z1-B.z0-1.2);
    // (every fourth view: the lens coming through the open front, a little in or a little out)
    if(v%4===3&&open.length){const o=open[0],q=(rnd()-.5)*.8;if(o.axis==='x')z=o.at+q;else x=o.at+q}
    const a=rnd()*6.28,e=(rnd()-.6)*.6;camera.position.set(x,y,z);camera.fov=v%2?56:72;camera.updateProjectionMatrix();camera.lookAt(x+Math.sin(a),y+e,z+Math.cos(a));camera.updateMatrixWorld();
    if(v===0)await new Promise(r=>setTimeout(r,300));
    shot(true);const off=shot(true),on=shot(false),off2=shot(true),d=cmp(off[0],on[0]),c=cmp(off[0],off2[0]);
    if(on[2])out.on++;out.a+=off[1];out.b+=on[1];out.skip+=on[3];out.ctl=Math.max(out.ctl,c[0]);if(d[0]>c[0]&&window.__who&&(out.who=out.who||[]).length<6){
     // who: the balls and chunks left out, let back in by halves until one is left that changes the picture
     const B0=sightBall,C0=sightChunk;let ids=new Map(),allow=null;const key=(q,w,e,r)=>[q,w,e,r].map(t=>t.toFixed(2)).join();
     sightBall=(q,w,e,r)=>{if(B0(q,w,e,r))return true;const k=key(q,w,e,r);ids.set(k,1);return allow?allow.has(k):false};
     sightChunk=(c,n)=>{if(C0(c,n))return true;const k='chunk '+c.viewBox.min.toArray().map(t=>t.toFixed(0))+' .. '+c.viewBox.max.toArray().map(t=>t.toFixed(0));ids.set(k,1);return allow?allow.has(k):false};
     allow=null;shot(false);let L=[...ids.keys()];const left=x=>{allow=new Set(x);const o=shot(false);return cmp(off[0],o[0])[0]};
     const full=d[0];for(let t=0;t<14&&L.length>1;t++){const h=L.slice(0,L.length>>1),g=L.slice(L.length>>1);const m=left(h),n=left(g);L=m<=n?h:g}
     sightBall=B0;sightChunk=C0;let nm='';scene.traverse(o=>{if(!o.isMesh)return;const s=o.boundingSphere||o.geometry.boundingSphere;if(!s)return;const q=s.center.clone().applyMatrix4(o.matrixWorld);if(key(q.x,q.y,q.z,s.radius*o.matrixWorld.getMaxScaleOnAxis())===L[0]){const a=[];for(let x=o;x&&!x.isScene&&a.length<5;x=x.parent)a.push(x.name||x.type);nm+=a.join('<')+' '+(o.material.name||o.material.type)+' '}});
     out.who.push([v,full,'one left:',L[0],nm,'lens',x.toFixed(2),y.toFixed(2),z.toFixed(2)].join(' '))}
    if(d[0]>c[0]){ // where in the walls: the differing pixels' lines of sight to the box's sides
     const hit={};for(let j=0;j<H;j++)for(let i=0;i<W;i++){const q=(j*W+i)*4;if(Math.max(Math.abs(off[0][q]-on[0][q]),Math.abs(off[0][q+1]-on[0][q+1]),Math.abs(off[0][q+2]-on[0][q+2]))<2)continue;
      const w=new THREE.Vector3((i+.5)/W*2-1,(j+.5)/H*2-1,.5).unproject(camera).sub(camera.position),t=[[w.x>0?B.x1:B.x0,'x'],[w.y>0?B.y1:B.y0,'y'],[w.z>0?B.z1:B.z0,'z']].map(([e,ax])=>[(e-camera.position[ax])/w[ax],ax+(w[ax]>0?'1':'0')]).sort((a,b)=>a[0]-b[0])[0],h=w.multiplyScalar(t[0]).add(camera.position),L=R.boxL||B;
      const at=t[1]+' '+[t[1][0]==='x'?'z-z0 '+(h.z-B.z0).toFixed(1)+'/'+(B.z1-B.z0).toFixed(1):'x-x0 '+(h.x-B.x0).toFixed(1)+'/'+(B.x1-B.x0).toFixed(1),t[1][0]==='y'?'z-z0 '+(h.z-B.z0).toFixed(1):'y-y0 '+(h.y-B.y0).toFixed(1)+'/'+(B.y1-B.y0).toFixed(1)].join(' ');hit[at]=(hit[at]||0)+1;{const rc=new THREE.Raycaster(camera.position.clone(),h.clone().sub(camera.position).normalize(),.05,h.distanceTo(camera.position)+.6);rc.camera=camera;const solid=rc.intersectObjects(scene.children,true).some(z=>{const m=[].concat(z.object.material)[0];if(!z.object.isMesh||m.transparent||m.visible===false)return false;for(let x=z.object;x;x=x.parent)if(!x.visible)return false;return true});out[solid?'speck':'gone']=(out[solid?'speck':'gone']||0)+1;}if(window.__who&&!(out.rays=out.rays||[]).some(r=>r[0]===v)){const rc=new THREE.Raycaster(camera.position.clone(),h.clone().sub(camera.position).normalize(),.05,60),_c=(rc.camera=camera),nm=o=>{const a=[];for(let x=o;x&&!x.isScene&&a.length<4;x=x.parent)a.push(x.name||x.type);return a.join('<')};out.rays.push([v,'off',[...off[0].slice(q,q+3)],'on',[...on[0].slice(q,q+3)],'next',[...off[0].slice(q+4,q+7)],...rc.intersectObjects(scene.children,true).filter(z=>{for(let x=z.object;x;x=x.parent)if(!x.visible)return false;return z.object.isMesh}).slice(0,5).map(z=>z.distance.toFixed(2)+' '+nm(z.object)+(z.object.material.transparent?' T':''))])}}
     (out.holes=out.holes||[]).push('view '+v+' '+Object.entries(hit).slice(0,8).map(([k,n])=>k+' ('+n+')').join('; '))}
    if(d[0]>out.diff){out.diff=d[0];out.max=d[1];out.worst=[x,y,z,a,e].map(q=>+q.toFixed(2))}
   }
   out.a=Math.round(out.a/V);out.b=Math.round(out.b/V);window.KELO_SIGHT_OFF=false;return out},[k,+(process.env.VIEWS||8)]);
  if(r.gone)bad++;console.log(k.padEnd(24),'culled in',r.on,'views | draws',r.a,'->',r.b,'| channels differ',r.diff,'by',r.max,'(same frame twice',r.ctl+') | pixels on a solid wall',r.speck||0,'MISSING',r.gone||0,r.diff>r.ctl?JSON.stringify(r.worst):'');(r.gone&&r.holes||[]).forEach(w=>console.log('     ',w));(r.rays||[]).forEach(w=>console.log('     ray',JSON.stringify(w)));(r.who||[]).forEach(w=>console.log('    ',w));}
 console.log('rooms with something missing',bad,'errors',errors.length,errors.slice(0,3));await b.close();srv.close();
})().catch(e=>{console.log('FATAL',e.stack);process.exit(1)});
