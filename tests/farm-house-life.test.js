'use strict';
// What he does in the farmhouse (js/farmhouselife.js): the places he stands are free of the house, the shower's door, his gloves, when each is a chore
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), src = read('js/farmhouselife.js'), cut = (a, b) => { const i = src.indexOf(a), k = src.indexOf(b, i); assert.ok(i >= 0 && k > i, a); return src.slice(i, k); };
const S = new Function(cut('const FARM_LIFE =', 'const farmLife =') + 'return FARM_LIFE;')(), R = 0.55 / 1.6;
const boxes = ['farmhouse', 'farmhouse_in'].flatMap(f => { const b = fs.readFileSync(path.join(__dirname, `../assets/models/farm/${f}.glb`)), t = b.slice(20, 20 + b.readUInt32LE(12)).toString(), j = JSON.parse(t); let L = null; (function find(o) { if (!o || typeof o !== 'object' || L) return; if (Array.isArray(o.solids) || typeof o.solids === 'string') { L = typeof o.solids === 'string' ? JSON.parse(o.solids) : o.solids; return; } Object.values(o).forEach(find); })(j); assert.ok(L, f + ' brings its solids'); return L; });
const G = S.gloves, stand = [G.at[0] + 0.11, G.at[1], G.hw - 0.04, G.hd], gap = ([x, z], [bx, bz, hw, hd]) => Math.hypot(Math.max(0, Math.abs(x - bx) - hw), Math.max(0, Math.abs(z - bz) - hd));
test('every place he stands in there is clear of the walls, the furniture and the glove stand', () => {
  const at = { gloves: [G.at[0] - 0.62 / 1.6, G.at[1]], shower: S.shower.by, inShut: S.shower.shut, in: S.shower.in, towel: S.shower.dry.by, desk: S.desk.by, chair: S.chair.by, shelf: S.shelf.by, basin: S.basin.by }, bad = [];
  for (const k in at) for (const b of [...boxes, stand]) if (gap(at[k], b) < R - 0.001) bad.push(`${k} ${gap(at[k], b).toFixed(2)} from ${b.slice(0, 4).map(v => v.toFixed(2))}`);
  assert.deepEqual(bad, []);
});
test('the shower: an opening wider than he is, its door shut to the post, its grip within his reach both ways', () => {
  const D = S.shower.door, half = 0.415; assert.ok(-3.215 - (D.open + half) >= 2 * R, 'opening'); assert.ok(Math.abs(D.shut + half - -3.2) < 0.03, 'shut'); assert.ok(D.shut - half < -4.04, 'no gap behind it');
  for (const z of [D.open, D.shut]) assert.ok(Math.hypot(D.x - S.shower.shut[0], z + D.grip - S.shower.shut[1]) < 0.68, 'reach ' + z);
});
test('gloves: only work of the hands wants them, and the farm\'s pair never goes to town', () => {
  const re = new Function(cut('const FARM_GLOVE_WORK', '\n') + 'return FARM_GLOVE_WORK;')(); for (const k of ['bedstalls', 'supplies']) assert.ok(re.test(k)); for (const k of ['eggs', 'milk', 'healthcheck', 'house:meal']) assert.ok(!re.test(k));
  assert.match(cut('async function farmLifeGlovesHome', '\n    }'), /!farmInSite\(state\.botPos\.x, state\.botPos\.z, 30\)\) \{ workGloveSettle/); assert.match(read('js/leathergloves.js'), /p\.key === 'farmhouse'\) return farmLifeGlovesHome\(\)/);
});
test('when: a shower after dirty work, the papers once a week, a rest when he is worn out by day', () => {
  const run = (T, health, night = false) => { const got = []; new Function('add', 'T0', 'health', 'night', cut('const FARM_LIFE =', 'const farmLife =') + 'const state = { fullness: 90, health }, farmLifeHere = () => true, farmHouseLog = () => T0, farmDayNow = () => 20, farmHouseMenu = () => null, farmHouseCold = () => false, farmHouseBurning = () => false, worldNow = () => ({ isNight: night }), farmHouseMeal = 0, farmHouseStove = 0, farmHouseShower = 0, farmHouseDesk = 0, farmHouseRest = 0;' + cut('function farmHouseChores(', '// Told by') + 'farmHouseChores(add);')((p, k) => got.push(k), T, health, night); return got.join(); };
  assert.equal(run({ deskDay: 18 }, 90), ''); assert.equal(run({ deskDay: 13 }, 90), 'house:desk'); assert.equal(run({}, 90), 'house:desk'); assert.equal(run({ deskDay: 18, dirty: 2 }, 90), 'house:shower'); assert.equal(run({ deskDay: 18, dirty: 5, showerDay: 20 }, 90), '');
  assert.equal(run({ deskDay: 18 }, 40), 'house:rest'); assert.equal(run({ deskDay: 18 }, 40, true), ''); assert.equal(run({ deskDay: 18, restDay: 20 }, 40), '');
});
test('he walks the last step to where he works, he is not set there (js/farm2year.js farm2StandAt)', () => assert.match(read('js/farm2year.js'), /farmUntil\(\(\) => off\(\) <= 0\.2, 3000\)\) && !\(await keloGoTo\(q\)\)/));
test('the rooms joined to one shape are round him, he is not stuck in them (js/solid.js)', () => assert.match(read('js/solid.js'), /!r\.round && !r\.geo\.userData\.solidWhole && r\.b\[0\] <= x/));
