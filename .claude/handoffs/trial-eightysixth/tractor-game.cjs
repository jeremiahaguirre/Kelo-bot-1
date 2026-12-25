// S=<scratch with farm.json> node tractor-game.cjs <_site> <out prefix>   The big tractor in the yard on High, same spot, same light: door shut, then Kelo climbing in by its door
// (the page's clock stands still while a picture is drawn, so the climb goes on where it was)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { serve } = require('../../../scripts/perf-lib.cjs');
const [,, SITE, OUT] = process.argv, W = 1200, H = 1000;
(async () => {
  const srv = await serve(path.resolve(SITE)), b = await chromium.launch(), p = await b.newPage({ viewport: { width: W, height: H } }), errs = []; p.on('pageerror', e => errs.push(e.message));
  const save = JSON.parse(fs.readFileSync(process.env.S + '/farm.json'));
  await p.addInitScript(s => { for (const k in s) localStorage.setItem(k, s[k]); localStorage.setItem('kelo-graphics', 'high');
    const pn = performance.now.bind(performance), dn = Date.now, raf = requestAnimationFrame.bind(window); window.__off = 0; window.__pn = pn; performance.now = () => pn() - window.__off; Date.now = () => Math.round(dn() - window.__off); window.requestAnimationFrame = f => raf(t => f(t - window.__off));
    const iv = () => { try { state.isBusy = true; } catch (e) {} requestAnimationFrame(iv); }; requestAnimationFrame(iv); }, save);
  await p.goto(`http://127.0.0.1:${srv.address().port}/`, { timeout: 120000, waitUntil: 'commit' });
  await p.waitForFunction(() => typeof renderer !== 'undefined' && renderer && renderer.info.render.frame > 5 && typeof farmSite === 'function' && farmSite(), null, { timeout: 120000 });
  const shots = await p.evaluate(async SKIN => {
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
    const G = getAnalyticalGroundHeight, side = Math.sign(s0.z - v.z) || -1; exploreCameraUpdate = () => { const x = v.x + 5.5, z = v.z + side * 11.5; camera.position.set(x, G(x, z) + 4.2, z); controls.target.set(v.x + 0.3, G(v.x, v.z) + 2.9, v.z); camera.lookAt(controls.target); return true; };
    for (const k in farmImplMeshes) farmImplMeshes[k].visible = false; const snap = () => { const t = __pn(); for (let i = 0; i < 3; i++) { exploreCameraUpdate(); camera.updateMatrixWorld(); rw(); } const u = renderer.domElement.toDataURL('image/jpeg', 0.93); window.__off += __pn() - t; return u; };
    if (SKIN) { state.skins = { owned: [SKIN], equipped: SKIN, purchases: [] }; await keloWearSoon(SKIN); } out.skin = keloSkinBuilt && keloSkinBuilt.skin;
    keloGroup.visible = false; await wait(1500); out.shut = snap(); keloGroup.visible = true;
    put(q); await wait(500); let k = 0, last = -9; const y0 = keloGroup.position.y; out.info = [];
    let on = true; (function f() { if (!on) return; const h = keloGroup.position.y - y0; if (k < 7 && h > last + 0.35 && h > 0.3 && state.riding) { last = h; const d = vehicleMeshes[v.id].userData.door; out.info.push([k, +h.toFixed(2), d ? +d.rotation.y.toFixed(2) : null]); out['climb' + k++] = snap(); } requestAnimationFrame(f); })();
    out.board = await farmBoard(v); await wait(1500); out.seat = snap(); on = false; await wait(100);
    on = true; k = 0; last = 99; const top = keloGroup.position.y - y0; (function f() { if (!on) return; const h = keloGroup.position.y - y0; if (k < 7 && h < last - 0.35 && h < top - 0.3) { last = h; out.info.push(['down', k, +h.toFixed(2)]); out['down' + k++] = snap(); } requestAnimationFrame(f); })();
    await farmUnboard(v); await wait(1200); on = false; out.end = [state.botPos.x - v.x, state.botPos.z - v.z].map(q => q.toFixed(2)) + ' riding ' + state.riding; out.ground = snap(); return out;
  }, process.env.SKIN || '');
  for (const k in shots) if (/^data:/.test(shots[k])) fs.writeFileSync(`${OUT}-${k}.jpg`, Buffer.from(shots[k].split(',')[1], 'base64')); console.log(JSON.stringify(shots.info), shots.skin, shots.board, shots.end, 'errors', errs.length, errs.slice(0, 2));
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
