// Does a "Run" on the 3D printer (queued with doWhenFree while he is busy) start a print once he is free?
const { open } = require('./lib.js');
(async () => {
  const { browser, page, errors } = await open({ w: 800, h: 500 });
  await page.waitForTimeout(15000);
  const r = await page.evaluate(async () => {
    const log = [];
    const w = workshopState(); w.known = w.known || {}; w.known.fdm = true; w.known.printbench = true;
    state.belongings.push({ name: 'A 3D printer', category: 'tool' }, { name: 'A spool of PLA filament', category: 'material' });
    const ofs = fetchFromStorehouse; fetchFromStorehouse = async (name, ...a) => { const shelf = storedItems().filter(i => i.name.toLowerCase() === String(name).toLowerCase()).map(i => JSON.stringify(i).slice(0, 200)); const x = await ofs(name, ...a); log.push(['fetch', name, JSON.stringify(x), shelf.join(' | '), state.speechBubble, state.moodTitle]); return x; };
    const orig = runMachineJob;
    runMachineJob = async (...a) => { log.push(['called', a[0], JSON.stringify({ busy: [state.isBusy, state.isBuilding, state.isPracticing, state.isSleeping], wsRunning: Boolean(workshopJobRunning), ready: machineReady('fdm', {}, { quiet: true }), missing: missingSupplies(WORKSHOP_MACHINES.fdm) })]); const x = await orig(...a); log.push(['returned', JSON.stringify(x), state.speechBubble]); return x; };
    log.push(['before', JSON.stringify({ known: machineKnown('fdm'), missing: missingSupplies(WORKSHOP_MACHINES.fdm) })]);
    state.isBusy = true;
    doWhenFree(() => runMachineJob('fdm', {}, 'Requested by Human'), { key: 'ws-run:fdm' });
    await new Promise(r => setTimeout(r, 6000));
    state.isBusy = false;
    const t0 = Date.now();
    while (Date.now() - t0 < 240000) { await new Promise(r => setTimeout(r, 2000)); if (workshopState().cycles.some(c => c.key === 'fdm') || log.some(l => l[0] === 'returned')) break; }
    return { log, cycles: workshopState().cycles.map(c => c.key), queue: freeQueue.map(j => j.key), mood: state.moodTitle, say: state.speechBubble };
  });
  console.log(JSON.stringify(r, null, 1).slice(0, 3000)); console.log('page errors', errors.length, JSON.stringify(errors.slice(0, 2)));
  await browser.close();
})();
