// His hands and his body, frame by frame, as he climbs in and out of every vehicle and fuels it: scripts/solid-check.cjs's own run and clock, scripts/hands-page.js as the page's side.
//   npm run build:site && node scripts/hands-check.cjs [climb1,climb2,fuel1...|all] [out.json]     (SITE=<_site>, JOBS=2, CM=20: only what is over it)
const fs = require('fs'), path = require('path'), Module = require('module');
const file = path.join(__dirname, 'solid-check.cjs'), src = fs.readFileSync(file, 'utf8'), m = new Module(file, module); m.filename = file; m.paths = Module._nodeModulePaths(__dirname);
m._compile(src.replace("'solid-page.js'", "'hands-page.js'").replace("page.evaluate(fs.readFileSync(path.join(__dirname, 'solid-page-out.js'), 'utf8'))", '0') + '\nmodule.exports.PARTS = PARTS;', file);
const PARTS = m.exports.PARTS, { serve } = require('./perf-lib.cjs'), { chromium } = require('playwright');
const play = async ({ step, arg, wait, free, S }) => {
  readyToOperate = () => true; lakeFrozen = () => false; checkSnowStuck = () => {}; scheduleReturnHome = () => {}; noticeNewPlaces = async () => {}; browseInternet = async () => {}; state.knowHow = state.knowHow || {};
  const REG = async n => { let v = state.vehicles.find(o => o.name === n); if (!v) { state.toolInventory.push(n); v = registerVehicle(n); } const r = knowHowRule(n); if (r) state.knowHow[r.key] = { at: 1 }; renderVehicles3D(); for (let i = 0; i < 100 && !vehicleMeshes[v.id]; i++) await wait(100); return v; };
  await free(); FUEL_DEPOT_FUELS.forEach(f => { fuelDepotState()[f] = 20000; });
  if (arg.first) { const t = await REG(arg.names.shift()); Object.assign(t, { x: 26, z: -30, rotY: 0, fuel: 100 }); renderVehicles3D(); }   // (what tows the fuel trailer)
  for (const n of arg.names) {
    const v = await REG(n); await wait(1500);
    const at = arg.fuel ? [arg.fuel[0], arg.fuel[1], arg.fuel[2]] : [40, 5, Math.PI];
    for (const o of state.vehicles) if (o !== v && !(arg.keep || []).includes(o.name)) o.x = -300;
    Object.assign(v, { x: at[0], z: at[1], rotY: at[2], fuel: arg.fuel ? 45 : 100 }); renderVehicles3D(); await wait(500);
    state.riding = null; state.botPos = { ...boardingSpot(v) }; state.targetPos = { ...state.botPos }; await wait(900);
    if (arg.look) await step('look ' + n, async () => { const r = await window.__look(v, vehicleMeshes[v.id], wait); return JSON.stringify(r); }, 60000);
    else if (arg.fuel) await step('fuel ' + n, async () => { state.isPracticing = false; state.isBusy = false; const r = await fuelDepotRefuel(v, 'a test', { trips: 1 }); return `${r} ${Math.round(v.fuel)}%`; }, 400000);
    else await step(n, () => driveVehicle(v, { x: 32, z: 5 }, 'a drive'), 90000);
    await wait(3500); v.x = -300; renderVehicles3D();
  }
};
// (one vehicle a part, so that each is done in about a minute and they go side by side)
const KINDS = { truck: 'A dump truck', pickup: 'A pickup truck', wrecker: 'A heavy wrecker tow truck', dozer: 'A crawler bulldozer with a six-way blade', mixer: 'A concrete mixer truck', excavator: 'A KX308 excavator', grader: 'A motor grader with a 14 ft moldboard',
  soilroller: 'A single-drum vibratory soil compactor', tandem: 'A tandem vibratory asphalt roller', paver: 'A tracked asphalt paver with a heated screed', lowloader: 'A low-loader: a heavy-haul tractor unit with a detachable-gooseneck lowboy trailer',
  tractor: 'A 180 hp row-crop tractor with 3-point hitch and PTO', helicopter: 'A helicopter', snowmobile: 'A snowmobile',
  bike: 'A mountain bike', scooter: 'Stand-up electric scooter', bigtractor: 'A 450 hp four-wheel-drive articulated tractor', combine: 'A combine harvester, class 7 (rotary)', graintruck: 'A tandem-axle grain truck with a 20 ft box and roll tarp', crusher: 'A jaw crusher', screen: 'A screening plant' }, MINE = [];
for (const k in KINDS) {
  if (process.env.LOOK) PARTS['look-' + k] = { play: { toString: () => '(window.__look = async (v, m, wait) => {' + fs.readFileSync(process.env.LOOK, 'utf8') + '}, ' + play + ')' }, arg: { names: [KINDS[k]], look: true } };   // (LOOK=file.js: its code run with v, m, wait beside the one vehicle)
  PARTS['climb-' + k] = { play, arg: { names: [KINDS[k]] }, game: 120 }; MINE.push('climb-' + k);
  const tracked = /dozer|excavator|paver|crusher|screen/.test(k); PARTS['fuel-' + k] = { play, game: 600, arg: { fuel: tracked ? [40, -100, 0] : [20, -30, 0], names: tracked ? ['A pickup truck', KINDS[k]] : [KINDS[k]], keep: ['A pickup truck'], first: tracked } }; MINE.push('fuel-' + k);
}
if (require.main === module) (async () => {
  const ask = process.argv[2] || 'all', todo = ask === 'all' ? MINE.slice() : ask.split(',').flatMap(a => (PARTS[a] ? [a] : MINE.filter(n => n.startsWith(a)))), out = [], LEAST = +process.env.CM || 20;
  const srv = await serve(path.resolve(process.env.SITE || path.join(__dirname, '..', '_site'))), base = `http://127.0.0.1:${srv.address().port}`;
  await Promise.all(Array.from({ length: Math.min(+process.env.JOBS || 2, todo.length) }, async () => { const b = await chromium.launch(); while (todo.length) { const n = todo.shift(); let r; try { r = await m.exports.run(b, base, n); } catch (e) { r = { fail: String(e.message || e).slice(0, 300), hits: [], errors: [], log: [] }; } out.push({ name: n, ...r });
    console.log(`${n}: ${r.game} game s in ${r.real} s, page errors ${r.errors.length} ${r.errors[0] || ''} ${r.fail || ''}`); r.log.forEach(l => console.log(`   ${l.what}: ${String(l.end).slice(0, process.env.LOOK ? 4000 : 160)}`));
    if (process.env.TENTHS) r.hits.filter(h => h.t).forEach(h => console.log('   ' + h.k.slice(-10) + ' ' + Object.entries(h.t).map(([a, b]) => a + ':' + b).join(' ')));
    r.hits.filter(h => /held/.test(h.k) && h.n < 6).forEach(h => console.log(`   ${h.k}: only ${h.n} frames on the handle`));
    r.hits.filter(h => h.max > LEAST || /handle|nozzle|hose|cap|carried/.test(h.k) && h.max !== undefined).forEach(h => console.log(`   ${h.k}: most ${h.max.toFixed(0)} cm${h.over20 || h.over ? ', over 20 in ' + (h.over20 || h.over) + ' frames' : ''}${h.n ? ' of ' + h.n : ''} ${h.at || ''}${h.spans ? ' (seconds, cm: ' + h.spans.map(q => q[0] + '-' + q[1] + ' ' + q[2]).join(', ') + ')' : ''}`)); } await b.close(); }));
  if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify(out)); srv.close();
})().catch(e => { console.log(e.stack); process.exit(1); });
