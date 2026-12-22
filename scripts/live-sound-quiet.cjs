// Birds, crickets, gulls, LA doors and the low-loader in the real game (built site): what is heard, and that it stops.
//   npm run build:site && node scripts/live-sound-quiet.cjs
const path = require('path'), R = path.join(__dirname, '..'), { serve, boot, holdArea } = require('./perf-lib.cjs');
const PREP = () => {
  decideNextAction = async () => {}; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; tryActivity = async () => false; doWhenFree = () => false; freeQueue.length = 0; state.voiceEnabled = false;
  window.__hits = []; const kb = keloSound; keloSound = (k, ...a) => { const r = kb(k, ...a); __hits.push(k + (r ? '' : '-')); return r; };
  // watches for ms: every kind of blow, every running sound with how long it ran (s)
  window.__watch = async (ms, during) => { __hits.length = 0; const ran = {}; const t0 = performance.now(), p = during && during(); while (performance.now() - t0 < ms) { await new Promise(r => setTimeout(r, 50)); for (const v of sndS.loops) if (v.who) ran[v.kind] = (ran[v.kind] || 0) + 0.05; } await p; for (const k in ran) ran[k] = +ran[k].toFixed(1); return { ran, blows: __hits.reduce((o, k) => (o[k] = (o[k] || 0) + 1, o), {}), bad: [...sndS.bad] }; };
};
const open = async srv => { const g = await boot(srv, { level: 'balanced', nodraw: true, width: 320, height: 200, settle: 500 }); await g.page.evaluate(PREP); await g.page.mouse.click(200, 10); await g.page.waitForTimeout(500); return g; };
const home = async srv => {
  const { browser, page, errors } = await open(srv), o = {};
  await holdArea(page, 'town');
  const env = (s, h, rain) => page.evaluate(([s, h, rain]) => { trySetSeason(s); trySetHour(h); trySetRain(rain); trySetWind('calm'); Object.assign(__hold, { x: state.botPos.x - 14, z: state.botPos.z + 2, dist: 9, pitch: 0.2 }); }, [s, h, rain]);
  const w = async (n, ms) => { await page.waitForTimeout(1500); o[n] = await page.evaluate(ms => __watch(ms), ms); };
  await env('Summer', 22, false); await w('summer night', 2500);
  o.spots = await page.evaluate(() => sndCrickets.list.map(q => [q.id, +q.d.toFixed(0), groundKindAt(q.x, q.z)].join()));
  await env('Summer', 22, true); await w('summer night, rain', 2000);
  await env('Winter', 22, false); await w('winter night', 2000);
  for (const s of ['Spring', 'Winter']) {
    await env(s, 10, false); await page.waitForTimeout(1500);
    o[s + ' morning birds'] = await page.evaluate(async () => {
      state.unlockedFeatures = { ...state.unlockedFeatures, wildlife: true }; if (!wildlifeGroup) buildWildlife3D(); await new Promise(r => setTimeout(r, 1200)); const f = wildBirdFlocks; f.forEach(q => { q.roost = false; if (q.mode === 'fly') wildStartLanding(q, false); if (q.mode === 'land') q.timer = 5; }); for (let i = 0; i < 48 && !f.some(q => q.mode === 'down' && !q.roost); i++) await new Promise(r => setTimeout(r, 250));
      const q = f.find(q => q.mode === 'down' && !q.roost); if (!q) return 'no flock settled: ' + f.map(z => z.sp.name + ' ' + z.mode + ' ' + z.roost).join(); Object.assign(__hold, { x: q.birds[0].pos.x, z: q.birds[0].pos.z, dist: 25 }); await new Promise(r => setTimeout(r, 600));
      const r = await __watch(4000, () => { const iv = setInterval(() => { q.sndAt = 1; }, 900); setTimeout(() => clearInterval(iv), 3500); }); return { sp: f.map(z => z.sp.name + ' ' + z.mode).join(), ...r };
    });
  }
  await env('Summer', 12, false);
  o.rig = await page.evaluate(async () => {
    state.unstoredItems.push(LOWLOADER_ASK); const ll = registerVehicle(LOWLOADER_ASK); if (!ll) return 'no low-loader'; await new Promise(r => setTimeout(r, 1500));
    const u = vehicleMeshes[ll.id].userData; if (!u.ramps) return 'not a rig: ' + ll.name; const at = u.ramps.getWorldPosition(new THREE.Vector3()); Object.assign(__hold, { x: at.x, z: at.z, dist: 10 }); await new Promise(r => setTimeout(r, 2500));
    const far = +camera.position.distanceTo(at).toFixed(0), rooms = [Boolean(sndRoomAt(at.x, at.y, at.z)), Boolean(sndS.ear.room)];
    const down = await __watch(4500, () => lowloaderRampsTo(ll, 'down', 2500)); u.cable.visible = true; const pull = await __watch(1500); u.cable.visible = false; await new Promise(r => setTimeout(r, 500)); const after = await __watch(800); return { far, rooms, at: [at.x | 0, at.z | 0, ll.x | 0, ll.z | 0, camera.position.x | 0, camera.position.z | 0].join(), down, pull, after };
  });
  o.errors = errors.slice(0, 3); await browser.close(); return o;
};
const la = async srv => {
  const { browser, page, errors } = await open(srv), o = {};
  await holdArea(page, 'la'); await page.waitForFunction(() => laWorld && laWorld.shops && laWorld.gulls && laWorld.gulls.length, null, { timeout: 40000, polling: 300 });
  await page.evaluate(() => trySetHour(13));
  const door = id => page.evaluate(async id => { const s = laWorld.shops[id], v = new THREE.Vector3(s.door.x, 1, s.door.z); s.g.updateMatrixWorld(true); s.g.localToWorld(v); Object.assign(__hold, { x: v.x, z: v.z, dist: 6, pitch: 0.2 }); await new Promise(r => setTimeout(r, 800)); return __watch(3000, async () => { await laAnimateDoor(s, 1, 340); await new Promise(r => setTimeout(r, 700)); await laAnimateDoor(s, 0, 380); }); }, id);
  o['Casa Luz door (swings)'] = await door('casaLuz'); o['Bright Byte door (slides)'] = await door('brightByte');
  o.kuber = await page.evaluate(async () => { const car = laKuberCar(), d = { car, rig: car.userData.kuber, pos: { x: 0, z: 0 } }; car.position.set(__hold.x, 0, __hold.z); laWorld.traffic.others = laWorld.traffic.others || []; laWorld.traffic.others.push(d); const r = await __watch(3500, async () => { await laKuberDoor(car, true); await laKuberDoor(car, false); }); laWorld.traffic.others.pop(); return r; });
  o.gulls = await page.evaluate(async () => { const g = laWorld.gulls[0]; Object.assign(__hold, { x: LA_ORIGIN.x + g.x, z: LA_ORIGIN.z + g.z, dist: 14 }); await new Promise(r => setTimeout(r, 800)); return __watch(4000, () => { const iv = setInterval(() => { sndSeen.gull = 1; }, 1200); setTimeout(() => clearInterval(iv), 3800); }); });
  o.errors = errors.slice(0, 3); await browser.close(); return o;
};
(async () => { const srv = await serve(path.join(R, '_site')); const r = await Promise.all([home(srv), la(srv)].map(p => p.catch(e => 'ERR ' + e.message.slice(0, 400)))); for (const o of r) console.log(typeof o === 'string' ? o : Object.entries(o).map(([k, v]) => k + ': ' + JSON.stringify(v)).join('\n')); srv.close(); })();
