// node pix.cjs <_site> <out prefix> <vehicle name> [skin,skin]   climbing in and out, three moments each way, two views
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { serve } = require('/home/user/Kelo-bot-1/scripts/perf-lib.cjs');
const [,, SITE, OUT, NAME, SK = ',ember,spark'] = process.argv;
(async () => {
  const srv = await serve(path.resolve(SITE)), b = await chromium.launch(), p = await b.newPage({ viewport: { width: 700, height: 800 } }), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('kelo-graphics', 'high');
    const pn = performance.now.bind(performance), dn = Date.now, raf = requestAnimationFrame.bind(window); window.__off = 0; window.__pn = pn; performance.now = () => pn() - window.__off; Date.now = () => Math.round(dn() - window.__off); window.requestAnimationFrame = f => raf(t => f(t - window.__off));
    const iv = () => { try { state.isBusy = true; } catch (e) {} requestAnimationFrame(iv); }; requestAnimationFrame(iv); });
  await p.goto(`http://127.0.0.1:${srv.address().port}/`, { timeout: 180000, waitUntil: 'commit' });
  await p.waitForFunction(() => typeof renderer !== 'undefined' && renderer && renderer.info.render.frame > 5 && typeof wnBoard === 'function' && typeof keloCabOf === 'function', null, { timeout: 240000 });
  for (const skin of SK.split(',')) {
    const r = await p.evaluate(async ({ NAME, skin }) => {
      const wait = ms => new Promise(r => setTimeout(r, ms)), out = { info: [] };
      if (!window.__set) { window.__set = true; decideNextAction = async () => {}; getStuckInSnow = async () => {}; const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour: 11, isNight: false }; }; window.__rw = renderWorld; renderWorld = () => {};
        ensureCalendar().startDayOfYear = 195; currentSeason = () => 'Summer'; if (typeof weatherState !== 'undefined') try { weatherState.kind = 'clear'; } catch (e) {} applySeasonLook('Summer'); for (let i = 0; i < 12; i++) if (typeof seasonSnowStep === 'function') seasonSnowStep(2);
        let v = state.vehicles.find(o => o.name === NAME); if (!v) { state.toolInventory.push(NAME); v = registerVehicle(NAME); } const k = knowHowRule(NAME); state.knowHow = state.knowHow || {}; if (k) state.knowHow[k.key] = { at: Date.now(), done: true, learned: true }; readyToOperate = () => true; window.__v = v; Object.assign(v, { x: 63.5, z: -44, rotY: 1.776, fuel: 95, wear: 0 }); renderVehicles3D();
        for (let i = 0; i < 100; i++) { const m = vehicleMeshes[v.id]; let ok = false; if (m) m.traverse(o => { if (o.userData.vglb) ok = true; }); if (ok) break; await wait(200); } await wait(2500); }
      const v = window.__v; Object.assign(v, { x: 63.5, z: -44, rotY: 1.776 }); renderVehicles3D();
      state.skins = { owned: skin ? [skin] : [], equipped: skin || null, purchases: [] }; if (skin) await keloWearSoon(skin); await wait(500); out.skin = keloSkinBuilt && keloSkinBuilt.skin; state.health = state.fullness = 100;
      const s = boardingSpot(v), n = { x: s.x - v.x, z: s.z - v.z }; state.riding = null; Object.assign(state.botPos, { x: s.x, z: s.z }); state.targetPos = { ...state.botPos }; keloGroup.position.x = s.x; keloGroup.position.z = s.z; await wait(800);
      const m = vehicleMeshes[v.id], P = new THREE.Vector3(), W = o => o.getWorldPosition(new THREE.Vector3());
      let view = 0; exploreCameraUpdate = () => { const k = W(keloGroup).add(P.set(0, 1.5, 0).clone()), out1 = new THREE.Vector3(0, 0, 1).applyQuaternion(m.quaternion), side = Math.sign(out1.dot(new THREE.Vector3(n.x, 0, n.z))) || 1, a = out1.multiplyScalar(side), f = new THREE.Vector3(1, 0, 0).applyQuaternion(m.quaternion); camera.position.copy(k).addScaledVector(a, view ? 2.6 : 5.2).addScaledVector(f, view ? -4.6 : 1.2); camera.position.y += view ? 0.6 : 0.3; controls.target.copy(k); camera.lookAt(k); return true; };
      const snap0 = () => { const t = __pn(), u = []; for (view = 0; view < 2; view++) { for (let i = 0; i < 2; i++) { exploreCameraUpdate(); camera.updateMatrixWorld(); window.__rw(); } u.push(renderer.domElement.toDataURL('image/jpeg', 0.9)); } window.__off += __pn() - t; return u; };
      const C = keloCabOf(m), tell = tag => { const g = C && C.grab ? W(C.grab) : null, d = s => (s === 'l' ? keloLeftHand : keloRightHand).localToWorld(P.set(0, -KELO_PALM, 0)).clone(); const st = (C ? C.steps || [] : []).map(q => (q && q.isObject3D ? W(q) : q && C.A && C.A[q] ? C.wrap.localToWorld(C.A[q].clone()) : null)).filter(Boolean); const ft = [keloLeftFoot, keloRightFoot].map(W).map(f => { const L = st.map(q => +f.distanceTo(q).toFixed(2)); return [+(f.y - getAnalyticalGroundHeight(f.x, f.z)).toFixed(2), Math.min(9, ...L)]; }); out.info.push([tag, 'grab ' + (g ? [d('l').distanceTo(g), d('r').distanceTo(g)].map(q => (q / 1.6 * 100).toFixed(0)) : '-'), 'held l,r ' + keloCabHoldsBar('l') + ',' + keloCabHoldsBar('r'), 'feet h,step ' + JSON.stringify(ft)]); };
      const seg = d => { if (!C || !C.bar) return null; const h = (d === 'l' ? keloLeftHand : keloRightHand).localToWorld(new THREE.Vector3(0, -KELO_PALM, 0)); let best = 9; for (const B of [C.bar, C.bar2]) if (B) { const a = W(B[0]), e = W(B[1]).sub(a), t = Math.max(0, Math.min(1, h.clone().sub(a).dot(e) / e.lengthSq())); best = Math.min(best, h.distanceTo(a.addScaledVector(e, t))); } return +(best / 1.6 * 100).toFixed(0); };
      const watch = dir => { let on = true, nx = 0; (function f() { if (!on) return; if (typeof vehClimb !== 'undefined' && vehClimb && vehClimb.dir === dir) { const u = vehClimbU(vehClimb); if (u >= nx) { nx = u + 0.04; out.info.push([dir + ' ' + u.toFixed(2) + ' ' + ['l', 'r'].map(h => (keloCabHoldsBar(h) ? '*' : '') + seg(h)).join(',')]); } } requestAnimationFrame(f); })(); return () => { on = false; }; }; const snap = () => [];
      let off = watch('in'); out.board = await wnBoard(v); await wait(3500); off(); const q = snap(); out.seatv0 = q[0]; out.seatv1 = q[1];
      off = watch('out'); await wnPark(v); await wait(3500); off(); return out;
    }, { NAME, skin });
    for (const k in r) if (/^data:/.test(r[k])) fs.writeFileSync(`${OUT}-${skin || 'classic'}-${k}.jpg`, Buffer.from(r[k].split(',')[1], 'base64'));
    console.log(NAME.slice(0, 24), r.skin || 'classic', 'board', r.board, 'errors', errs.length, errs.slice(0, 2)); r.info.forEach(i => process.stdout.write(i[0] + ' | '));
  }
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
