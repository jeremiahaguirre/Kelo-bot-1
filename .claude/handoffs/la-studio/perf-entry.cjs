// The long frames (> 30 ms of JS) from asking for the shoot to the lights, and what ran in them (CPU profile, by the outermost game functions): node perf-entry.cjs <site> <level> [role]
const path = require('path'), { serve, boot } = require('../../../scripts/perf-lib.cjs'); const [SITE, LEVEL = 'high', ROLE = 'cereal'] = process.argv.slice(2);
(async () => {
  const srv = await serve(path.resolve(SITE)), p = await boot(srv, { level: LEVEL, nodraw: true, seed: 7, settle: 500, width: 960, height: 540 }), c = await p.page.context().newCDPSession(p.page);
  await p.page.evaluate(async () => {
    const wait = ms => new Promise(q => setTimeout(q, ms)), until = window.__u = async (f, s) => { for (let k = 0; k < s * 20 && !f(); k++) await wait(50); };
    decideNextAction = async () => {}; runAutonomousLifeTick = () => {}; await ensureLaLoaded(); laSetUnlocked(true, 'test'); laLife = async () => {}; for (let k = 0; k < 400 && !laTripTeleport(); k++) await wait(200); await until(() => laWorld && laTrip.phase === 'la', 60);
    const n = laWorld.places.stage2.node || laWorld.places.stage2.door; Object.assign(indoorTrip.pos, { x: n.x + LA_ORIGIN.x, z: n.z + LA_ORIGIN.z }); await until(() => laWorld.crowd.ready, 20); await wait(4000); laPrepareTake = async () => true;
  });
  await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 500 }); await c.send('Profiler.start');
  await p.page.evaluate(async ROLE => { laShoot(laWorld, LA_ROLES.find(q => q.id === ROLE)); await __u(() => laWorld.studio.stage.spotLights[0].intensity > 0, 40); }, ROLE);
  const { profile: P } = await c.send('Profiler.stop'), N = new Map(P.nodes.map(n => [n.id, n])), up = new Map(); P.nodes.forEach(n => (n.children || []).forEach(k => up.set(k, n.id)));
  const stack = id => { const o = []; for (; id; id = up.get(id)) { const f = N.get(id).callFrame.functionName; if (f) o.unshift(f); } return o; };
  // tasks: samples between idles; the long ones and what they were in
  let t = P.startTime, cur = null; const out = []; P.samples.forEach((id, i) => { const dt = P.timeDeltas[i]; t += dt; const s = stack(id); if (/idle|program/.test(s.join())) { if (cur && cur.ms > 30) out.push(cur); cur = null; return; } cur = cur || { at: (t - P.startTime) / 1e6, ms: 0, by: {} }; cur.ms += dt / 1000; const k = s.filter(x => x !== '(root)').slice(0, 7).join('>') || '(gc)'; cur.by[k] = (cur.by[k] || 0) + dt / 1000; });
  for (const o of out.sort((a, b) => b.ms - a.ms).slice(0, 6)) console.log(o.at.toFixed(2) + ' s', o.ms.toFixed(0) + ' ms', Object.entries(o.by).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => v.toFixed(0) + ' ' + k).join(' | '));
  process.exit(0);
})().catch(e => { console.log('ERR', String(e).slice(0, 400)); process.exit(1); });
