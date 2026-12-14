// Step 2: old saves load. (1) a save from before step 1 (layout 0 positions, no layoutVersion: a plane build in old
// bay 1, a pickup in old parking 2, the forklift at its charger); (2) a save from after step 1 (layoutVersion 1).
// Each is saved, the page reloaded: the north building, its P/D points and the parked forklift, 0 page errors.
const { open } = require('./lib.js');
const fs = require('fs');
const OUT = '/tmp/claude-0/s/282494990728/scratchpad/step2reload';
fs.mkdirSync(OUT, { recursive: true });
const log = (...a) => { const s = a.join(' '); console.log(s); fs.appendFileSync(OUT + '/log.txt', s + '\n'); };
const after = () => ({
  layoutVersion: state.workshop && state.workshop.layoutVersion,
  north: Boolean(typeof wnBuilt !== 'undefined' && wnBuilt.north), pd: typeof northBuildingPD === 'function' ? northBuildingPD().length : null,
  northWalls: worldObstacles.filter(o => o.northBuilding).length,
  forklift: (() => { const v = theForklift(); return v ? { at: [+v.x.toFixed(2), +v.z.toFixed(2)], park: [FORKLIFT_CHARGER.park.x, FORKLIFT_CHARGER.park.z], mesh: Boolean(vehicleMeshes[v.id]) } : null; })(),
  build: (state.buildProjects || []).filter(p => p.id === 'pb').map(p => ({ bay: p.site && p.site.bay, progress: p.progress })),
  pickup: (state.vehicles || []).filter(v => v.id === 'pk').map(v => [+v.x.toFixed(1), +v.z.toFixed(1)])
});
(async () => {
  fs.writeFileSync(OUT + '/log.txt', '');
  for (const kind of ['before-step-1', 'after-step-1']) {
    const { browser, page, errors } = await open({ w: 800, h: 500 });
    await page.waitForTimeout(15000);
    await page.evaluate(kind => {
      state.vehicles = (state.vehicles || []).filter(v => !/forklift|pickup/i.test(v.name));
      state.belongings.push({ name: 'An electric forklift', category: 'vehicle' });
      state.vehicles.push({ id: 'fk1', name: 'An electric forklift', kind: 'forklift', x: FORKLIFT_CHARGER.park.x, z: FORKLIFT_CHARGER.park.z, rotY: FORKLIFT_CHARGER.park.rotY, charge: 70, load: 0, fuel: 0, wear: 0 });
      state.workshop = state.workshop || {};
      state.diaryEntries = state.diaryEntries && state.diaryEntries.length ? state.diaryEntries : [{ text: 'an old day', time: 'x' }];
      if (kind === 'before-step-1') {
        const b = { id: 'pb', status: 'building', progress: { steps: 4 }, bom: bomFromTemplate('ultralight'), site: { x: 32.45, z: -15.01, rotY: -Math.PI / 2, bay: 1, bayKey: 'build1', name: 'build bay 1 in his hangar', inWorkshop: true } };
        state.buildProjects = [b];
        state.vehicles.push({ id: 'pk', name: 'A pickup truck', x: 42.9, z: -12.1, rotY: Math.PI / 2, load: 0, fuel: 5, wear: 0 });
        delete state.workshop.layoutVersion;
      } else {
        state.workshop.layoutVersion = 1;
        const b = { id: 'pb', status: 'building', progress: { steps: 4 }, bom: bomFromTemplate('ultralight'), site: null };
        state.buildProjects = [b]; siteFor(b);
      }
      savePersistentBrainState();
    }, kind);
    await page.reload({ waitUntil: 'load', timeout: 120000 });
    await page.waitForTimeout(25000);
    log(kind, 'north built by the game on load:', await page.evaluate(() => Boolean(wnBuilt.north)));
    const r = await page.evaluate(after);
    log(kind, JSON.stringify(r), 'page errors', errors.length, JSON.stringify(errors.slice(0, 3)));
    await browser.close();
  }
})().catch(e => { log('FATAL', e.stack); process.exit(1); });
