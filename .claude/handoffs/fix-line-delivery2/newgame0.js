// All six in one new game with $0: he asks, it is sent within the minute, the post's 4 hours go by for real, then the board line to a finished board. For play.cjs.
(async () => {
  const S = WORKSHOP_SITE, C = window.__clock, t0 = C.now, say = s => window.__say(s), rec = () => JSON.stringify(lineRecord()).slice(0, 300);
  if (!lineRecord() || LINE_ORDER.some(k => !['want', 'asked'].includes(lineStep(k)))) return 'NOT A NEW GAME: ' + rec();
  state.wallet = walletDefault(); state.wallet.migrated = 1; Object.keys(WALLET_SOURCES).forEach(k => { state.wallet.seen[k] = Number(WALLET_SOURCES[k].read()) || 0; }); buildWorkshop3D(); await wait(1500); if (LINE_ORDER.some(k => wsModels[k])) return 'a machine stands there already';
  // (jumps: more than he can go in a frame, on foot indoors; and a machine or a piece of the kit)
  let last = null; const J = {}, jump = (n, o, max) => { if (!o || !o.parent) { delete J[n]; return; } const p = o.getWorldPosition(new THREE.Vector3()), q = J[n]; if (q && q.o === o && q.f === state.moodTitle) { const d = p.distanceTo(q.p); if (d > max) say(`JUMP ${n} ${d.toFixed(2)} at ${(p.x - S.x).toFixed(2)},${p.y.toFixed(2)},${(p.z - S.z).toFixed(2)} | ${state.moodTitle}`); } J[n] = { o, p, f: state.moodTitle }; };
  keloEveryFrame(() => { if (!lineBusy) { for (const k in J) delete J[k]; return; } if (!state.riding && indoorTrip.active) jump('he', keloGroup, 0.35); else delete J.he; if (hvyRt) { jump('machine', hvyRt.machine, 0.3); jump('jack', hvyRt.jack, 0.35); jump('tug', hvyRt.tug, 0.35); jump('l', hvyRt.pairs.l, 0.35); jump('r', hvyRt.pairs.r, 0.35); } jump('truck', lineTruckObj, 0.3); jump('stand', lineStandObj, 0.3); });
  // (SKIP: so many of them are in already, and he has just taken the pallet truck home from the last)
  const skip = 0; LINE_ORDER.slice(0, skip).forEach(k => { lineRecord()[k] = { at: 'placed' }; }); if (skip) { buildWorkshop3D(); lineShow(); await wait(2000); }
  { let since = 0, said = 0; keloEveryFrame(() => { const v = theForklift(); if (!v || state.riding !== v.id || !/^Driving/.test(state.moodTitle)) { since = 0; return; } since = since || C.now; if (C.now - since > 45000 && C.now - said > 15000) { said = C.now; say(`SLOW DRIVE at ${v.x.toFixed(2)},${v.z.toFixed(2)},${v.rotY.toFixed(2)} by ${vsHeld.by && (vsHeld.by.name || vsHeld.by.id || JSON.stringify(vsHeld.by).slice(0, 80))} ${typeof drvState !== 'undefined' ? JSON.stringify(Object.fromEntries(Object.entries(drvState).filter(e => ["string", "number", "boolean"].includes(typeof e[1])))).slice(0, 400) : ''} notes ${JSON.stringify(drvLog.slice(-4)).slice(0, 700)}`); } }); }
  for (const key of LINE_ORDER.slice(skip)) {
    const from = C.now, w0 = walletBalance(); let n = 0;
    while (!lineRequest(key)) { lineTick(); await wait(500); if (++n > 400) return `never asked for the ${key}: ${state.speechBubble}`; }
    say(`ASKED ${key}: ${lineRequest(key).question} | ${state.speechBubble}`); await wait(60000); const rq = lineRequest(key); postMail({ kind: 'request', from: 'Jeremiah', name: rq.requestedGear, category: rq.category, emoji: rq.icon, note: '' }); say(`SENT ${state.speechBubble}`); if (lineNext() !== key) return 'the next one is ' + lineNext();
    for (n = 0; lineStep(key) === 'asked' && n < 9000; n++) { const M = state.mailbox.find(q => q.kind === 'linecrate'); if (M && keloIsFree()) { say('LETTER from ' + M.from + ': ' + M.name + '. ' + M.note); await openParcel(M); say('PAPERS ' + state.speechBubble.slice(0, 90)); } await wait(1000); }
    // (from here on he goes to it by himself: js/electronicscrate.js lineTick)
    for (n = 0; (lineStep(key) !== 'placed' || linePending()) && n < 3000; n++) await wait(1000);
    const m = wsModels[key], a = smtAt(key), p = m && m.getWorldPosition(new THREE.Vector3());
    say(`${lineStep(key) === 'placed' && !linePending() ? 'IN ITS PLACE' : 'NOT IN'} ${key} after ${Math.round((C.now - from) / 1000)} s, ${m ? `off by ${Math.hypot(p.x - S.x - a.x, p.z - S.z - a.z).toFixed(3)}, on floor 2 ${(p.y - wsGroup.position.y - wsFloorY(2)).toFixed(3)}` : 'NO MODEL'} ${rec()}`);
    if (lineStep(key) !== 'placed' || linePending()) return 'stopped at ' + key; if (walletBalance() !== w0) return 'the wallet changed: ' + w0 + ' ' + walletBalance();
    await free(60);
  }
  const w = workshopState(), r = await runMachineJob('pcbline', {}); say('PCBLINE ' + JSON.stringify(r) + ' ' + state.speechBubble.slice(0, 100));
  // (what runs by itself runs its whole time; he goes back for it when it is done)
  for (let k = 0; k < 30 && w.cycles.length; k++) { const rec = w.cycles[0]; for (let i = 0; i < 40000 && w.cycles.includes(rec) && rec.alone && Date.now() < rec.startAt + rec.durMs; i++) await wait(1000); await free(60); const q = w.cycles.includes(rec) ? await wsCollectCycle(rec) : 'gone by itself'; say(`BACK ${rec.stopKey || rec.key} ${q}`); if (q === false) await wait(3000); }
  const out = { made: (w.made || []).map(m => m.name), wallet: walletBalance(), ledger: state.wallet.ledger, clockHours: +((C.now - t0) / 3600000).toFixed(2), gameHours: +((C.now - t0) / 1800000).toFixed(1) }; say('BOARD ' + JSON.stringify(out)); return out;
})()
