'use strict';
// What weighs over 25 kg goes on the hand truck, a wheelie bin on its own wheels (js/heavygoods.js, js/pushtools.js; BUG-125, BUG-126):
// never in his arms, never on a Storehouse shelf, one record for each he owns, old saves included.
const test = require('node:test');
const assert = require('node:assert');
const { loadBundle } = require('./bundle-sandbox.js');
const { run } = loadBundle();
const json = s => JSON.parse(run(`JSON.stringify(${s})`)), U = 1.6;
const own = names => run(`state.belongings = ${JSON.stringify(names)}.map(name => ({ name, at: 1 })); state.unstoredItems = []; state.toolInventory = []; state.toys = [];`);

test('which things are too heavy for his arms', () => {
  const key = n => run(`heavyKey(${JSON.stringify(n)})`);
  assert.equal(key('A fire hydrant'), 'hydrant');
  assert.equal(key('An oak barrel'), 'barrel');
  assert.equal(key('Round-bale net wrap (roll, about 350 bales)'), 'netwrap');
  for (const n of ['A toy fire hydrant', 'A hydrant wrench', 'Frost-free yard hydrant', 'A rain barrel', 'An oil drum', 'A gun barrel', 'A barrel pump', 'A 4 × 5 ft round baler with net wrap', 'Bubble wrap', 'A pier lure', '']) assert.equal(key(n), null, n);
  for (const g of Object.values(json('HEAVY_GOODS'))) assert.ok(g.kg > 25);
  for (const n of ['A fire hydrant', 'An oak barrel', 'A wheelie bin', 'A recycling bin', 'A hand truck']) assert.equal(run(`keptOnItsWheels(${JSON.stringify(n)})`), true, n);
  assert.equal(run(`pushToolKey('A wheelie bin')`), 'bin');
  for (const n of ['A wheelie bin liner', 'A trash can', 'A toy wheelie bin']) assert.equal(run(`pushToolKey(${JSON.stringify(n)})`), null, n);
});

test('an older save: they stand in the yard, each in its own place, none on a shelf or on its way to one', () => {
  own(['A fire hydrant', 'An oak barrel', 'An oak barrel', 'A sturdy shovel']);
  run('state.heavyGoods = undefined; heavyMatch(false)');
  const S = json('state.heavyGoods');
  assert.equal(S.length, 3);
  assert.ok(S.every(r => r.at === 'home'));
  assert.equal(new Set(S.map(r => r.home)).size, 3);
  assert.deepEqual(json('storeShelfOwned().map(i => i.name)'), ['A sturdy shovel']);
});

test('a new one waits by the Post Office, the fifth is still with the post and comes in its turn; given away, its record goes (BUG-222)', () => {
  own(['An oak barrel']);
  run('state.heavyGoods = []; heavyMatch(true)');
  assert.equal(json('state.heavyGoods')[0].at, 'post');
  own(Array(9).fill('An oak barrel'));
  run('heavyMatch(true)');
  const S = json('state.heavyGoods');
  assert.equal(S.length, 9);
  assert.equal(S.filter(r => run(`heavyShown(${JSON.stringify(r)})`)).length, 4);
  assert.ok(S.every(r => r.at === 'post') && S.filter(r => r.wait).length === 5, 'none in the yard before he wheeled it there');
  // (one taken home: with him there or somebody looking nothing comes; once he is away the next one does, only one)
  run(`Object.assign(state.heavyGoods[1], { at: 'yard', x: 0, z: -20, ry: 0 }); state.botPos = { x: HEAVY_POST[1].x, z: HEAVY_POST[1].z - 3 }; heavyMatch(true)`);
  assert.equal(json('state.heavyGoods').filter(r => r.wait).length, 5);
  run(`{ const f = farmHaulBoxUnseen; state.botPos = { x: 0, z: -24 }; farmHaulBoxUnseen = () => true; heavyMatch(true); farmHaulBoxUnseen = f; }`);
  assert.deepEqual(json('state.heavyGoods').filter(r => r.wait).length, 4);
  assert.equal(json('state.heavyGoods')[4].post, 1);
  own([]);
  run('heavyMatch(true)');
  assert.equal(json('state.heavyGoods').length, 0);
  // (rubbish in the save does no harm)
  own(['A fire hydrant']);
  run(`state.heavyGoods = [null, { name: 'A fire hydrant', at: 'yard', x: 'a' }]; heavyMatch(false)`);
  assert.deepEqual(json('state.heavyGoods').map(r => [r.name, r.at]), [['A fire hydrant', 'home']]);
});

