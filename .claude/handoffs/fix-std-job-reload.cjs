'use strict';
// Serve _site on 8967. Fresh Chromium context, real save and startup code.
// Simulate travel, fuel and delays to isolate persistence from pathfinding.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function interruptOrResume(step) {
  if (!step) {
    state.farm = farmDefaultState();
    const F = farmState();
    F.site = { ...FARM_SITE_CANDIDATES[0] };
    F.site.y = farmSurveySite(F.site).y;
    F.surveyed = true;
    F.startedAt = 1;
    Object.keys(F.land).forEach(k => F.land[k] = 1);
    farmMakeFields();
    F.buildings.shed = { stage: 'done' };
    F.buildings.bins = { stage: 'done' };
    F.owned.cart = F.owned.plough = true;
    state.vehicles = ['tractor', 'combine'].map((key, i) => {
      const [x, z] = farmParkingSlots()[i];
      return { id: key, name: FARM_MACHINES[key].ask, fuel: 100, x, z, rotY: 0 };
    });
  }
  const F = farmState(), f = F.fields[0], tractor = farmMachineOf('tractor');
  const [x, z] = farmParkingSlots()[0];
  const snapshot = () => ({
    soil: f.soil, strips: f.op?.done.filter(Boolean).length || 0,
    parking: f.op?.returnId, returning: F.cartReturn?.id, hitch: F.hitch?.impl,
    grain: F.bins.wheat?.t || 0, cart: F.cartT, tank: F.combineT,
    parked: Math.hypot(tractor.x - x, tractor.z - z) < 0.1
  });
  const before = snapshot();
  farmRenderImplements = renderVehicles3D = farmSay = farmLog = farmRefreshFieldLook = renderAllUI = () => {};
  farmPause = async () => {};
  farmDrive = async (v, p) => {
    state.riding = v.id;
    state.botPos = { ...p };
    v.x = p.x;
    v.z = p.z;
    return true;
  };
  farmFuelUp = async () => true;
  farmDayNow = () => 120;
  ensureCalendar().startDayOfYear = 0;
  isRaining = () => false;
  if (!step) {
    farmPark = async () => false;
    await farmWorkField(f, 'plough');
  } else if (step === 1) {
    farmStripDone = () => { throw Error('repeated strip'); };
    await farmWorkField(f, 'plough');
    if (!snapshot().parked) throw Error('tractor not parked');
    F.combineT = 3;
    f.lastCrop = 'wheat';
    f.grainM = 12;
    farmUnhitch = async () => false;
    await farmUnloadCombine(farmMachineOf('combine'), f, true);
  } else {
    await farmUnloadCombine(farmMachineOf('combine'), f, true);
  }
  savePersistentBrainStateNow();
  return { before, after: snapshot() };
}

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ serviceWorkers: 'block', viewport: { width: 480, height: 300 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => { window.requestAnimationFrame = () => 1; });
    await page.goto('http://127.0.0.1:8967', { timeout: 240000 });
    for (let step = 0; step < 3; step++) {
      if (step) await page.reload({ timeout: 240000 });
      const { before, after } = await page.evaluate(interruptOrResume, step);
      console.log(step, JSON.stringify({ before, after }));
      if (step === 1) assert.deepEqual([before.parking, before.strips, before.soil], ['tractor', 25, 'sod']);
      if (step === 2) {
        assert.deepEqual([before.returning, before.hitch, before.grain], ['tractor', 'cart', 3]);
        assert.ok(after.parked && !after.returning && !after.hitch && !after.parking);
        assert.deepEqual([after.soil, after.grain, after.cart, after.tank], ['ploughed', 3, 0, 0]);
      }
      assert.deepEqual(errors, []);
    }
  } finally { await browser.close(); }
})();
