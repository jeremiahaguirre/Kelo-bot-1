// Map 2026 migration test.
// Phase A (OLD_ROOT: the game before map 2026): build three real saves (early, mid, late) and dump each
// device's storage. Phase B (KELO_ROOT: agent/map2026): load each save, check that every build stage is
// exactly where it was (runway unbuilt / half paved / finished, farm stage 0 / 1 / 2), the landscaping is
// reset, trucks moved off the old plant site and with the farm, he wakes at home; then reload twice and
// check nothing runs again. OUT=dir
const { chromium } = require('playwright');
const path = require('path'), http = require('http'), fs = require('fs');
const V = path.join(__dirname, 'vendor');
const OUT = process.env.OUT; fs.mkdirSync(OUT, { recursive: true });
function serve(root, port) {
  return new Promise(res => { const s = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json' }[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }); s.listen(port, () => res(s)); });
}
async function open(browser, port, storage) {
  const ctx = await browser.newContext({ viewport: { width: 900, height: 600 } });
  await ctx.addInitScript(([st]) => {
    try { localStorage.setItem('kelo-graphics', 'fast'); } catch (e) {}
    if (st && !sessionStorage.getItem('__seeded')) { Object.entries(st).forEach(([k, v]) => localStorage.setItem(k, v)); sessionStorage.setItem('__seeded', '1'); }
  }, [storage || null]);
  const page = await ctx.newPage();
  page.setDefaultTimeout(900000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', route => {
    const u = route.request().url();
    if (u.includes('cdn.tailwindcss.com')) return route.fulfill({ path: path.join(V, 'tailwind.js'), contentType: 'application/javascript' });
    if (u.includes('phosphor-icons')) return route.fulfill({ body: '', contentType: 'application/javascript' });
    if (u.startsWith(`http://localhost:${port}`)) return route.continue();
    return route.fulfill({ status: 404, body: '' });
  });
  await page.goto(`http://localhost:${port}/index.html`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => typeof keloGroup !== 'undefined' && keloGroup && typeof renderer !== 'undefined' && renderer, null, { timeout: 900000 });
  await page.waitForTimeout(5000);
  await page.evaluate(() => { window.__noLife = true; if (typeof runAutonomousLifeTick === 'function') window.runAutonomousLifeTick = () => {}; if (typeof decideNextAction === 'function') window.decideNextAction = async () => {}; });
  return { ctx, page, errors };
}
const dump = page => page.evaluate(() => { savePersistentBrainStateNow(); const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; });

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const report = { phaseA: {}, phaseB: {} };
  // ---------------- Phase A: old saves ----------------
  const sA = await serve(process.env.OLD_ROOT, 8941);
  for (const age of ['early', 'mid', 'late']) {
    const { ctx, page, errors } = await open(browser, 8941, null);
    const made = await page.evaluate(age => {
      const tasks = state.agenda.tasks;
      // landscaping on the old ground (all ages): a chopped tree, a hill, a free-form gravel road, a pour, a planting
      state.worldEdits.push({ id: 'chop-t', type: 'chop', treeId: 3, x: -30, z: -8, at: Date.now() },
        { id: 'hill-t', type: 'hill', x: -40, z: 2, r: 3, h: 1, at: Date.now() },
        { id: 'road-t', type: 'road', surface: 'gravel', x: -45, z: 0, toX: -40, toZ: -6, at: Date.now() });
      state.concretePours.push({ id: 'pour-t', x: 40, z: 6, toX: 44, toZ: 6, w: 1.2, at: Date.now() });
      // a dump truck parked at the old plant's bay, a pickup in the yard
      const veh = (name, x, z) => ({ id: 'veh-' + name.replace(/\W/g, ''), name, kind: (vehicleTypeFor(name) || {}).kind, x, z, rotY: 0 });
      state.vehicles.push(veh('A dump truck', 72.5, 1.5), veh('A pickup truck', 21.4, -1.2));
      if (age !== 'early') {
        // the runway: half paved (mid) or finished (late)
        const g = runwayStripGeometry();
        const t = { id: 'task-rwy', ref: 'runway', kind: 'roadwork', title: 'Build runway 16/34 (1800 m)', why: 'for my airplane', emoji: '🛫', steps: RWY_STEPS.map(s => s[1]),
          step: age === 'mid' ? 10 : RWY_STEPS.length - 1, status: age === 'mid' ? 'paused' : 'done', priority: 4, createdAt: Date.now(), updatedAt: Date.now(), history: [],
          data: { ...g, runway: true, sec: age === 'mid' ? 4 : 8, editId: 'road-rwy' } };
        tasks.unshift(t);
        state.worldEdits.push({ id: 'road-rwy', type: 'road', pro: true, surface: age === 'mid' ? 'works' : 'asphalt', stage: age === 'mid' ? 'pave' : 'lights', prog: age === 'mid' ? 4 : 8,
          x: g.x, z: g.z, toX: g.toX, toZ: g.toZ, width: g.width, at: Date.now(), task: t.id, runway: true, marked: age === 'late' });
        // a staged road job (kept as it is)
        state.worldEdits.push({ id: 'road-pro', type: 'road', pro: true, surface: 'asphalt', x: 24, z: -100, toX: 40, toZ: -100, width: 4, at: Date.now() });
        // the farm on the old east benchland: stage 1 (mid) or stage 2 (late)
        const F = farmState(), R = FARM_SITE_CANDIDATES.find(c => c.id === 'east');
        F.startedAt = Date.now(); F.surveyed = true; F.site = { ...R, y: 6.2, surveyedAt: Date.now(), survey: [] };
        F.land = { cleared: 1, graded: 1, drained: 1, fenced: 1, lane: 1, stones: 1 };
        F.buildings = { farmhouse: { stage: 'done' }, shed: { stage: 'done' }, bin1: { stage: 'frame' } };
        F.fields = [{ id: 'f1', name: 'South field', soil: 'seeded', crop: 'wheat', planned: 'wheat' }];
        F.earnings = age === 'mid' ? 1200 : 48000;
        if (age === 'late') { F.buildings.barnstalls = { stage: 'done' }; F.buildings.coop = { stage: 'done' }; F.animals = { cows: 12, hens: 40 }; F.stock = { hay: 30, milk: 120 }; }
        state.vehicles.push(veh('A big farm tractor', R.minX + 40, R.maxZ - 30));
        tasks.unshift({ id: 'task-farm', ref: 'farm:main', kind: 'farm', title: 'Build a big mechanized farm', steps: ['a', 'b', 'c'], step: age === 'mid' ? 1 : 2, status: age === 'mid' ? 'paused' : 'done', priority: 3, createdAt: Date.now(), updatedAt: Date.now(), history: [], data: {} });
      }
      state.botPos = { x: 40, z: -120 }; state.targetPos = { ...state.botPos };
      return { edits: state.worldEdits.length, vehicles: state.vehicles.map(v => [v.name, v.x, v.z]), farm: JSON.parse(JSON.stringify(state.farm)), runway: (tasks.find(t => t.id === 'task-rwy') || {}).data || null };
    }, age);
    const st = await dump(page);
    fs.writeFileSync(path.join(OUT, `save-${age}.json`), JSON.stringify(st));
    report.phaseA[age] = { ...made, farm: made.farm && { site: made.farm.site && { id: made.farm.site.id, minX: made.farm.site.minX, maxZ: made.farm.site.maxZ, y: made.farm.site.y }, buildings: made.farm.buildings, earnings: made.farm.earnings }, errors: errors.length };
    console.log('A', age, JSON.stringify(report.phaseA[age]).slice(0, 300));
    await ctx.close();
  }
  sA.close();
  // ---------------- Phase B: the new map loads them ----------------
  const sB = await serve(process.env.KELO_ROOT, 8942);
  for (const age of ['early', 'mid', 'late']) {
    const saved = JSON.parse(fs.readFileSync(path.join(OUT, `save-${age}.json`), 'utf8'));
    const { ctx, page, errors } = await open(browser, 8942, saved);
    const look = () => page.evaluate(() => {
      const rt = state.agenda.tasks.find(t => t.id === 'task-rwy'), re = state.worldEdits.find(e => e.id === 'road-rwy'), F = state.farm;
      const g = typeof runwayStripGeometry === 'function' ? runwayStripGeometry() : null;
      return {
        siteVersion: state.siteVersion, stamp: Boolean(localStorage.getItem('kelo1_map2026_v1')),
        edits: state.worldEdits.map(e => e.id), pours: state.concretePours.length,
        runwayTask: rt ? { step: rt.step, status: rt.status, sec: rt.data.sec, z: rt.data.z, toZ: rt.data.toZ, onField: rt.data.toZ >= RUNWAY_FIELD.minZ && rt.data.z <= RUNWAY_FIELD.maxZ } : null,
        runwayEdit: re ? { stage: re.stage, prog: re.prog, surface: re.surface, sameAsTask: rt ? Math.abs(re.z - rt.data.z) < 0.01 && Math.abs(re.toZ - rt.data.toZ) < 0.01 : null } : null,
        strip: g && { z: g.z, toZ: g.toZ },
        farm: F && { site: F.site && { id: F.site.id, minX: F.site.minX, maxX: F.site.maxX, minZ: F.site.minZ, maxZ: F.site.maxZ, y: F.site.y }, buildings: F.buildings, fields: (F.fields || []).length, animals: F.animals || null, earnings: F.earnings, land: F.land },
        farmTask: (state.agenda.tasks.find(t => t.id === 'task-farm') || {}).step ?? null,
        vehicles: state.vehicles.map(v => [v.name, Math.round(v.x * 10) / 10, Math.round(v.z * 10) / 10]),
        bot: state.botPos, quarry: state.quarry ? state.quarry.stage : null
      };
    });
    const first = await look();
    // a second and a third load must not run anything again
    await page.evaluate(() => { state.__marker = 'after-first-load'; state.botPos = { x: 12, z: 4 }; savePersistentBrainStateNow(); });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof keloGroup !== 'undefined' && keloGroup && renderer, null, { timeout: 900000 });
    await page.waitForTimeout(5000);
    const second = await look();
    const secondBot = await page.evaluate(() => ({ bot: state.botPos, marker: state.__marker }));
    report.phaseB[age] = { first, second: { same: JSON.stringify({ ...first, bot: null }) === JSON.stringify({ ...second, bot: null }), bot: secondBot.bot, marker: secondBot.marker }, errors };
    console.log('B', age, JSON.stringify(report.phaseB[age]).slice(0, 900));
    await ctx.close();
  }
  sB.close();
  fs.writeFileSync(path.join(OUT, 'migrate-report.json'), JSON.stringify(report, null, 1));
  console.log('MIGRATE_DONE');
  await browser.close();
  process.exit(0);
})();
