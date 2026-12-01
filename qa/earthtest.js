// Earthworks: dozer cut + berm, excavator ditch cycles + spoil, truck tip + pile, survives a reload. SHOTS=1 for pictures.
const P = { x: 40, z: 2 };   // open ground east of the yard
module.exports = async (page, h) => {
  const shot = async (name, cam) => { if (!process.env.SHOTS) return; await h.ev(c => { state.cameraMode = 'none'; const y = getAnalyticalGroundHeight(c[3], c[4]); camera.position.set(c[0], y + c[1], c[2]); controls.target.set(c[3], y, c[4]); controls.update(); }, cam); await h.wait(2500); await h.shot(name); };
  await h.ev(() => { trySetHour(11.5); state.isPracticing = true; const st = document.createElement('style'); st.textContent = 'body *:not(canvas){visibility:hidden !important} canvas{visibility:visible !important}'; document.head.appendChild(st); });
  // --- dozer
  const pre = await h.ev(P => {
    state.vehicles.splice(0); renderVehicles3D();
    valleyTrees.filter(t => !t.removed && Math.hypot(t.x - P.x, t.z - P.z) < 22).forEach(t => removeValleyTree(t.id, t.x, t.z));
    const mk = (n, x, z, r) => { state.toolInventory.push(n); const v = registerVehicle(n); v.fuel = 80; v.x = x; v.z = z; v.rotY = r; return v; };
    const d = mk('A crawler bulldozer with a six-way blade', P.x - 10, P.z, 0); renderVehicles3D();
    const e = { x: P.x - 8, z: P.z, toX: P.x + 6, toZ: P.z, width: 5.6 };
    window.__e = e;
    state.riding = d.id; state.ridingMode = 'land'; state.ridingSpeed = 0.8; state.botPos = { x: d.x, z: d.z }; state.botRotY = Math.PI / 2;
    dozerWork = { vid: d.id, e, depth: 0.25 };
    state.targetPos = { x: P.x + 7, z: P.z };
    window.__iv = setInterval(() => { state.targetPos = { x: P.x + 7, z: P.z }; state.riding = d.id; state.ridingMode = 'land'; }, 300);
    const H = []; for (let x = P.x - 6; x <= P.x + 12; x += 2) H.push(+getAnalyticalGroundHeight(x, P.z).toFixed(3));
    return { H };
  }, P);
  console.log('DOZER before', JSON.stringify(pre));
  for (let i = 0; i < 80; i++) { await h.wait(2000); const d = await h.ev(P => Math.hypot(state.botPos.x - (P.x + 7), state.botPos.z - P.z), P); if (d < 1) break; }
  await h.wait(3000);
  await shot('earth-dozer-pass', [P.x + 14, 9, P.z + 12, P.x + 2, P.z]);
  const post = await h.ev(P => { clearInterval(window.__iv); const W = dozerWork; dozerWork = null; const H = []; for (let x = P.x - 6; x <= P.x + 12; x += 2) H.push(+getAnalyticalGroundHeight(x, P.z).toFixed(3)); const side = [+getAnalyticalGroundHeight(P.x, P.z + 2.9).toFixed(3), +getAnalyticalGroundHeight(P.x, P.z - 2.9).toFixed(3)]; return { H, side, moved: W && +(W.moved || 0).toFixed(2), berms: W && W.berms, patches: state.worldEdits.filter(e => e.type === 'earth').length }; }, P);
  console.log('DOZER after', JSON.stringify(post));
  // --- excavator: three bucketfuls of a ditch, spoil beside it
  const ex = await h.ev(P => {
    state.riding = null; state.ridingMode = null;
    state.toolInventory.push('An excavator'); const v = registerVehicle('An excavator'); v.fuel = 80; v.x = P.x; v.z = P.z - 9; v.rotY = 0; renderVehicles3D();
    state.riding = v.id; state.ridingMode = 'land'; state.botPos = { x: v.x, z: v.z }; state.targetPos = { x: v.x, z: v.z }; state.botRotY = Math.PI / 2;
    window.__ex = v; const dig = { x: P.x + 5.5, z: P.z - 9 }, dump = { x: P.x + 1, z: P.z - 14 };
    window.__dig = dig; window.__dump = dump;
    return { dig0: +getAnalyticalGroundHeight(dig.x, dig.z).toFixed(3), dump0: +getAnalyticalGroundHeight(dump.x, dump.z).toFixed(3) };
  }, P);
  console.log('EXC before', JSON.stringify(ex));
  for (let i = 0; i < 3; i++) {
    const p = h.ev(i => excavatorCycle(window.__ex, { x: window.__dig.x + i * 0.9, z: window.__dig.z }, window.__dump, 0.6), i);
    if (i === 1) { await h.wait(2600); await shot('earth-excavator-dig', [P.x + 10, 7, P.z - 2, P.x + 3, P.z - 10]); }
    await p;
  }
  const ex2 = await h.ev(() => { earthFlush(true); return { dig1: +getAnalyticalGroundHeight(window.__dig.x + 0.9, window.__dig.z).toFixed(3), dump1: +getAnalyticalGroundHeight(window.__dump.x, window.__dump.z).toFixed(3) }; });
  console.log('EXC after', JSON.stringify(ex2));
  await shot('earth-excavator-after', [P.x + 10, 7, P.z - 2, P.x + 3, P.z - 10]);
  // --- truck tip
  const tr = await h.ev(P => {
    state.riding = null; state.ridingMode = null;
    state.toolInventory.push('A dump truck'); const v = registerVehicle('A dump truck'); v.fuel = 80; v.x = P.x - 14; v.z = P.z - 12; v.rotY = 0; v.load = 1; renderVehicles3D();
    window.__tr = v; const back = { x: v.x - 4 * HV_U, z: v.z };
    return { back0: +getAnalyticalGroundHeight(back.x, back.z).toFixed(3) };
  }, P);
  const tip = h.ev(() => truckTip(window.__tr, 2.2));
  await h.wait(2400); await shot('earth-truck-tipping', [P.x - 30, 6, P.z - 2, P.x - 18, P.z - 12]);
  const back = await tip;
  const tr2 = await h.ev(b => ({ back1: +getAnalyticalGroundHeight(b.x, b.z).toFixed(3) }), back);
  console.log('TRUCK', JSON.stringify({ ...tr, ...tr2 }));
  await shot('earth-truck-pile', [P.x - 30, 6, P.z - 2, P.x - 18, P.z - 12]);
  // --- save and reload
  await h.ev(() => savePersistentBrainStateNow()); await h.wait(1500);
  await page.reload({ timeout: 400000 }); await h.wait(8000);
  console.log('RELOAD', JSON.stringify(await h.ev(P => ({ patches: state.worldEdits.filter(e => e.type === 'earth').length, mid: +getAnalyticalGroundHeight(P.x, P.z).toFixed(3), dug: +getAnalyticalGroundHeight(P.x + 6.4, P.z - 9).toFixed(3) }), P)));
};
