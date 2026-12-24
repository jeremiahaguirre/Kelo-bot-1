// What appears, vanishes or jumps in his sight: plays the same parts of the game on the same clock as scripts/solid-check.cjs (its `run`, with
// scripts/pop-page.js as the page's side) and lists every drawn thing near him that is suddenly there, gone or somewhere else.
//   npm run build:site && node scripts/pop-check.cjs [part,part|all] [out.json]     (SITE=<_site>, JOBS=2 side by side, TOP=60)
const fs = require('fs'), path = require('path'), Module = require('module');
const file = path.join(__dirname, 'solid-check.cjs'), src = fs.readFileSync(file, 'utf8');
if (!src.includes("'solid-page.js'")) throw new Error('solid-check.cjs has changed: no solid-page.js in it');
const swap = (t, a, b) => { if (t.split(a).length !== 2) throw new Error('solid-check.cjs has changed: ' + a.slice(0, 60)); return t.replace(a, () => b); };
// (one list of parts for both; what stands in what, solid-page-out.js, is not asked here)
const text = swap(swap(swap(swap(src, 'RD.UTC(2026, 11, 22, 17, 0)', 'RD.UTC(2026, 11, 22, 17, 0) + (window.__later || 0)'), "fs.readFileSync(path.join(__dirname, 'solid-page.js'), 'utf8')", "['solid-page.js', 'pop-page.js'].map(f => fs.readFileSync(path.join(__dirname, f), 'utf8')).join('\\n')"), "PARTS = { ...require('./solid-parts.cjs'),", "PARTS = Object.assign(require('./solid-parts.cjs'), {").replace("...require('./solid-parts-out.cjs') };", "...require('./solid-parts-out.cjs') });"), "path.join(__dirname, 'solid-page-out.js')", "require('os').devNull");
// (the day, the dice and the clock are solid-check.cjs's own: the same run every time)
const m = new Module(file, module); m.filename = file; m.paths = Module._nodeModulePaths(__dirname);
m._compile(text, file);
const { run, CLOCK } = m.exports, PARTS = require('./solid-parts.cjs'), { serve } = require('./perf-lib.cjs'), { chromium } = require('playwright');
// More parts of its own: every machine's job a few at a time, and free will for ten game minutes with other dice each time
const { job, KEYS } = { job: PARTS.jobs1.play, KEYS: ['sla', 'fdm', 'pcbmill', 'laser', 'garage', 'plasma', 'migtig', 'glassstudio', 'woodshop', 'woodturning', 'haasvs1', 'altmill', 'mjf', 'edm', 'polyjet', 'ded'] };
KEYS.forEach(k => { PARTS['job-' + k] = { play: job, arg: { jobs: [k] }, extra: true }; });
// whole-<key>: the job to its end: each time he leaves a machine running its time is over at once and he comes back for it. Measured: his nearer
// palm to the door's handle while the door swings, his palms to what he reaches for as he pulls or pushes the build unit, cm
const whole = async ({ step, arg, own, wait }) => {
  const K = new THREE.Vector3(), P = new THREE.Vector3(), seen = { door: [], unit: [] }, palm = (h, o) => keloGroup.localToWorld(keloPalmLocal(h, o)), near = q => Math.round(Math.min(palm(keloLeftHand, P).distanceTo(q), palm(keloRightHand, P).distanceTo(q)) / 1.6 * 100);
  const set = amDoorSet; amDoorSet = (u, a) => { if (keloReach.fn && Math.abs(a) > .05 && Math.abs(a) < 1.2) { const g = u.doorGrip; seen.door.push(near(u.doorLeaf.localToWorld(K.set(g.x, g.y, g.z)))); } return set(u, a); };
  const slide = amSlideUnit; amSlideUnit = async (...q) => { let on = true; (async () => { await wait(900); while (on) { const r = keloReach.fn && keloReach.fn(), t = r && (r.isVector3 ? r : r.r || r.l); if (t && on) seen.unit.push(near(t)); await wait(200); } })(); try { return await slide(...q); } finally { on = false; } };
  await JOB({ step, arg, own, wait });
  const w = workshopState(), key = arg.jobs[0];
  for (let i = 0; i < 9; i++) {
    const rec = (w.cycles || []).find(c => c.key === key); if (!rec) break;
    await wait(3000); rec.doneMs = rec.durMs; if (rec.alone) rec.startAt = Date.now() - rec.durMs - 1000;
    await step('back to ' + (rec.stopKey || key), () => own(() => wsCollectCycle(rec)), 2600000);
  }
  const say = l => l.length ? `${l.sort((a, b) => a - b)[l.length >> 1]} median ${l.at(-1)} worst of ${l.length}` : 'none';
  await step('hands', async () => `door ${say(seen.door)} | unit ${say(seen.unit)}`, 1000);
};
['dmls', 'sls', 'ebm', 'mjf', 'polyjet', 'binder'].forEach(k => { PARTS['whole-' + k] = { play: { toString: () => whole.toString().replace('JOB(', `(${job.toString()})(`) }, arg: { jobs: [k] }, game: 6500, extra: true }; });
// back-<machine>: its job, then what runs by itself is done (its clock put forward) and he goes back for it, as often as it takes. re-<machine>: the
// same with the page loaded anew in between, from the save, two hours later
const forth = async ({ step, own, wait, arg }) => {
  (async () => { for (;;) { await wait(1000); for (const c of workshopState().cycles) if (!c.alone && c.durMs - (c.doneMs || 0) > 12000) c.doneMs = c.durMs - 12000; } })();   // (long work by hand: its last 12 seconds)
  buildWorkshop3D(); state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: Date.now(), plant: Date.now() }); wsCycleTick = () => {}; const w = workshopState();
  const s = workshopSite(), o = siteToWorld(s, s.outside.x, s.outside.z, 0); if (arg.re) { state.botPos = { x: o.x, z: o.z }; state.targetPos = { ...state.botPos }; await wait(4000); }
  for (let i = 0; i < 6 && w.cycles.length; i++) { const rec = w.cycles[0]; if (rec.alone) rec.startAt = Date.now() - rec.durMs - 1000; wsCycleLive.delete(rec.id);
    await step('back ' + i + ' for ' + rec.key + ' ' + (rec.collect || rec.title), () => own(async () => { let r = false; for (let k = 0; k < 60 && r === false; k++) { r = await wsCollectCycle(rec); if (r === false) await wait(500); } return String(r) + ' ' + w.cycles.length + ' left'; }), 900000); if (w.cycles.includes(rec)) break; }
  await step('made', async () => JSON.stringify([w.log.slice(0, 2).map(l => [l.key, l.ok, l.what]), carriedObject ? 'in his hands: ' + carriedObject.name : '']), 1000);
};
const both = (f, g) => ({ toString: () => 'async t => { await (' + f + ')(t); await (' + g + ')(t); }' });
[...KEYS, 'sls', 'dmls', 'binder', 'ebm', 'lom', 'haasvs3', 'haasgm', 'pcbline'].forEach(k => {
  PARTS['back-' + k] = { extra: true, game: 2400, play: both(job, forth), arg: { jobs: [k] } };
  PARTS['re-' + k] = { extra: true, game: 2400, first: 'job-' + k, play: forth, arg: { jobs: [k], re: true } };
  PARTS['job-' + k] = PARTS['job-' + k] || { play: job, arg: { jobs: [k] }, extra: true };
});
const live = async ({ step, wait }) => { for (let i = 0; i < 20; i++) await step('free will', () => wait(30000), 40000); };
for (let i = 1; i <= 6; i++) PARTS['live' + i] = { play: live, arg: { freeWill: true }, seed: 100 + i * 17, max: 100, extra: true };
// (what his card said meanwhile, for the log)
const MOODS = "const moods = []; keloFrameHooks.push({ fn: () => { const t = state.moodTitle; if (moods.length && moods[moods.length - 1].endsWith(t)) return; moods.push(Math.round(performance.now() / 1000) + ' ' + t); } }); const told = () => ' : ' + moods.splice(0).slice(0, 26).join(' / ');";
const told = f => ({ toString: () => f.toString().replace('=> {', '=> { ' + MOODS) });
// BUG-245: the parcel with the printer opened at the Post Office, up to the printer on its bench. BUG-246: the e-scooter from its dock and home again
PARTS.printer = { extra: true, game: 900, play: told(async ({ step, own, wait }) => {
  buildWorkshop3D(); startProject = megaPlanOnMyOwn = async () => false; state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: Date.now() }); const s0 = setUpPrinter; setUpPrinter = async (...a) => { moods.push('SET UP begun'); const r = await s0(...a); moods.push('SET UP ' + r); return r; }; const p = printerState(); p.welcomeSent = true; state.mailbox = [];
  postMail({ kind: 'gift', from: 'his human', name: 'A 3D printer', category: 'tool', emoji: '', note: '' });
  await step('the parcel', () => own(() => pickUpMail('x')), 300000);
  await step('to its bench', () => own(async () => { for (let i = 0; i < 1500 && !p.setUp; i++) await wait(200); await wait(20000); return JSON.stringify([p.setUp, state.belongings.concat(state.toolInventory).filter(q => /3D printer/i.test(q.name || q)).length, Boolean(printerGroup), Boolean(carriedObject)]) + told(); }), 400000);
}) };
// gift: a wrapped gift (GIFT='A teddy bear') opened at the Post Office
PARTS.gift = { extra: true, game: 500, arg: { gift: process.env.GIFT || 'A teddy bear' }, play: told(async ({ step, own, wait, arg }) => {
  startProject = megaPlanOnMyOwn = async () => false; state.mailbox = []; await preloadRealModel(arg.gift); postMail({ kind: 'gift', from: 'his human', name: arg.gift, category: 'toy', emoji: '', note: '' });
  await step('the gift', () => own(async () => { const r = await pickUpMail('x'); const h = carriedObject && carriedObject.userData.itemName; await wait(15000); return JSON.stringify([r, h]) + told(); }), 300000);
}) };
PARTS.scooter = { extra: true, game: 600, play: told(async ({ step, own, wait }) => {
  readyToOperate = () => true; scheduleReturnHome = () => {}; const v = findScooter(); renderVehicles3D(); await wait(1000);
  await step('off the dock', () => own(async () => (await driveVehicle(v, { x: 40, z: 6 }, 'Riding out')) + told() + [v.x, v.z, state.riding].join()), 200000);
  await step('home again', () => own(async () => { await wait(3000); const r = await returnVehicleHome(v); await wait(3000); return JSON.stringify([r, v.plugged, +Math.hypot(v.x - SCOOTER_DOCK.x, v.z - SCOOTER_DOCK.z).toFixed(2)]) + told(); }), 300000);
}) };
PARTS.practice = { extra: true, game: 600, play: told(async ({ step, own, wait }) => {
  readyToOperate = () => true; scheduleReturnHome = () => {}; startProject = async () => false; const v = findScooter(); renderVehicles3D(); await wait(12000);
  await step('practice', () => own(async () => { const r = await practiseSkill({ key: 'vehicle-scooter', label: 'riding the bike', kind: 'scooter', vehicle: v }); await wait(3000); return JSON.stringify([r, v.plugged, +Math.hypot(v.x - SCOOTER_DOCK.x, v.z - SCOOTER_DOCK.z).toFixed(2)]) + told(); }), 500000);
}) };
// parcel: a thing sent on by an LA shop, too big for his bag, waiting at the Post Office (PARCEL='Pacific Surf Co. longboard')
PARTS.parcel = { extra: true, game: 600, arg: { name: process.env.PARCEL || 'Pacific Surf Co. longboard' }, play: told(async ({ step, own, wait, arg }) => {
  startProject = megaPlanOnMyOwn = async () => false; state.mailbox = []; await preloadRealModel(arg.name); await ensureLaLoaded(); laState().bag.push({ id: 'x', name: arg.name, kind: 'thing', shop: 'Pacific Surf Co.', parcel: true }); laUnpackBag(); await wait(1500);
  await step('the parcel', () => own(async () => { const had = state.mailbox.length, r = await pickUpMail('x'); await wait(12000); return JSON.stringify([had, r, state.mailbox.length, carriedObject && carriedObject.userData.itemName, state.unstoredItems.slice(-2)]) + told(); }), 400000);
}) };
PARTS.snowman = { extra: true, game: 300, play: told(async ({ step, own, wait }) => {
  startProject = megaPlanOnMyOwn = async () => false; currentSeason = () => 'Winter'; state.knowsSnow = true; await wait(1500);
  await step('the snowman', () => own(async () => { const r = await buildSnowmanActivity('test'); await wait(1500); return r + ' ' + (weatherSnowmanMesh ? weatherSnowmanMesh.children.length : 0) + ' parts' + told(); }), 250000);
  state.toolInventory.push('A hand ice auger'); state.unstoredItems.push('A hand ice auger'); await preloadRealModel('A hand ice auger');
  await step('the ice', () => own(async () => { const r = await testTheIce('test'); await wait(4000); return r + told(); }), 250000);
}) };
// buy: everything on sale in an LA shop, one after the other, each looked for, taken off its display, paid and carried out (SHOP=beachGear, ITEMS='st-tee|st-cap': only these)
{ const { laEnter, laPut } = require('./solid-parts-out.cjs');
  PARTS.buy = { extra: true, game: 1300, arg: { shop: process.env.SHOP || 'beachGear', items: process.env.ITEMS || '.' }, play: new Function('return async ({ step, arg, wait, own, S }) => {' + laEnter + laPut + 'laJobLeft = () => 0; const sh = laWorld.shops[arg.shop]; if (sh.stock) await sh.stock.loaded; for (const c of sh.catalog.filter(c => new RegExp(arg.items).test(c.id))) { put(arg.shop); indoorTrip.pose = null; walletState().balance = 5000; await wait(500); await step("buys " + c.name, async () => { const n = sh.stock ? sh.stock.slots.filter(s => s.taken).length : 0, r = await laShopVisit(arg.shop, c.id); return (r ? "done" : "NOT BOUGHT") + ", off the shelf " + (sh.stock ? sh.stock.slots.filter(s => s.taken).length - n : "-"); }, 300000); } }')() }; }
