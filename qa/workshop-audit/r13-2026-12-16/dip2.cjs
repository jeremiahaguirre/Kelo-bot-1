const { open } = require('./lib.cjs');
(async () => {
  const { page, errors, close } = await open({ root: process.env.KELO_ROOT, port: 8969, w: 480, h: 270 });
  const logs = []; page.on('console', m => { if (/warn|error/.test(m.type())) logs.push(m.text().slice(0, 160)); });
  await page.waitForTimeout(15000);
  await page.evaluate(() => { decideNextAction = async () => {}; if (typeof runFreeQueue === 'function') runFreeQueue = () => {}; });
  for (let i = 0; i < 200; i++) { const b = await page.evaluate(() => state.isBusy || state.isBuilding || state.isPracticing || state.isWalking || state.riding || (indoorTrip && indoorTrip.active)); if (!b) break; await page.waitForTimeout(1000); }
  const r = await page.evaluate(async () => {
    const S = WORKSHOP_SITE, out = []; let on = true; const st2 = {}; window.__dy = {};
    const wrap = name => { const f = window[name]; if (typeof f !== 'function') return; window[name] = function (...a) { const y0 = keloGroup.position.y; const r = f.apply(this, a); const d = keloGroup.position.y - y0; if (indoorTrip.active && state.isWalking) { const s = __dy[name] || (__dy[name] = { n: 0, min: 0, max: 0, sum: 0 }); s.n++; s.min = Math.min(s.min, d); s.max = Math.max(s.max, d); s.sum += d; } return r; }; };
    ['keloSmoothRoot', 'keloApplyIK', 'keloClipRoot', 'keloClipEndFrame', 'keloHandoffFrame', 'finishKeloPose', 'updateIndoorTrip'].forEach(wrap);
    { const f = keloMcPose; keloMcPose = function (...a) { const P = f.apply(this, a); if (indoorTrip.active && state.isWalking) { const v = P[keloMcI.lift]; const s = __dy.mcLift || (__dy.mcLift = { n: 0, min: 0, max: 0, sum: 0 }); s.n++; s.min = Math.min(s.min, v); s.max = Math.max(s.max, v); s.sum += v; } return P; }; }
    { const f = keloSwimPose; keloSwimPose = function (...a) { if (indoorTrip.active) { const s = __dy.swim || (__dy.swim = { n: 0, k: 0 }); s.n++; s.k = Math.max(s.k, a[6] && a[6].k || 0); } return f.apply(this, a); }; }
    const floorY = WORKSHOP_PAD_Y + WS_F1;
    const tick = () => { if (!on) return; requestAnimationFrame(tick);
      if (!indoorTrip.active) return;
      out.push([+(keloGroup.position.x - S.x).toFixed(2), +(keloGroup.position.z - S.z).toFixed(2), +keloGroup.position.y.toFixed(3), indoorTrip.pos ? +indoorTrip.pos.y.toFixed(3) : null, +indoorTrip.crouch.toFixed(3), +(indoorTrip.crouchTarget||0).toFixed(2), state.isWalking ? 1 : 0, keloAnim.mode]);
    };
    requestAnimationFrame(tick);
    const st = { x: state.botPos.x, z: state.botPos.z };
    let ret; try { ret = await goIntoWorkshop({ title: 'probe', stops: [{ floor: 1, stand: workshopStationStandLocal('bench'), act: async () => { await new Promise(r => setTimeout(r, 3000)); return true; } }] }); } catch (e) { ret = 'ERR ' + e.message; }
    on = false;
    return { floorY, out, ret, st, site: [S.x, S.z], dy: __dy, lift: null };
  });
  const o = r.out;
  console.log('ret', r.ret, 'start', JSON.stringify(r.st), 'site', r.site, 'floorY', r.floorY, 'n', o.length);
  if (o.length) {
    console.log('groupY min/max', Math.min(...o.map(s => s[2])), Math.max(...o.map(s => s[2])), 'tripY min/max', Math.min(...o.map(s => s[3])), Math.max(...o.map(s => s[3])), 'crouch max', Math.max(...o.map(s => s[4])));
    const low = o.filter(s => s[2] < r.floorY - 0.05); console.log('below floor-0.05:', low.length, JSON.stringify(low.slice(0, 12)));
    console.log(o.filter((s, i) => i % 10 === 0).map(s => s.join(',')).join(' | ').slice(0, 2500));
  }
  console.log('dy', JSON.stringify(r.dy)); console.log('warns', JSON.stringify(logs.slice(0, 8)));
  console.log('page errors', errors.length);
  await close();
})().catch(e => { console.log('FATAL', e.stack); process.exit(1); });
