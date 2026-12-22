// Live check of the welding gloves (js/weldgloves.js, BUG-78) in the built game: at the welder he puts both on, holds
// and grips the gun, and takes them off. Every rendered frame: each finger joint and fingertip of his against the
// glove's skin round it, how far a glove's points move, the holding hand's palm to the leather it holds. Close pictures.
//   npm run build:site && node scripts/live-gloves.cjs <shots dir>
// Setup (said in every report): he is stood at the welder's front in the Workshop, the rig set up, free will and shadows off;
// everything is updated and drawn by the game's own frame, stepped at 30 frames a second of game clock. ONLY=on|stills|off: one part of it (they can run side by side, each on its own PORT).
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.SITE || path.join(__dirname, '..', '_site'), PORT = +(process.env.PORT || 8971), SHOTS = process.argv[2] || '';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
server.listen(PORT, async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 240, height: 160 } })).newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message)); const T0 = Date.now(); p.on('console', m => { if (/^GL /.test(m.text())) console.error(((Date.now() - T0) / 1000).toFixed(0) + 's', m.text()); }); if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  await p.goto(`http://localhost:${PORT}/${process.env.Q || ""}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.waitForFunction(() => { if (typeof decideNextAction !== 'function') return false; decideNextAction = async () => {}; return true; }, null, { timeout: 60000, polling: 20 });
  // (nothing is drawn while he waits: a frame of the whole hall takes a second in software)
  await p.waitForFunction(() => { if (typeof renderer === 'undefined' || !renderer) return false; renderer.shadowMap.enabled = false; window.__RR = renderer.render.bind(renderer); renderer.render = () => {}; setInterval(() => { if (typeof postComposer !== 'undefined' && postComposer) postComposer.render = () => {}; }, 50); return true; }, null, { timeout: 60000, polling: 50 });
  await p.waitForFunction(() => typeof weldRig !== 'undefined' && typeof keloGroup !== 'undefined' && keloGroup && typeof buildWorkshop3D === 'function', null, { timeout: 60000 }); await p.waitForTimeout(+(process.env.SETTLE_MS || 4000));
  await p.exposeFunction('__shot', (name, url) => fs.writeFileSync(path.join(SHOTS, name + '.jpg'), Buffer.from(url.split(',')[1], 'base64')));
  const t0 = Date.now();
  const out = await p.evaluate(async ([shots, only]) => {
    for (let i = 0; i < 400 && (indoorTrip.active || state.isWalking || state.isPracticing || state.isBuilding || !keloIsFree()); i++) await new Promise(r => setTimeout(r, 200)); const busyAt = indoorTrip.active || state.isWalking || !keloIsFree() ? state.moodTitle : null; state.isBusy = true; state.isWalking = false;
    renderer.shadowMap.enabled = false; scene.traverse(o => { if (o.isLight) o.castShadow = false; });
    if (!wsGroup) buildWorkshop3D();
    const s = weldSetupState(), ask = 'A pair of leather welding gloves'; if (!hasItem(/welding gloves/i)) state.toolInventory.push(ask);
    Object.assign(s, { cylinder: 'A 75/25 argon-CO2 shielding gas cylinder', wire: 'A spool of ER70S-6 MIG wire (0.030 inch)', regulator: true, hoses: { gas: true, gun: true, clamp: true }, flow: 25, hoodAt: 'cart', glovesAt: 'cart' });
    console.warn('GL free ' + busyAt); syncWeldRig(); for (let i = 0; i < 100 && !weldGloves.left; i++) await new Promise(r => setTimeout(r, 200));
    if (!weldGloves.left) return { failed: 'gloves never loaded' };
    const w = weldLocal(WELD_SPOTS.gloves.x, 0, WELD_SPOTS.gloves.z), gy = weldStudio.gy;
    const hold = () => { state.botPos = { x: w.x, z: w.z }; state.targetPos = { x: w.x, z: w.z }; state.botAltitudeY = gy; state.botRotY = Math.PI; state.isWalking = false; };
    weldRig.active = true; weldRig.at = 'front'; weldRig.face = Math.PI; hold();
    // the clock goes on 1/30 s for every frame of his, whatever the machine makes of it, so a step in one frame is a real one
    let vt = performance.now(); const epoch = Date.now() - vt, realNow = performance.now.bind(performance); performance.now = () => vt; Date.now = () => Math.round(epoch + vt);
    // the pictures: his hands from in front and above, lit evenly, 2 a second of his time
    const lamp = new THREE.HemisphereLight(0xffffff, 0x999999, 1.1); let n = 0, phase = '', want = null, nextAt = 0;
    const V = () => new THREE.Vector3(), R = { busyAt, frames: 0, fingers: {}, step: 0, stepAt: '', held: 0, heldAt: '', ms: [], cuff: {} }, last = { left: null, right: null }, RR = window.__RR;
    const alone = () => { const keep = new Set([keloGroup, weldRig.group, lamp]), hid = []; scene.children.forEach(o => { if (!keep.has(o) && !o.isLight && o.visible) { o.visible = false; hid.push(o); } }); weldRig.group.children.forEach(o => { if (!/weldGlove/.test(o.name) && o.visible) { o.visible = false; hid.push(o); } }); return hid; };
    const shoot = (name, look, off, fov = 34, bare = false) => { scene.add(lamp); const hid = bare ? alone() : []; const c = new THREE.PerspectiveCamera(fov, 1.5, 0.02, 200); c.position.copy(look).add(off); c.lookAt(look); const q = renderer.getSize(new THREE.Vector2()), pr = renderer.getPixelRatio(); renderer.setPixelRatio(1); renderer.setSize(720, 480, false); RR(scene, c); const u = renderer.domElement.toDataURL('image/jpeg', 0.88); scene.remove(lamp); hid.forEach(o => { o.visible = true; }); renderer.setPixelRatio(pr); renderer.setSize(q.x, q.y, false); return window.__shot(name, u); };
    const side3 = (x, y, z) => V().set(x, y, z).applyAxisAngle(V().set(0, 1, 0), keloGroup.rotation.y);
    const chest = () => keloGroup.localToWorld(new THREE.Vector3(0, 1.38, 0.45));
    const measure = () => {
      R.frames++; R.ms.push(weldGloves.ms); scene.updateMatrixWorld(true);
      for (const side of ['left', 'right']) {
        const g = weldGloves[side], u = weldGloveHand(side).userData;
        // how far any point of it moved in this frame
        const pts = g.parts.flatMap(q => { const a = q.mesh.geometry.attributes.position.array, o = []; for (let i = 0; i < a.length; i += 60) o.push(a[i] + g.group.position.x, a[i + 1] + g.group.position.y, a[i + 2] + g.group.position.z); return o; });
        if (last[side]) { let m = 0; for (let i = 0; i < pts.length; i += 3) m = Math.max(m, Math.hypot(pts[i] - last[side][i], pts[i + 1] - last[side][i + 1], pts[i + 2] - last[side][i + 2])); if (m / 1.6 > 0.08) (R.big = R.big || []).push([+(m / 1.6 * 100).toFixed(0), phase, side, g.at, g.grab, g.lie, g.sl, g.d, g.hold].map(v => typeof v === 'number' ? +v.toFixed(2) : v).join(' ') + ' | body ' + [keloGroup.position.x - w.x, keloGroup.position.y - gy, keloGroup.position.z - w.z, keloGroup.rotation.y, keloBody.rotation.x, vt % 100000 / 1000].map(v => v.toFixed(2)).join(' ') + ' ' + keloAnim.mode + ' ' + (weldRig.pose && weldRig.pose.kind) + ' trip ' + indoorTrip.active + ' ' + (keloClip && keloClip.name || '')); if (m > R.step) { R.step = m; R.stepAt = `${phase} ${side} ${g.at} ${g.grab} lie ${g.lie.toFixed(2)} sl ${g.sl.toFixed(2)} d ${g.d.toFixed(2)}`; } }
        last[side] = pts; if (pts.some(v => !Number.isFinite(v))) R.nan = phase;
        const pw = g.by && weldPalmWorld(V(), weldGloveHand(g.by)); let near = 9; if (pw) for (const q of g.parts) { const a = q.mesh.geometry.attributes.position.array, c = pw.clone().sub(g.group.position); for (let i = 0; i < a.length; i += 3) near = Math.min(near, Math.hypot(a[i] - c.x, a[i + 1] - c.y, a[i + 2] - c.z)); }
        if (g.by && g.hold >= 1 && near > R.held) { R.held = near; R.heldAt = `${phase} ${side} ${g.grab} lie ${g.lie.toFixed(2)} sl ${g.sl.toFixed(2)} d ${g.d.toFixed(2)}`; }
        if (g.at !== 'on') continue;
        // each finger (its two bones' middles and its tip): the glove's skin goes all round it. Six ways out from the
        // bone, there must be leather outside it; the least room beyond the finger's own radius, below 0 (-1: none) it shows
        const hide = g.parts.find(q => q.mesh.name === 'hide').mesh, ray = new THREE.Raycaster(); hide.updateMatrixWorld(true); hide.geometry.boundingSphere = new THREE.Sphere(V(), 2); hide.geometry.boundingBox = null;
        if (R.frames % 6) continue;
        [...u.fingers.map(f => [f.base, f.tip, 0.036, 0.032, 0.0145]), [u.thumb, u.thumbTip, 0.03, 0.028, 0.015]].forEach(([a, b, la, lb, r], k) => {
          [[a, la * 0.75, r], [b, lb * 0.4, r * 0.93], [b, lb - 0.0135, r * 0.93]].forEach(([o, l, rad], j) => {
            const c = o.localToWorld(V().set(0, -l, 0));
            for (let q = 0; q < 6; q++) { const d = V().set(Math.cos(q * Math.PI / 3), 0, Math.sin(q * Math.PI / 3)).transformDirection(o.matrixWorld); ray.set(c, d); ray.far = 0.3; const hits = ray.intersectObject(hide).filter(x => x.distance < (j ? 0.06 : 0.13)), room = hits.length ? hits[hits.length - 1].distance - rad : -1; const key = `${k === 3 ? 'thumb' : 'finger' + k}.${j}`; const old = R.fingers[key]; if (!old || room < old[0]) R.fingers[key] = [+room.toFixed(4), side, +u.grip.toFixed(2), phase]; }
          });
        });
      }
    };
    renderer.render = () => {};   // (the game's own picture is not drawn: only the check's)
    const frame = async () => { hold(); await keloNextFrame(); vt += 1000 / 30; try { measure(); } catch (e) { R.err = e.message; } };
    const forMs = async ms => { const e = vt + ms; while (vt < e) await frame(); };
    const film = async (name, promise) => { phase = name; console.warn('GL film ' + name); let done = false, k = 0; promise.then(() => { done = true; }, e => { R.threw = name + ' ' + e.message; done = true; }); while (!done) { await frame(); if (shots && vt > nextAt) { nextAt = vt + 330; await shoot(`${name}-${String(++k).padStart(2, '0')}`, chest(), side3(0.35, 0.75, 1.45), 42); } } };
    const palmAt = side => weldPalmWorld(V(), weldGloveHand(side));
    const still = async name => { if (shots) { await frame(); await shoot(name + '-back', palmAt('right'), side3(0.45, 0.4, 0.3), 40, true); await shoot(name + '-palm', palmAt('right'), side3(-0.5, 0.15, 0.4), 40, true); } };
    await forMs(900); for (let i = 0; i < 200 && Math.abs(Math.abs(keloGroup.rotation.y) - Math.PI) > 0.01; i++) await frame(); await forMs(300); last.left = last.right = null; R.step = 0; R.big = []; if (shots) await shoot('0-on-the-welder', weldMark('glovesRest'), V().set(-0.35, 0.8, -0.5), 40);
    if (only === 'reload') return R;
    if (only === 'carry') { // (fetched: both in his fist, standing and walking on the spot; lit close-ups)
      s.glovesAt = null; syncWeldRig(); const m = lifeSize(buildItemModel3D(ask, { label: false }), 1.1); setCarriedObject(m, 0); await forMs(1800); await still('0-carried-standing');
      const pick = async n => { await frame(); await shoot(n, palmAt('right').add(V().set(0, -0.15, 0)), side3(0.9, 0.35, 1.3), 34); }; await pick('0-carried-front'); const palm = palmAt('right');
      R.carry = ['left', 'right'].map(k => weldGloves[k].at + ' ' + (Math.min(...weldGloves[k].parts.map(q => { const a = q.mesh.geometry.attributes.position.array; let n = 9; for (let i = 0; i < a.length; i += 3) n = Math.min(n, Math.hypot(a[i] + weldGloves[k].group.position.x - palm.x, a[i + 1] + weldGloves[k].group.position.y - palm.y, a[i + 2] + weldGloves[k].group.position.z - palm.z)); return n; })) / 1.6 * 100).toFixed(1) + ' cm'); return R;
    }
    s.glovesAt = 'hands'; const tOn = performance.now(), real0 = realNow(); if (only && only !== 'on') { weldGlovesSettle('hands'); weldRig.pose = null; await frame(); await frame(); R.big = []; last.left = last.right = null; R.step = 0; } else await film('1-on', weldGlovesOn()); R.onMs = Math.round(performance.now() - tOn);
    // worn: every grip from open to a fist, both hands held out
    console.warn('GL worn ' + R.frames); phase = '2-worn'; await forMs(100);
    if (!only || only === 'stills') { for (const grip of [0, 0.3, 0.6, 0.87, 1]) { const pose = weldRig.pose = { kind: 'glove', worn: 'right', hold: 'left', arm: 'on', target: v => keloGroup.localToWorld(v.set(-0.3, 1.3, 0.5)), gripWorn: grip, gripHold: grip }; await forMs(900); await still(`2-worn-grip-${grip}`); }
    weldRig.pose = null; await forMs(400); weldRig.holdingGun = true; syncWeldRig(); weldRig.pose = { kind: 'reach', target: v => keloGroup.localToWorld(v.set(0.15, 1.3, 0.55)), side: 'right', grip: 1 }; await forMs(1200); await still('3-gun'); weldRig.holdingGun = false; weldRig.pose = null; syncWeldRig(); }
    const tOff = performance.now(); if (!only || only === 'off') await film('4-off', weldGlovesOff()); R.offMs = Math.round(performance.now() - tOff); await forMs(200); console.warn('GL off done'); if (only === 'on') { R.onEnd = ['left', 'right'].map(k => weldGloves[k].at); } else { s.glovesAt = 'cart'; syncWeldRig(); await frame(); }
    if (shots) await shoot('5-back-on-the-welder', weldMark('glovesRest'), V().set(-0.35, 0.8, -0.5), 40);
    console.warn('GL end ' + R.frames); R.end = ['left', 'right'].map(k => weldGloves[k].at); R.ms.sort((a, b) => a - b); R.ms = { median: +R.ms[R.ms.length >> 1].toFixed(2), max: +R.ms[R.ms.length - 1].toFixed(2) };
    R.stepCm = +(R.step / 1.6 * 100).toFixed(1); R.heldCm = +(R.held / 1.6 * 100).toFixed(1); delete R.step; delete R.held; R.fps = +(R.frames / ((realNow() - real0) / 1000)).toFixed(1);
    return R;
  }, [Boolean(SHOTS), process.env.ONLY || '']);
  // (ONLY=reload: he has the gloves and hood on, the page is loaded again: everything lies in its place, nothing is lost)
  if (process.env.ONLY === 'reload') {
    const before = await p.evaluate(() => { const s = weldSetupState(); s.glovesAt = 'hands'; s.hoodAt = 'head'; weldGlovesSettle('hands'); syncWeldRig(); savePersistentBrainState(); return { at: ['left', 'right'].map(k => weldGloves[k].at), owned: state.toolInventory.filter(n => /welding gloves/i.test(n)).length }; });
    await p.waitForTimeout(1500); await p.reload({ waitUntil: 'domcontentloaded', timeout: 90000 }); await p.waitForFunction(() => typeof weldRig !== 'undefined' && weldRig.built && typeof weldGloves !== 'undefined' && weldGloves.left, null, { timeout: 90000 }); await p.waitForTimeout(4000);
    console.log('reload', JSON.stringify({ before, after: await p.evaluate(() => ({ glovesAt: state.weldSetup.glovesAt, hoodAt: state.weldSetup.hoodAt, at: ['left', 'right'].map(k => weldGloves[k].at), shown: weldGloves.left.group.visible, owned: state.toolInventory.filter(n => /welding gloves/i.test(n)).length, active: weldRig.active })) }));
  }
  console.log(JSON.stringify(out, null, 1)); console.log('seconds', Math.round((Date.now() - t0) / 1000), 'page errors', errs.length, errs.slice(0, 3).join(' | '));
  await b.close(); server.close();
});
