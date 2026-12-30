// lots.cjs: a table of LA fades and comes back (js/fadelots.js) with js/shaderkeys.js on and off: is the picture the same both ways, half and wholly faded, and is it
// whole again afterwards, as before the fading, pixel by pixel?   node lots.cjs <_site> [level=high] [how many=6] [folder for pictures of one: PIC=3 the fourth]   HOUR=12: at noon
const { serve, boot } = require(process.cwd() + '/scripts/perf-lib.cjs'), path = require('path'), fs = require('fs');
const [SITE, LEVEL = 'high', MANY = '6', PICS = ''] = process.argv.slice(2);
(async () => {
  const srv = await serve(path.resolve(SITE)), { page, browser, errors } = await boot(srv, { level: LEVEL, seed: 7, nodraw: true, width: 480, height: 300 });
  await page.evaluate(async () => { const wait = ms => new Promise(q => setTimeout(q, ms)); decideNextAction = async () => {}; runAutonomousLifeTick = () => {}; await ensureLaLoaded(); laSetUnlocked(true, 'test'); laLife = async () => {}; for (let i = 0; i < 400 && !laTripTeleport(); i++) await wait(500); for (let i = 0; i < 300 && !(laWorld && laTrip.phase === 'la'); i++) await wait(200); await wait(12000); });
  const r = await page.evaluate(async ([many, pics, hour, at]) => {
    const wait = ms => new Promise(q => setTimeout(q, ms)), out = [], shots = [], raf = window.requestAnimationFrame; let hold = false; const kept = []; window.requestAnimationFrame = f => (hold ? kept.push(f) : raf(f));
    const gl = renderer.getContext(), diff = (a, b) => { let q = 0, m = 0; for (let i = 0; i < a.length; i += 4) { const v = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); if (v) q++; m = Math.max(m, v); } return q + ' (' + m + ')'; };
    hold = true; await wait(300); const P = performance.now, D = Date.now; let t = P.call(performance), d = D(); performance.now = () => t; Date.now = () => d;
    const shoot = (off, n = 2) => { window.__nodraw = false; window.KELO_SHADER_KEYS_OFF = off; for (let i = 0; i < n; i++) renderWorld(); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, b = new Uint8Array(w * h * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); window.__nodraw = true; return b; };
    if (hour) { const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour, isNight: false }; }; hold = false; kept.splice(0).forEach(f => raf(f)); performance.now = P; Date.now = D; await wait(4000); hold = true; await wait(300); t = P.call(performance); d = D(); performance.now = () => t; Date.now = () => d; }
    const seen = R => { for (let p = R.root; p; p = p.parent) if (!p.visible) return false; return Boolean(R.root.parent); }, pick = [];
    for (const R of fcamLotRoots.filter(seen)) { if (!R.lots) fcamLotsMake(R); const L = R.lots.filter(l => { const b = l.b; return l.parts.length > 5 && b[4] - b[1] < 2 && Math.max(b[3] - b[0], b[5] - b[2]) > 1 && new Set(l.parts.map(p => p.mesh)).size > 1; }).sort((a, b) => b.parts.length - a.parts.length); if (L[0]) pick.push(L[0]); }
    const step = Math.max(1, Math.floor(pick.length / many)); const list = pick.filter((_, i) => i % step === 0).slice(0, many);
    for (const l of list) {
      const b = l.b, c = new THREE.Vector3((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2).applyMatrix4(l.R.root.matrixWorld), pic = [];
      camera.position.set(c.x + 2.2, c.y + 1.6, c.z + 2.2); camera.lookAt(c); camera.updateMatrixWorld(true);
      const mats = [...new Set(l.parts.map(p => p.mesh))].map(m => [m, m.material]), shot = off => { const s = shoot(off); if (pics && list.indexOf(l) === at) pic.push(renderer.domElement.toDataURL && (renderWorld(), window.__nodraw = false, renderWorld(), renderer.domElement.toDataURL('image/jpeg', 0.9))); window.__nodraw = true; return s; };
      shoot(true); const A = shot(true), A2 = shoot(true), B = shoot(false);
      if (!fcamLotKeep(l, t += 1)) { out.push(['not faded', l.parts.length]); continue; } l.hold = 1e9;
      for (let i = 0; i < 100 && l.ready > 0; i++) { if (typeof fcamWarmStep === 'function') fcamWarmStep(); await wait(100); }   // (they stand in a line now, js/followcam.js)
      while (l.k < 0.5) fcamLotStep(null, 0.02, t += 20); const k1 = shaderKeys.kept, H = shoot(false), Hoff = shoot(true); while (l.k < 1) fcamLotStep(null, 0.02, t += 20); const F = shot(false), Foff = shoot(true), F2 = shoot(false), saved = shaderKeys.kept - k1;
      l.hold = 0; for (let i = 0; i < 400 && fcamLotsOut.has(l); i++) fcamLotStep(null, 0.02, t += 20); const E1 = shoot(false, 1), E = shot(false), Eoff = shoot(true);
      out.push([l.parts.length + ' parts, ' + mats.length + ' materials', 'still ' + diff(A, A2), 'before on/off ' + diff(A, B), 'half on/off ' + diff(H, Hoff), 'faded on/off ' + diff(F, Foff) + ' again ' + diff(F2, Foff), 'the fading itself ' + diff(A, F), 'back, first picture ' + diff(A, E1) + ' then ' + diff(A, E) + ' off ' + diff(A, Eoff), 'own materials back ' + mats.every(([m, w]) => m.material === w && !m.geometry.groups.length), 'kept ' + saved, 'gl ' + gl.getError()]);
      if (pic.length) shots.push(...pic);
    }
    performance.now = P; Date.now = D; hold = false; return { roots: fcamLotRoots.length, could: pick.length, out, shots };
  }, [+MANY, PICS, +(process.env.HOUR || 0), +(process.env.PIC || 0)]);
  console.log('joined groups', r.roots, 'with a table', r.could); r.out.forEach(q => console.log(q.join(' | '))); console.log('page errors', errors.length, errors[0] || '');
  if (PICS) { fs.mkdirSync(PICS, { recursive: true }); r.shots.forEach((s, i) => s && fs.writeFileSync(path.join(PICS, ['before', 'faded', 'back'][i] + '.jpg'), Buffer.from(s.split(',')[1], 'base64'))); }
  await browser.close(); srv.close();
})().catch(e => { console.error(String(e.stack || e).slice(0, 900)); process.exit(1); });
