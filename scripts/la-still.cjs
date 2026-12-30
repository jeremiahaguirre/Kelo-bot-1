// LA stills from any place, either build: VIEWS='[["name",x,y,z,lookx,looky,lookz,fov]]' (LA-local) VW=1100 VH=387 DPR=2 node scripts/la-still.cjs <site> <fast|balanced|high> <outdir> <hour[,hour]> all
// (a view may also be one of the places' names below, as '"studioGate"')
// FAIL='cc0/|terrain/': these files never come (404)
// (made from la-look.cjs; no Kelo in the picture; TRAIN=1 puts the train at the platform)
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const [,, ROOT, GFX, OUT, HOUR, WHICH]=process.argv; fs.mkdirSync(OUT,{recursive:true});
require('./perf-lib.cjs').levelOf(GFX);   // (an unknown name is refused, not played as balanced)
const T={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.glb':'model/gltf-binary','.svg':'image/svg+xml','.wasm':'application/wasm'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);if((process.env.FAIL&&new RegExp(process.env.FAIL).test(p))||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'Content-Type':T[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
srv.listen(0,'127.0.0.1',async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:+(process.env.VW||960),height:+(process.env.VH||540)},deviceScaleFactor:+(process.env.DPR||1)});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(/^LA /.test(m.text())&&!/^LA kits true true/.test(m.text()))errs.push(m.text());});
await p.addInitScript(g=>{localStorage.setItem('kelo-graphics',g);const iv=()=>{try{state.isBusy=true;}catch(e){}requestAnimationFrame(iv);};requestAnimationFrame(iv);},GFX);
await p.goto(`http://127.0.0.1:${srv.address().port}/`);await new Promise(r=>setTimeout(r,11000));
const HOURS=HOUR.split(',').map(Number);   // (several hours in one run: 9.2,17.4: each picture gets its hour in its name)
await p.evaluate(async h=>{window.__h=h;await ensureLaLoaded();if(typeof laStationModels==='function'){const t=performance.now();await laStationModels();console.log('LA models ms',Math.round(performance.now()-t),!!laStationGlb.hall,!!laStationGlb.line);}await new Promise(r=>setTimeout(r,1200));if(typeof laKitsReady==='function'){await laKitsReady();console.log('LA kits',!!LA_ROOF_KIT.parts,!!LA_SCRUB_KIT.geo);}if(!laUnlocked())laSetUnlocked(true,'test');laLife=()=>{};
 const wn=worldNow;worldNow=function(){const r=wn.apply(this,arguments);return {...r,hour:window.__h,isNight:window.__h<6||window.__h>20};};
 const rw=renderWorld;window.__rw=rw;renderWorld=()=>{};laSceneEnter();laShowLayers(true);renderWorld=()=>{};},HOURS[0]);
