// S=<scratch with farm.json> node tractor-hands.cjs <_site> [skin id]   Both palms against both handrails of the big tractor, every frame of his climb in and out (cm at real size)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { serve } = require('../../../scripts/perf-lib.cjs');
const [,, SITE, SKIN] = process.argv;
(async () => {
  const srv = await serve(path.resolve(SITE)), b = await chromium.launch(), p = await b.newPage({ viewport: { width: 480, height: 300 } }), errs = []; p.on('pageerror', e => errs.push(e.message));
  const save = JSON.parse(fs.readFileSync(process.env.S + '/farm.json'));
  await p.addInitScript(s => { for (const k in s) localStorage.setItem(k, s[k]); localStorage.setItem('kelo-graphics', 'low'); const iv = () => { try { state.isBusy = true; } catch (e) {} requestAnimationFrame(iv); }; requestAnimationFrame(iv); }, save);
  await p.goto(`http://127.0.0.1:${srv.address().port}/`, { timeout: 120000, waitUntil: 'commit' });
  await p.waitForFunction(() => typeof renderer !== 'undefined' && renderer && renderer.info.render.frame > 5 && typeof farmSite === 'function' && farmSite(), null, { timeout: 120000 });
  const out = await p.evaluate(async (SKIN) => {
    const wait = ms => new Promise(r => setTimeout(r, ms)); decideNextAction = async () => {}; renderWorld = () => { scene.updateMatrixWorld(); };
    if (SKIN && typeof applyKeloSkin === 'function') { applyKeloSkin(SKIN); await wait(3000); }
    if (!farmMachineOf('bigtractor')) { const c = FARM_MACHINES.bigtractor; state.belongings.push({ name: c.ask, category: 'vehicle', at: Date.now() }); registerVehicle(c.ask); }
    const v = farmMachineOf('bigtractor'), at = farmWorld(47, 24); Object.assign(v, { x: at.x, z: at.z, rotY: Math.PI, fuel: 95, wear: 0 }); state.knowHow.farmbigtractor = { at: Date.now(), done: true, learned: true }; state.health = state.fullness = 100;
    const s0 = boardingSpot(v); Object.assign(state.botPos, s0); state.targetPos = { ...s0 }; keloGroup.position.x = s0.x; keloGroup.position.z = s0.z; renderVehicles3D();
    let C = null; for (let i = 0; i < 150 && !(C = keloCabOf(vehicleMeshes[v.id])); i++) await wait(100); await wait(1500); const s1 = boardingSpot(v); Object.assign(state.botPos, s1); state.targetPos = { ...s1 }; await wait(800);
    const F = C.A.floor_heel.y / 1.6, rx = Math.abs(C.A.step_5.z / 1.6 + .98) < .005 && Math.abs(C.A.step_1.z / 1.6 + .98) < .02 ? -.85 : -.97;
    const RAIL = { front: [[-.30, 1.20, -1.115], [-.30, 2.45, -1.03], [-.30, 2.98, -.92], [-.30, 3.04, -.85]], rear: window.REAR || [[rx, F - .03, -1.10], [rx, F + .92, -1.10], [rx - .06, F + .98, -.98], [-1.24, F + .98, -.87]] };
    if (C.bar2) for (const [k, bar] of [['front', C.bar], ['rear', C.bar2]]) RAIL[k] = bar.map(o => { const q = C.wrap.worldToLocal(o.getWorldPosition(new THREE.Vector3())); return [q.x / 1.6, q.y / 1.6, q.z / 1.6]; });
    const W = {}; for (const k in RAIL) W[k] = RAIL[k].map(q => C.wrap.localToWorld(new THREE.Vector3(...q).multiplyScalar(1.6)));
    const seg = (P, a, b) => { const d = b.clone().sub(a), t = Math.max(0, Math.min(1, P.clone().sub(a).dot(d) / d.lengthSq())); return a.clone().addScaledVector(d, t).distanceTo(P); };
    const far = (P, R) => { let m = 9; for (let i = 0; i + 1 < R.length; i++) m = Math.min(m, seg(P, R[i], R[i + 1])); return Math.round(m / 1.6 * 100); };
    const palm = (h, e) => { const a = new THREE.Vector3().setFromMatrixPosition(h.matrixWorld), c = new THREE.Vector3().setFromMatrixPosition(e.matrixWorld); return a.add(a.clone().sub(c).normalize().multiplyScalar(KELO_PALM * keloGroup.scale.x)); };
    const rows = { in: [], out: [] }, y0 = getAnalyticalGroundHeight(v.x, v.z); let dir = 'in', last = null, on = true;
    // (vehicle left/right: his keloLeft* limbs are his driver's right, js/kelo-cab.js)
    (function f() { if (!on) return; const cur = keloClip.cur, ph = cur && cur.A.name === 'drive' ? cur.phase : '-', u = cur && cur.clip ? cur.t / cur.clip.d : 0;
      if (ph === dir || vehClimb) { const a = palm(keloLeftHand, keloLeftElbow), c = palm(keloRightHand, keloRightElbow), t = performance.now(), foot = Math.min(...[keloLeftFoot, keloRightFoot].map(q => new THREE.Vector3().setFromMatrixPosition(q.matrixWorld).y)) - y0; const mv = last ? [a, c].map((q, i) => Math.round(q.distanceTo(last[i]) / 1.6 * 100)) : [0, 0]; last = [a, c]; rows[dir].push([+u.toFixed(2), Math.round((keloGroup.position.y - y0) / 1.6 * 100), [far(a, W.front), far(a, W.rear)], [far(c, W.front), far(c, W.rear)], mv, Math.round(foot / 1.6 * 100)]); } else last = null; requestAnimationFrame(f); })();
    const ok = await farmBoard(v); await wait(2500); dir = 'out'; last = null; await farmUnboard(v); await wait(800); on = false;
    return { ok, F, rx, side: C.side, door: C.door, steps: C.steps.length, rows };
  }, SKIN);
  console.log(SITE, JSON.stringify({ ok: out.ok, F: out.F, rearx: out.rx, door: out.door, steps: out.steps }), 'errors', errs.length, errs.slice(0, 2));
  for (const d of ['in', 'out']) { const r = out.rows[d], mid = r.filter(q => q[5] > 12 && q[1] > 15 && q[1] < 199), hold = q => Math.min(...q[2], ...q[3]) <= 20;
    console.log(d, 'frames', r.length, 'on the steps', mid.length, 'none within 20:', mid.filter(q => !hold(q)).length, 'at root cm', JSON.stringify([...new Set(mid.filter(q => !hold(q)).map(q => q[1]))]), 'both', mid.filter(q => q[2][1] <= 20 && q[3][0] <= 20).length, 'max palm move cm', Math.max(...r.map(q => q[4][0])), Math.max(...r.map(q => q[4][1])));
    console.log(' u | root cm | left* to front,rear | right* to front,rear | move | low foot'); const st = Math.max(1, Math.floor(r.length / 26)); for (let i = 0; i < r.length; i += st) console.log('', r[i].map(q => Array.isArray(q) ? q.join(',') : q).join(' | ')); }
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
