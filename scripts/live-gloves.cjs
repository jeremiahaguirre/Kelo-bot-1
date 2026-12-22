// Live check of the welding gloves (js/weldgloves.js, BUG-78) in the built game: at the welder he puts both on, holds
// and grips the gun, and takes them off. Every rendered frame: each finger joint and fingertip of his against the
// glove's skin round it, how far a glove's points move, the holding hand's palm to the leather it holds. Close pictures.
//   npm run build:site && node scripts/live-gloves.cjs <shots dir>
// Setup (said in every report): he is stood at the welder's front in the Workshop, the rig set up, free will and shadows off;
// everything is updated and drawn by the game's own frame, stepped at 30 frames a second of game clock.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.SITE || path.join(__dirname, '..', '_site'), PORT = +(process.env.PORT || 8971), SHOTS = process.argv[2] || '';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
server.listen(PORT, async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 240, height: 160 } })).newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message)); if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  await p.goto(`http://localhost:${PORT}/`, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof weldRig !== 'undefined' && typeof keloGroup !== 'undefined' && keloGroup && typeof buildWorkshop3D === 'function', null, { timeout: 60000 }); await p.waitForTimeout(+(process.env.SETTLE_MS || 9000));
  await p.exposeFunction('__shot', (name, url) => fs.writeFileSync(path.join(SHOTS, name + '.jpg'), Buffer.from(url.split(',')[1], 'base64')));
  const t0 = Date.now();
  const out = await p.evaluate(async shots => {
    decideNextAction = async () => {}; state.isBusy = true; state.isWalking = false;
    renderer.shadowMap.enabled = false; scene.traverse(o => { if (o.isLight) o.castShadow = false; });
    if (!wsGroup) buildWorkshop3D();
    const s = weldSetupState(), ask = 'A pair of leather welding gloves'; if (!hasItem(/welding gloves/i)) state.toolInventory.push(ask);
    Object.assign(s, { cylinder: 'A 75/25 argon-CO2 shielding gas cylinder', wire: 'A spool of ER70S-6 MIG wire (0.030 inch)', regulator: true, hoses: { gas: true, gun: true, clamp: true }, flow: 25, hoodAt: 'cart', glovesAt: 'cart' });
    syncWeldRig(); for (let i = 0; i < 100 && !weldGloves.left; i++) await new Promise(r => setTimeout(r, 200));
    if (!weldGloves.left) return { failed: 'gloves never loaded' };
    const w = weldLocal(WELD_SPOTS.front.x, 0, WELD_SPOTS.front.z), gy = weldStudio.gy;
    const hold = () => { state.botPos = { x: w.x, z: w.z }; state.targetPos = { x: w.x, z: w.z }; state.botAltitudeY = gy; state.botRotY = Math.PI; state.isWalking = false; };
    weldRig.active = true; weldRig.at = 'front'; weldRig.face = Math.PI; hold();
    // the pictures: his hands from in front and above, lit evenly, 2 a second of his time
    const lamp = new THREE.HemisphereLight(0xffffff, 0x999999, 1.1); let n = 0, phase = '', want = null, nextAt = 0;
    const V = () => new THREE.Vector3(), R = { frames: 0, fingers: {}, step: 0, stepAt: '', held: 0, heldAt: '', ms: [], cuff: {} }, last = { left: null, right: null }, RR = renderer.render.bind(renderer);
    const shoot = (name, look, off, fov = 34) => { const c = new THREE.PerspectiveCamera(fov, 1.5, 0.02, 200); c.position.copy(look).add(off); c.lookAt(look); const q = renderer.getSize(new THREE.Vector2()), pr = renderer.getPixelRatio(); renderer.setPixelRatio(1); renderer.setSize(900, 600, false); scene.add(lamp); RR(scene, c); const u = renderer.domElement.toDataURL('image/jpeg', 0.88); scene.remove(lamp); renderer.setPixelRatio(pr); renderer.setSize(q.x, q.y, false); return window.__shot(name, u); };
    const chest = () => keloGroup.localToWorld(new THREE.Vector3(0, 1.78, 0.55));
    const measure = () => {
      R.frames++; R.ms.push(weldGloves.ms); scene.updateMatrixWorld(true);
      for (const side of ['left', 'right']) {
        const g = weldGloves[side], u = weldGloveHand(side).userData;
        // how far any point of it moved in this frame
        const pts = g.parts.flatMap(q => { const a = q.mesh.geometry.attributes.position.array, o = []; for (let i = 0; i < a.length; i += 60) o.push(a[i] + g.group.position.x, a[i + 1] + g.group.position.y, a[i + 2] + g.group.position.z); return o; });
        if (last[side]) { let m = 0; for (let i = 0; i < pts.length; i += 3) m = Math.max(m, Math.hypot(pts[i] - last[side][i], pts[i + 1] - last[side][i + 1], pts[i + 2] - last[side][i + 2])); if (m > R.step) { R.step = m; R.stepAt = `${phase} ${side} ${g.at} ${g.grab} lie ${g.lie.toFixed(2)} sl ${g.sl.toFixed(2)} d ${g.d.toFixed(2)}`; } }
        last[side] = pts;
        if (g.by && g.hold >= 1 && g.err > R.held) { R.held = g.err; R.heldAt = `${phase} ${side} ${g.grab} lie ${g.lie.toFixed(2)} sl ${g.sl.toFixed(2)} d ${g.d.toFixed(2)}`; }
        if (g.at !== 'on') continue;
        // each finger (its two bones' middles and its tip): the glove's skin goes all round it. Six ways out from the
        // bone, the ray must meet leather; the least distance beyond the finger's own radius is the room, below 0 it shows
        const hide = g.parts.reduce((a, q) => (q.n > a.n ? q : a)).mesh, ray = new THREE.Raycaster(); hide.updateMatrixWorld(true); hide.geometry.boundingSphere.radius = 1;
        if (R.frames % 6) continue;
        [...u.fingers.map(f => [f.base, f.tip, 0.036, 0.032, 0.0145]), [u.thumb, u.thumbTip, 0.03, 0.028, 0.015]].forEach(([a, b, la, lb, r], k) => {
          [[a, la * 0.75, r], [b, lb * 0.4, r * 0.93], [b, lb - 0.0135, r * 0.93]].forEach(([o, l, rad], j) => {
            const c = o.localToWorld(V().set(0, -l, 0));
            for (let q = 0; q < 6; q++) { const d = V().set(Math.cos(q * Math.PI / 3), 0, Math.sin(q * Math.PI / 3)).transformDirection(o.matrixWorld); ray.set(c, d); ray.far = 0.3; const hit = ray.intersectObject(hide)[0], room = hit ? hit.distance - rad : -1; const key = `${k === 3 ? 'thumb' : 'finger' + k}.${j}`; const old = R.fingers[key]; if (!old || room < old[0]) R.fingers[key] = [+room.toFixed(4), side, +u.grip.toFixed(2), phase]; }
          });
        });
      }
    };
    renderer.render = (sc, cam) => { hold(); if (weldRig.active) { try { measure(); } catch (e) { R.err = e.message; } } return RR(sc, cam); };
    const film = async (name, promise) => { phase = name; let done = false, k = 0; promise.then(() => { done = true; }, e => { R.threw = name + ' ' + e.message; done = true; }); while (!done) { await keloNextFrame(); if (shots && performance.now() > nextAt) { nextAt = performance.now() + 420; await shoot(`${name}-${String(++k).padStart(2, '0')}`, chest(), keloGroup.localToWorld(V().set(0.55, 1.05, 2.1)).sub(keloGroup.position)); } } };
    const still = async name => { if (shots) { await keloNextFrame(); await shoot(name, chest(), keloGroup.localToWorld(V().set(0.5, 0.7, 1.5)).sub(keloGroup.position), 30); } };
    if (shots) { await keloNextFrame(); await shoot('0-on-the-welder', weldMark('glovesRest'), V().set(-0.5, 0.9, 0.9), 32); }
    s.glovesAt = 'hands'; const tOn = performance.now(); await film('1-on', weldGlovesOn()); R.onMs = Math.round(performance.now() - tOn);
    // worn: every grip from open to a fist, both hands held out
    phase = '2-worn';
    for (const grip of [0, 0.3, 0.6, 0.87, 1]) { const pose = weldRig.pose = { kind: 'glove', worn: 'right', hold: 'left', arm: 'on', target: v => keloGroup.localToWorld(v.set(-0.3, 1.8, 0.75)), gripWorn: grip, gripHold: grip }; const t = performance.now(); while (performance.now() - t < 900) { pose.gripWorn = pose.gripHold = grip; await keloNextFrame(); } await still(`2-worn-grip-${grip}`); }
    weldRig.pose = null; await weldWait(300); weldRig.holdingGun = true; syncWeldRig(); await weldReach(v => keloGroup.localToWorld(v.set(0.1, 1.75, 0.8)), 600, { grip: 1, keep: true }); await still('3-gun'); weldRig.holdingGun = false; weldRig.pose = null; syncWeldRig();
    const tOff = performance.now(); await film('4-off', weldGlovesOff()); R.offMs = Math.round(performance.now() - tOff); s.glovesAt = 'cart'; syncWeldRig(); await keloNextFrame();
    if (shots) await shoot('5-back-on-the-welder', weldMark('glovesRest'), V().set(-0.5, 0.9, 0.9), 32);
    R.end = ['left', 'right'].map(k => weldGloves[k].at); R.ms.sort((a, b) => a - b); R.ms = { median: +R.ms[R.ms.length >> 1].toFixed(2), max: +R.ms[R.ms.length - 1].toFixed(2) };
    R.stepCm = +(R.step / 1.6 * 100).toFixed(1); R.heldCm = +(R.held / 1.6 * 100).toFixed(1); delete R.step; delete R.held; R.fps = +(R.frames / ((performance.now() - tOn) / 1000)).toFixed(1);
    return R;
  }, Boolean(SHOTS));
  console.log(JSON.stringify(out, null, 1)); console.log('seconds', Math.round((Date.now() - t0) / 1000), 'page errors', errs.length, errs.slice(0, 3).join(' | '));
  await b.close(); server.close();
});
