'use strict';
// Serve _site on 127.0.0.1:8966 and run from the repository root.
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
  F.buildings.shed = { stage: 'done' };
  const [x, z] = farmParkingSlots()[0];
  const v = { id: 'testtractor', name: FARM_MACHINES.tractor.ask, kind: 'farmtractor', fuel: 100, x, z, rotY: 0 };
  state.vehicles = [v];
  const rule = knowHowRule(v.name);
  if (rule) state.knowHow[rule.key] = { at: Date.now() };
  F.owned.plough = true;
  F.fields.forEach(field => { field.planned = 'wheat'; });
  state.calendar = { epoch: Date.now(), startHour: 7, startDayOfYear: 5 };
  // Track replacements of botPos between walking samples, including mounting
  // and dismounting. In-place coordinate mutations are not intercepted.
  const writes = [];
  let position = state.botPos;
  Object.defineProperty(state, 'botPos', {
    configurable: true,
    get: () => position,
    set(p) {
      const distance = Math.hypot(p.x - position.x, p.z - position.z);
      if (distance > 1) writes.push([distance, state.riding, new Error().stack.split('\n')[2]]);
      position = p;
    }
  });
  // Run the season step in a controlled world with the actual shed, tractor and plough.
  let stationary = 0;
  farmPause = async ms => { stationary += ms; };
  savePersistentBrainState = () => {};
  farmRenderBuildings();
  farmRenderImplements();
  renderVehicles3D();
  await new Promise(resolve => setTimeout(resolve, 2500));
  const meshes = [vehicleMeshes[v.id], farmImplMeshes.plough, farmBuildingMeshes.shed];
  state.isBusy = state.isBuilding = state.isPracticing = state.isSleeping = state.isCollectingMail = false;
  state.riding = null;
  state.botPos = { x: x + 2, z: z + 9 };
  state.targetPos = { ...state.botPos };
  state.botRotY = Math.PI / 2;
  farmSay = farmRefreshFieldLook = farmLog = renderAllUI = () => {};
  let frames = 0, work = 0, passes = 0, travel = 0, peak = 0, maxStep = 0;
  const now = Date.now(), go = farmGo, timeout = setTimeout, clock = Date.now;
  Date.now = () => now + frames * 1000 / 60;
  performance.now = () => 10000 + frames * 1000 / 60;
  window.setTimeout = (fn, ms, ...args) => {
    if (ms !== 250) return timeout(fn, ms, ...args);
    for (let i = 0; i < 15; i++) {
      const { x, z } = state.botPos;
      frames++;
      keloSim.step++;
      keloWalkStep(1 / 60, frames / 60);
      if (frames % 15 === 0) { updateVehicles(frames / 60); farmImplFrame(frames * 1000 / 60); }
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
    } else travel += frames - before;
    if (!ok) throw new Error(JSON.stringify({ point, pos: state.botPos, ride: state.riding, log: drvLog.slice(-4) }));
    return ok;
  };
  try {
    const step = FARM_SEASON_STEPS.findIndex(s => s[0] === 'plough');
    writes.length = 0;
    // Isolate the season task from unrelated startup work in this disposable page.
    if (agendaWorking) throw Error('startup task still active ' + agendaWorking);
    state.agenda = { tasks: [], focusId: null };
    const task = agendaAdd({ kind: 'farmseason', priority: 5, quiet: true, data: { year: 1 }, step });
    async function tick() {
      for (let i = 0; i < 100; i++) {
        agendaTick();
        if (agendaLifeTick()) break;
      }
      for (let i = 0; agendaWorking && i < 20000; i++) await Promise.resolve();
      if (agendaWorking) throw Error('agenda stalled');
    }
    await tick();
    if (task.waitingFor?.type !== 'weather' || passes) throw Error(JSON.stringify(task));
    const frozen = task.waitingFor.label;
    state.calendar.startDayOfYear = 120;
    frames += 21 * 60 * 60; // advance beyond the 20 real minute retry timer
    await tick();
    const result = f.soil === 'ploughed';
    const perMinute = jobMinutesMs(1) * 60 / 1000;
    const field = { meshes: meshes.map(m => m?.children.length), site: F.site.id, frozen, writes: writes.slice(), result, soil: f.soil, passes, work: work / perMinute,
      travel: travel / perMinute, setup: stationary / jobMinutesMs(1), maxStep, peak,
      parkingError: Math.hypot(v.x - x, v.z - z), riding: !!state.riding, hitched: !!F.hitch };
    F.buildings.dryer = { stage: 'done' };
    F.buildings.workshop = { stage: 'done' };
    F.owned.mill = true;
    F.stock.propane = 500;
    F.stock.sacks = 50;
    farmDiary = farmListOnWebsite = () => {};
    farmStoreGrain('wheat', 13, 18);
    stationary = 0;
    const dry = await farmRunDryer();
    const drying = stationary / jobMinutesMs(1);
    stationary = 0;
    const before = F.bins.wheat?.t || 0;
    const sell = await farmSellAndMill();
    return { ...field, dry, drying, sell, milling: stationary / jobMinutesMs(1),
      wheatKg: Math.round((before - (F.bins.wheat?.t || 0)) * 1000), flour: F.flour, sacks: F.stock.sacks };
  } finally {
    window.setTimeout = timeout;
    Date.now = clock;
    delete performance.now;
    farmGo = go;
  }
}

(async () => {
  for (const site of [0, 1]) {
    const browser = await chromium.launch();
    try {
      const errors = [];
      // A reload can resume the first site's agenda before the second fixture starts.
      const page = await browser.newPage({ viewport: { width: 480, height: 300 }, serviceWorkers: 'block' });
      page.on('pageerror', e => errors.push(e.message));
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
      await page.addInitScript(() => { window.requestAnimationFrame = () => 1; });
      await page.goto('http://127.0.0.1:8966/', { timeout: 240000 });
      const r = await page.evaluate(checkField, site);
      console.log(JSON.stringify(r));
      await page.close();
      assert.ok(r.meshes.every(n => n > 0));
      assert.equal(r.result, true);
      assert.ok(r.parkingError < 1 && !r.riding && !r.hitched);
      assert.equal(r.setup, 2);
      assert.equal(r.dry, true);
      assert.equal(r.drying, 60);
      assert.equal(r.sell, undefined);
      assert.equal(r.milling, 600);
      assert.equal(r.wheatKg, 400);
      assert.equal(r.flour, 360);
      assert.equal(r.sacks, 12);
      assert.equal(r.soil, 'ploughed');
      assert.equal(r.passes, 25);
      assert.ok(Math.abs(r.work - 30) < 0.5);
      assert.ok(r.travel > 0 && r.peak <= 1 && r.maxStep < 1);
      assert.deepEqual(errors, []);
    } finally { await browser.close(); }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