test('places on dry ground, clear of each other and of the tools that stand there', () => {
  for (const [list, tools] of [['HEAVY_HOME', 'PUSH_HOME'], ['HEAVY_POST', 'PUSH_POST']]) {
    const H = json(list), P = json(tools), T = json('PUSH_TOOLS');
    H.forEach((a, i) => H.slice(i + 1).forEach(b => assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 0.68 * U + 0.3, list)));
    for (const a of H) {
      if (list === 'HEAVY_POST') assert.ok(run(`getIslandGroundHeight(${a.x}, ${a.z})`) > -0.05);
      // (nor in the forklift's way to the crate pad, a bay, the town or a road: BUG-223)
      if (list === 'HEAVY_POST') assert.equal(run(`(() => { for (let k = 0; k < 8; k++) { const x = ${a.x} + Math.sin(k * 0.785) * 0.55, z = ${a.z} + Math.cos(k * 0.785) * 0.55; if (onCratePadWay(x, z, 0.3) || inVehicleYard(x, z) || inTown(x, z)) return 'way'; for (const R of KELO_ROADS) for (let i = 1; i < R.pts.length; i++) { const p = R.pts[i - 1], q = R.pts[i], dx = q[0] - p[0], dz = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz))); if (Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t) < R.w / 2) return R.id; } } return 'clear'; })()`), 'clear');
      for (const k in P) for (let d = 0; d <= T[k].long * U; d += 0.2) assert.ok(Math.hypot(P[k].x + Math.sin(P[k].ry) * d - a.x, P[k].z + Math.cos(P[k].ry) * d - a.z) > 0.34 * U + T[k].wide / 2 * U - 0.1, `${list} and ${k}`);
    }
  }
});

test('tipped back the grips come to his hands and the load over the axle; the plate reaches under it', () => {
  const T = json('PUSH_TOOLS.handtruck'), [y, z] = json(`pushGripAt(PUSH_TOOLS.handtruck, ${T.tilt})`);
  assert.ok(y / U > 0.85 && y / U < 1.0, 'grips at ' + y / U);
  assert.ok(Math.abs(run('pushLeanRoll(PUSH_TOOLS.handtruck)') - (-0.10 * U - z)) < 1e-9);
  const D = json('heavyDock({ d: 0.44 }, { x: 5, z: 7, ry: 0 })');
  assert.ok(Math.abs(7 - D.z - (0.195 + 0.22) * U) < 1e-9 && D.x === 5);
});

test('BUG-151: whatever weighs over 25 kg is never in his arms, whoever asked for it; an armful still is', () => {
  const W = n => json(`heavyWeigh(${JSON.stringify(n)})`) || { kg: 0 }, key = n => run(`heavyKey(${JSON.stringify(n)})`);
  const boards = W('40 cedar decking boards (3 m)');
  assert.ok(boards.kg > 180 && boards.kg < 230 && boards.by === 'pallettruck', 'forty boards ' + boards.kg);
  for (const n of ['40 cedar decking boards (3 m)', '16 sheets of plywood', '6 bags of concrete mix (80 lb)', 'A drum of 100LL avgas', 'An anvil', 'A 30 kg bag of cement', '2 steel edge girders (16 m)', '37 lengths of rebar (6 m)', 'An upright piano']) assert.ok(key(n), n);
  for (const n of ['Cedar decking boards', 'Pine planks', 'A 50 lb bag of clear glass cullet', 'A 25 kg bag of oats', 'A piano stool', 'A safety vest', 'A 5 lb hammer', 'A box of nails', 'A drum kit', 'A toy anvil', 'Bags of garden soil', 'A 100 lb test fishing line']) assert.equal(key(n), null, n);
  // every material a big build asks for: over 25 kg in all, it has its truck, its loads or its crane
  for (const n of json('Object.values(MEGA_BUILD_PLANS).flatMap(p => p.materials.map(m => m.ask))').filter(key)) assert.ok(run(`heavyMoves({ name: ${JSON.stringify(n)} }) || heavyLoadOf(${JSON.stringify(n)}) > 0 || heavyLongOne(${JSON.stringify(n)})`), n);
});

