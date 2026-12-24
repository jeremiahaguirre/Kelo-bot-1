// node scripts/skin-wholeframe.cjs <siteDir> <fast|balanced|high> [skin ids]: the whole frame, the town and his shadow in it, 1280x720, as far off as the game's camera
// follows him: ms with Classic, and how much more it is with each skin. A whole frame drifts by 10 % here, far more than a skin costs, so the difference is
// measured on him and his shadow alone, in turns with Classic just before and after, with his own code (cloth, moving parts), and set against the whole frame.
// Drawn to the last pixel (software GL: only the comparison counts). MS=60000: how long
const path = require('path'); const { serve, boot } = require('./perf-lib.cjs');
(async () => {
  setTimeout(() => { console.error('too long'); process.exit(1); }, 280000).unref(); const srv = await serve(path.resolve(process.argv[2])), level = process.argv[3];
  const { browser, page, errors } = await boot(srv, { level, nodraw: true, width: 1280, height: 720, settle: 1000, seed: 7 });
  const out = await page.evaluate(async ([ids, ROUNDS, MS]) => {
    decideNextAction = async () => {}; state.skins = { owned: KELO_SKINS.map(s => s.id), equipped: 'classic', purchases: [] };
    for (let i = 0; i < 200 && keloSkinWait.id; i++) await new Promise(r => setTimeout(r, 50));
    window.requestAnimationFrame = () => 0; await new Promise(r => setTimeout(r, 300)); if (!ids.length) ids = KELO_SKINS.map(s => s.id).filter(i => i !== 'classic');
    const gl = renderer.getContext(), px = new Uint8Array(4), at = { x: -2.75, z: 27.65 }, gy = getIslandGroundHeight(at.x, at.z), mid = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
    camera.fov = 50; camera.aspect = 16 / 9; camera.position.set(at.x + 3.5, gy + 2.6, at.z + 6); camera.lookAt(at.x, gy + 1.3, at.z); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
    sunLight.target.position.set(at.x, gy, at.z); sunLight.target.updateMatrixWorld(); keloGroup.removeFromParent();
    const figs = {}, rigs = {}; for (const id of ['classic', ...ids]) { if (!await loadKeloSkinFile(id)) throw new Error('no file for ' + id); const f = buildKeloFigure(id); figs[id] = f.group; rigs[id] = f.R; f.group.userData.step = f.update || (() => {}); if (f.update) f.update(1 / 60); f.group.position.set(at.x, gy, at.z); }
    let on = null; const put = id => { if (on) on.removeFromParent(); on = figs[id]; on.visible = true; scene.add(on); on.updateMatrixWorld(true); keloSkinFar(rigs[id]); };
    const frame = () => { const t = performance.now(); renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; };
    window.__nodraw = false; renderer.setRenderTarget(null);
    const one = id => { put(id); frame(); return Math.min(frame(), frame(), frame()); };
    for (const id of ['classic', ...ids]) { put(id); frame(); }   // (shaders, buffers)
    put('classic'); const W = []; for (let i = 0; i < 9; i++) W.push(frame()); const whole = mid(W), draws = renderer.info.render.calls;
    // his own code, a step at a time, as in play
    const code = {}; for (const id of ['classic', ...ids]) { const R = rigs[id]; let t = 0; for (let k = 0; k < 240; k++) { const a = Math.sin(k * 0.12) * 0.5; R.lLeg.rotation.x = a; R.rLeg.rotation.x = -a; R.lKnee.rotation.x = 0.4 - a * 0.3; R.rKnee.rotation.x = 0.4 + a * 0.3; const q = performance.now(); figs[id].userData.step(1 / 60); if (k >= 60) t += performance.now() - q; } code[id] = t / 180; for (const n of ['lLeg', 'rLeg', 'lKnee', 'rKnee']) R[n].rotation.x = 0; for (let k = 0; k < 90; k++) figs[id].userData.step(1 / 60); }
    // the town hidden, its lights and the sun's shadow stay
    scene.children.forEach(o => { let light = false; o.traverse(x => { if (x.isLight) light = true; }); if (o === on) return; if (!light) o.visible = false; else if (!o.isLight) o.traverse(x => { if (x.isMesh || x.isPoints || x.isSprite || x.isLine) x.layers.disableAll(); }); });
    const T = performance.now(), D = {}, C = []; ids.forEach(id => { D[id] = []; }); let n = 0;
    for (; n < ROUNDS && performance.now() - T < MS; n++) { let was = one('classic'); for (const id of n & 1 ? ids.slice().reverse() : ids) { const me = one(id), next = one('classic'); C.push(next); D[id].push(me - (was + next) / 2); was = next; } await new Promise(q => setTimeout(q, 0)); }
    const pc = x => (x / whole * 100).toFixed(1).padStart(5), list = ids.map(id => { const q = D[id].slice().sort((x, y) => x - y); return { id, d: mid(q) + code[id] - code.classic, lo: q[q.length >> 2], hi: q[(q.length * 3) >> 2], c: code[id] }; }).sort((a, b) => b.d - a.d);
    return [`the whole frame with Classic ${whole.toFixed(0)} ms (${Math.min(...W).toFixed(0)}..${Math.max(...W).toFixed(0)}), ${draws} draws; he alone ${mid(C).toFixed(1)} ms, his code ${code.classic.toFixed(3)} ms; ${n} rounds`, ...list.map(o => `${o.id.padEnd(16)} ${o.d.toFixed(1).padStart(6)} ms ${pc(o.d)} % more  (middle half ${pc(o.lo)}..${pc(o.hi)} %), his code ${o.c.toFixed(3)} ms`)];
  }, [(process.argv[4] || '').split(',').filter(Boolean), Number(process.env.ROUNDS || 99), Number(process.env.MS || 60000)]);
  console.log(level + '\n' + out.join('\n')); console.log('page errors', errors.length, errors.slice(0, 2)); await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
