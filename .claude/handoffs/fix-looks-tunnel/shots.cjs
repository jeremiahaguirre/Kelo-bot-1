// real trip there (and back), pictures at fixed places right after each world's first drawing
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const [,, ROOT, OUT, HOUR]=process.argv; fs.mkdirSync(OUT,{recursive:true});
const T={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.glb':'model/gltf-binary','.svg':'image/svg+xml','.wasm':'application/wasm'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'Content-Type':T[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
srv.listen(0,'127.0.0.1',async()=>{const b=await chromium.launch({args:['--disable-dev-shm-usage']}),p=await b.newPage({viewport:{width:640,height:360}});p.on('crash',()=>console.log('CRASH',Date.now()-T0));const errs=[],T0=Date.now();p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{localStorage.setItem('kelo-graphics','high');const iv=()=>{try{if(!window.__go)state.isBusy=true;}catch(e){}requestAnimationFrame(iv);};requestAnimationFrame(iv);});
await p.goto(`http://127.0.0.1:${srv.address().port}/`);await sleep(11000);
await p.evaluate(async h=>{await ensureLaLoaded();await new Promise(r=>setTimeout(r,1200));if(!laUnlocked())laSetUnlocked(true,'test');laLife=()=>{};
 const wn=worldNow;worldNow=function(){return {...wn.apply(this,arguments),hour:h,isNight:h<6||h>20};};
 tripWalk=async pts=>{const q=pts[pts.length-1];if(indoorTrip.pos)Object.assign(indoorTrip.pos,{x:q.x,y:q.y,z:q.z});};laWalkTo=async()=>true;LA_TIME_SCALE=1;
 const tw=laRun;laRun=async(...a)=>{const k=LA_TIME_SCALE;LA_TIME_SCALE=0.05;try{return await tw(...a);}finally{LA_TIME_SCALE=k;}};
 window.__pics={};
 const shoot=(id,cam,look)=>{const e=exploreCameraUpdate,m=camera.position.clone();camera.position.set(...cam);camera.up.set(0,1,0);camera.lookAt(...look);camera.updateMatrixWorld();for(let i=0;i<3;i++)renderWorld();__pics[id]=renderer.domElement.toDataURL('image/jpeg',0.9);camera.position.copy(m);};
 const line=(pre,L,at,p)=>{const P=s=>{const v=at.at?at.at(s):at.point(s);return v.p||v;};return P;};
 const f=laFirstDraw;laFirstDraw=async function(){const r=await f.apply(this,arguments);const W=laWorld,S=W.station,q=S.platformY,w=S.waitSpot,tr=laTrip.train.cars.map(c=>c.group.position);const t=tr[0];
  shoot('la-tunnel',[t.x+3,t.y+2.6,t.z+3],[tr[tr.length-1].x,t.y+1.5,tr[tr.length-1].z]);
  shoot('la-tunnel-out',[t.x*.7+w.x*.3,q+3,t.z*.7+w.z*.3],[t.x,t.y+2,t.z]);
  shoot('la-platform',[w.x,q+2.6,w.z],[t.x,q+1,t.z]);shoot('la-platform2',[w.x,q+2.6,w.z],[S.ticketMachine.x,q+1.5,S.ticketMachine.z]);
  const s=S.toPlaza[S.toPlaza.length-1];shoot('la-street',[s.x,(s.y||0)+4,s.z],[w.x,q+3,w.z]);__pics.lamps=JSON.stringify([steadyLights.want,steadyLights.held.size]);return r;};
 const g=laHomeFirstDraw;laHomeFirstDraw=async function(){const r=await g.apply(this,arguments);const S=laTrip.station,w=S.waitSpot,q=S.platformY,t=laTrip.train.cars[0].group.position;shoot('home-tunnel',[w.x,q+2.6,w.z],[t.x,t.y+1,t.z]);shoot('home-station',[w.x+18,q+9,w.z+18],[w.x,q,w.z]);__pics.done=1;return r;};
},Number(HOUR));
let went=false;for(let i=0;i<60&&!went;i++){went=await p.evaluate(()=>{window.__go=true;state.isBusy=false;if(!keloIsFree())return false;const e=laHomeStation().entrance;state.botPos={x:e.x+3,z:e.z+3};state.targetPos={...state.botPos};laTripStart('probe');return laTrip.busy;});await sleep(500);}
const wait=async(w,ms)=>{const t=Date.now();while(Date.now()-t<ms){if(await p.evaluate(w,0))return true;await sleep(500);}return false;};
const a=await wait(()=>laTrip.phase==='la',200000);await p.evaluate(()=>{laTripReturn();});const h=await wait(()=>Boolean(__pics.done),100000);
const pics=await p.evaluate(()=>__pics);for(const k in pics)if(String(pics[k]).startsWith('data'))fs.writeFileSync(`${OUT}/${k}.jpg`,Buffer.from(pics[k].split(',')[1],'base64'));
console.log(OUT,a,h,'errs',errs.length,errs.slice(0,2),pics.lamps);await b.close();process.exit(0);});
