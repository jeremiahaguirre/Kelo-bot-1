'use strict';
// js/garage.js vehiclePower: which vehicles have an engine and oil, which a battery, by what they are and not by a word in the name (BUG-679:
// "Pacific Motors electric bike" had an engine and oil because of "Motor"). Over every kind of vehicle the game knows, and every one it names.
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle(), J = s => JSON.parse(run(`JSON.stringify(${s})`));
const at = name => J(`(n => { const t = vehicleTypeFor(n), v = { id: 'v', name: n, kind: t && t.kind, service: { oil: 90, engine: 90 } }; return { kind: v.kind, power: vehiclePower(v), oil: 'oil' in vehicleService(v), engine: 'engine' in vehicleService(v), jobs: ['oil', 'engine', 'battery'].filter(s => maintServiceLines(v, s).length), garage: garageTakes(v), breaks: maintCovered(v) }; })(${JSON.stringify(name)})`);
const ENGINE = ['wrecker', 'lowloader', 'crusher', 'screenplant', 'farmcompact', 'farmbigtractor', 'farmtractor', 'combine', 'graintruck', 'dozer', 'grader', 'soilroller', 'tandemroller', 'paver', 'plane', 'kart', 'mixer', 'truck', 'pickup', 'excavator', 'snowmobile', 'air'];
const OTHER = { bike: 'none', boat: 'none', scooter: 'electric', forklift: 'electric', trailer: 'none' };
test('every kind of vehicle has its power: a new kind is put in this list', () => {
  const kinds = [...new Set(J('VEHICLE_TYPES.map(t => t.kind).concat("pickup", "trailer")'))];
  assert.deepEqual(kinds.filter(k => !ENGINE.includes(k) && !OTHER[k]), []);
  for (const k of kinds) assert.equal(run(`vehiclePower({ kind: '${k}', name: 'One of them' })`), OTHER[k] || 'engine', k);
});
test('every vehicle the game names: an engine has oil and a battery to change, nothing else has', () => {
  const names = new Set([...J('Object.values(FARM_MACHINES).map(m => m.ask)'), ...J('TRAILER_KINDS.map(t => t.ask)'), ...J('Object.values(BOM_TEMPLATES || {}).filter(t => t && t.vehicle).map(t => t.item)'), ...J('[FORKLIFT_NORTH_NAME, SCOOTER_NAME, LOWLOADER_ASK]')]);
  // (what LA sells)
  for (const f of fs.readdirSync(path.join(__dirname, '../js')).filter(f => /^la/.test(f))) for (const m of fs.readFileSync(path.join(__dirname, '../js', f), 'utf8').matchAll(/name: '([^']+)', price: [\d.]+, kind: 'vehicle'/g)) names.add(m[1]);
  assert.ok(names.has('Pacific Motors electric bike') && names.size > 12, [...names].join());
  const src = fs.readFileSync(path.join(__dirname, '../scripts/all-jobs-list.cjs'), 'utf8'); [...src.match(/\['A dump truck', [\s\S]*?\]\.forEach\(own\)/)[0].matchAll(/'([^']+)'/g)].forEach(m => names.add(m[1]));
  for (const n of names) { const r = at(n); assert.ok(r.kind, n + ' is a vehicle'); const e = r.power === 'engine'; assert.deepEqual([r.oil, r.engine, r.jobs.length], [e, e, e ? 3 : 0], n + ' ' + JSON.stringify(r)); if (!e) assert.equal(r.breaks, false, n); }
});
test('by what it is, not by its name', () => {
  const p = { 'Pacific Motors electric bike': 'electric', 'An e-bike': 'electric', 'A mountain bike': 'none', 'A skateboard': 'none', 'A motor bike': 'engine', 'A dirt bike': 'engine', 'A motorised bicycle': 'engine', 'Pacific Motors pickup truck': 'engine', 'Pacific Motors electric scooter': 'electric', 'An electric forklift truck': 'electric', 'A carbon fibre kayak': 'none', 'A hot air balloon': 'none', 'A helicopter': 'engine' };
  for (const n in p) assert.equal(at(n).power, p[n], n);
  for (const n of ['An electric forklift truck', 'A carbon fibre kayak']) assert.equal(at(n).garage, false, n + ' stays out of the garage');
  for (const n of ['Pacific Motors electric bike', 'A mountain bike']) assert.ok(run(`bikeStandTakes({ kind: 'bike', name: '${n}' })`), n + ' goes in the repair stand');
  assert.equal(run(`bikeStandTakes({ kind: 'bike', name: 'A dirt bike' })`), false);
});
