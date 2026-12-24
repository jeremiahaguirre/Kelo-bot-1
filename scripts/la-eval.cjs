// Runs a file of page code in LA and prints what it returns: node scripts/la-eval.cjs <site> <fast|balanced|high> <hour> <file.js>  (TRIP=1: he really is there; VW, VH: the window)
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const [,, ROOT, GFX, HOUR, F]=process.argv;const T={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.glb':'model/gltf-binary','.svg':'image/svg+xml','.wasm':'application/wasm'};
require('./perf-lib.cjs').levelOf(GFX);   // (an unknown name is refused, not played as balanced)
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'Content-Type':T[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
srv.listen(0,'127.0.0.1',async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:+(process.env.VW||320),height:+(process.env.VH||180)}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(g=>{localStorage.setItem('kelo-graphics',g);const iv=()=>{try{if(!window.__free)state.isBusy=true;}catch(e){}requestAnimationFrame(iv);};requestAnimationFrame(iv);},GFX);
await p.goto(`http://127.0.0.1:${srv.address().port}/`);await new Promise(r=>setTimeout(r,9000));
await p.evaluate(async ([h,TRIP])=>{await ensureLaLoaded();await new Promise(r=>setTimeout(r,1200));if(!laUnlocked())laSetUnlocked(true,'test');laLife=()=>{};const wn=worldNow;worldNow=function(){const r=wn.apply(this,arguments);return {...r,hour:h,isNight:h<6||h>20};};window.__rw=renderWorld;renderWorld=()=>{};if(TRIP){state.isBusy=false;window.__free=true;laTripTeleport();}else laSceneEnter();laShowLayers(true);renderWorld=()=>{};window.__cut=s=>{exploreCameraUpdate=()=>{camera.position.set(...s.cam);controls.target.set(...s.look);camera.lookAt(...s.look);return true;};};},[Number(HOUR),!!process.env.TRIP]);
await new Promise(r=>setTimeout(r,process.env.TRIP?12000:7000));
const out=await p.evaluate(fs.readFileSync(F,'utf8'));
if(out&&out.images){for(const [n,d] of Object.entries(out.images))fs.writeFileSync(n,Buffer.from(d.split(',')[1],'base64'));delete out.images;}
console.log(JSON.stringify(out,null,1),'errors',errs.length,errs.slice(0,3).join('|'));await b.close();process.exit(0);});
