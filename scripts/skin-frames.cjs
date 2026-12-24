// node scripts/skin-frames.cjs <siteDir> <fast|balanced|high> [skin ids]: what he costs a frame, in turns with the drawn Classic (the body of main) (about a minute).
// The world is hidden, its lights stay. VIEW=play (as far off as the game's camera follows him, 1280x720) or close (he fills the picture). ROUNDS=9
// ms: he alone, really drawn to the last pixel (software GL here: only the comparison counts), middle of all rounds, and how many times the drawn Classic (middle half of the rounds). best: the same if no hidden pixel were lit.
// lit: pixels lit for him, over: how many times each pixel of him is lit. These two do not vary from run to run.
const path = require('path'); const { serve, boot } = require('./perf-lib.cjs');
(async () => {
  setTimeout(() => { console.error('too long'); process.exit(1); }, 150000).unref(); const srv = await serve(path.resolve(process.argv[2])), level = process.argv[3], ids = (process.argv[4] || 'classic,cobalt_racer,solar_flare').split(','), view = process.env.VIEW || 'play', close = view === 'close';
  const { browser, page, errors } = await boot(srv, { level, nodraw: true, width: close ? 480 : 1280, height: close ? 480 : 720, settle: 1000, seed: 7 });
  const out = await page.evaluate(async ([ids, close, ROUNDS]) => {
    decideNextAction = async () => {}; state.skins = { owned: KELO_SKINS.map(s => s.id), equipped: 'classic', purchases: [] };
    for (let i = 0; i < 200 && keloSkinWait.id; i++) await new Promise(r => setTimeout(r, 50));
    window.requestAnimationFrame = () => 0; await new Promise(r => setTimeout(r, 300));
    const who = ['nobody', 'drawn', ...ids], cost = {}, note = {}, gl = renderer.getContext(), px = new Uint8Array(4), mid = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
    const at = { x: -2.75, z: 27.65 }, gy = getIslandGroundHeight(at.x, at.z); keloGroup.position.set(at.x, gy, at.z);
    camera.fov = close ? 30 : 50; camera.aspect = close ? 1 : 16 / 9; camera.position.set(at.x + (close ? 2.6 : 3.5), gy + 2, at.z + (close ? 4 : 6)); camera.lookAt(at.x, gy + 1.3, at.z); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
    scene.children.forEach(o => { let light = false; o.traverse(x => { if (x.isLight || x === keloGroup) light = true; }); if (!light) o.visible = false; else if (o !== keloGroup && !o.isLight) o.traverse(x => { if (x.isMesh || x.isPoints || x.isSprite || x.isLine) { let k = x; while (k && k !== keloGroup) k = k.parent; if (!k) x.layers.disableAll(); } }); });
    // every skin stands ready as a figure of its own: only one is in the scene at a time
    const rigs = {}, figs = { nobody: new THREE.Group() }; keloGroup.removeFromParent();
    for (const w of who.slice(1)) { const id = w === 'drawn' ? 'classic' : w; if (!await loadKeloSkinFile(id)) throw new Error('no file for ' + id); const file = keloSkinFiles.get(id); if (w === 'drawn') { keloSkinFiles.delete(id); KELO_SKIN_BY_ID[id].model = false; } const f = buildKeloFigure(id); if (w === 'drawn') { keloSkinFiles.set(id, file); KELO_SKIN_BY_ID[id].model = true; } figs[w] = f.group; rigs[w] = f.R; if (f.update) f.update(1 / 60); }
    const put = w => { Object.values(figs).forEach(g => g.removeFromParent()); figs[w].position.copy(keloGroup.position); figs[w].visible = true; scene.add(figs[w]); figs[w].updateMatrixWorld(true); if (rigs[w] && typeof keloSkinFar === 'function') keloSkinFar(rigs[w]); };
    const frame = () => { const t = performance.now(); renderer.render(scene, camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; };
    const real = () => { window.__nodraw = false; renderer.setRenderTarget(null); const a = frame(); renderer.autoClear = false; const b = frame(); renderer.autoClear = true; window.__nodraw = true; return [a, b]; };   // (b: again over its own depth, so nothing hidden is lit)
    const W = close ? 480 : 1280, H = close ? 480 : 720, rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType }), buf = new Float32Array(W * H * 4), bg = scene.background;
    const count = w => {   // the same meshes in the same order, each lit pixel adding one
      const L = []; figs[w].traverse(m => { if (m.isMesh) L.push(m); }); let tri = 0, draws = 0; figs[w].traverseVisible(m => { if (m.isMesh) { draws++; tri += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; } });
      const was = L.map(m => m.material), to = new Map(); [...new Set(was)].sort((a, b) => a.id - b.id).forEach(m => to.set(m, new THREE.MeshBasicMaterial({ color: 0xff0000, side: m.side, depthWrite: m.depthWrite, depthTest: m.depthTest, transparent: m.transparent, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })));
      L.forEach((m, i) => { m.material = to.get(was[i]); }); scene.background = null; window.__nodraw = false; renderer.setRenderTarget(rt); const c = renderer.getClearColor(new THREE.Color()).clone(), a = renderer.getClearAlpha(); renderer.setClearColor(0, 0); renderer.render(scene, camera); renderer.readRenderTargetPixels(rt, 0, 0, W, H, buf); renderer.setRenderTarget(null); renderer.setClearColor(c, a); window.__nodraw = true; scene.background = bg; L.forEach((m, i) => { m.material = was[i]; });
      let lit = 0, on = 0; for (let i = 0; i < buf.length; i += 4) if (buf[i]) { lit += buf[i]; on++; } note[w] = `lit ${(lit / 1000).toFixed(1).padStart(6)}k over ${(lit / Math.max(1, on)).toFixed(2)} | ${draws} draws ${(tri / 1000).toFixed(0)}k tri${rigs[w] && rigs[w].isFar ? ' (from afar)' : ''}`; };
    who.forEach(w => { cost[w] = [[], []]; put(w); real(); real(); count(w); });
    // each measured with the drawn Classic just before and after it: this machine's speed drifts more than the skins differ
    const T = performance.now(), one = w => { put(w); real(); const A = [real(), real(), real()]; return [0, 1].map(k => Math.min(...A.map(a => a[k]))); }, times = {}; ids.forEach(w => { times[w] = []; });
    for (let r = 0; r < ROUNDS && performance.now() - T < 70000; r++) { let was = one('drawn'); const nobody = one('nobody'); for (const w of r & 1 ? ids.slice().reverse() : ids) { const me = one(w), next = one('drawn'), d = (was[0] + next[0]) / 2 - nobody[0]; cost.drawn[0].push(d); cost[w][0].push(me[0] - nobody[0]); cost[w][1].push(me[1] - nobody[1]); times[w].push((me[0] - nobody[0]) / d); was = next; } await new Promise(q => setTimeout(q, 0)); }
    return [`drawn            ${mid(cost.drawn[0]).toFixed(1).padStart(5)} ms                                    | ${note.drawn}`, ...ids.map(w => { const q = times[w].slice().sort((x, y) => x - y); return `${w.padEnd(16)} ${mid(cost[w][0]).toFixed(1).padStart(5)} ms = ${mid(q).toFixed(2)} x drawn (${q[q.length >> 2].toFixed(2)}..${q[(q.length * 3) >> 2].toFixed(2)}), best ${mid(cost[w][1]).toFixed(1).padStart(5)} | ${note[w]}`; })];
  }, [ids, close, Number(process.env.ROUNDS || 9)]);
  console.log(level, view + '\n' + out.join('\n')); console.log('page errors', errors.length, errors.slice(0, 2)); await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
