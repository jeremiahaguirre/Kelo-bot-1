// Does anything come in late? The moment the picture is shown is kept: a picture straight ahead and with the camera turned at once, and all that
// is there to be seen; then for some seconds what is seen that was not, and the same pictures again.
//   node scripts/start-after.cjs <name=siteDir>[,<name=siteDir>...] <outDir> [high|balanced|fast] [seconds]      SAVE=file.json localStorage of an old save   SIZE=390x844   SHOTS=0 only the list   HOLD=1 he stays where he is (the lens alone is judged)   SLOW=4 the page's own thread so many times slower
const path = require('path'), fs = require('fs'), { chromium } = require('playwright'), { serve } = require('./perf-lib.cjs');
const [SITES, OUT, LEVEL = 'high', SECS = '20'] = process.argv.slice(2), E = process.env, [W, H] = (E.SIZE || '640x400').split('x').map(Number);
require('./perf-lib.cjs').levelOf(LEVEL);   // (an unknown name is refused, not played as balanced)
const SAVE = E.SAVE ? JSON.parse(fs.readFileSync(E.SAVE, 'utf8')) : null;
function inPage(o) {
  if (!sessionStorage.getItem('put')) { for (const k in o.save || {}) localStorage.setItem(k, o.save[k]); sessionStorage.setItem('put', '1'); }
  localStorage.setItem('kelo-graphics', o.level); localStorage.setItem('kelo1_perf_level', 'high');
  const pr = WebGL2RenderingContext.prototype, S = window.__a = { shown: 0, turns: [], again: [], late: [], cam: [] }; let off = true;
  for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) { const f = pr[m]; pr[m] = function (...a) { if (!off) return f.apply(this, a); }; }
  const ge = pr.getExtension; pr.getExtension = function (n) { const x = ge.call(this, n); if (x && /multi_draw/i.test(n) && !x.kept) { x.kept = true; for (const m of ['multiDrawElementsWEBGL', 'multiDrawArraysWEBGL']) { const f = x[m].bind(x); x[m] = (...a) => { if (!off) f(...a); }; } } return x; };
  let pose = null;
  // (he, the clouds, birds and animals move by themselves: left out)
  function shoot(list, draw) {
    const hid = [], hide = q => { if (q && q.visible) { q.visible = false; hid.push(q); } }, p0 = camera.position.clone(), q0 = camera.quaternion.clone();
    pose ||= { p: p0.clone(), t: controls.target.clone() };
    hide(keloGroup); if (typeof cloudGroup !== 'undefined') hide(cloudGroup); if (typeof cloudPuffs !== 'undefined') hide(cloudPuffs); if (typeof lookPuffs !== 'undefined') hide(lookPuffs);
    scene.children.forEach(c => { if (/cloud|puff|bird|companion|animal/i.test(c.name)) hide(c); });
    for (let i = 0; i < 4; i++) {
      const d = pose.p.clone().sub(pose.t).applyAxisAngle(new THREE.Vector3(0, 1, 0), i * Math.PI / 2);
      camera.position.copy(pose.t).add(d); camera.lookAt(pose.t); camera.updateMatrixWorld();
      const n = renderer.info.programs.length, t = performance.now(); off = !draw; renderWorld(); const url = draw ? renderer.domElement.toDataURL() : null; off = true;
      list.push({ ms: Math.round(performance.now() - t), shaders: renderer.info.programs.length - n, url });
    }
    hid.forEach(q => { q.visible = true; }); camera.position.copy(p0); camera.quaternion.copy(q0); camera.updateMatrixWorld();
  }
  window.__again = () => shoot(S.again, o.shots);
  const seen = new WeakSet(), known = new WeakSet(), box = () => new THREE.Box3(), skip = q => q === keloGroup || q.isLight || q.isCamera || q.isSprite || q.isPoints || /snow|rain|foot|mark|dust|smoke|spark|steam|splash|sky|cloud|star|puff|bird|companion|animal|label/i.test(q.name || '');
  const name = q => { const r = []; for (; q && q !== scene && r.length < 4; q = q.parent) { const u = q.userData || {}, s = u.itemName || u.buildingModel || u.what || q.name; if (s) r.push(String(s).slice(0, 40)); } return r.join(' < '); };
  function look(first) {
    const walk = q => {
      if (!q.visible || skip(q)) return;
      if (!seen.has(q)) {
        if (!first && (q.isMesh || q.children.length)) {
          let any = false; q.traverseVisible(k => { if (k.isMesh && [].concat(k.material).some(m => m.visible && !(m.transparent && m.opacity < 0.06))) any = true; });
          if (any) { const b = box().setFromObject(q), z = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()); S.late.push({ at: Math.round(performance.now() - S.shown), was: known.has(q) ? 'hidden' : 'new', what: name(q) || `${q.type} ${q.geometry ? q.geometry.type : q.children.length + ' parts: ' + [...new Set(q.children.flatMap(k => [k, ...k.children]).map(k => name(k) || k.type))].slice(0, 6).join(', ')} ${q.material && q.material.name || ''} at ${[c.x, c.y, c.z].map(v => v.toFixed(1))}`, size: [z.x, z.y, z.z].map(v => +(v / 1.6).toFixed(2)), off: +(c.distanceTo(controls.target) / 1.6).toFixed(0), layers: Object.keys(q.layers).filter(k => k !== 'mask').join() }); q.traverse(k => seen.add(k)); return; }
        }
        seen.add(q);
      }
      for (const k of q.children) walk(k);
    };
    walk(scene); if (first) scene.traverse(q => known.add(q));
  }
  const tick = () => {
    if (o.hold) try { if (!S.held && typeof decideNextAction === 'function') { S.held = true; decideNextAction = async () => {}; } if (S.held) { runAutonomousLifeTick = runFamiliarRoutineTick = doWhenFree = () => false; state.targetPos = { x: state.botPos.x, z: state.botPos.z }; } } catch (e) { /* not there yet */ }
    try {
      if (!S.shown && keloShaderWarmupDone() && renderer.domElement.style.opacity === '1') {
        S.shown = performance.now(); S.models = [realModelQueue.length, realModelLoading]; S.programs = renderer.info.programs.length; S.lens = typeof shaderWarmFirst !== 'undefined' && [shaderWarmFirst.lens, shaderWarmFirst.lensMs];
        look(true); shoot(S.turns, o.shots); setInterval(look, 250);
      }
    } catch (e) { if (!/not defined|initialization|of (null|undefined)/.test(e.message)) S.err = String(e.stack); }
    if (S.shown && S.cam.length < 400) S.cam.push([performance.now() - S.shown, ...camera.position.toArray(), ...keloGroup.position.toArray()]);
    if (!S.err) requestAnimationFrame(tick);
  };
  const keloShaderWarmupDone = () => keloShaderWarmup.frame !== null && renderer.info.render.frame > keloShaderWarmup.frame;
  requestAnimationFrame(tick);
}
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  for (const s of SITES.split(',')) {
    const [name, dir] = s.split('='), srv = await serve(path.resolve(dir)), browser = await chromium.launch({ args: ['--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1'] }), errors = [];
    const page = await (await browser.newContext({ viewport: { width: W, height: H }, hasTouch: W < 600 })).newPage(); page.on('pageerror', e => errors.push(String(e)));
    await page.addInitScript(inPage, { level: LEVEL, save: SAVE, shots: E.SHOTS !== '0', hold: Boolean(E.HOLD) });
    if (E.SLOW) { const c = await page.context().newCDPSession(page); await c.send('Emulation.setCPUThrottlingRate', { rate: Number(E.SLOW) }); }   // (a slower machine)
    await page.goto(`http://127.0.0.1:${srv.address().port}/index.html`, { waitUntil: 'commit' });
    await page.waitForFunction(() => window.__a && (window.__a.err || window.__a.turns.length === 4), null, { timeout: 90000, polling: 200 });
    await page.waitForTimeout(Number(SECS) * 1000);
    const r = await page.evaluate(() => { window.__again(); return window.__a; });
    for (const [k, l] of [['shown', r.turns], ['later', r.again]]) l.forEach((x, i) => { if (x.url) fs.writeFileSync(path.join(OUT, `${name}-${LEVEL}-${i * 90}-${k}.png`), Buffer.from(x.url.split(',')[1], 'base64')); });
    console.log(`${name} ${LEVEL}: shown at ${Math.round(r.shown)} ms, models still waiting ${r.models}, shaders ${r.programs}, lens [steps, ms] ${r.lens}, page errors ${errors.length} ${errors[0] || ''} ${r.err || ''}`);
    console.log(`   turned at once: ${r.turns.map((x, i) => `${i * 90}: ${x.ms} ms, ${x.shaders} new shaders`).join(' | ')}\n   turned later:   ${r.again.map((x, i) => `${i * 90}: ${x.ms} ms, ${x.shaders}`).join(' | ')}`);
    const near = t => r.cam.reduce((a, c) => (Math.abs(c[0] - t) < Math.abs(a[0] - t) ? c : a)), end = near(4000), far = (a, b, i) => Math.hypot(a[i] - b[i], a[i + 1] - b[i + 1], a[i + 2] - b[i + 2]) / 1.6, by3 = a => [0, a[1] - a[4], a[2] - a[5], a[3] - a[6]];
    console.log('   the lens, m from where it is after 4 s, seen from him (how far he is): ' + [0, 100, 250, 500, 900, 1500, 2500].map(t => `${t} ms ${far(by3(near(t)), by3(end), 1).toFixed(2)} (${far(near(t), end, 4).toFixed(2)})`).join(', '));
    const by = new Map(); r.late.forEach(l => { const k = l.was + l.what.replace(/\d+/g, '#') + l.size, e = by.get(k); if (e) { e.n++; e.off = Math.min(e.off, l.off); } else by.set(k, { ...l, n: 1 }); });
    [...by.values()].sort((a, b) => a.at - b.at).slice(0, Number(E.TOP || 60)).forEach(l => console.log(`   ${l.at} ms ${l.n}x ${l.was} ${l.what} | ${l.size.join('x')} m, ${l.off} m off ${l.layers}`));
    fs.writeFileSync(path.join(OUT, `${name}-${LEVEL}.json`), JSON.stringify({ ...r, turns: 0, again: 0 }));
    console.log(`   SUM ${name} ${LEVEL} off by ${Math.max(...r.cam.filter(c => c[0] < 1000).map(c => far(by3(c), by3(end), 1))).toFixed(2)} m, he goes ${far(near(0), end, 4).toFixed(2)} m, shown ${Math.round(r.shown)}, steps ${r.lens}, roofs on later ${r.late.filter(l => l.was === 'hidden' && /roof/i.test(l.what)).length}, new things under 26 m in the first 3 s ${r.late.filter(l => l.at < 3000 && l.off < 26 && !/atch|chunkProx/.test(l.what)).length}, errors ${errors.length}`);
    await browser.close(); srv.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