await new Promise(r=>setTimeout(r,7000));
const spots=await p.evaluate(()=>{const W=laWorld,o=LA_ORIGIN;const out=[];
 for(const [id,s] of Object.entries(W.shops)){const g=s.g||s.frame;if(!g)continue;const a=laShopToLocal(s,s.door.x+6,s.door.z+34),l=laShopToLocal(s,s.door.x,s.door.z);out.push({id:'shop-'+id,cam:[a.x+o.x,6,a.z+o.z],look:[l.x+o.x,6,l.z+o.z]});const w=laShopToLocal(s,s.door.x-30,s.door.z+16),l2=laShopToLocal(s,s.door.x+6,s.door.z);out.push({id:'side-'+id,cam:[w.x+o.x,3.2,w.z+o.z],look:[l2.x+o.x,5,l2.z+o.z]});}
 const P=(id,dx,h,dz,ly=4)=>{const pl=W.places[id];if(!pl)return;const d=pl.door;out.push({id,cam:[d.x+o.x+dx,h,d.z+o.z+dz],look:[d.x+o.x,ly,d.z+o.z]});};
 const F=(id,d=26,h=4,ly=5,sd=0)=>{const pl=W.places[id];if(!pl)return;const n=pl.node||pl.door,dx=n.x-pl.door.x,dz=n.z-pl.door.z,l=Math.hypot(dx,dz)||1,ux=dx/l,uz=dz/l;out.push({id:'f-'+id,cam:[pl.door.x+o.x+ux*d-uz*sd,h,pl.door.z+o.z+uz*d+ux*sd],look:[pl.door.x+o.x,ly,pl.door.z+o.z]});};['cafe','bank','casting','stage2','officeTower','penthouse','skyLounge'].forEach(i=>F(i));F('motors',34,5);F('station',30,5,6);window.__ids=Object.keys(W.places);P('plaza',26,4,-16);P('cafe',14,4,16);P('bank',18,5,16);P('studioGate',10,4,26,5);P('stage2',10,5,30);P('wheel',34,14,40,10);P('beach',26,6,30,0);P('park',22,5,22);P('station',-24,5,20,6);P('iceCream',12,4,16);P('pacificSurf',12,4,18);P('bikeRental',12,4,18);
 const st=W.streets,c=st.crossings[Math.floor(st.crossings.length/2)];out.push({id:'street',cam:[c.x+o.x+2.8,3,c.z+o.z+40],look:[c.x+o.x+2.8,4,c.z+o.z-40]});const h=st.hs[Math.floor(st.hs.length/2)];out.push({id:'boulevard',cam:[h.a+(h.b-h.a)*.55+o.x,3.2,h.z+o.z+13],look:[h.a+(h.b-h.a)*.55+o.x+60,5,h.z+o.z-4]});
 out.push({id:'over',cam:[o.x+80,70,o.z+150],look:[o.x-10,0,o.z-20]},{id:'hills',cam:[o.x+30,8,o.z-60],look:[o.x+20,20,o.z-220]});
 // the look list: the bike path, the palms, the station hall, blank walls (stage, bank, shop backs), the road by day, the lobby plants
 {const V=(id,cx,cy,cz,lx,ly,lz)=>out.push({id,cam:[cx+o.x,cy,cz+o.z],look:[lx+o.x,ly,lz+o.z]});
 const B=W.bikePath;if(B){V('l-bikepath',B.mid+3.5,3.4,(B.z0+B.z1)/2+9,B.mid,0.2,(B.z0+B.z1)/2);V('l-palms',B.mid+14,4,(B.z0+B.z1)/2+34,B.mid+4,7,(B.z0+B.z1)/2-10);}
 const bx=(id,ob,k=1)=>{if(!ob)return;const b=new THREE.Box3().setFromObject(ob),c=b.getCenter(new THREE.Vector3()),z=b.getSize(new THREE.Vector3());[['n',0,-1],['s',0,1],['e',1,0],['w',-1,0]].forEach(([q,x,y])=>{const d=Math.max(16,z.y*1.5)*k;out.push({id:`l-${id}-${q}`,cam:[c.x+x*(z.x/2+d)+(y?z.x*.2:0),b.min.y+4,c.z+y*(z.z/2+d)+(x?z.z*.2:0)],look:[c.x+x*z.x/2,b.min.y+z.y*.42,c.z+y*z.z/2]});});};
 bx('stage',W.studio&&W.studio.stage&&W.studio.stage.g);bx('bank',W.bank&&(W.bank.g||W.bank.group||W.bank.frame));['sunsetThreads','brightByte','casaLuz','starLane'].forEach(i=>bx(i,W.shops[i]&&(W.shops[i].g||W.shops[i].frame)));
 {const L=laLot('towerB');if(L)V('l-lobby',L.cx+6,3.4,L.z1-1,L.cx-3,1.4,L.z1-9);}
 {const p=W.promenade;if(p)V('l-boards',p.x0+3,3,(p.z0+p.z1)/2+40,p.x0+1.5,0,(p.z0+p.z1)/2+33);}
 if(W.pier)V('l-pier',W.wheel.c.x+14,8,W.wheel.c.z+16,W.wheel.c.x+2,4.5,W.wheel.c.z+4);
 {const L=laLot('bankSouth');if(L){V('l-bankback',L.x1+20,4,L.cz+6,L.x1,4,L.cz);}const c=laLot('cafe');if(c)V('l-cafeback',c.x1+16,4,c.cz+5,c.x1,3,c.cz);}
 const S0=W.station;if(S0&&S0.street){const q=S0.street,tm=S0.ticketMachine;out.push({id:'l-hall',cam:[q.x,3.4,q.z+0.5],look:[tm?tm.x||q.x+8:q.x+8,2.5,tm?tm.z||q.z:q.z]});const H=S0.hall,mx=(H.x0+H.x1)/2,mz=(H.z0+H.z1)/2;V('l-hall-in',H.x0+2,3.2,mz-2,mx+4,2,H.z1-3);V('l-hall-north',H.x1-2,3.2,H.z1-3,H.x0+6,3,H.z0+8);
 out.push({id:'l-hall-out',cam:[q.x-14,4,q.z+10],look:[q.x+4,3,q.z]});}}
 window.__cut=s=>{exploreCameraUpdate=()=>{camera.position.set(...s.cam);controls.target.set(...s.look);camera.lookAt(...s.look);return true;};};return out;});
