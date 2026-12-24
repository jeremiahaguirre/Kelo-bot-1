(async () => {
  const S = WORKSHOP_SITE, C = window.__clock, t0 = C.now, say = s => window.__say(s), rec = () => JSON.stringify(lineRecord()).slice(0, 300);
  if (!lineRecord() || LINE_ORDER.some(k => !['want', 'asked'].includes(lineStep(k)))) return 'NOT A NEW GAME: ' + rec();
  buildWorkshop3D(); await wait(1500); if (LINE_ORDER.some(k => wsModels[k])) return 'a machine stands there already';
  // (jumps: more than he can go in a frame, on foot indoors; and a machine or a piece of the kit)
  let last = null; const J = {}, jump = (n, o, max) => { if (!o || !o.parent) { delete J[n]; return; } const p = o.getWorldPosition(new THREE.Vector3()), q = J[n]; if (q && q.o === o && q.f === state.moodTitle) { const d = p.distanceTo(q.p); if (d > max) say(`JUMP ${n} ${d.toFixed(2)} at ${(p.x - S.x).toFixed(2)},${p.y.toFixed(2)},${(p.z - S.z).toFixed(2)} | ${state.moodTitle}`); } J[n] = { o, p, f: state.moodTitle }; };
  keloEveryFrame(() => { if (!lineBusy) { for (const k in J) delete J[k]; return; } if (!state.riding && indoorTrip.active) jump('he', keloGroup, 0.35); else delete J.he; if (hvyRt) { jump('machine', hvyRt.machine, 0.3); jump('jack', hvyRt.jack, 0.35); jump('tug', hvyRt.tug, 0.35); jump('l', hvyRt.pairs.l, 0.35); jump('r', hvyRt.pairs.r, 0.35); } jump('truck', lineTruckObj, 0.3); jump('stand', lineStandObj, 0.3); });
  for (const key of LINE_ORDER) {
    const from = C.now; let n = 0;
    while (!lineRecord()[key] || lineRecord()[key].at !== 'asked') { lineTick(); await wait(500); if (++n > 400) return `never bought the ${key}: ${state.speechBubble}`; }
    say(`BOUGHT ${key}`); lineRecord()[key].due = Date.now(); if (lineNext() !== key) return 'the next one is ' + lineNext();
    for (n = 0; lineStep(key) === 'asked' && n < 600; n++) { const M = state.mailbox.find(q => q.kind === 'linecrate'); if (M && keloIsFree()) { await openParcel(M); say('PAPERS ' + state.speechBubble.slice(0, 90)); } await wait(1000); }
    // (from here on he goes to it by himself: js/electronicscrate.js lineTick)
    for (n = 0; (lineStep(key) !== 'placed' || linePending()) && n < 3000; n++) await wait(1000);
    const m = wsModels[key], a = smtAt(key), p = m && m.getWorldPosition(new THREE.Vector3());
    say(`${lineStep(key) === 'placed' && !linePending() ? 'IN ITS PLACE' : 'NOT IN'} ${key} after ${Math.round((C.now - from) / 1000)} s, ${m ? `off by ${Math.hypot(p.x - S.x - a.x, p.z - S.z - a.z).toFixed(3)}, on floor 2 ${(p.y - wsGroup.position.y - wsFloorY(2)).toFixed(3)}` : 'NO MODEL'} ${rec()}`);
    if (lineStep(key) !== 'placed' || linePending()) return 'stopped at ' + key;
    await free(60);
  }
  const w = workshopState(), def = WORKSHOP_MACHINES.pcbline || {}; const r = await runMachineJob('pcbline', {}); say('PCBLINE ' + JSON.stringify(r) + ' ' + state.speechBubble.slice(0, 100)); return r;
})()
