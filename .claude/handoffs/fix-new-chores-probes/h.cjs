const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const T={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.glb':'model/gltf-binary','.wasm':'application/wasm','.svg':'image/svg+xml','.woff2':'font/woff2'};
module.exports=async function(root,opts={}){root=path.resolve(root);
 const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(root,p);if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'Content-Type':T[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(f).pipe(r);});
 await new Promise(s=>server.listen(opts.port||0,s));const url=`http://localhost:${server.address().port}/`;
 const b=opts.profile?null:await chromium.launch();const ctx=opts.profile?await chromium.launchPersistentContext(opts.profile,{viewport:opts.vp||{width:900,height:560}}):await b.newContext({viewport:opts.vp||{width:900,height:560}});
 const p=await ctx.newPage();const c=await ctx.newCDPSession(p);await c.send('Network.setCacheDisabled',{cacheDisabled:true});
 const errs=[];p.on('pageerror',e=>errs.push(e.message));if(opts.log)p.on('console',m=>{const t=m.text();if(/CHORE/.test(t))console.log(t)});
 if(!opts.free)await p.addInitScript(()=>{document.addEventListener('DOMContentLoaded',()=>{decideNextAction=async()=>{};canTryKey=()=>false;runAutonomousLifeTick=()=>{};const iv=setInterval(()=>{if(typeof renderer!=='undefined'&&renderer&&!window.__r){clearInterval(iv);window.__r=renderer.render.bind(renderer);window.__on=false;renderer.render=function(a,b){if(window.__on)return window.__r(a,b);if(a===scene)scene.updateMatrixWorld();};}},5);},{once:true});});
 await p.goto(url,{waitUntil:'load'});await p.waitForTimeout(opts.wait||15000);
 const quiet=async()=>{};
 const season=(doy,hour)=>p.evaluate(([doy,hour])=>{const cal=ensureCalendar();const w=worldNow();let d=(doy-(w.dayOfYear-1)+DAYS_PER_YEAR)%DAYS_PER_YEAR;cal.epoch-=(d+(hour-w.hour)/24)*WORLD_DAY_MS;const n=worldNow();applySeasonLook();return [n.season,n.dayOfYear,n.hour]},[doy,hour]);
 const shot=async(name,pos,tgt,o={})=>{const d=await p.evaluate(async([pos,tgt,o])=>{const cp=camera.position.clone(),ct=controls.target.clone(),en=controls.enabled;const W=o.w||960,H=o.h||600;
   camera.position.set(...pos);controls.target.set(...tgt);camera.lookAt(controls.target);camera.updateMatrixWorld();
   if(o.grass!==false&&typeof updateGrassTufts==='function'){grassState.x=1e9;grassState.at=-1e9;updateGrassTufts();}
   window.__on=true;let u;const ps=postComposer;if(ps&&!o.plain){ps.render();ps.render();u=renderer.domElement.toDataURL('image/jpeg',0.88);}else{window.__r(scene,camera);u=renderer.domElement.toDataURL('image/jpeg',0.88);}window.__on=false;camera.position.copy(cp);controls.target.copy(ct);return u;},[pos,tgt,o]);
   fs.writeFileSync(`${__dirname}/shots/${name}.jpg`,Buffer.from(d.split(',')[1],'base64'));};
 return {p,errs,quiet,season,shot,url,close:async()=>{await ctx.close();if(b)await b.close();server.close();}};};