test('BUG-151: pallets have places of their own, and a save with the boards at a site keeps them there', () => {
  own(['40 cedar decking boards (3 m)', '16 sheets of plywood', 'An anvil']);
  run('state.heavyGoods = []; heavyMatch(true)');
  const S = json('state.heavyGoods'), at = n => S.find(r => r.name === n);
  // (one pallet waits at the edge of the Post Office's yard; the next one is still with the post)
  assert.deepEqual(['An anvil', '40 cedar decking boards (3 m)', '16 sheets of plywood'].map(n => at(n).at), ['post', 'post', 'post']);
  assert.ok(at('16 sheets of plywood').wait && !at('40 cedar decking boards (3 m)').wait);
  assert.equal(run(`Boolean(heavyWaits('16 Sheets of plywood'))`), true);
  assert.deepEqual([at('40 cedar decking boards (3 m)').x, at('40 cedar decking boards (3 m)').z], [json('HEAVY_POST_PALLETS[0].x'), json('HEAVY_POST_PALLETS[0].z')]);
  // (too much for one trip of his truck: straight to the yard; clear of the crate pad's way, the bays, the town and every road)
  own(['60 bags of concrete mix (80 lb)']);
  run('state.heavyGoods = []; heavyMatch(true)');
  assert.equal(json('state.heavyGoods')[0].at, 'home');
  // (the gravel by the shore is a yard: free but for the ways across it)
  assert.equal(run('(() => { const P = HEAVY_POST_PALLETS[0]; for (let z = -2; z <= 2; z += 0.2) for (const x of [-0.5, 0, 0.5]) { const q = { x: P.x + x * 1.6, z: P.z + z * 1.6 }; if (onCratePadWay(q.x, q.z, 0.3) || inVehicleYard(q.x, q.z) || inTown(q.x, q.z) || ((r => r && (!r.area || onShoreWay(q.x, q.z)))(keloRoadAt(q.x, q.z)))) return false; } return true; })()'), true);
    assert.notEqual(at('16 sheets of plywood').home, at('40 cedar decking boards (3 m)').home);
  own([]);
  run('heavyMatch(true)');
});

test('no way through for the pallet truck: the stack goes by the armful, none over 25 kg', () => {
  for (const n of ['40 cedar decking boards (3 m)', '16 sheets of plywood', '40 pressure-treated 2x6 studs']) {
    const h = json(`heavyArmfuls(${JSON.stringify(n)})`), w = json(`heavyWeigh(${JSON.stringify(n)})`);
    assert.ok(h.hand >= 1 && h.hand * w.kg / w.n <= 25, n);
  }
  assert.equal(run(`heavyArmfuls('6 bags of concrete mix (80 lb)')`), null);
});

test('a pallet lies on the slope: no corner in the ground, no wide gap under it (BUG-174)', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/heavygoods.js'), 'utf8'), a = src.indexOf('function heavyLie('), THREE = require('three');
  const lie = f => new Function('THREE', 'PUSH_U', 'pushGround', src.slice(a, src.indexOf('\n    }\n', a) + 6) + '; return heavyLie;')(THREE, U, f);
  for (const [n, f, most] of [['slope', (x, z) => 0.12 * x - 0.08 * z, 1], ['bump', (x, z) => 0.1 * Math.sin(x * 0.9) + 0.06 * Math.cos(z * 0.8), 14], ['level', () => 0.3, 0.1]]) {
    const H = { by: 'pallettruck', w: 0.87, d: 3 }, L = lie(f)(H, 3, -4, 0.7), ahead = new THREE.Vector3(0, 0, 1).applyQuaternion(L.q);
    let deep = -9, gap = -9;
    for (let i = -4; i <= 4; i++) for (let k = -8; k <= 8; k++) { const v = new THREE.Vector3(i / 8 * H.w * U, 0, k / 16 * H.d * U).applyQuaternion(L.q).add(L.p), d = (f(v.x, v.z) - v.y) / U * 100; deep = Math.max(deep, d); gap = Math.max(gap, -d); }
    assert.ok(deep < 0.6, `${n}: ${deep} cm in the ground`); assert.ok(gap < most, `${n}: ${gap} cm of air`);
    assert.ok(Math.abs(Math.atan2(ahead.x, ahead.z) - 0.7) < 0.02, `${n}: facing ${Math.atan2(ahead.x, ahead.z)}`);
  }
});

test('gas cylinders go on the cylinder cart, bundles of metal on the hand truck, never in his arms (BUG-175)', () => {
  for (const n of ['A 75/25 argon-CO2 shielding gas cylinder', 'A 100% argon shielding gas cylinder', 'A cylinder of high-purity argon']) { assert.equal(run(`heavyKey('${n}')`), 'cylinder', n); assert.equal(run(`heavyWeigh('${n}').by`), 'cylindercart'); assert.equal(run(`keptOnItsWheels('${n}')`), true); }
  for (const n of json(`Object.values(WELD_STOCK || {}).map(q => q.ask)`)) { assert.equal(run(`heavyKey(${JSON.stringify(n)})`), 'stock', n); assert.equal(run(`heavyWeigh(${JSON.stringify(n)}).by`), 'handtruck'); }
  for (const n of ['A gas cylinder cart', 'An argon cylinder regulator', 'A bundle of 100 wooden grade stakes and lath']) assert.notEqual(run(`heavyKey('${n}')`), 'cylinder', n);
  // the one on the welder's rack is the rig's own: only the other has a place in the yard
  own(['A 100% argon shielding gas cylinder', 'A 100% argon shielding gas cylinder']);
  run(`state.weldSetup = { ...(state.weldSetup || {}), kept: [], cylinder: 'A 100% argon shielding gas cylinder' }; state.heavyGoods = []; heavyMatch(false)`);
  assert.deepEqual(json('state.heavyGoods').map(r => r.at), ['home']);
  run(`state.weldSetup = undefined; state.heavyGoods = []`);
});

