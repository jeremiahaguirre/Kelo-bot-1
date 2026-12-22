// Records what the real game plays (built site), from its own output node, as short mp3 clips to listen to.
//   npm run build:site && node scripts/record-clips.cjs <folder> [clip ...]
// The samples are taken straight off the node that goes to the loudspeaker (an AudioWorklet), at the game's own level,
// not made louder. The world is put into each scene (season, weather, machines switched on); his own ideas are paused
// and his voice is off (the browser here has none), so nothing ducks. GL draws are skipped: sound does not need them.
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process'), R = path.join(__dirname, '..');
const { serve, boot, holdArea } = require('./perf-lib.cjs');
const DIR = path.resolve(process.argv[2] || 'clips'), ONLY = process.argv.slice(3);
const CLIPS = {
  '1-quarry-blast': { secs: 12, area: 'quarry', set: () => {
    trySetSeason('Summer'); trySetHour(12); trySetWind('calm');
    const c = SITE.quarry.crusher; state.quarry = state.quarry || {}; state.quarry.crush = { until: Date.now() + 1e6 }; Object.assign(__hold, { x: c.x + 8, z: c.z + 6, dist: 14 });
    window.__blastAt = { x: c.x + 45, z: c.z + 10 };
  }, go: () => { setTimeout(() => blastEffect(__blastAt), 4000); } },
  '2-workshop': { secs: 12, area: 'workshop', set: () => {
    trySetSeason('Summer'); trySetHour(12); trySetWind('calm');
    const p = { x: WORKSHOP_SITE.x - 1.2, z: WORKSHOP_SITE.z + 0.5 }; Object.assign(state.botPos, p); state.targetPos = { ...p }; keloGroup.position.set(p.x, keloGroup.position.y, p.z);
    workshopState().cycles = [{ key: 'fdm', stopKey: 'fdm', alone: true, startAt: Date.now(), durMs: 1e6, title: 'Printing' }];
    Object.assign(__hold, { x: p.x, z: p.z, dist: 5 });
  }, go: () => {
    const ctx = { def: { key: 'bandsaw' }, say() {}, work() {}, wait: ms => new Promise(r => setTimeout(r, ms)) }, ham = () => keloDoing('hammer');
    machineStep(ctx, 'Sawing the bar to length', 5000).then(ham);
    const near = d => { const q = d.host.localToWorld(new THREE.Vector3(d.along === 'x' ? d.c : d.p, 1, d.along === 'x' ? d.p : d.c)); return Math.hypot(q.x - state.botPos.x, q.z - state.botPos.z); };
    const door = WS_DOOR_LIST.filter(d => d.kind === 'roll').sort((a, b) => near(a) - near(b))[0]; let n = 0;
    setTimeout(() => { const iv = setInterval(() => { door.seenAt = performance.now(); if (++n > 15) clearInterval(iv); }, 100); }, 6500);
  } },
  '3-truck-in-storm': { secs: 12, set: () => {
    trySetSeason('Spring'); trySetHour(12); trySetRain(true); trySetWind('gale'); window.__hold = null;
    state.unstoredItems.push('A dump truck'); if (state.inventory) state.inventory.push('A dump truck');
    const v = registerVehicle('A dump truck') || state.vehicles.find(q => /dump/.test(q.name)); v.fuel = 100; Object.assign(v, { x: -60, z: -9, rotY: Math.PI / 2 }); vehicleMeshes[v.id].position.set(v.x, vehicleMeshes[v.id].position.y, v.z); vehicleMeshes[v.id].rotation.y = v.rotY; window.__truck = v; window.__from = { x: v.x, z: v.z };
    const b = boardingSpot(v); Object.assign(state.botPos, b); keloGroup.position.set(b.x, keloGroup.position.y, b.z);
    state.cameraMode = 'follow'; const to = { x: -160, z: -150 };   // (down the haul road)
    driveVehicle(v, to, 'Driving').catch(e => console.log('drive ' + e));
  }, ready: () => state.riding === __truck.id && Math.abs(vehicleRideStates.get(vehicleMeshes[__truck.id]).speed || 0) > 1 && !sndS.ear.room && Math.hypot(vehicleMeshes[__truck.id].position.x - __from.x, vehicleMeshes[__truck.id].position.z - __from.z) > 22 },
  '4-footsteps-wood-gravel-snow-grass': { secs: 12, area: 'town', set: () => {
    trySetSeason('Summer'); trySetHour(12); trySetWind('calm');
    // (one straight walk; what is under his foot changes every 3 s)
    window.__under = 'wood'; groundUnderKelo = () => __under;
    Object.assign(state.botPos, { x: -40, z: -8 }); state.targetPos = { x: -40, z: -8 };
    // (walking, not running: his next mark is always a few steps ahead; the camera 5 u from him)
    setInterval(() => { const p = state.botPos; Object.assign(__hold, { x: p.x, z: p.z, dist: 5, pitch: 0.25 }); if (Math.hypot(state.targetPos.x - p.x, state.targetPos.z - p.z) < 2) state.targetPos = { x: p.x - 4, z: p.z - 0.25 }; }, 50);
  }, go: () => { ['gravel', 'snow', 'grass'].forEach((k, i) => setTimeout(() => { __under = k; }, 3000 * (i + 1))); } },
  '5-la-street': { secs: 12, area: 'la', set: async () => {
    trySetHour(14); trySetWind('breeze');
    for (let i = 0; i < 80 && !(laWorld && laWorld.crowd && laWorld.crowd.people && laWorld.crowd.people[0] && laWorld.traffic); i++) await new Promise(r => setTimeout(r, 300));
    // the busiest corner now
    let b = null, bn = -1; for (const c of laWorld.streets.crossings) { let n = 0; for (const k of laWorld.traffic.cars) if (Math.hypot(k.pos.x - c.x, k.pos.z - c.z) < 60) n++; if (n > bn) { bn = n; b = c; } }
    Object.assign(__hold, { x: LA_ORIGIN.x + b.x, z: LA_ORIGIN.z + b.z, dist: 9, pitch: 0.2 });
  }, ready: () => sndS.loops.filter(v => v.who && v.who.kind === 'car').length >= 2 },
  '6-summer-evening': { secs: 12, area: 'town', set: () => {
    trySetSeason('Summer'); trySetHour(22); trySetWind('calm'); trySetRain(false);
    Object.assign(__hold, { x: -46, z: -22, dist: 9, pitch: 0.2 });   // (out in the grass west of the town)
  } }
};
const WORKLET = "registerProcessor('tap', class extends AudioWorkletProcessor { process(i) { const c = i[0]; const n = c[0] ? c[0].length : 128; const o = new Float32Array(n * 2); if (c[0]) for (let k = 0; k < n; k++) { o[2 * k] = c[0][k]; o[2 * k + 1] = (c[1] || c[0])[k]; } this.port.postMessage(o, [o.buffer]); return true; } })";
function tap() {   // the last node before the loudspeaker also goes to a recorder
  const base = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (to, ...a) { if (to === this.context.destination && !this.__rec) window.__last = this; return base.call(this, to, ...a); };
  window.__record = async secs => {
    const ctx = __last.context;
    if (!window.__tapOn) { await ctx.audioWorklet.addModule('/__tap.js'); window.__tapOn = true; }
    const w = new AudioWorkletNode(ctx, 'tap', { numberOfOutputs: 0 }), parts = []; let n = 0;
    const need = secs * ctx.sampleRate * 2;
    const t0 = ctx.currentTime, from = { ...state.botPos }, steps = [], seen = new Set(), hits = {}, kb = sndHitPlay; sndHitPlay = function (v, S, ...a) { const k = Object.keys(SND_HITS).find(q => SND_HITS[q] === S) || 'step'; hits[k] = (hits[k] || 0) + 1; if (k === 'step') steps.push(+(ctx.currentTime - t0).toFixed(2)); return kb(v, S, ...a); };
    const iv = setInterval(() => sndS.loops.forEach(v => v.who && seen.add(v.who.kind)), 100);
    await new Promise(r => { w.port.onmessage = e => { if (n < need) { parts.push(e.data); n += e.data.length; if (n >= need) r(); } }; base.call(__last, w); });
    __last.disconnect(w); clearInterval(iv); sndHitPlay = kb;
    const all = new Int16Array(n); let i = 0, s = 0, pk = 0;
    for (const p of parts) for (const v of p) { s += v * v; pk = Math.max(pk, Math.abs(v)); all[i++] = Math.max(-1, Math.min(1, v)) * 32767; }
    const u = new Uint8Array(all.buffer); let b = ''; for (let k = 0; k < u.length; k += 32768) b += String.fromCharCode(...u.subarray(k, k + 32768));
    return { pcm: btoa(b), sr: ctx.sampleRate, rms: +(10 * Math.log10(s / n + 1e-12)).toFixed(1), peak: +(20 * Math.log10(pk + 1e-6)).toFixed(1), running: [...seen], blows: hits, steps: steps.slice(0, 14).join(' '), moved: +Math.hypot(state.botPos.x - from.x, state.botPos.z - from.z).toFixed(1), at: [state.botPos.x, state.botPos.z, state.isWalking, state.speechBubble.slice(0, 60)].join(), bad: [...sndS.bad], indoors: Boolean(sndS.ear.room) };
  };
}
(async () => {
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(path.join(R, '_site', '__tap.js'), WORKLET);
  const srv = await serve(path.join(R, '_site'));
  for (const name in CLIPS) {
    if (ONLY.length && !ONLY.some(o => name.includes(o))) continue;
    const C = CLIPS[name], { browser, page, errors } = await boot(srv, { level: 'balanced', nodraw: true, width: 480, height: 270, settle: 1000 });
    page.on('console', m => { if (/sound:|^drive /.test(m.text())) console.log(m.text()); });
    try {
      await page.evaluate(tap);
      await page.evaluate(() => { decideNextAction = async () => {}; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; noticeNewPlaces = async () => false; tryActivity = async () => false; doWhenFree = () => false; freeQueue.length = 0; state.voiceEnabled = false; });
      await page.waitForFunction(() => keloIsFree() && !state.isWalking, null, { timeout: 45000, polling: 200 });
      await page.mouse.click(240, 10); await page.waitForTimeout(500);
      if (C.area) await holdArea(page, C.area);
      await page.evaluate(C.set);
      await page.waitForTimeout(4000);   // (the weather and the places settle)
      if (C.ready) await page.waitForFunction(C.ready, null, { timeout: 25000, polling: 100 }).catch(async e => { throw new Error('not ready: ' + await page.evaluate(() => JSON.stringify([state.riding, state.botPos, Boolean(sndS.ear.room), state.speechBubble, window.__truck && vehicleMeshes[__truck.id].position, window.__from]))); });
      const r = await page.evaluate(async ([go, secs]) => { const p = __record(secs); if (go) (0, eval)('(' + go + ')')(); return p; }, [C.go ? C.go.toString() : null, C.secs]);
      const raw = path.join(DIR, name + '.raw'); fs.writeFileSync(raw, Buffer.from(r.pcm, 'base64'));
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 's16le', '-ar', String(r.sr), '-ac', '2', '-i', raw, '-af', `afade=t=in:d=0.05,afade=t=out:st=${C.secs - 0.3}:d=0.3`, '-b:a', '128k', path.join(DIR, name + '.mp3')]); fs.unlinkSync(raw);
      delete r.pcm; console.log(name, JSON.stringify(r), 'page errors', errors.length, errors[0] || '');
    } catch (e) { console.log(name, 'FAILED', e.message.slice(0, 300), errors[0] || ''); process.exitCode = 1; }
    await browser.close();
  }
  srv.close();
})();
