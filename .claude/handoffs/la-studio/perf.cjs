// What a frame of the take costs, two builds in turns (A B B A ...), each alone: JS ms of a frame from "Lights!" to "Cut!" (GL draws counted, not drawn),
// the longest frames from the moment the shoot is asked for till the lights, and ms to draw the take's picture to the end (software GL: compare only).
//   node .claude/handoffs/la-studio/perf.cjs <siteA> <siteB> <level> <rounds> [role]
const path = require('path'), { serve, boot } = require('../../../scripts/perf-lib.cjs');
const [A, B, LEVEL = 'high', N = '2', ROLE = 'cereal'] = process.argv.slice(2), med = (l, q = 0.5) => l.slice().sort((a, b) => a - b)[Math.floor((l.length - 1) * q)];
(async () => {
  const R = [[], []];
  for (let n = 0; n < +N; n++) for (const i of n % 2 ? [1, 0] : [0, 1]) {
    const srv = await serve(path.resolve([A, B][i])), p = await boot(srv, { level: LEVEL, nodraw: true, seed: 7, settle: 800, width: 960, height: 540 });
    const r = await p.page.evaluate(async ROLE => {
      const wait = ms => new Promise(q => setTimeout(q, ms)), until = async (f, s) => { for (let k = 0; k < s * 20 && !f(); k++) await wait(50); };
      decideNextAction = async () => {}; runAutonomousLifeTick = () => {}; const cal = ensureCalendar(); cal.epoch -= ((12 - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS;
      await ensureLaLoaded(); laSetUnlocked(true, 'test'); laLife = async () => {}; for (let k = 0; k < 400 && !laTripTeleport(); k++) await wait(200); await until(() => laWorld && laTrip.phase === 'la', 60);
      const n = laWorld.places.stage2.node || laWorld.places.stage2.door; Object.assign(indoorTrip.pos, { x: n.x + LA_ORIGIN.x, z: n.z + LA_ORIGIN.z }); await until(() => laWorld.crowd.ready, 20); await wait(2500);
      laPrepareTake = async () => true; const st = laWorld.studio.stage, role = LA_ROLES.find(q => q.id === ROLE);
      const F = [], L = []; let calls = 0, tris = 0, from = performance.now(), busy = 0, last = -1; window.__draw = t => { calls++; tris += t; };
      const raf = window.requestAnimationFrame; window.requestAnimationFrame = f => raf.call(window, t => { const a = performance.now(); if (t !== last) { if (last > 0) { const row = [busy, calls, tris]; if (st.spotLights[0].intensity > 0) F.push(row); else L.push([busy, last - from]); } last = t; busy = 0; calls = tris = 0; } f(t); busy += performance.now() - a; });
      const T = {}, wrap = (n, f) => function (...a) { const t = performance.now(), r = f.apply(this, a); (T[n] = T[n] || []).push([+(performance.now() - t).toFixed(1), +((t - from) / 1000).toFixed(1)]); return r; };
      if (typeof laSetMade === 'function') { laSetMade = wrap('set', laSetMade); laStageSet = wrap('stageSet', laStageSet); laShotPast = wrap('shotPast', laShotPast); } if (typeof laHallMade === 'function') { laHallMade = wrap('hall', laHallMade); laHallViewDraw = wrap('view', laHallViewDraw); laHallShut = wrap('shut', laHallShut); laCrewJobs = wrap('jobs', laCrewJobs); laSetDress = wrap('dress', laSetDress); }
      laShoot(laWorld, role); await until(() => st.spotLights[0].intensity > 0, 60); await wait(12500);
      window.__draw = null; window.__nodraw = false; const D = [], gl = renderer.getContext(), px = new Uint8Array(4);
      for (let k = 0; k < 9; k++) { const t = performance.now(); renderer.setRenderTarget(null); renderer.render(scene, camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); D.push(performance.now() - t); }
      for (const k in T) T[k] = T[k].sort((a, b) => b[0] - a[0]).slice(0, 2); return { T, F, L: L.sort((a, b) => b[0] - a[0]).slice(0, 4), D: D.slice(2) };
    }, ROLE);
    R[i].push(r); await p.browser.close(); srv.close();
    console.log(LEVEL, 'AB'[i], `frames ${r.F.length} JS ms ${med(r.F.map(q => q[0])).toFixed(2)} (95 % ${med(r.F.map(q => q[0]), 0.95).toFixed(1)}, max ${Math.max(...r.F.map(q => q[0])).toFixed(1)}) draws ${med(r.F.map(q => q[1]))} tris ${Math.round(med(r.F.map(q => q[2])) / 1000)}k | before: ${r.L.map(q => q[0].toFixed(0) + '@' + (q[1] / 1000).toFixed(1) + 's').join(' ')} | steps ${JSON.stringify(r.T)} | picture ${med(r.D).toFixed(0)} ms | errors ${p.errors.length} ${p.errors[0] || ''}`);
  }
  const m = R.map(l => med(l.map(r => med(r.F.map(q => q[0]))))); console.log(LEVEL, 'JS median A', m[0].toFixed(2), 'B', m[1].toFixed(2), ((m[1] / m[0] - 1) * 100).toFixed(1) + ' %'); process.exit(0);
})().catch(e => { console.log('ERR', String(e).slice(0, 500)); process.exit(1); });
