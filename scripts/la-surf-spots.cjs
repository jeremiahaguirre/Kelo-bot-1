// What a frame costs as he stands on LA's sand on his way to the sea, in the player's own view: builds against each other frame by frame in turns, at the same spots
// (24, 14, 6 and 0 u from the water), one hour, the same moments of the sea. The first build is opened twice: how far it is from itself is the noise. (software GL: compare only)
//   node scripts/la-surf-spots.cjs <siteA> <siteB> <fast|balanced|high>     (nothing else may run)
// SPOTS=24,14 N=12 (rounds a spot)  WIDE=1280: the picture's width  SHOTS=<dir>: the pictures  VARS=<json file> { name: [on, off] }: js for the second build, each measured in the same turns
const path = require('path'), fs = require('fs'), { serve, boot } = require('./perf-lib.cjs'), clock = require('./live-clock.cjs');
const [A, B, LEVEL = 'balanced'] = process.argv.slice(2), SPOTS = (process.env.SPOTS || '24,14,6,0').split(',').map(Number), N = +(process.env.N || 12), VARS = process.env.VARS ? JSON.parse(fs.readFileSync(process.env.VARS, 'utf8')) : {};
(async () => {
  const P = await Promise.all((process.env.ONE ? [B] : [A, A, B]).map(async d => boot(await serve(path.resolve(d)), { level: LEVEL, width: +(process.env.WIDE || 640), height: +(process.env.WIDE || 640) * 9 / 16, settle: 300, nodraw: true, clock: true, seed: 5 })));
  await Promise.all(P.map(({ page }) => page.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    window.__warp = true; decideNextAction = async () => {}; await ensureLaLoaded(); laLife = async () => {}; laSetUnlocked(true, 'test');
    for (let i = 0; i < 1500 && !(laWorld && indoorTrip.pos); i++) { if (!laTrip.inLA) laTripTeleport(); await wait(100); }
    const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour: 14, isNight: false, season: 'Summer', dayOfYear: 200 }; };
    if (typeof laSurfDay === 'function') { laSurfDay = () => 2.3; const f = laSurfFrame; window.__T = 1000; laSurfFrame = W => f(W, __T); }
    if (carriedObject) setCarriedObject(null, 0, { stow: true });
    state.cameraMode = 'follow'; await wait(1500);
    const z = laSheet(0, 1100).z, e = laBeachEdge(z), gl = renderer.getContext(), px = new Uint8Array(4);
    const RW = renderWorld; let ms = 0, D = 0, T = 0; window.__draw = t => { D++; T += t; };
    const now = window.__realNow;
    renderWorld = function () { D = T = 0; if (window.__cam) { camera.matrixAutoUpdate = true; camera.position.fromArray(__cam); camera.quaternion.fromArray(__cam, 3); camera.updateMatrixWorld(true); } const t = now(); const v = RW.apply(this, arguments); if (!window.__nodraw) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (window.__shoot) { window.__shot = renderer.domElement.toDataURL('image/png'); window.__shoot = false; } } ms = now() - t; return v; };
    window.__put = async (d, cam) => { const x = e + d; window.__nodraw = true; window.__cam = cam; Object.assign(indoorTrip.pos, { x: x + LA_ORIGIN.x, y: laGroundLocal(x, z), z: z + LA_ORIGIN.z }); laFace(-Math.PI / 2); await __frames(150); window.__nodraw = false; await __frames(3); return [...camera.position.toArray(), ...camera.quaternion.toArray()]; };
    window.__one = async () => { await __frames(1); let b = ms; for (let i = 0; i < 2; i++) { renderWorld(); b = Math.min(b, ms); } return [0, b, D, T]; };   // (the frame's picture, and twice more the same one: the quickest)
    await __frames(200);
  })));
  const run = async (SPOTS, N, VARS) => {
  const names = P.length === 1 ? ['now'] : ['main', 'main again', 'now'], b = P[P.length - 1].page, sum = {};
  const q = v => { v = v.slice().sort((x, y) => x - y); const n = Math.max(1, Math.ceil(v.length / 2)); return v.slice(0, n).reduce((x, y) => x + y, 0) / n; };   // (the quicker half)
  for (const d of SPOTS) {
    const cam = await P[0].page.evaluate(d => __put(d, null), d); await Promise.all(P.slice(1).map(p => p.page.evaluate(([d, c]) => __put(d, c), [d, cam]))); await P[0].page.evaluate(c => { window.__cam = c; }, cam);   // (all from where the first one's camera stands)
    const R = {}, add = (k, v) => (R[k] = R[k] || []).push(v);
    if (process.env.SHOTS) for (let i = 0; i < P.length; i++) { const u = await P[i].page.evaluate(async () => { window.__shoot = true; await __frames(1); return __shot; }); fs.writeFileSync(path.join(process.env.SHOTS, `${LEVEL}-${d}-${names[i].replace(' ', '-')}.png`), Buffer.from(u.split(',')[1], 'base64')); }
    for (let r = 0; r < N; r++) {
      await b.evaluate(t => { window.__T = t; }, 1000 + r * 1.9);   // (each round another moment of the waves)
      const order = P.map((_, i) => i); if (r % 2) order.reverse();
      for (const i of order) add(names[i], await P[i].page.evaluate(() => __one()));
      for (const [k, [on, off]] of Object.entries(VARS)) { await b.evaluate(`(()=>{${on}})()`); await b.evaluate(() => __frames(1)); add(k, await b.evaluate(() => __one())); await b.evaluate(`(()=>{${off}})()`); if (Object.keys(VARS).length) await b.evaluate(() => __frames(1)); }
    }
    const base = q(R[names[0]].map(v => v[1]));
    console.log(`${LEVEL} ${d} u`, Object.entries(R).map(([k, v]) => { const m = q(v.map(x => x[1])); (sum[k] = sum[k] || []).push(m); return `${k} ${m.toFixed(1)} (${((m / base - 1) * 100).toFixed(1)} %, d ${v[0][2]}, ${(v[0][3] / 1000).toFixed(0)}k)`; }).join(' | '));
  }
  const mean = v => v.reduce((x, y) => x + y, 0) / v.length, m0 = mean(sum[names[0]]);
  console.log(LEVEL, 'all', Object.entries(sum).map(([k, v]) => `${k} ${mean(v).toFixed(1)} (${((mean(v) / m0 - 1) * 100).toFixed(1)} %)`).join(' | '), 'page errors', P.map(p => p.errors.length).join(' '));
  };
  // (STAY=<port>: the pages stay open, each GET ?spots=24,14&n=8&vars=<file> measures again)
  if (process.env.STAY) { require('http').createServer(async (rq, rs) => { const u = new URL(rq.url, 'http://x').searchParams, out = [], log = console.log; console.log = (...a) => out.push(a.join(' ')); try { if (u.get('js')) out.push(JSON.stringify(await P[+(u.get('page') || P.length - 1)].page.evaluate(fs.readFileSync(u.get('js'), 'utf8')))); else await run(u.get('spots').split(',').map(Number), +(u.get('n') || 8), u.get('vars') ? JSON.parse(fs.readFileSync(u.get('vars'), 'utf8')) : {}); } catch (e) { out.push(String(e).slice(0, 500)); } console.log = log; rs.end(out.join('\n') + '\n'); }).listen(+process.env.STAY); console.log('ready'); return; }
  await run(SPOTS, N, VARS);
  for (const p of P) await p.browser.close(); process.exit(0);
})().catch(e => { console.error(String(e).slice(0, 600)); process.exit(1); });
