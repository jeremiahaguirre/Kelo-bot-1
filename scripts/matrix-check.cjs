// js/matrixfast.js: does everything he can see stand where it should, in every frame? Parts of scripts/solid-check.cjs are played; after each frame the place of every
// thing that is shown is worked out from scratch (positions and turns only) and held against its matrixWorld.   JOBS=3 node scripts/matrix-check.cjs <site> <parts>
const path = require('path'), { chromium } = require('playwright'), { serve } = require('./perf-lib.cjs'), { run } = require('./solid-check.cjs'), PARTS = { ...require('./solid-parts.cjs'), ...require('./solid-parts-out.cjs') };
const [SITE, ASK] = process.argv.slice(2), names = ASK.split(',').flatMap(a => (PARTS[a] ? [a] : Object.keys(PARTS).filter(n => n.startsWith(a))));
const watch = () => window.addEventListener('load', () => {
  const R = window.__mx = { frames: 0, looks: 0, shown: 0, bad: 0, worst: 0, list: {} }, P = THREE.Object3D.prototype, pool = [], M = new THREE.Matrix4(), seen = new WeakMap(), an = animateDiorama; let turn = 0;
  const look = (o, up, d) => {
    const W = pool[d] || (pool[d] = new THREE.Matrix4()); if (o.matrixAutoUpdate) M.compose(o.position, o.quaternion, o.scale); else M.copy(o.matrix);
    if (up) W.multiplyMatrices(up, M); else W.copy(M);
    if (o.matrixWorldAutoUpdate === false || o.updateMatrix !== P.updateMatrix) W.copy(o.matrixWorld);
    R.looks++; const fresh = turn > 1 && seen.get(o) !== turn - 1; if (fresh) R.shown++; seen.set(o, turn);
    const a = W.elements, b = o.matrixWorld.elements; let off = 0; for (let i = 0; i < 16; i++) off = Math.max(off, Math.abs(a[i] - b[i]));
    if (off > 1e-4) { R.bad++; if (off > R.worst) R.worst = off; const k = (o.name || o.type) + ' < ' + (o.parent && (o.parent.name || o.parent.type)); const L = R.list[k] = R.list[k] || { n: 0, off: 0, fresh: 0, step: String(window.__solid && window.__solid.step || '').slice(0, 40) }; L.n++; if (fresh) L.fresh++; L.off = Math.max(L.off, off); }
    for (const c of o.children) if (c.visible) look(c, W, d + 1);
  };
  animateDiorama = function (...q) { const r = an.apply(this, q); if (window.__solid) { turn++; R.frames++; scene.updateMatrixWorld(); look(scene, null, 0); } return r; };
});
(async () => {
  const srv = await serve(path.resolve(SITE)), base = `http://127.0.0.1:${srv.address().port}`, todo = names.slice(); let bad = 0;
  await Promise.all(Array.from({ length: Math.min(+process.env.JOBS || 3, todo.length) }, async () => {
    const browser = await chromium.launch(); let got = null;
    const with_ = { newContext: async o => { const c = await browser.newContext(o); await c.addInitScript(watch); const close = c.close.bind(c); c.close = async () => { got = await c.pages()[0].evaluate(() => window.__mx).catch(() => null); return close(); }; return c; } };
    while (todo.length) { const n = todo.shift(); got = null; let r; try { r = await run(with_, base, n); } catch (e) { console.log(`${n}: FAIL ${String(e.message || e).slice(0, 200)}`); bad++; continue; }
      if (!got || !got.frames) { console.log(`${n}: nothing looked at`); bad++; continue; }
      bad += got.bad; console.log(`${n}: ${got.frames} frames, ${got.looks} looks, ${got.shown} times a thing had just been shown, ${got.bad} wrong${got.bad ? `, worst ${got.worst.toFixed(3)}` : ''}; steps ${r.log.length}, page errors ${r.errors.length}${r.fail ? ' FAIL ' + r.fail : ''}`);
      Object.entries(got.list).sort((a, b) => b[1].off - a[1].off).slice(0, 10).forEach(([k, L]) => console.log(`   ${k}: ${L.n} x, most ${L.off.toFixed(3)}, just shown ${L.fresh}, first in ${L.step}`)); }
    await browser.close();
  }));
  console.log(bad ? `WRONG: ${bad}` : 'all of it where it should be'); srv.close(); process.exit(bad ? 1 : 0);
})();
