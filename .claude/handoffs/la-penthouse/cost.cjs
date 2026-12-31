// What a frame costs by the penthouse's pool and fires, in its rooms and from the street: two builds in turns at the same places, nothing else running (software GL: compare only).
// Two browsers differ by up to 7 % with the SAME build in both (LA penthouse #8, 2026-12-31): believe a difference only if it stays with the two sites swapped, or measure inside one page with VARS.
//   node .claude/handoffs/la-penthouse/cost.cjs <siteA> <siteB> <fast|balanced|high> [N rounds]     SPOTS=pool-13,fire-21   WIDE=640   VARS=<json file> { name: [on, off] }: js for the second build alone (siteA is then not opened), each against it as it is
const path = require('path'), { serve, boot } = require('../../../scripts/perf-lib.cjs');
const [A, B, LEVEL = 'balanced', N = 8] = process.argv.slice(2), WIDE = +(process.env.WIDE || 640);
const V = { dressing: [[18.35, 5.45, 21.2], [18.5, 4.7, 16.0]], bath: [[20.9, 5.45, 21.2], [24.0, 4.7, 16.4]], lounge: [[26.6, 5.45, 24.2], [27.9, 4.7, 16.8]], media: [[20.0, 5.7, 5.8], [15.6, 4.7, 2.4]], guest: [[24.6, 5.45, 5.9], [21.2, 4.5, 2.0]], barroom: [[15.6, 1.6, 6.1], [18.8, 1.0, 2.6]], family: [[21.2, 1.6, 6.3], [25.6, 0.9, 2.0]], study: [[29.2, 1.6, 22.6], [24.6, 1.0, 17.6]], wine: [[19.9, 1.6, 21.2], [22.6, 1.1, 18.8]], bed: [[11.0, 5.45, 17.0], [15.6, 4.6, 19.7]], gallery: [[16.9, 5.4, 14.9], [17.1, 4.9, 6.6]], lobby: [[18.45, 1.6, 15.9], [22.9, 1.1, 13.9]], pool: [[-4.3, 1.6, 8.6], [-6.8, -1.4, 7.6]], steps: [[-4.2, 2.5, 7.6], [-6.6, -0.9, 4.6]], fire: [[1.9, 0.95, 24.6], [-0.4, 0.1, 25.75]], flames: [[0.5, 0.6, 25.2], [-0.3, 0.1, 25.7]], hearth: [[4.7, 1.3, 3.0], [4.55, 0.8, 0.5]], salon: [[8.6, 2.2, 12.2], [4.6, 2.3, 1]], glass: [[8.5, 1.65, 8], [-8, 1.6, 11]], deck: [[-0.7, 1.65, 6.5], [-13, 0.35, 15]] };
const X = { plaza: [[150, 3, -10], [215, 34, -95]], street: [[184, 3, 2], [222, 31, -99]] };
const SPOTS = (process.env.SPOTS || 'pool-13,steps-13,hearth-13,salon-13,glass-13,street-13,plaza-13,pool-21,fire-21,flames-21,salon-21,street-21').split(',');
const at = p => [191.6 + 1.6 * p[0], 51.164 + 1.6 * p[1], -118.98 + 1.6 * p[2]], view = n => (X[n] || V[n].map(at));
const VARS = process.env.VARS ? JSON.parse(require('fs').readFileSync(process.env.VARS, 'utf8')) : null;
(async () => {
  const P = await Promise.all((VARS ? [B] : [A, B]).map(async d => boot(await serve(path.resolve(d)), { level: LEVEL, width: WIDE, height: WIDE * 9 / 16, settle: 300, nodraw: true, clock: true, seed: 5 })));
  await Promise.all(P.map(({ page }) => page.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    window.__warp = true; decideNextAction = async () => {}; await ensureLaLoaded(); await laKitsReady(); laLife = async () => {}; laSetUnlocked(true, 'test');
    for (let i = 0; i < 1500 && !(laWorld && indoorTrip.pos); i++) { if (!laTrip.inLA) laTripTeleport(); await wait(100); }
    if (typeof laPhComeNear === 'function') await laPhComeNear(laWorld);
    window.__h = 13; const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour: __h, isNight: __h > 19, season: __h > 19 ? 'Winter' : 'Summer', dayOfYear: __h > 19 ? 355 : 200 }; };
    exploreCameraUpdate = () => { if (window.__at) { camera.position.fromArray(__at[0]); controls.target.fromArray(__at[1]); camera.lookAt(...__at[1]); if (camera.fov !== 55) { camera.fov = 55; camera.updateProjectionMatrix(); } } return true; };
    controls.maxPolarAngle = Math.PI; controls.minPolarAngle = 0; controls.minDistance = 0; controls.maxDistance = 1e6;   // (else the lens is lifted: 'street' was seen from 34 u up)
    const gl = renderer.getContext(), px = new Uint8Array(4), RW = renderWorld, now = window.__realNow; let ms = 0, D = 0; window.__draw = () => { D++; };
    renderWorld = function () { D = 0; const t = now(), v = RW.apply(this, arguments); if (!window.__nodraw) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } ms = now() - t; return v; };
    window.__put = async (h, a, b) => { const o = LA_ORIGIN, w = p => [p[0] + o.x, p[1], p[2] + o.z]; __h = h; __at = [w(a), w(b)]; window.__nodraw = true; await __frames(60); for (let i = 0; i < 60 && Math.abs(SKY_STATE.hour - h) > 0.1; i++) await __frames(15); window.__sky = [SKY_STATE.hour, SKY_STATE.night]; await __frames(60); window.__nodraw = false; await __frames(2); };
    window.__one = async () => { await __frames(1); let b = ms; for (let i = 0; i < 2; i++) { renderWorld(); b = Math.min(b, ms); } return [b, D]; };
  })));
  const q = v => { v = v.slice().sort((x, y) => x - y); const n = Math.max(1, Math.ceil(v.length / 2)); return v.slice(0, n).reduce((x, y) => x + y, 0) / n; }, all = [0, 0];
  for (const s of SPOTS) {
    const [n, h] = s.split('-'), v = view(n), R = [[], []], D = [0, 0]; await Promise.all(P.map(p => p.page.evaluate(([h, a, b]) => __put(h, a, b), [+h, ...v])));
    const sky = await P[P.length - 1].page.evaluate(() => { const f = laWorld.group.getObjectByName('la-ph-far'); return `hour ${__sky[0]} night ${__sky[1].toFixed(2)} lens ${camera.position.y.toFixed(1)}${f && f.visible ? ' far' : ''}`; });
    if (VARS) {
      const pg = P[0].page, T = { now: [] }, C = {}, one = async k => { const [m, d] = await pg.evaluate(() => __one()); (T[k] = T[k] || []).push(m); C[k] = d; };
      for (let r = 0; r < +N; r++) { await one('now'); for (const [k, [on, off]] of Object.entries(VARS)) { await pg.evaluate(`(()=>{${on}})()`); await pg.evaluate(() => __frames(2)); await one(k); await pg.evaluate(`(()=>{${off}})()`); await pg.evaluate(() => __frames(2)); } }
      console.log(`${LEVEL} ${s.padEnd(10)}`, Object.entries(T).map(([k, v]) => `${k} ${q(v).toFixed(1)} (${((q(v) / q(T.now) - 1) * 100).toFixed(1)} %, d ${C[k]})`).join(' | ')); continue;
    }
    for (let r = 0; r < +N; r++) for (const i of r % 2 ? [1, 0] : [0, 1]) { const [m, d] = await P[i].page.evaluate(() => __one()); R[i].push(m); D[i] = d; }
    const [a, b] = R.map(q), half = R[0].filter((_, i) => i % 2), other = R[0].filter((_, i) => !(i % 2)); all[0] += a; all[1] += b;
    console.log(`${LEVEL} ${s.padEnd(10)} ${a.toFixed(1)} -> ${b.toFixed(1)} ms (${((b / a - 1) * 100).toFixed(1)} %, noise ${((q(half) / q(other) - 1) * 100).toFixed(1)} %)  draws ${D.join(' -> ')}  ${sky}`);
  }
  if (!VARS) console.log(LEVEL, 'all', `${((all[1] / all[0] - 1) * 100).toFixed(1)} %`, 'page errors', P.map(p => p.errors.length).join(' ')); for (const p of P) await p.browser.close(); process.exit(0);
})().catch(e => { console.error(String(e).slice(0, 600)); process.exit(1); });
