// LA stills at fixed places and light: npm run build:site && node scripts/la-look.cjs _site <fast|balanced|high> <outdir> <hour> <all|spot,spot,f-*,shop-*>
// (without the bump-map fix below in look.js, Medium and High show the white glare: .claude/handoffs/fix-la-realism.md)
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const [,, ROOT, GFX, OUT, HOUR, WHICH]=process.argv; fs.mkdirSync(OUT,{recursive:true});
require('/home/user/Kelo-bot-1/scripts/perf-lib.cjs').levelOf(GFX);   // (an unknown name is refused, not played as balanced)
const T={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.glb':'model/gltf-binary','.svg':'image/svg+xml','.wasm':'application/wasm'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'Content-Type':T[path.extname(f)]||'application/octet-stream'});setTimeout(()=>fs.createReadStream(f).pipe(r),/\.(html|js|css)$/.test(p)?0:+(process.env.LATE||0));});
srv.listen(0,'127.0.0.1',async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:480,height:270}});
if(process.env.SLOW){const c=await p.context().newCDPSession(p);await c.send('Emulation.setCPUThrottlingRate',{rate:+process.env.SLOW});}const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(/^LA /.test(m.text()))errs.push(m.text());});
await p.addInitScript(g=>{localStorage.setItem('kelo-graphics',g);},GFX);
await p.goto(`http://127.0.0.1:${srv.address().port}/`);await new Promise(r=>setTimeout(r,11000));


const c2=await p.context().newCDPSession(p);await c2.send('Network.enable');await c2.send('Network.setCacheDisabled',{cacheDisabled:true});
const FAIL=process.env.FAIL;let failed=0;if(FAIL)await p.route(u=>new RegExp(FAIL).test(u.href),r=>{if(failed++<+(process.env.TIMES||1))r.abort('connectionreset');else r.continue();});
await p.evaluate(async()=>{await ensureLaLoaded();laSetUnlocked(true,'test');});
await p.evaluate(()=>{
 const RR=renderer.render;renderer.render=function(...q){if(/^(home|to-station|ticket|waiting|boarding|riding-out)/.test(laTrip.phase)){renderer.info.render.frame++;return;}return RR.apply(this,q);};
 window.__asked=[];const L=THREE.TextureLoader.prototype,f=L.load;L.load=function(u,a,b,c){const t=f.call(this,u,a,b,c);t.__u=(this.path||'')+u;window.__asked.push(t.__u);return t;};
 window.__R={log:[],tex:{},phase:'',from:0};const R=window.__R,T0=performance.now(),now=()=>+((performance.now()-T0)/1000).toFixed(1);
 const name=t=>t.__u||t.name||(t.image&&t.image.src)||t.uuid.slice(0,8);
 setInterval(()=>{const T=laTrip,ph=T.phase+(T.dark?' dark':'')+(T.warming?' warming':'')+' mask'+camera.layers.mask;if(ph!==R.phase){R.phase=ph;R.log.push(now()+' s '+ph);}
  if(!/^(tunnel-out|arriving-la|la)$/.test(T.phase)||T.dark||T.warming||!laWorld||camera.layers.mask!==32)return;if(!R.lit){R.lit=now();R.log.push(now()+' s THE DARK ENDS');}if(!R.from&&T.phase!=='tunnel-out'){R.from=now();R.log.push(now()+' s SHOWN');}
  const m=new Map();laWorld.group.traverse(o=>{if(!o.isMesh||!o.visible)return;for(const q of [].concat(o.material))for(const k of ['map','normalMap','roughnessMap','metalnessMap'])if(q&&q[k]&&!q[k].version&&!q[k].isRenderTargetTexture){const n=k+' '+name(q[k]);m.set(n,(m.get(n)||0)+1);}});
  for(const [n,c] of m){const e=R.tex[n]||(R.tex[n]={from:now(),meshes:c,to:null});e.to=null;e.meshes=Math.max(e.meshes,c);}for(const n in R.tex)if(!m.has(n)&&R.tex[n].to===null)R.tex[n].to=now();R.now=now();},500);
 state.isBusy=false;window.__trip='-';});
await p.evaluate(()=>{(async()=>{for(let i=0;i<200&&!laHomeStation();i++){try{laSetUnlocked(true,'test');}catch(e){}await new Promise(r=>setTimeout(r,500));}laLife=async()=>{};const e=laHomeLine?laHomeStation().entrance:null;if(e){state.botPos={x:e.x,z:e.z};state.targetPos={x:e.x,z:e.z};}for(let i=0;i<300;i++){state.isBusy=false;const r=await laTripStart('Off to LA');window.__trip=String(r);if(r)break;await new Promise(q=>setTimeout(q,1000));}})().catch(e=>{window.__trip='ERR '+(e&&e.stack||e);});});
if(process.env.NET)await c2.send('Network.emulateNetworkConditions',{offline:false,latency:80,downloadThroughput:+process.env.NET*125000,uploadThroughput:250000});
const t0=Date.now(),MAX=+(process.env.MAX||900),AFTER=+(process.env.AFTER||40);let R=null,shot=0;
while((Date.now()-t0)/1000<MAX){await new Promise(r=>setTimeout(r,2000));R=await p.evaluate(()=>({...window.__R,trip:window.__trip,asked:window.__asked.length}));
 if(/^ERR/.test(R.trip))break;if(R.from&&!shot){shot=1;fs.writeFileSync(OUT+'/first.jpg',await p.screenshot({type:'jpeg'}));}if(R.from&&R.now-R.from>AFTER)break;}
fs.writeFileSync(OUT+'/last.jpg',await p.screenshot({type:'jpeg'}));
console.log('trip',R.trip,'| asked',R.asked,'| failed on purpose',failed,'| dark ended',R.lit,'| shown from',R.from,'to',R.now);console.log(R.log.join(' | '));
for(const [n,e] of Object.entries(R.tex))console.log('  MISSING',n,'on',e.meshes,'things, from',e.from,'s',e.to===null?'STILL AT THE END':'to '+e.to+' s = '+(e.to-e.from).toFixed(1)+' s');
console.log('page errors',errs.length,errs.slice(0,2).join(' | '));await b.close();process.exit(0);});