test('BUG-241: over 600 kg or 3.7 m comes with the post truck to the yard or the site, only while he is away and nobody looks', () => {
  const rec = () => json('state.heavyGoods')[0], big = '60 bags of concrete mix (80 lb)', long = '37 lengths of rebar (6 m)';
  run('var seen = true, see0 = farmHaulBoxUnseen, site0 = heavySiteOf; farmHaulBoxUnseen = () => !seen; heavySiteOf = () => null');
  own([big]);
  run('state.heavyGoods = []; state.botPos = { x: 100, z: 100 }; heavyMatch(true); heavyMatch(true)');
  assert.ok(rec().wait && rec().at === 'post' && rec().x === undefined && !run(`heavyShown(${JSON.stringify(rec())})`), 'somebody looks at the yard: still with the post');
  assert.ok(run(`Boolean(heavyWaits('${big}'))`));
  run('seen = false; state.botPos = { x: HEAVY_PALLETS[state.heavyGoods[0].home].x + 5, z: HEAVY_PALLETS[state.heavyGoods[0].home].z }; heavyRoom.pallets = -1e9; heavyMatch(true)');
  assert.equal(rec().at, 'post', 'he stands there: not either, however long');
  run('state.botPos = { x: 100, z: 100 }; heavyMatch(true)');
  assert.deepEqual([rec().at, rec().wait, rec().x], ['home', undefined, json('HEAVY_PALLETS')[rec().home].x]);
  // (long steel for a build: to its site)
  own([long]);
  run('heavySiteOf = () => ({ x: 60, z: -300 }); seen = true; state.heavyGoods = []; heavyMatch(true)');
  assert.equal(rec().at, 'post');
  assert.equal(run(`heavyOutThere('${long}', { x: 60, z: -300 })`), null);
  run('seen = false; heavyMatch(true)');
  assert.equal(rec().at, 'site');
  assert.ok(Math.hypot(rec().x - 60, rec().z + 300) < 14);
  assert.equal(run(`heavyOutThere('${long}', { x: 60, z: -300 }).at`), 'site');
  // (bought before the build was begun: from the yard to the site the same way)
  run(`Object.assign(state.heavyGoods[0], { at: 'home', x: -6.4, z: -45 }); seen = true`);
  assert.equal(run(`heavyOutThere('${long}', { x: 60, z: -300 })`), null);
  run('heavyMatch(true)'); assert.equal(rec().at, 'home');
  run('seen = false; heavyMatch(true)'); assert.equal(rec().at, 'site');
  // (a save read again while it waited: it is there)
  run('state.heavyGoods = [{ name: state.belongings[0].name, at: "post", wait: true }]; seen = true; heavyMatch(false)');
  assert.equal(rec().at, 'site');
  run('farmHaulBoxUnseen = see0; heavySiteOf = site0');
});

test('a big build\'s bags, some of them out by forklift already: the next load goes by the pallet truck, and nobody else takes such a pile', async () => {
  const name = '460 bags of concrete mix (80 lb)';
  own([name]);
  run('state.heavyGoods = undefined; heavyMatch(false)');
  const r = await run(`(async () => {
    const keep = [pushToolTake, pushToolLetGo, heavyPick, heavySetDown, heavyPlaceNear, renderAllUI], rec = state.heavyGoods[0], H = { rec, by: 'pallettruck', group: { parent: {} } };
    const had = pushTools.pallettruck, was = heavyThings.splice(0); heavyThings.push(H); pushTools.pallettruck = { goods: null };
    pushToolTake = async () => true; pushToolLetGo = () => {}; heavyPick = async () => true; heavySetDown = async () => true; heavyPlaceNear = async () => ({ x: -28, z: -30, ry: 0 }); renderAllUI = () => {};
    try {
      rec.out = 112;   // (two pallets of 56, by forklift)
      const other = await heavyBring(rec.name, -28, -26.5), haul = await heavyBring(rec.name, -28, -26.5, true);
      return JSON.stringify([other === null, haul === H]);
    } finally { [pushToolTake, pushToolLetGo, heavyPick, heavySetDown, heavyPlaceNear, renderAllUI] = keep; pushTools.pallettruck = had; heavyThings.splice(0, 9, ...was); own0(); }
  })()`.replace('own0(); ', ''));
  assert.deepEqual(JSON.parse(r), [true, true]);
  assert.match(run('megaHaulLoads.toString()'), /heavyBring\(a\.item, work\.x, work\.z, true\)/);
});
