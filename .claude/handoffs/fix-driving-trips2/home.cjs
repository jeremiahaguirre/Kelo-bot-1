// The e-scooter's homecoming, 48 of them: h0 to h7, six each. Odd angle steps: `far` ridden in from 8 to 14 u, `near` left 1.7 to 3.8 u from the dock, any heading.
const play = async ({ step, arg, wait, free, own, S }) => {
  readyToOperate = () => true; getStuckInSnow = async () => {}; checkSnowStuck = () => {}; scheduleReturnHome = () => {}; noticeNewPlaces = async () => {}; browseInternet = async () => {};
  state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: Date.now(), plant: Date.now() }); state.knowHow = state.knowHow || {};
  const REG = async n => { let v = state.vehicles.find(o => o.name === n); if (!v) { state.toolInventory.push(n); v = registerVehicle(n); } if (!v) return null; const r = knowHowRule(n); if (r) state.knowHow[r.key] = { at: 1 }; renderVehicles3D(); for (let i = 0; i < 200 && !vehicleMeshes[v.id]; i++) await wait(100); v.fuel = 100; return v; };
  const put = (v, x, z, r) => { Object.assign(v, { x, z, rotY: r }); renderVehicles3D(); const m = vehicleMeshes[v.id]; m.position.set(x, typeof vehicleGroundY === 'function' ? vehicleGroundY(v) : m.position.y, z); m.rotation.y = r; };
  const D = SCOOTER_DOCK, sc = findScooter() || await REG(SCOOTER_NAME), f2 = n => +n.toFixed(2);
  scooterPushTriedAt = Date.now() + 1e9; await free(); await REG(sc.name); await wait(20000); await free();
  if (arg.by) { const a = await REG('A bicycle'), b = await REG('A mountain bike'); put(a, 23.6, 6.9, 0.3); put(b, 18.7, 6.6, 1.4); try { const M = pushTools.pallettruck; if (M) { pushStandAt(M, { x: 24.6, z: 9.2, ry: 0.6 }); pushObstacle(M, true); } S.note = M ? 'pt' : 'no pallet truck'; } catch (e) { S.note = 'pt ' + e.message; } await wait(2000); }
  const dice = k => { const t = Math.sin(k * 127.1 + 311.7) * 43758.5453; return t - Math.floor(t); };
  let info = null, tr = []; { const ro = scooterRollOn; scooterRollOn = async v => { const b = state.botPos; info = `roll: he ${f2(b.x)},${f2(b.z)} turned ${f2(state.botRotY)} it ${f2(v.x)},${f2(v.z)},${f2(v.rotY)}`; const t = performance.now(), r = await ro(v); info += ` ${r} in ${Math.round(performance.now() - t)} ms`; return r; }; }
  if (arg.trace) { let n = 0; keloFrameHooks.push({ fn: () => { if (!scooterPushing || ++n % 3) return; const b = state.botPos, c = scooterPushing; tr.push([f2(b.x), f2(b.z), f2(state.botRotY), '|', f2(c.x), f2(c.z), '>', f2(state.targetPos.x), f2(state.targetPos.z), 'path', (currentPath || []).slice(0, 4).map(q => f2(q.x) + ',' + f2(q.z)).join(' ')].join(' ')); } }); window.__cut = 9000; }
  const clear = (x, z) => obstacleClearAt(x, z, 0.9) && !(typeof drvBadGround === 'function' && drvBadGround(x, z)) && getIslandGroundHeight(x, z) > WATER_LEVEL + 0.15 && !(typeof vsDrawnNear === 'function' && vsDrawnNear(x, z, 0.8));
  for (let i = arg.k; i < 48; i += 8) { if (arg.only !== undefined && arg.only !== i) continue;
    const near = i >= 24, n = i % 24, h = dice(i + 1) * 2 * Math.PI - Math.PI; let p = null;
    for (let j = 0; j < 60 && !p; j++) { const a = (n + (j ? (dice(i * 61 + j) - 0.5) * (1 + j / 5) : 0)) * Math.PI / 12, r = near ? 1.7 + 2.1 * dice(i * 7 + j) : 8 + 6 * dice(i * 7 + j), x = D.x + Math.cos(a) * r, z = D.z + 1 + Math.sin(a) * r; if (clear(x, z)) p = { x, z }; }
    if (!p) { await step('home ' + i, async () => 'false: no place'); continue; }
    S.step = 'setup'; await free(); state.riding = null; Object.assign(sc, { plugged: false, charge: 90, fuel: 90, wear: 0, broken: null }); if (scooterDockGroup) scooterCableAt(0); put(sc, p.x, p.z, h); scooterDockShow(sc);
    const b = boardingSpot(sc); state.botPos = { x: b.x, z: b.z }; state.targetPos = { ...state.botPos }; await wait(2500); info = null;
    await step(`home ${i} ${near ? 'near' : 'far'} ${f2(p.x)},${f2(p.z)},${f2(h)}`, async () => { const t = performance.now(); const ok = await scooterRideHome(sc, "Bringing the e-scooter home"); const there = Math.hypot(sc.x - D.x, sc.z - D.z) < 0.1 && Math.abs(Math.sin(sc.rotY - D.rotY)) < 0.05 && Math.cos(sc.rotY - D.rotY) > 0 && sc.plugged; return `${ok && there ? 'docked' : 'false:'} ${ok} ${((performance.now() - t) / 1000).toFixed(1)} s, ${info}, ${f2(sc.x)},${f2(sc.z)} ${S.note || ''} ${arg.trace ? '\n' + tr.join('\n') : ''}`; }, 240000);
    await wait(500); }
};
for (let k = 0; k < 8; k++) { module.exports['h' + k] = { play, arg: { k }, extra: true, max: 900, game: 1500 }; module.exports['b' + k] = { play, arg: { k, by: true }, extra: true, max: 900, game: 1500 }; }
if (process.env.ONLY) for (const k in module.exports) module.exports[k].arg.only = +process.env.ONLY;
if (process.env.TRACE) for (const k in module.exports) module.exports[k].arg.trace = 1;
