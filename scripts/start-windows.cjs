// A frame's own work after the showing, in windows of time, and what it goes to: hooks one by one, shadows, the walk for the picture; and what there is to walk.
//   node scripts/start-windows.cjs <name=siteDir>[,...] [rounds] [high|balanced|fast]     WINDOWS=0-10,10-30,30-60   SAVE=file.json   MOVE=1 he does what he likes (another thing in every start: no two are alike)   ROUTE='5,2 11,8 27,9' he walks this way from 5 s on, the same on every site   PLAIN=1 nothing timed inside   PROF=file from the first window on   OUT=file.json   SIZE=390x844
// Script work only: every shader is an empty one, nothing is drawn. The same dice (Math.random) on every site.
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), { serve } = require('./perf-lib.cjs');
const SITES = process.argv[2].split(',').map(s => { const [name, dir] = s.split('='); return { name, dir: path.resolve(dir) }; }), ROUNDS = Number(process.argv[3] || 2), LEVEL = process.argv[4] || 'high', E = process.env;
const WIN = (E.WINDOWS || '0-10,10-30,30-60').split(',').map(w => w.split('-').map(Number)), [W, H] = (E.SIZE || '1280x720').split('x').map(Number), SAVE = E.SAVE ? JSON.parse(fs.readFileSync(E.SAVE, 'utf8')) : null;
function inPage(o) {
  if (!localStorage.getItem('__probe')) { for (const k in o.save || {}) localStorage.setItem(k, o.save[k]); localStorage.setItem('__probe', '1'); }
  localStorage.setItem('kelo-graphics', o.level); localStorage.setItem('kelo1_perf_level', 'high');
  let seed = 7; Math.random = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const now = () => performance.now(), S = window.__w = { shown: 0, frames: [], parts: {}, counts: [] }, pr = WebGL2RenderingContext.prototype;
  for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) pr[m] = () => { S.draws = (S.draws || 0) + 1; };
  const ge = pr.getExtension; pr.getExtension = function (n) { const x = ge.call(this, n); if (x && /multi_draw/i.test(n)) for (const m of ['multiDrawElementsWEBGL', 'multiDrawArraysWEBGL']) x[m] = () => { S.draws = (S.draws || 0) + 1; }; return x; };
  const src = pr.shaderSource; pr.shaderSource = function (s, x) { return src.call(this, s, /gl_Position/.test(x) ? '#version 300 es\nvoid main(){gl_Position=vec4(0.);}' : '#version 300 es\nprecision mediump float;out vec4 c;void main(){c=vec4(0.);}'); };
  const win = t => o.win.findIndex(w => t >= w[0] * 1000 && t < w[1] * 1000);
  const add = (k, d) => { const w = S.shown ? win(now() - S.shown) : -1; if (w >= 0) (S.parts[k] ||= o.win.map(() => 0))[w] += d; };
  const timed = (k, f) => function () { const t = now(); try { return f.apply(this, arguments); } finally { add(k, now() - t); } };
  const raf = window.requestAnimationFrame; let at0 = -1, busy = 0;
  window.requestAnimationFrame = f => raf.call(window, at => { const t = now(); try { f(at); } finally { if (at !== at0) { if (S.shown && at0 > 0) S.frames.push([at0 - S.shown, busy, at - at0]); at0 = at; busy = 0; } busy += now() - t; } });
  const count = w => {
    const out = {}, all = [0, 0, 0, 0]; const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    scene.children.forEach(c => { if (!c.visible) return; const n = [0, 0, 0, 0]; c.traverseVisible(q => { n[0]++; if (q.isMesh || q.isLine || q.isPoints || q.isSprite) { n[1]++; if (q.castShadow) n[2]++; try { if (!q.frustumCulled || fr.intersectsObject(q)) n[3]++; } catch (e) { /* no shape */ } } });
      const u = c.userData || {}, k = c.name || u.itemName || u.buildingModel || u.what || u.kind || (c.isMesh ? 'mesh ' + (c.material.name || c.geometry.type) : c.type + ' ' + Object.keys(u).slice(0, 3)); const r = out[k] ||= [0, 0, 0, 0]; n.forEach((x, i) => { r[i] += x; all[i] += x; }); });
    S.counts[w] = { all, out, programs: renderer.info.programs.length, top: scene.children.length, geometries: renderer.info.memory.geometries, he: state.botPos && [state.botPos.x, state.botPos.z].map(v => +v.toFixed(1)), lens: camera.position.toArray().map(v => +v.toFixed(1)), dir: camera.getWorldDirection(new THREE.Vector3()).toArray().map(v => +v.toFixed(2)), hour: typeof worldNow === 'function' && worldNow().hour, late: [realModelQueue.length, realModelLoading] };
  };
  const tick = () => {
    try {
      if (o.hold && typeof decideNextAction === 'function') { if (!S.held) { S.held = true; decideNextAction = async () => {}; } runAutonomousLifeTick = runFamiliarRoutineTick = doWhenFree = () => false; if (S.drives) { /* first-drive.cjs: he drives */ } else if (state.botPos && S.goal) { if (state.targetPos.x !== S.goal.x || state.targetPos.z !== S.goal.z) state.targetPos = { ...S.goal }; } else if (state.botPos) state.targetPos = { x: state.botPos.x, z: state.botPos.z }; }
      if (!S.shown && typeof keloShaderWarmup !== 'undefined' && keloShaderWarmup.frame !== null && renderer.info.render.frame > keloShaderWarmup.frame && renderer.domElement.style.opacity === '1') {
        S.shown = now();
        if (o.route) (async () => { await new Promise(r => setTimeout(r, 5000)); for (const [x, z] of o.route) { const t = now(); S.goal = { x, z }; let ok = false; while (!ok && now() - t < 20000) { await new Promise(r => setTimeout(r, 50)); ok = Math.hypot(state.botPos.x - x, state.botPos.z - z) < 1.2; } (S.legs ||= []).push(`${x},${z} ${ok} ${((now() - t) / 1000).toFixed(1)} s`); } })().catch(e => { S.err = String(e.stack).slice(0, 300); });
        if (!o.plain) { keloFrameHooks.forEach((h, i) => { if (!h.timed) { h.timed = true; h.fn = timed('hook ' + (h.fn.name || String(h.fn).replace(/\s+/g, ' ').slice(0, 80)), h.fn); } });
          runKeloFrameHooks = timed('A hooks all', runKeloFrameHooks); renderWorld = timed('A picture all', renderWorld); updateRealism = timed('A realism', updateRealism); scene.updateMatrixWorld = timed('A matrices', scene.updateMatrixWorld); renderer.shadowMap.render = timed('A shadows', renderer.shadowMap.render); updateVehicles = timed('A vehicles', updateVehicles); if (typeof solidFrame === 'function') solidFrame = timed('A solidFrame', solidFrame); }
      }
      if (S.shown && now() - (S.saidAt || 0) > 2000) { S.saidAt = now(); (S.does ||= []).push([Math.round((now() - S.shown) / 1000), state.currentLocKey, state.riding ? 'rides' : state.isWalking ? 'walks' : state.microPose, state.cameraMode, Math.round(state.botPos.x), Math.round(state.botPos.z)].join(' ')); }
      if (S.shown) { const w = o.win.findIndex((q, i) => !S.counts[i] && now() - S.shown > (q[0] + q[1]) * 500); if (w >= 0) count(w); }
    } catch (e) { S.err = String(e.stack).slice(0, 300); }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
const med = a => [...a].sort((x, y) => x - y)[a.length >> 1];
(async () => {
  const bases = []; for (const s of SITES) bases.push(await serve(s.dir)); const all = [];
  for (let r = 0; r < ROUNDS; r++) for (let i = 0; i < SITES.length; i++) {
    const k = (i + r) % SITES.length, browser = await chromium.launch(), page = await (await browser.newContext({ viewport: { width: W, height: H }, hasTouch: W < 600 })).newPage(); let errors = 0; page.on('pageerror', () => errors++);
    await page.addInitScript(inPage, { level: LEVEL, save: SAVE, win: WIN, hold: !E.MOVE, route: E.ROUTE ? E.ROUTE.split(' ').map(p => p.split(',').map(Number)) : null, plain: Boolean(E.PLAIN) });
    await page.goto(`http://127.0.0.1:${bases[k].address().port}` + '/index.html', { waitUntil: 'commit' }); await page.waitForFunction(() => window.__w && window.__w.shown, null, { timeout: 60000, polling: 200 }).catch(async e => { console.log(SITES[k].name, 'not shown', await page.evaluate(() => window.__w.err)); throw e; });
    let cdp = null; if (E.PROF) { await page.waitForTimeout(WIN[0][0] * 1000); cdp = await page.context().newCDPSession(page); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start'); await page.waitForTimeout((WIN[WIN.length - 1][1] - WIN[0][0]) * 1000); fs.writeFileSync(`${E.PROF}.${SITES[k].name}.${r}`, JSON.stringify((await cdp.send('Profiler.stop')).profile)); } else await page.waitForTimeout(WIN[WIN.length - 1][1] * 1000 + 300);
    const S = await page.evaluate(() => window.__w); await browser.close(); const R = { site: SITES[k].name, errors, ...S }; all.push(R); if (E.OUT) fs.writeFileSync(E.OUT, JSON.stringify(all));
    console.log(`${R.site}: shown ${Math.round(S.shown)}, errors ${errors} ${S.err || ''}\n` + WIN.map((w, j) => { const f = S.frames.filter(x => x[0] >= w[0] * 1000 && x[0] < w[1] * 1000), c = S.counts[j] || {}; return `  ${w.join('-')} s: ${f.length} frames, own work middle ${med(f.map(x => x[1]))?.toFixed(1)} mean ${(f.reduce((a, x) => a + x[1], 0) / f.length).toFixed(1)}, frame mean ${(f.reduce((a, x) => a + x[2], 0) / f.length).toFixed(1)}; ` + Object.entries(S.parts).filter(p => p[0][0] === 'A').map(p => `${p[0].slice(2)} ${(p[1][j] / f.length).toFixed(2)}`).join(', ') + `; walked/shapes/casters/in sight ${c.all} shaders ${c.programs} he ${c.he} lens ${c.lens} dir ${c.dir} hour ${c.hour} late ${c.late}`; }).join('\n') + (E.MOVE || E.ROUTE ? '\n  legs: ' + (S.legs || []).join('; ') + '\n  does: ' + (S.does || []).filter((x, i, a) => !i || x.split(' ').slice(1).join() !== a[i - 1].split(' ').slice(1).join()).join('; ') : ''));
  }
  bases.forEach(b => b.close && b.close());
  // the parts, ms a frame, middle of the starts, by the last site minus the first
  const f = (R, j) => R.frames.filter(x => x[0] >= WIN[j][0] * 1000 && x[0] < WIN[j][1] * 1000).length, keys = [...new Set(all.flatMap(r => Object.keys(r.parts)))], val = (n, k, j) => med(all.filter(r => r.site === n).map(r => (r.parts[k] ? r.parts[k][j] : 0) / f(r, j)));
  for (let j = 0; j < WIN.length; j++) { const a = SITES[0].name, b = SITES[SITES.length - 1].name; console.log(`parts ${WIN[j].join('-')} s, ${a} | ${b}`); keys.map(k => [k, val(a, k, j), val(b, k, j)]).filter(x => Math.abs(x[2] - x[1]) > 0.05).sort((x, y) => Math.abs(y[2] - y[1]) - Math.abs(x[2] - x[1])).slice(0, 16).forEach(x => console.log(`  ${x[1].toFixed(2)} | ${x[2].toFixed(2)}  ${x[0]}`)); }
  const L = n => all.filter(r => r.site === n).pop().counts.filter(Boolean).pop().out, a = L(SITES[0].name), b = L(SITES[SITES.length - 1].name); console.log('counts by top child (walked, shapes, casters, in sight), greatest differences');
  [...new Set([...Object.keys(a), ...Object.keys(b)])].map(k => [k, a[k] || [0, 0, 0, 0], b[k] || [0, 0, 0, 0]]).sort((x, y) => Math.abs(y[2][0] - y[1][0]) - Math.abs(x[2][0] - x[1][0])).slice(0, 25).forEach(x => console.log(`  ${x[1]} | ${x[2]}  ${x[0]}`));
})().catch(e => { console.error(e); process.exit(1); });
