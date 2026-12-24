// What his vehicles cost in the yard, the heavy yard, the quarry, the boathouse and the balloon's meadow, alone: all else is hidden for the measurement, so one
// browser's luck weighs little; given as a share of the whole picture there. Run it in both orders of the sites. (Whole pictures: vehicle-views-cost.cjs.)
//   NODE_PATH=$(npm root -g) [VIEWS=heavy,...] [ROUNDS=8] [HIS=names] [ONLY=all,none] node scripts/vehicle-alone-cost.cjs high|fast <site> <site> ...
// Also measured unless ONLY says otherwise: without shadows, all in one plain material, each vehicle by itself.
const { serve, boot } = require('./perf-lib.cjs'), path = require('path'), fs = require('fs'); const [LEVEL, ...SITES] = process.argv.slice(2);
const HIS = process.env.HIS ? process.env.HIS.split(',') : ['A pickup truck', 'An asphalt paver', 'A dump truck', 'A motor grader', 'A bulldozer', 'A canoe', 'A kayak', 'A hot air balloon', 'A mobile jaw crusher', 'A mobile screening plant'];
const setUp = async names => {
  decideNextAction = async () => {}; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; isBrainPaused = true; const wait = ms => new Promise(r => setTimeout(r, ms));
  const cal = ensureCalendar(); cal.epoch -= ((12 - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; applyTimeOfDay();
  const got = []; for (const n of names) { state.belongings.push({ name: n, category: 'vehicle' }); const v = registerVehicle(n); if (v) got.push([n, v.id]); } renderVehicles3D(); await wait(6000);
  for (let i = 0; i < 100 && vglbPending.length; i++) await wait(200); await wait(9000);   // (and the joins made)
  const at = re => { const g = got.find(q => re.test(q[0])), m = g && vehicleMeshes[g[1]]; return m ? [m.position.x, m.position.y, m.position.z] : null; }, c = b => [(b.minX + b.maxX) / 2, 0, (b.minZ + b.maxZ) / 2];
  const P = { yard: at(/pickup/), heavy: at(/paver|compactor/), quarry: at(/crusher/) || c(SITE.quarry), boathouse: at(/canoe/), balloon: at(/balloon/) }; window.__P = P;
  return { got: got.map(([n, id]) => n + (vehicleMeshes[id] ? ':' + (() => { let f = ''; vehicleMeshes[id].traverse(o => { if (o.userData.glbModel) f = o.userData.glbModel; }); return f; })() + '@' + vehicleMeshes[id].position.toArray().map(Math.round) : '')), P };
};
const view = async name => { // the lens at a person's distance, the loop runs until all is there; then the game stands still
  const p = __P[name]; if (!p) return null; const wait = ms => new Promise(r => setTimeout(r, ms)), y = terrainMeshHeightAt(p[0], p[2]);
  window.__holdV = [[p[0] + 13, Math.max(y, p[1]) + 7, p[2] + 15], [p[0], Math.max(y, p[1]) + (name === 'balloon' ? 6 : 1.5), p[2]]];
  if (!window.__was) { window.__was = window.exploreCameraUpdate; window.exploreCameraUpdate = function (...a) { state.cameraMode = 'explore'; exploreCam.fly = null; exploreCam.lastInput = Date.now(); const r = __was.apply(this, a); camera.position.set(...__holdV[0]); controls.target.set(...__holdV[1]); camera.lookAt(...__holdV[1]); camera.updateMatrixWorld(true); return r; }; window.__an = animateDiorama; }
  animateDiorama = __an; window.__nodraw = true; if (window.__raf) { window.__raf = false; requestAnimationFrame(animateDiorama); }
  // (the world joins its still shapes for some seconds after the lens has come: measured when the draws have stayed the same for 8 s)
  let n = 0, least = 1e9, same = 0; window.__draw = () => { n++; }; const rw = renderWorld; let last = 0; renderWorld = function () { n = 0; rw(); last = n; }; for (let i = 0; i < 60 && same < 8; i++) { await wait(1000); if (last < least - 3) { least = last; same = 0; } else same++; } renderWorld = rw; window.__draw = null;
  animateDiorama = () => {}; window.__raf = true; await wait(100); window.__nodraw = false; const gl = renderer.getContext(), px = new Uint8Array(4); window.__one = () => { const t = performance.now(); renderWorld(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; };
  for (let i = 0; i < 3; i++) __one(); let d = 0, tr = 0; window.__draw = t => { d++; tr += t; }; __one(); window.__draw = null; return { draws: d, tris: Math.round(tr) };
};
(async () => {
  const P = await Promise.all(SITES.map(async s => { const srv = await serve(path.resolve(s)), b = await boot(srv, { level: LEVEL, nodraw: true, settle: 500, seed: 7, width: 960, height: 540 }); return { s, srv, ...b }; }));
  const info = await Promise.all(P.map(p => p.page.evaluate(setUp, HIS))); if (process.env.INFO) info.forEach(i => console.log(JSON.stringify(i)));
  for (const name of (process.env.VIEWS || 'yard,heavy,quarry,boathouse,balloon').split(',')) {
    const r = await Promise.all(P.map(p => p.page.evaluate(view, name))); if (r.some(q => !q)) { console.log(name, 'not there'); continue; } 
    const V=await Promise.all(P.map(p=>p.page.evaluate(names=>{ const all=Object.values(vehicleMeshes).filter(Boolean), W=window;
      const vs=all.map(m=>{let f='';m.traverse(o=>{if(o.userData.glbModel)f=o.userData.glbModel;});return [f||m.name,m];}).filter(q=>names.some(n=>{const v=(state.vehicles||[]).find?.(z=>vehicleMeshes[z.id]===q[1]);return v&&v.name===n;})||true);
      W.__vs=vs; { const t=[];for(let i=0;i<4;i++)t.push(__one()); W.__whole=t.sort((a,b)=>a-b)[1]; } W.__hid=[]; if(true){ const keep=new Set(); vs.forEach(q=>{for(let o=q[1];o;o=o.parent)keep.add(o);}); const mine=new Set(vs.map(q=>q[1]));
        let sc=vs[0][1];while(sc.parent)sc=sc.parent; const go=o=>{ if(mine.has(o))return; o.children.forEach(c=>{ if(keep.has(c))go(c); else { if(c.visible)W.__hid.push(c); let li=false; c.traverse(x=>{if(x.isLight)li=true;}); if(!li)c.visible=false; else c.traverse(x=>{if(x.isMesh){W.__lay=W.__lay||[];W.__lay.push([x,x.layers.mask]);x.layers.disableAll();}}); } }); }; go(sc); } const base=typeof VEHICLE_FAR!=='undefined'?VEHICLE_FAR.slice():null;
      const hide=f=>{const was=vs.filter(q=>f(q[0])).map(q=>[q[1],q[1].visible]);was.forEach(q=>{q[0].visible=false;});return()=>was.forEach(q=>{q[0].visible=q[1];});};
      const shad=()=>{const w=[];vs.forEach(q=>q[1].traverse(o=>{if(o.castShadow){w.push(o);o.castShadow=false;}}));return()=>w.forEach(o=>{o.castShadow=true;});};
      W.__var={basic:()=>{const un=shad(),w=[],B=new THREE.MeshBasicMaterial({color:0x888888});vs.forEach(q=>q[1].traverse(o=>{if(o.isMesh&&!o.keloShadow&&!Array.isArray(o.material)&&!o.material.transparent){w.push([o,o.material]);o.material=B;}}));return()=>{un();w.forEach(q=>{q[0].material=q[1];});};},
      noglass:()=>{const un=shad(),w=[];vs.forEach(q=>q[1].traverse(o=>{if(o.isMesh&&!o.keloShadow&&!Array.isArray(o.material)&&o.material.transparent&&o.visible){w.push(o);o.visible=false;}}));return()=>{un();w.forEach(o=>{o.visible=true;});};},all:()=>()=>{},none:()=>hide(()=>true),noshadow:shad};
      const top=vs.map(q=>q[0]).filter(f=>/glb/.test(f));
      for(const f of new Set(top)) W.__var['only '+f]=()=>hide(x=>x!==f);
      if(base){W.__var.far0=()=>{VEHICLE_FAR[0]=1e6;return()=>{VEHICLE_FAR[0]=base[0];};};}
      return Object.keys(W.__var); }, HIS)));
    const keys=[...new Set(V.flat())], R={}; if(process.env.ONLY){const w=process.env.ONLY.split(',');for(let i=keys.length;i--;)if(!w.includes(keys[i]))keys.splice(i,1);} for(const k of keys) R[k]=P.map(()=>[]); const TR={};
    for (let k = 0; k < Number(process.env.ROUNDS || 5); k++) for (const key of keys) for (let i = 0; i < P.length; i++) { const j=(i+k)%P.length; if(!V[j].includes(key)) continue;
      const o=await P[j].page.evaluate(key=>{const un=__var[key](); let d=0,tr=0; window.__draw=t=>{d++;tr+=t;}; __one(); window.__draw=null; const o=[__one(),__one(),__one()]; un(); return {o,d,tr};},key); R[key][j].push(...o.o); (TR[key]=TR[key]||[])[j]=[o.d,Math.round(o.tr/1000)]; }
    console.log('whole picture ms', (await Promise.all(P.map(p=>p.page.evaluate(()=>Math.round(__whole))))).join(' | '));
    await Promise.all(P.map(p=>p.page.evaluate(()=>{__hid.forEach(o=>{o.visible=true;});(window.__lay||[]).forEach(q=>{q[0].layers.mask=q[1];});window.__lay=[];})));
    const med=a=>{const b=a.slice().sort((x,y)=>x-y);return b.length?b[b.length>>1]:NaN;}; const m0=P.map((p,i)=>med(R.none[i]));
    const WH=await Promise.all(P.map(p=>p.page.evaluate(()=>__whole))); console.log(LEVEL,name,'vehicles',P.map((p,i)=>(med(R.all[i])-m0[i]).toFixed(1)).join(' | '),'more than the first, of its whole picture:',P.map((p,i)=>((med(R.all[i])-m0[i]-med(R.all[0])+m0[0])/WH[0]*100).toFixed(1)+' %').join(' | '));
    for(const key of keys) console.log(LEVEL,name,key.padEnd(22),P.map((p,i)=>`${med(R[key][i]).toFixed(1)} (${(med(R[key][i])-m0[i]).toFixed(1)}) ${(TR[key][i]||[]).join('d/')}k`).join(' | '));
    if (process.env.SHOTS) for (const [i, p] of P.entries()) { fs.mkdirSync(process.env.SHOTS, { recursive: true }); const u = await p.page.evaluate(() => { renderWorld(); return renderer.domElement.toDataURL('image/jpeg', .9); }); fs.writeFileSync(path.join(process.env.SHOTS, `${name}-${i}.jpg`), Buffer.from(u.split(',')[1], 'base64')); }
  }
  for (const p of P) { if (p.errors.length) console.log(p.s, 'page errors', p.errors.slice(0, 3)); await p.browser.close(); p.srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
