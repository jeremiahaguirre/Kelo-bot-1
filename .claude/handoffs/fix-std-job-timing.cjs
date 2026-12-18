'use strict';
// Serve _site on localhost:8966 and run from the repository root.
// Disposable page with autonomous rendering paused. Advance movement at 60 Hz
// between the game's own arrival polls. No edits to the player's storage.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');

async function checkField(site) {
  state.farm = farmDefaultState();
  const F = state.farm;
  F.site = { ...FARM_SITE_CANDIDATES[site] };
  F.site.y = farmSurveySite(F.site).y;
  F.surveyed = true;
  F.startedAt = 1;
  Object.keys(F.land).forEach(k => F.land[k] = 1);
  farmMakeFields();
  farmBuildLand3D();
  const f = F.fields[0];
  const v = { id: 'testtractor', name: FARM_MACHINES.tractor.ask, kind: 'farmtractor',
    fuel: 100, x: f.x0 - 3, z: f.z1 - 2, rotY: 0 };
  state.vehicles = [v];
  state.riding = v.id;
  state.ridingMode = 'land';
  state.botPos = { x: v.x, z: v.z };
  state.targetPos = { ...state.botPos };
  state.botRotY = Math.PI / 2;
  F.owned.plough = true;
  F.hitch = { vid: v.id, impl: 'plough' };
  // Isolate all working passes and headland turns from setup and parking.
  farmFuelUp = farmUnhitch = farmPark = async () => true;
  farmSay = farmRefreshFieldLook = farmLog = renderAllUI = () => {};
  let frames = 0, work = 0, passes = 0, turns = 0, peak = 0, maxStep = 0;
  const now = Date.now(), go = farmGo, timeout = setTimeout, clock = Date.now;
  Date.now = () => now + frames * 1000 / 60;
  window.setTimeout = (fn, ms, ...args) => {
    if (ms !== 250) return timeout(fn, ms, ...args);
    for (let i = 0; i < 15; i++) {
      const { x, z } = state.botPos;
      frames++;
      keloSim.step++;
      keloWalkStep(1 / 60, frames / 60);
      if (farmImplState.working) peak = Math.max(peak, Math.abs(z - state.targetPos.z));
      maxStep = Math.max(maxStep, Math.hypot(x - state.botPos.x, z - state.botPos.z));
    }
    fn();
  };
  farmGo = async (point, ms) => {
    const before = frames, ok = await go(point, ms);
    if (farmImplState.working) {
      work += frames - before;
      if (ok) passes++;
    } else turns += frames - before;
    return ok;
  };
  try {
    const result = await farmWorkField(f, 'plough');
    const perMinute = jobMinutesMs(1) * 60 / 1000;
    return { site: F.site.id, result, soil: f.soil, passes, work: work / perMinute,
      turns: turns / perMinute, maxStep, peak };
  } finally {
    window.setTimeout = timeout;
    Date.now = clock;
    farmGo = go;
  }
}

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await page.addInitScript(() => { window.requestAnimationFrame = () => 1; });
    await page.goto('http://localhost:8966/', { timeout: 240000 });
    for (const site of [0, 1]) {
      const r = await page.evaluate(checkField, site);
      console.log(JSON.stringify(r));
      assert.equal(r.result, true);
      assert.equal(r.soil, 'ploughed');
      assert.equal(r.passes, 25);
      assert.ok(Math.abs(r.work - 30) < 0.5);
      assert.ok(r.turns > 0 && r.peak <= 1 && r.maxStep < 1);
    }
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
