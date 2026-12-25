// A parked vehicle drawn joined (js/vehicleparked.js) and drawn part by part, the same picture dot for dot? What he would see change as he comes
// within 4 m of it.   NODE_PATH=$(npm root -g) node scripts/parked-same.cjs <site> [out dir]      (LEVEL=high|balanced|fast, HOUR=12.5)
const path = require('path'), fs = require('fs'), { serve, boot } = require('./perf-lib.cjs');
const FLEET = ['A pickup truck', 'A dump truck', 'A KX308 excavator', 'A concrete mixer truck', 'A crawler bulldozer with a six-way blade', 'A motor grader with a 14 ft moldboard', 'A single-drum vibratory soil compactor', 'A tandem vibratory asphalt roller', 'A tracked asphalt paver with a heated screed', 'A heavy wrecker tow truck', 'A 180 hp row-crop tractor with 3-point hitch and PTO', 'A combine harvester, class 7 (rotary)', 'A grain truck', 'A low-loader: a heavy-haul tractor unit with a detachable-gooseneck lowboy trailer'];
(async () => { const [, , SITE, OUT] = process.argv, srv = await serve(path.resolve(SITE)), b = await boot(srv, { level: process.env.LEVEL || 'high', width: 640, height: 360, seed: 7, settle: 4000, nodraw: true });
  if (OUT) fs.mkdirSync(OUT, { recursive: true });
  const r = await b.page.evaluate(async ([FLEET, HOUR]) => { const wait = ms => new Promise(q => setTimeout(q, ms)), out = [];
    decideNextAction = async () => {}; for (const n of FLEET) if (!state.vehicles.some(v => v.name === n)) { state.toolInventory.push(n); registerVehicle(n); } renderVehicles3D();
    for (let i = 0; i < 300 && !(vsReady() && !vglbPending.length); i++) await wait(100);
    state.isBusy = true; const own = exploreCameraUpdate; let eye = null; exploreCameraUpdate = () => { if (!eye) return own(); camera.position.set(...eye[0]); camera.lookAt(...eye[1]); camera.updateMatrixWorld(true); return true; };
    for (let i = 0; i < 300 && FLEET.some(n => { const v = state.vehicles.find(q => q.name === n), E = v && keloParked.get(v.id); return !E || !E.on; }) && i < 200; i++) await wait(100);
    const gl = renderer.getContext(), W = 640, H = 360, pic = () => { renderer.shadowMap.needsUpdate = true; renderer.setRenderTarget(null); renderer.render(scene, camera); const p = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, p); return p; };
    const diff = (a, b) => { let n = 0, m = 0; for (let i = 0; i < a.length; i += 4) { const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); if (d > 2) n++; if (d > m) m = d; } return [n, m]; };
    for (const n of FLEET) { const v = state.vehicles.find(q => q.name === n), E = v && keloParked.get(v.id), m = v && vehicleMeshes[v.id]; if (!m) { out.push([n, 'not there']); continue; }
      const L = drvSize(v, m).len, R = L * 0.55 + 5; for (const [k, a] of [['left', 0.9], ['right', -0.9 + Math.PI]]) {
        const h = m.rotation.y + a, p = m.position; eye = [[p.x + Math.cos(h) * R, p.y + 3.2, p.z - Math.sin(h) * R], [p.x, p.y + 1.8, p.z]]; await wait(400); const on = Boolean(E && E.on);
        const nd = window.__nodraw, pn = performance.now, now = pn.call(performance); window.__nodraw = false; performance.now = () => now; let row;
        try { applySkyForHour(HOUR, 200); camera.position.set(...eye[0]); camera.lookAt(...eye[1]); camera.updateMatrixWorld(true); renderer.setSize(W, H, false); pic(); const c0 = renderer.info.render.calls, A = pic(), A2 = pic(), calls = renderer.info.render.calls; const jpg = renderer.domElement.toDataURL('image/jpeg', 0.9);
          if (on) keloParkedOff(E); const B = pic(), calls2 = renderer.info.render.calls; row = [n, k, on, diff(A, A2), diff(A, B), calls, calls2, jpg, renderer.domElement.toDataURL('image/jpeg', 0.9)]; } finally { performance.now = pn; window.__nodraw = nd; }
        out.push(row); await wait(3200); } }
    return out; }, [FLEET, +(process.env.HOUR || 12.5)]);
  for (const q of r) { if (q.length < 3) { console.log(q.join(' ')); continue; } console.log(`${q[0].slice(0, 34)} ${q[1]}: joined ${q[2]}; dots that differ: twice the same ${q[3].join(' max ')}, joined against parts ${q[4].join(' max ')}; draws ${q[5]} / ${q[6]}`);
    if (OUT && q[4][0] > q[3][0] + 20) ['a', 'b'].forEach((s, i) => fs.writeFileSync(`${OUT}/${q[0].replace(/\W+/g, '_').slice(0, 24)}-${q[1]}-${s}.jpg`, Buffer.from(q[7 + i].split(',')[1], 'base64'))); }
  console.log('page errors', b.errors.length, b.errors.slice(0, 2).join(' | ')); await b.browser.close(); process.exit(0); })().catch(e => { console.log('ERR', String(e).slice(0, 600)); process.exit(1); });
