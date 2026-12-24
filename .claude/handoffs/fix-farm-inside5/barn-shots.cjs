// S=<scratch with farm.json> [W=1280] [HOUR=11] node barn-shots.cjs <_site> <out folder> <shots>   Pictures of him at his jobs in the big barn, on High: the job played on the checker's clock, drawn only at the moment asked for
const path = require('path'), fs = require('fs'), R = path.join(__dirname, '../../../scripts/'), { chromium } = require('playwright'), { serve } = require(R + 'perf-lib.cjs'), { CLOCK } = require(R + 'solid-check.cjs');
// name: [job, when (js), camera from x, height, z, to x, height, z (null: off him by dx, h, dz)], metres of the barn's frame
const SHOTS = {
  climb: ['feed', 'farmClimb.on && farmClimb.p > 5.4', [1.2, 1.9, 14.3], [3.1, 1.9, 11.6]],
  drop: ['feed', "farmLoft.on && carriedObject && carriedObject.userData.bale && Math.abs(farmInLocal('barn', state.botPos, { x: 0, z: 0 }).z) < 1.2 && !state.isWalking", [5.6, 4.7, 2.9], null],
  up: ['feed', 'farmClimb.on && farmClimb.p > 7.4', [5.6, 2.2, 14.3], [2.7, 2.7, 11.2]],
  take: ['feed', 'farmLoft.on && carriedObject && carriedObject.userData.bale && !keloHandoffBusy()', [5.2, 5.1, -6.4], null],
  throw: ['feed', 'farmFly.length && farmFly[0].clock() > 330', [-1.9, 2.1, 3.6], [2.4, 2.9, -0.4]],
  line: ['feed', "farmHold.g && farmHold.load && farmHold.P.t[1] > 1 && farmHold.k > 0.6", [1.7, 1.75, 12.2], null],
  line2: ['feed', "farmHold.g && farmInLocal('barn', state.botPos, { x: 0, z: 0 }).z > 8.6 && farmHold.load && farmHold.P.t[1] > 1 && farmHold.k > 0.6", [-0.9, 1.75, 7.2], null],
  fork: ['feed', "farmHold.g && farmHold.P.t[1] < 0.1 && farmHold.k > 0.8", [1.3, 1.6, 6.8], null],
  push: ['push', "farmHold.g && farmHold.P.t[2] > 2.2 && farmHold.P.t[1] < 0.1 && farmHold.k > 0.9", [1.6, 1.6, 8.4], null],
  bed: ['bed', "farmFly.some(F => F.o.name === 'farmForkful' && F.clock() > 200)", [-3.4, 1.8, 10.9], null],
  pen: ['calve', "farmHold.g && farmHold.load && farmHold.P.t[1] > 1 && farmHold.k > 0.7", [-3.0, 1.9, -0.9], null],
  pen2: ['calve', "farmHold.g && farmHold.P.t[1] < 0.1 && farmHold.k > 0.7", [-4.6, 1.8, -7.1], [-5.0, 0.8, -3.6]],
  bales: ['feed', "/^Setting/.test(state.moodTitle) && !carriedObject", [0.2, 0.9, 1.9], [1.6, 0.3, -0.3]],
  look: ['look', 'farmWV.look && farmWV.lookN > 60', [0.4, 1.7, 12.2], null],
  treat: ['treat', "/^Treating/.test(state.moodTitle) && keloIK.reachWL > 0.95", [-5.9, 1.9, 13.2], null],
  swing: ['haulin', "carriedObject && carriedObject.userData.bale && keloHand.down", [2.2, 1.9, -10.6], [-0.2, 1.2, -15]],
  hoist: ['haulin', 'farmHoist.load.length && farmHoist.p[1] > 4.4', [-1.6, 1.7, -8.2], [1.2, 2.7, -14.6]]
};
(async () => {
  const [,, SITE, OUT, LIST] = process.argv, W = +process.env.W || 1280, H = Math.round(W * (+process.env.RATIO || 0.625)), srv = await serve(path.resolve(SITE)), b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  const src = fs.readFileSync(path.join(__dirname, 'barn-jobs.cjs'), 'utf8'), play = src.slice(src.indexOf('const play = async') + 13, src.indexOf('\n};\n(async () => {') + 2);
  const save = JSON.parse(fs.readFileSync(process.env.S + '/farm.json')), by = {}; LIST.split(',').forEach(n => (by[SHOTS[n][0]] = by[SHOTS[n][0]] || []).push(n));
  await Promise.all(Object.keys(by).map(async job => {
    const p = await (await b.newContext({ viewport: { width: W, height: H }, serviceWorkers: 'block' })).newPage(); p.on('pageerror', e => console.log(job, 'ERROR', e.message)); await p.addInitScript(CLOCK, 7);
    await p.addInitScript(s => { for (const k in s) localStorage.setItem(k, s[k]); localStorage.setItem('kelo-graphics', 'high'); }, save); await p.goto(`http://127.0.0.1:${srv.address().port}/`, { timeout: 120000, waitUntil: 'load' });
    await p.evaluate(async () => { const C = window.__clock; window.alert = () => {}; window.__rw = renderWorld; renderWorld = () => {}; shaderWarmFrame = () => {}; decideNextAction = async () => {}; await C.idle(); while (C.now < 20000) { if (typeof state !== 'undefined') state.isPracticing = true; await C.go(50); } });
    await p.evaluate('window.__play = ' + play + '; 0');
    await p.evaluate(({ job, hour, sq }) => { { const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour, isNight: hour > 20 || hour < 6 }; }; } const S = { frame: () => {} }; window.__S = S; window.__over = false; const wait = ms => new Promise(r => setTimeout(r, ms));
      __play({ wait, S, arg: { job, day: 20, square: sq, max: 900000 }, step: async (n, f) => { window.__step = n; const r = await f(); console.log(n, r); } }).then(() => { window.__over = true; }, e => { window.__over = String(e.stack); }); }, { job, hour: +process.env.HOUR || 11, sq: +process.env.SQ || 40 });
    for (const n of by[job]) {
      const [, when, from, to] = SHOTS[n], fn = `window.__when = () => Boolean(${when}); 0`; await p.evaluate(fn);
      const d = await p.evaluate(async ({ from, to }) => { const C = window.__clock, r0 = C.real(); while (window.__over === false && C.real() - r0 < 240000) { await C.go(1000 / 30); if (typeof farmWV !== 'undefined') farmWV.lookN = farmWV.look ? (farmWV.lookN || 0) + 1 : 0; if (window.__when()) break; } if (!window.__when()) return 'never: ' + window.__over + ' ' + window.__step + ' ' + state.moodTitle;
        const eye = farmBarnV(...from), at = to ? farmBarnV(...to) : keloGroup.position.clone().add(new THREE.Vector3(0, 1.3, 0)); exploreCameraUpdate = () => { camera.position.copy(eye); controls.target.copy(at); camera.lookAt(at); return true; };
        exploreCameraUpdate(); for (let i = 0; i < (window.__warm ? 3 : 7); i++) { await C.go(1); exploreCameraUpdate(); camera.updateMatrixWorld(); keloGroup.visible = true; if (typeof lookRoof !== 'undefined') lookRoof.hidden.forEach(o => { o.visible = true; }); window.__rw(); await C.idle(); } window.__warm = true; exploreCameraUpdate(); camera.updateMatrixWorld(); window.__rw(); return renderer.domElement.toDataURL('image/jpeg', 0.92); }, { from, to });
      if (d.startsWith('data')) fs.writeFileSync(`${OUT}/${n}.jpg`, Buffer.from(d.split(',')[1], 'base64')); else console.log(n, d);
    }
  }));
  await b.close(); srv.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