// hold: things he takes up off the floor, walks with and sets down (HOLD='A canoe paddle|...'): how far each palm is from it, the nearer and the farther, cm, at most as
// he takes it up, stands, walks (the farther one counts only where both his hands are meant to be on it)
PARTS.hold = { extra: true, game: 900, arg: { names: (process.env.HOLD || 'A canoe paddle|A rug|A camping backpack|A storage tote|A watering can|A guitar|A wooden crate').split('|') }, play: async ({ step, own, wait, arg, S }) => {
  await Promise.all(arg.names.map(n => preloadRealModel(n))); const at = { x: 40, z: 6 }; state.botPos = { ...at }; state.targetPos = { ...at }; await wait(2000);
  for (const n of arg.names) await step(n, async () => { const o = buildItemModel3D(n, { label: false }), M = {}; let what = 'up', on = true; const f0 = S.frame; S.frame = q => { f0(q); if (!on || carriedObject !== o || !S.palms) return; const [a, b] = S.palms(o), k = M[what] = M[what] || [0, 0]; k[0] = Math.max(k[0], Math.min(a, b)); k[1] = Math.max(k[1], Math.max(a, b)); };
    what = 'up'; const f = keloGroup.rotation.y; setCarriedObject(o, 0, { from: { x: state.botPos.x + Math.sin(f) * 0.7, y: keloFloorAt(state.botPos.x, state.botPos.z), z: state.botPos.z + Math.cos(f) * 0.7 } }); for (let i = 0; i < 40 && !(keloHand.up && keloHand.up.attached); i++) { M.up = null; delete M.up; await wait(33); } await wait(900); what = 'stands'; await wait(1500); what = 'walks'; state.isBusy = true; state.currentLocKey = 'custom'; state.targetPos = { x: at.x + (state.botPos.x > at.x + 2 ? 0 : 5), z: at.z }; await waitForArrival(15000); what = 'stops'; await wait(1500); on = false; S.frame = f0; const u = o.userData, sz = keloCarrySize(o);
    setCarriedObject(null, 0, {}); await wait(2500); return Object.entries(M).map(([k, v]) => k + ' ' + v.map(q => q.toFixed(1)).join('/')).join(', ') + ' ' + JSON.stringify([['inFist', 'hangAt', 'armHold', 'handles'].filter(k => u[k]), Boolean(keloLongKind(o)), sz && [sz.x, sz.y, sz.z].map(v => +(v / 1.6).toFixed(2))]); }, 60000);
} };
// NOCULL=1: with the Workshop's hiding of what a wall or a deck covers left off (js/workshopbuilding.js wsViewCull): what comes and goes then does so in his sight
if (process.env.NOCULL) for (const k in PARTS) { const f = PARTS[k].play.toString(); PARTS[k].play = { toString: () => f.replace(/=> \{/, '=> { wsViewCull = () => {}; ') }; }
const SITE = path.resolve(process.env.SITE || path.join(__dirname, '..', '_site'));
module.exports = { CLOCK, run };
if (require.main === module) (async () => {
  const ask = process.argv[2] || 'all', todo = ask === 'all' ? Object.keys(PARTS).filter(n => !PARTS[n].extra) : ask.split(',').flatMap(a => (PARTS[a] ? [a] : Object.keys(PARTS).filter(n => n.startsWith(a)))), out = [];
  const srv = await serve(SITE), base = `http://127.0.0.1:${srv.address().port}`;
  await Promise.all(Array.from({ length: Math.min(+process.env.JOBS || 2, todo.length) }, async () => {
    const browser = await chromium.launch();
    while (todo.length) {
      const n = todo.shift(); let r;
      // (from the save of its first part: that one is played only for the save)
      const keep = async (name, from) => { let store = null; const with_ = { newContext: async o => { const c = await browser.newContext(o); if (from) await c.addInitScript(s => { window.__later = 2 * 3600000; for (const k in s) localStorage.setItem(k, s[k]); }, from); const close = c.close.bind(c); c.close = async () => { store = await c.pages()[0].evaluate(() => { savePersistentBrainStateNow(); return { ...localStorage }; }).catch(() => null); return close(); }; return c; } }; const r = await run(with_, base, name); return { r, store }; };
      try { r = PARTS[n].first ? (await keep(n, (await keep(PARTS[n].first)).store)).r : await run(browser, base, n); } catch (e) { r = { name: n, fail: String(e.message || e).slice(0, 300), hits: [], errors: [], log: [] }; }
      out.push(r);
      console.log(`${n}: ${r.hits.length} kinds, ${r.hits.reduce((a, h) => a + h.n, 0)} times; ${r.game} game s in ${r.real} s, ${r.walked} m walked; page errors ${r.errors.length} ${r.errors[0] || ''} ${r.fail || ''}`);
      if (process.env.LOG) r.log.forEach(l => console.log(`   ${l.s} s ${l.what}: ${l.end}`));
    }
    await browser.close();
  }));
  const by = new Map();
  for (const r of out) for (const h of r.hits) { const k = h.kind + '|' + h.what.replace(/\d+/g, '#'), e = by.get(k); if (e) { e.n += h.n; e.m = Math.min(e.m, h.m); e.steps.add(h.step); } else by.set(k, { ...h, steps: new Set([h.step]) }); }
  const list = [...by.values()].sort((a, b) => b.n - a.n), kinds = {};
  list.forEach(h => { kinds[h.kind] = (kinds[h.kind] || 0) + h.n; });
  const known = {}; for (const r of out) for (const k in r.known || {}) known[k] = (known[k] || 0) + r.known[k];
  console.log('TOTAL ' + list.reduce((a, h) => a + h.n, 0) + ' ' + JSON.stringify(kinds) + '; known and harmless ' + JSON.stringify(known));
  list.slice(0, +process.env.TOP || 60).forEach(h => console.log(`${h.n}x ${h.kind} ${h.extra} ${h.what} | ${h.size.join('x')} m, ${h.m} m off${h.inside ? ', inside' : ''} at ${h.at} | ${[...h.steps].slice(0, 2).join('; ')} | ${String(h.title).slice(0, 50)}`));
  if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify(out));
  srv.close();
})().catch(e => { console.log(e.stack); process.exit(1); });
