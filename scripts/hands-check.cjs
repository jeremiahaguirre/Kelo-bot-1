// His hands and his body, frame by frame, as he climbs in and out of every vehicle and fuels it: scripts/solid-check.cjs's own run and clock, scripts/hands-page.js as the page's side.
//   npm run build:site && node scripts/hands-check.cjs [climb1,climb2,fuel1...|all] [out.json]     (SITE=<_site>, JOBS=2, LEVEL=high, OWN=1: from where the game parks them, TRACE=1: where he and the vehicle are and what he says, fuel parts, CM=20: only what is over it)
const fs = require('fs'), path = require('path'), Module = require('module');
const file = path.join(__dirname, 'solid-check.cjs'), src = fs.readFileSync(file, 'utf8'), m = new Module(file, module); m.filename = file; m.paths = Module._nodeModulePaths(__dirname);
const LEVEL = require('./perf-lib.cjs').levelOf ? require('./perf-lib.cjs').levelOf(process.env.LEVEL || 'fast') : process.env.LEVEL || 'fast';
m._compile(src.replace("'kelo-graphics', 'fast'", `'kelo-graphics', '${LEVEL}'`).replace("'solid-page.js'", "'hands-page.js'").replace("page.evaluate(fs.readFileSync(path.join(__dirname, 'solid-page-out.js'), 'utf8'))", '0') + '\nmodule.exports.PARTS = PARTS;', file);
const PARTS = m.exports.PARTS, { serve } = require('./perf-lib.cjs'), { chromium } = require('playwright');
const play = async ({ step, arg, wait, free, S }) => {
  readyToOperate = () => true; lakeFrozen = () => false; checkSnowStuck = () => {}; scheduleReturnHome = () => {}; noticeNewPlaces = async () => {}; browseInternet = async () => {}; state.knowHow = state.knowHow || {};
  const REG = async n => { let v = state.vehicles.find(o => o.name === n); if (!v) { state.toolInventory.push(n); v = registerVehicle(n); } const r = knowHowRule(n); if (r) state.knowHow[r.key] = { at: 1 }; renderVehicles3D(); for (let i = 0; i < 100 && !vehicleMeshes[v.id]; i++) await wait(100); return v; };
  await free(); FUEL_DEPOT_FUELS.forEach(f => { fuelDepotState()[f] = 20000; });
  if (arg.first) { const t = await REG(arg.names.shift()); Object.assign(t, arg.own ? {} : { x: 26, z: -30, rotY: 0 }, { fuel: 100 }); renderVehicles3D(); }   // (what tows the fuel trailer)
  for (const n of arg.names) {
    const v = await REG(n); await wait(1500);
    const at = arg.fuel ? [arg.fuel[0], arg.fuel[1], arg.fuel[2]] : [40, 5, Math.PI];
    for (const o of state.vehicles) if (o !== v && !(arg.keep || []).includes(o.name)) o.x = -300;
    Object.assign(v, arg.own ? {} : { x: at[0], z: at[1], rotY: at[2] }, { fuel: arg.fuel ? 45 : 100 }); renderVehicles3D(); await wait(500);
    state.riding = null; state.botPos = { ...boardingSpot(v) }; state.targetPos = { ...state.botPos }; await wait(900);
    if (arg.look) await step('look ' + n, async () => { const r = await window.__look(v, vehicleMeshes[v.id], wait); return JSON.stringify(r); }, 60000);
    else if (arg.fuel) await step('fuel ' + n, async () => { state.isPracticing = false; state.isBusy = false; if (arg.trace && !window.__named) { window.__named = true; for (const f of ['fuelTowLineBeside', 'fuelTowStopBeside']) { const g = window[f]; window[f] = function () { const r = g.apply(this, arguments); maintLog.push({ t: Math.round(performance.now()), what: 'touch', name: f, r: JSON.stringify(r).slice(0, 260) }); return r; }; } const st = vsStopped, said = new Set(); vsStopped = function (q, hit) { const k = hit && hit.name + Math.round(state.botPos.x); if (hit && !said.has(k) && said.size < 40) { said.add(k); maintLog.push({ t: Math.round(performance.now()), what: 'touch', name: hit.name, hit: JSON.stringify({ depth: hit.depth, at: hit.at, by: hit.by && (hit.by.name || String(hit.by)), boxes: hit.who && hit.who.boxes }).slice(0, 500), at: [state.botPos.x, state.botPos.z, state.botRotY].map(n => +n.toFixed(2)) }); } return st.apply(this, arguments); }; const nm = o => { const p = []; let q = o; while (q && p.length < 5) { p.push(q.name || q.type); q = q.parent; } return p.join('<'); }, mn = vsMoversNear;
        vsMoversNear = function (x, z, r, out) { const n = out.length; mn.call(this, x, z, r, out); if (out.length > n) [...vsRecsOver(x - r, z - r, x + r, z + r, getIslandGroundHeight(x, z))].filter(q => (!vsStill(q) || vsDoorway(q)) && q.o !== keloGroup).forEach((q, i) => { if (out[n + i]) out[n + i].name = nm(q.o); }); }; }
      const T = [], t0 = Date.now(); let was = '', on = Boolean(arg.trace); (async () => { while (on) { const w = state.vehicles.find(q => q.id === state.riding), p = state.botPos, k = state.moodTitle + ': ' + state.speechBubble; const n = Math.floor((Date.now() - t0) / 8000); if (/^Towing|^Driving/.test(k) && !T.on) { T.on = true; T.length = 0; } if (k !== was || n !== T.n) T.push('\n      ' + Math.round((Date.now() - t0) / 1000) + ' s ' + (w ? w.kind : 'afoot') + ' ' + p.x.toFixed(1) + ',' + p.z.toFixed(1) + (w && w.rotY !== undefined ? ' r' + w.rotY.toFixed(2) : '') + (k !== was ? ' ' + k.slice(0, 150) : '')); was = k; T.n = n; await wait(700); } })();
      const r = await fuelDepotRefuel(v, 'a test', { trips: 1 }); on = false; T.push('\n      end ' + state.moodTitle + ': ' + state.speechBubble + (r ? '' : ' he ' + JSON.stringify([state.botPos, state.targetPos]) + ' it ' + [v.x, v.z, v.rotY].map(n => n.toFixed(2)) + ' spot ' + JSON.stringify(boardingSpot(v)) + ' filler ' + JSON.stringify((fuelFillers(v, state.botPos)[0] || {}).stand) + ' trailer ' + fuelDepotBowser.position.toArray().map(n => n.toFixed(1)))); return `${r} ${Math.round(v.fuel)}%${T.slice(-34).join("")}`; }, 560000);
    if (arg.trace) for (const e of maintLog.concat(drvLog.slice(-60)).sort((a, b) => a.t - b.t).filter((e, i, l) => e.what === 'touch' || i >= l.length - 60)) await step('log', async () => JSON.stringify(e), 100);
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
  const tracked = /dozer|excavator|paver|crusher|screen/.test(k); PARTS['fuel-' + k] = { play, game: 600, arg: { fuel: tracked ? [40, -100, 0] : [20, -30, 0], names: tracked ? ['A pickup truck', KINDS[k]] : [KINDS[k]], keep: ['A pickup truck'], first: tracked, trace: Boolean(process.env.TRACE), own: Boolean(process.env.OWN) } }; MINE.push('fuel-' + k);
}
if (require.main === module) (async () => {
  const ask = process.argv[2] || 'all', todo = ask === 'all' ? MINE.slice() : ask.split(',').flatMap(a => (PARTS[a] ? [a] : MINE.filter(n => n.startsWith(a)))), out = [], LEAST = +process.env.CM || 20;
  const srv = await serve(path.resolve(process.env.SITE || path.join(__dirname, '..', '_site'))), base = `http://127.0.0.1:${srv.address().port}`;
  await Promise.all(Array.from({ length: Math.min(+process.env.JOBS || 2, todo.length) }, async () => { const b = await chromium.launch(); while (todo.length) { const n = todo.shift(); let r; try { r = await m.exports.run(b, base, n); } catch (e) { r = { fail: String(e.message || e).slice(0, 300), hits: [], errors: [], log: [] }; } out.push({ name: n, ...r });
    console.log(`${n}: ${r.game} game s in ${r.real} s, page errors ${r.errors.length} ${r.errors[0] || ''} ${r.fail || ''}`); r.log.forEach(l => console.log(`   ${l.what}: ${String(l.end).slice(0, process.env.LOOK || process.env.TRACE ? 9000 : 160)}`));
    if (process.env.TENTHS) r.hits.filter(h => h.t).forEach(h => console.log('   ' + h.k.slice(-10) + ' ' + Object.entries(h.t).map(([a, b]) => a + ':' + b).join(' ')));
    r.hits.filter(h => /held/.test(h.k) && h.n < 6).forEach(h => console.log(`   ${h.k}: only ${h.n} frames on the handle`));
    r.hits.filter(h => h.max > LEAST || /handle|nozzle|hose|cap|carried/.test(h.k) && h.max !== undefined).forEach(h => console.log(`   ${h.k}: most ${h.max.toFixed(0)} cm${h.over20 || h.over ? ', over 20 in ' + (h.over20 || h.over) + ' frames' : ''}${h.n ? ' of ' + h.n : ''} ${h.at || ''}${h.spans ? ' (seconds, cm: ' + h.spans.map(q => q[0] + '-' + q[1] + ' ' + q[2]).join(', ') + ')' : ''}`)); } await b.close(); }));
  if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify(out)); srv.close();
})().catch(e => { console.log(e.stack); process.exit(1); });
