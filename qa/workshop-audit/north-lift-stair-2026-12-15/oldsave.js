// Old save with the workshop: made on a checkout of main (before the 20 t lift, stair and Blender model) with the
// forklift at its charger, pallets on the north building's P/D A1 and its old lift landing, money in the wallet;
// every localStorage key copied into a fresh profile on the branch and loaded. Checked: the save's positions are
// kept, the north building is built with its model and colliders, 0 page errors.
// MAIN=<main checkout> KELO_ROOT=<branch checkout> node oldsave.js <outdir>
const fs = require('fs'), path = require('path');
const OUT = process.argv[2];
const read = () => ({
  wallet: state.wallet && state.wallet.balance, layoutVersion: state.workshop && state.workshop.layoutVersion,
  pallets: (state.workshop.pallets || []).map(p => [p.what, +p.x.toFixed(2), +p.z.toFixed(2)]),
  forklift: (() => { const v = (state.vehicles || []).find(v => /forklift/i.test(v.name)); return v ? [+v.x.toFixed(2), +v.z.toFixed(2), +(v.rotY || 0).toFixed(3)] : null; })(),
  fresh: localStorage.getItem('kelo1_fresh_start_2026_12_14')
});
(async () => {
  process.env.KELO_ROOT = process.env.MAIN;
  delete require.cache[require.resolve('../lib.js')];
  let { open } = require('../lib.js');
  let s = await open({ w: 800, h: 500 });
  await s.page.waitForTimeout(15000);
  const saved = await s.page.evaluate(() => {
    buildNorthBuilding3D();
    state.vehicles = (state.vehicles || []).filter(v => !/forklift/i.test(v.name));
    state.belongings.push({ name: 'An electric forklift', category: 'vehicle' });
    state.vehicles.push({ id: 'fk1', name: 'An electric forklift', kind: 'forklift', x: FORKLIFT_CHARGER.park.x, z: FORKLIFT_CHARGER.park.z, rotY: FORKLIFT_CHARGER.park.rotY, charge: 70, load: 0, fuel: 0, wear: 0 });
    state.workshop = state.workshop || {};
    const pd = k => { const p = northBuildingPD().find(q => q.key === k); return northBuildingToWorld(p.x, p.z); };
    const a1 = pd('A1'), lift = pd('lift');
    state.workshop.pallets = [{ what: 'machine parts', x: a1.x, z: a1.z, at: Date.now() }, { what: 'aluminium sheet stock', x: lift.x, z: lift.z, at: Date.now() }];
    state.wallet.balance = 4321;
    savePersistentBrainStateNow();
    const out = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); out[k] = localStorage.getItem(k); }
    return { storage: out };
  });
  saved.read = await s.page.evaluate(read);
  const mainErrors = s.errors.length;
  await s.browser.close();
  console.log('main save', JSON.stringify(saved.read), 'keys', Object.keys(saved.storage).length, 'errors on main', mainErrors);
  process.env.KELO_ROOT = process.env.BRANCH;
  delete require.cache[require.resolve('../lib.js')];
  ({ open } = require('../lib.js'));
  s = await open({ w: 800, h: 500, storage: saved.storage });
  await s.page.waitForTimeout(25000);
  await s.page.evaluate(() => buildNorthBuilding3D());
  await s.page.waitForFunction(() => wnBuilt.north && wnBuilt.north.userData.glb, null, { timeout: 120000 }).catch(() => {});
  const loaded = { ...(await s.page.evaluate(read)), ...(await s.page.evaluate(() => ({ glb: Boolean(wnBuilt.north.userData.glb),
    colliders: worldObstacles.filter(o => o.northShell && o.piece).length, liftKg: NORTH_BUILDING.lift.kg }))) };
  console.log('branch load', JSON.stringify(loaded), 'page errors', s.errors.length, JSON.stringify(s.errors.slice(0, 3)));
  const same = ['wallet', 'pallets', 'forklift', 'fresh', 'layoutVersion'].every(k => JSON.stringify(saved.read[k]) === JSON.stringify(loaded[k]));
  console.log('kept:', same);
  fs.writeFileSync(path.join(OUT, 'oldsave-log.txt'), JSON.stringify({ saved: saved.read, loaded, errors: s.errors, same }, null, 1));
  await s.browser.close();
})().catch(e => { console.log('FATAL', e.stack); process.exit(1); });
