// node live.cjs <siteDir> <scenario.cjs> [port]
const { chromium } = require('playwright');
const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(process.argv[2]),PORT=Number(process.argv[4]||8941);
const T={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.glb':'model/gltf-binary','.svg':'image/svg+xml','.wasm':'application/wasm'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'Content-Type':T[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
srv.listen(PORT,async()=>{
 const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:240,height:160}});const p=await ctx.newPage();
 const c=await ctx.newCDPSession(p);await c.send('Network.setCacheDisabled',{cacheDisabled:true});
 const errs=[],cons=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')cons.push(m.text().slice(0,200));});
 await ctx.addInitScript(()=>{const iv=setInterval(()=>{try{if(typeof runAutonomousLifeTick==='function'){runAutonomousLifeTick=()=>{};runFamiliarRoutineTick=()=>{};decideNextAction=async()=>{};getStuckInSnow=async()=>{};ensureCalendar().startDayOfYear=190;clearInterval(iv);}}catch(e){}},5);});
 const open=async()=>{await p.goto(`http://localhost:${PORT}/`,{waitUntil:'load'});await p.waitForFunction(()=>typeof keloGroup!=='undefined'&&keloGroup,null,{timeout:90000});await p.waitForTimeout(5000);};
 let code=0;
 try{await open();await require(path.resolve(process.argv[3]))({p,ctx,open,errs,cons,log:(...a)=>console.log(...a.map(x=>typeof x==='string'?x:JSON.stringify(x)))});}catch(e){console.log('SCENARIO FAILED',e.message.slice(0,800));code=1;}
 console.log('page errors',errs.length,JSON.stringify(errs.slice(0,5)),'console errors',cons.length,JSON.stringify([...new Set(cons)].slice(0,6)));
 await b.close();srv.close();process.exit(code);
});
