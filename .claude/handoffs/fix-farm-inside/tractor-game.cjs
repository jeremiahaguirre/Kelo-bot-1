// S=<scratch with farm.json> node tractor-game.cjs <_site> <out prefix>   The big tractor in the yard on High, same spot, same light: door shut, then Kelo climbing in by its door
// (the page's clock stands still while a picture is drawn, so the climb goes on where it was)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { serve } = require('../../../scripts/perf-lib.cjs');
const [,, SITE, OUT] = process.argv, W = 1280, H = 800;
(async () => {
  const srv = await serve(path.resolve(SITE)), b = await chromium.launch(), p = await b.newPage({ viewport: { width: W, height: H } }), errs = []; p.on('pageerror', e => errs.push(e.message));
  const save = JSON.parse(fs.readFileSync(process.env.S + '/farm.json'));
  await p.addInitScript(s => { for (const k in s) localStorage.setItem(k, s[k]); localStorage.setItem('kelo-graphics', 'high');
    const pn = performance.now.bind(performance), dn = Date.now, raf = requestAnimationFrame.bind(window); window.__off = 0; window.__pn = pn; performance.now = () => pn() - window.__off; Date.now = () => Math.round(dn() - window.__off); window.requestAnimationFrame = f => raf(t => f(t - window.__off));
    const iv = () => { try { state.isBusy = true; } catch (e) {} requestAnimationFrame(iv); }; requestAnimationFrame(iv); }, save);
  await p.goto(`http://127.0.0.1:${srv.address().port}/`, { timeout: 120000, waitUntil: 'commit' });
  await p.waitForFunction(() => typeof renderer !== 'undefined' && renderer && renderer.info.render.frame > 5 && typeof farmSite === 'function' && farmSite(), null, { timeout: 120000 });
  const shots = await p.evaluate(async CLOSE => {
    const wait = ms => new Promise(r => setTimeout(r, ms)), out = {}; decideNextAction = async () => {};
    { const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour: 11, isNight: false }; }; }
    const rw = renderWorld; renderWorld = () => {};
    ensureCalendar().startDayOfYear = 195; currentSeason = () => 'Summer'; if (typeof weatherState !== 'undefined') try { weatherState.kind = 'clear'; } catch (e) {} applySeasonLook('Summer'); for (let i = 0; i < 12; i++) if (typeof seasonSnowStep === 'function') seasonSnowStep(2);
    if (!farmMachineOf('bigtractor')) { const c = FARM_MACHINES.bigtractor; state.belongings.push({ name: c.ask, category: 'vehicle', at: Date.now() }); registerVehicle(c.ask); }
    const v = farmMachineOf('bigtractor'), at = farmWorld(47, 24); Object.assign(v, { x: at.x, z: at.z, rotY: Math.PI, fuel: 95, wear: 0 }); state.knowHow.farmbigtractor = { at: Date.now(), done: true, learned: true }; state.health = state.fullness = 100;
    const spot = () => boardingSpot(v), s0 = spot(), n = { x: (s0.x - v.x), z: (s0.z - v.z) }, l = Math.hypot(n.x, n.z);
    const q = { x: s0.x + n.x / l * 2, z: s0.z + n.z / l * 2 }; const put = c => { Object.assign(state.botPos, c); state.targetPos = { ...c }; keloGroup.position.x = c.x; keloGroup.position.z = c.z; };
    put({ x: q.x - 9, z: q.z + 6 }); renderVehicles3D();
    // (wait till the Blender file is in)
    for (let i = 0; i < 100; i++) { const m = vehicleMeshes[v.id]; let ok = false; if (m) m.traverse(o => { if (o.userData.vglb) ok = true; }); if (ok) break; await wait(200); } await wait(2500);
    const G = getAnalyticalGroundHeight, side = Math.sign(s0.z - v.z) || -1; exploreCameraUpdate = () => { if (window.CLOSE && k > 0) { const K = keloGroup.position; camera.position.set(K.x + 1.4, K.y + 3.2, K.z + side * 3.2); controls.target.set(K.x, K.y + 1.9, K.z); camera.lookAt(controls.target); return true; }
      const x = v.x + 5.5, z = v.z + side * 11.5; camera.position.set(x, G(x, z) + 4.2, z); controls.target.set(v.x + 0.3, G(v.x, v.z) + 2.9, v.z); camera.lookAt(controls.target); return true; };
    for (const k in farmImplMeshes) farmImplMeshes[k].visible = false; const snap = () => { const t = __pn(); for (let i = 0; i < 3; i++) { exploreCameraUpdate(); camera.updateMatrixWorld(); rw(); } const u = renderer.domElement.toDataURL('image/jpeg', 0.93); window.__off += __pn() - t; return u; };
    let k = 0, last = -9; keloGroup.visible = false; await wait(1500); out.shut = snap(); keloGroup.visible = true;
    put(q); await wait(500); window.CLOSE = CLOSE; last = -9; const y0 = keloGroup.position.y; out.info = [];
    let on = true; (function f() { if (!on) return; const h = keloGroup.position.y - y0; if (k < 7 && h > last + 0.35 && h > 0.3 && state.riding) { last = h; const d = vehicleMeshes[v.id].userData.door; out.info.push([k, +h.toFixed(2), d ? +d.rotation.y.toFixed(2) : null]); out['climb' + k++] = snap();
      const C = keloCabOf(vehicleMeshes[v.id]), V = o => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld), L = q => C.wrap.worldToLocal(q.clone()).toArray().map(n => +(n / 1.6).toFixed(3)); if (C.bar2) out.info.push(['l hand', L(V(keloLeftHand)), 'elbow', L(V(keloLeftElbow)), 'shoulder', L(V(keloLeftArm)), 'want', L(keloCabGrabPoint(C, 'l', new THREE.Vector3())), 'reach', L(keloIK.reachPosL), +keloIK.reachWL.toFixed(2)], ['r hand', L(V(keloRightHand)), 'want', L(keloCabGrabPoint(C, 'r', new THREE.Vector3())), 'reach', L(keloIK.reachPosR), +keloIK.reachWR.toFixed(2)]); } requestAnimationFrame(f); })();
    out.board = await farmBoard(v); await wait(300); on = false;
    // (where the drawn rails are, and the lines his hands are led along)
    const C = keloCabOf(vehicleMeshes[v.id]); C.wrap.updateMatrixWorld(true); if (C.bar2) { const V = new THREE.Vector3(), rows = [C.bar, C.bar2].map(b => { const [a, c] = b.map(o => C.wrap.worldToLocal(o.getWorldPosition(new THREE.Vector3()))); return [.1, .5, .9].map(t => { const q = a.clone().lerp(c, t); let m = 9, at = null; C.wrap.traverse(o => { const P = o.isMesh && o.geometry.attributes.position; if (P) for (let i = 0; i < P.count; i++) { V.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); C.wrap.worldToLocal(V); if (Math.abs(V.y - q.y) < .12 && V.distanceTo(q) < m) { m = V.distanceTo(q); at = [V.x, V.y, V.z].map(n => +(n / 1.6).toFixed(3)); } } }); return [[q.x, q.y, q.z].map(n => +(n / 1.6).toFixed(3)), at]; }); }); out.info.push(rows); }
    return out;
  }, Boolean(process.env.CLOSE));
  for (const k in shots) if (/^data:/.test(shots[k])) fs.writeFileSync(`${OUT}-${k}.jpg`, Buffer.from(shots[k].split(',')[1], 'base64')); console.log(JSON.stringify(shots.info), shots.board, 'errors', errs.length, errs.slice(0, 2));
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