// TRAIN=1: the train stands at its platform, lit as in the game
if(process.env.TRAIN)await p.evaluate(async()=>{const t=laBuildTrain();t.group.traverse(o=>o.layers.enable(LA_LAYER));scene.add(t.group);laTrainPlace(t,laWorld.line,laWorld.station.stopS);await new Promise(r=>setTimeout(r,2500));});
// EVAL: a file with an expression run in the page, its answer printed
if(process.env.EVAL)console.log('EVAL',JSON.stringify(await p.evaluate(fs.readFileSync(process.env.EVAL,'utf8'))));
const org=await p.evaluate(()=>({x:LA_ORIGIN.x,z:LA_ORIGIN.z}));const want=JSON.parse(process.env.VIEWS).map(v=>typeof v==='string'?(q=>({id:v,cam:[q.cam[0]-org.x,q.cam[1],q.cam[2]-org.z],look:[q.look[0]-org.x,q.look[1],q.look[2]-org.z]}))(spots.find(q=>q.id===v)):({id:v[0],cam:[v[1]+20000*0,v[2],v[3]],look:[v[4],v[5],v[6]],f:v[7]}));await p.evaluate(()=>{const c=window.__cut;window.__cut=s=>{const o=LA_ORIGIN;camera.fov=s.f||50;camera.updateProjectionMatrix();c({cam:[s.cam[0]+o.x,s.cam[1],s.cam[2]+o.z],look:[s.look[0]+o.x,s.look[1],s.look[2]+o.z]});camera.fov=s.f||50;camera.updateProjectionMatrix();};});
for(const h of HOURS){await p.evaluate(h=>{window.__h=h;},h);await new Promise(r=>setTimeout(r,h===HOURS[0]?0:3000));for(const s of want){await p.evaluate(s=>window.__cut(s),s);await new Promise(r=>setTimeout(r,1300));
 const d=await p.evaluate(()=>{exploreCameraUpdate();camera.updateMatrixWorld(true);/* (the orbit controls lift a lens that looks up) */for(let i=0;i<3;i++)window.__rw();return renderer.domElement.toDataURL('image/jpeg',0.9);});fs.writeFileSync(`${OUT}/${s.id}${HOURS.length>1?'-'+h:''}.jpg`,Buffer.from(d.split(',')[1],'base64'));}}
console.log(OUT,'errors',errs.length,errs.slice(0,3).join(' | '),want.map(s=>s.id).join());await b.close();process.exit(0);});
