// LA at 21 h, two builds in turns, whole frames (animateDiorama and the picture drawn to its end; software GL: compare only).
//   node night-frames.cjs <siteA> <siteB> [level] [turns]     (VIEWS=beach: only that one)     nothing else may run
const R = require('path').join(__dirname, '../../../scripts/'), { serve, boot } = require(R + 'perf-lib.cjs'), path = require('path');
const [, , A, B, LEVEL = 'high', TURNS = '7'] = process.argv;
(async () => {
  const P = []; for (const d of [A, B]) P.push(await boot(await serve(path.resolve(d)), { level: LEVEL, width: 640, height: 360, seed: 7, settle: 1500, nodraw: true }));
  for (const { page } of P) await page.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms)); decideNextAction = async () => {}; isBrainPaused = true; await ensureLaLoaded(); laLife = async () => {}; laSetUnlocked(true, 'test');
    const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour: 21, isNight: true }; };
    let ok = false; for (let i = 0; i < 480 && !ok; i++) { ok = laTripTeleport(); if (!ok) await wait(250); } if (!ok) throw new Error('no way into LA'); await wait(6000);
    const W = laWorld, o = LA_ORIGIN, V = window.__V = {}, sh = (id, s) => { const a = laShopToLocal(s, s.door.x - 30, s.door.z + 16), b = laShopToLocal(s, s.door.x + 6, s.door.z); V[id] = [[a.x + o.x, 3.2, a.z + o.z], [b.x + o.x, 5, b.z + o.z]]; };
    sh('hollywood', W.shops.brightByte); sh('beach', W.shops.beachGear); const c = W.streets.crossings[W.streets.crossings.length >> 1]; V.street = [[c.x + o.x + 2.8, 3, c.z + o.z + 40], [c.x + o.x + 2.8, 4, c.z + o.z - 40]]; V.over = [[o.x + 80, 70, o.z + 150], [o.x - 10, 0, o.z - 20]];
    const an = animateDiorama; let t = performance.now(); window.__raf = requestAnimationFrame; window.requestAnimationFrame = () => 0; await wait(500); window.__nodraw = false; const gl = renderer.getContext(), px = new Uint8Array(4);
    window.__one = v => { const [e, a] = V[v]; exploreCameraUpdate = () => { camera.position.set(...e); controls.target.set(...a); camera.lookAt(...a); return true; }; t += 1000 / 30; const s = performance.now(); an(t); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - s; };
  });
  let sum = [0, 0];
  for (const v of (process.env.VIEWS || 'hollywood,beach,street,over').split(',')) { const R = [[], []]; for (const { page } of P) await page.evaluate(v => { for (let i = 0; i < 3; i++) __one(v); }, v);
    for (let t = 0; t < +TURNS; t++) for (const i of t % 2 ? [1, 0] : [0, 1]) R[i].push(...await P[i].page.evaluate(v => [__one(v), __one(v)], v));
    const q = R.map(l => l.sort((a, b) => a - b)), m = q.map(l => l[l.length >> 1]); m.forEach((x, i) => { sum[i] += x; }); console.log(LEVEL, v.padEnd(10), 'A', m[0].toFixed(0), 'least', q[0][0].toFixed(0), '| B', m[1].toFixed(0), 'least', q[1][0].toFixed(0), '|', ((m[1] / m[0] - 1) * 100).toFixed(1) + ' %'); }
  console.log('sum of medians', sum.map(x => x.toFixed(0)).join(' -> '), ((sum[1] / sum[0] - 1) * 100).toFixed(1) + ' %, page errors', P.map(p => p.errors.length).join()); for (const p of P) await p.browser.close(); process.exit(0);
})().catch(e => { console.log('ERR', String(e).slice(0, 400)); process.exit(1); });
