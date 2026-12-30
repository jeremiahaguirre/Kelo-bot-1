// js/shaderkeys.js on against off: the very same frame drawn both ways, pixel by pixel, and how often a shader's name is worked out for it.
//   node scripts/keys-same.cjs <_site> [level=high]     (seats: town, house, NetNode, farm, quarry, lake; day and night)
const { serve, boot } = require('./perf-lib.cjs'), path = require('path');
const [SITE = '_site', LEVEL = 'high'] = process.argv.slice(2);
(async () => {
  const srv = await serve(path.resolve(SITE)), { page, browser, errors } = await boot(srv, { level: LEVEL, seed: 7, width: 480, height: 300 });
  const r = await page.evaluate(async () => {
    decideNextAction = async () => {}; runAutonomousLifeTick = () => {}; const wait = ms => new Promise(q => setTimeout(q, ms)), out = [];
    // (the frame loop stands still: only what is asked for here is drawn)
    const raf = window.requestAnimationFrame; let hold = false, kept = []; window.requestAnimationFrame = f => (hold ? kept.push(f) : raf(f));
    const gl = renderer.getContext();
    const shoot = off => { window.KELO_SHADER_KEYS_OFF = off; for (let i = 0; i < 2; i++) renderWorld(); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, b = new Uint8Array(w * h * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); return b; };
    const seats = { town: [20, 20], house: [6, -4], netnode: [8, 9], farm: [300, -24], quarry: [-200, -260], lake: [40, 60] };
    for (const hour of [12, 21]) { const c = ensureCalendar(); c.epoch -= ((hour - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS;
      for (const [n, [x, z]] of Object.entries(seats)) { state.botPos = { x, z }; state.targetPos = { x, z }; keloGroup.position.x = x; keloGroup.position.z = z; state.cameraMode = 'follow'; state.followCam = true; await wait(3500); hold = true; await wait(300);
        const now = performance.now(), P = performance.now, D = Date.now, d = D(); performance.now = () => now; Date.now = () => d; const N = renderer.shadowMap; N.needsUpdate = true;
        let A, B, C, k0; try { shoot(true); A = shoot(true); C = shoot(true); k0 = shaderKeys.kept; shoot(false); B = shoot(false); k0 = shaderKeys.kept - k0; } finally { performance.now = P; Date.now = D; }
        const diff = (a, b) => { let q = 0, m = 0; for (let i = 0; i < a.length; i += 4) { const v = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); if (v) q++; m = Math.max(m, v); } return [q, m]; }; let lit = 0; for (let i = 0; i < A.length; i += 4) if (A[i] + A[i + 1] + A[i + 2] > 30) lit++;
        out.push([hour, n, diff(A, C), diff(A, B), Math.round(k0 / 4), Math.round(lit / A.length * 400), gl.getError()]); hold = false; kept.splice(0).forEach(f => raf(f)); } }
    return out; });
  console.log('hour, place | pixels that differ (most): off against off, on against off | names saved a picture | % not black | GL error'); r.forEach(q => console.log(q[0], q[1], '|', q[2].join(' ('), ') ,', q[3].join(' ('), ') |', q[4], '|', q[5], '|', q[6])); console.log('page errors', errors.length, errors[0] || ''); await browser.close(); srv.close();
})().catch(e => { console.error(String(e.stack || e).slice(0, 900)); process.exit(1); });
