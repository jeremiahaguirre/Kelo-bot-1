module.exports = async (page, h) => {
  await h.wait(6000);
  await h.ev(() => { trySetHour(11.5); if (!window.__wf) { window.__wf = waitForArrival; waitForArrival = (ms, ...a) => window.__wf((ms || 60000) * 8, ...a); }
    if (typeof NEW_PLACES_TO_NOTICE !== 'undefined') { state.placesNoticed = state.placesNoticed || {}; NEW_PLACES_TO_NOTICE.forEach(p => { state.placesNoticed[p.key] = Date.now(); }); } });
  for (let i = 0; i < 120 && await h.ev(() => state.isBusy); i++) await h.wait(1000);
  console.log('ASK', await h.ev(async () => {
    state.vehicles.splice(0); renderVehicles3D(); state.toolInventory.push('A crawler bulldozer with a six-way blade'); const v = registerVehicle('A crawler bulldozer with a six-way blade'); window.__v = v;
    vehicleService(v).oil = 85;
    const r = await runMachineJob('garage', { vehicle: v, service: 'oil' }, 'test');
    const req = maintListRequest(v, 'oil');
    const r2 = await runMachineJob('garage', { vehicle: v, service: 'oil' }, 'test');
    return JSON.stringify({ r, r2, lists: state.requestsToUser.filter(x => x.service).length, lines: req && req.lines.map(l => l.name), single: state.requestsToUser.filter(x => !x.fulfilled && x.category !== 'joblist' && /oil/i.test(x.requestedGear || x.title || '')).length, speech: state.speechBubble });
  }));
  console.log('SEND', await h.ev(() => { const req = maintListRequest(window.__v, 'oil'); const e = sendRoadworkList(req.id, null, 'Jeremiah'); return JSON.stringify({ parcel: e && e.name, mailbox: state.mailbox.length, gotBefore: req.lines.map(l => rwLineGot(l)), owned: maintPartsMissing(window.__v, 'oil').length }); }));
  const t0 = Date.now();
  // (the mail run itself is the game's pickUpMail, covered by the harness: here the kit is opened as it opens it,
  // after his walk there)
  console.log('OPEN', await h.ev(async () => {
    state.isBusy = true;
    const kit = state.mailbox.find(p => p.jobKit && /Parts kit/.test(p.name)); state.mailbox.splice(state.mailbox.indexOf(kit), 1);
    const before = maintPartsMissing(window.__v, 'oil').length, from = [+state.botPos.x.toFixed(1), +state.botPos.z.toFixed(1)];
    const r = await Promise.race([openParcel(kit), new Promise(res => setTimeout(() => res('timeout'), 900000))]);
    return JSON.stringify({ r, before, from, after: maintPartsMissing(window.__v, 'oil').length, shop: maintShopSpot(window.__v) });
  }), Math.round((Date.now() - t0) / 1000) + 's');
  console.log('JOB', await h.ev(async () => { state.isBusy = false; state.isPracticing = false; const r = await Promise.race([runMachineJob('garage', { vehicle: window.__v, service: 'oil' }, 'test'), new Promise(res => setTimeout(() => res('timeout'), 30000))]); return JSON.stringify({ r: String(r), speech: state.speechBubble }); }));
  console.log('AFTER', await h.ev(() => { const req = maintListRequest(window.__v, 'oil'); return JSON.stringify({ missing: maintPartsMissing(window.__v, 'oil').map(l => l.name), got: req && req.lines.map(l => rwLineGot(l)), ledger: state.serviceParts, log: maintLog.slice(-4), carrying: typeof carriedObject !== 'undefined' && carriedObject ? carriedObject.name : null, bot: [+state.botPos.x.toFixed(1), +state.botPos.z.toFixed(1)] }); }));
};
