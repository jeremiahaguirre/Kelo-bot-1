'use strict';
// The farm on flat meadow (Jeremiah, 2026-12-23: "The whole farm should be on flat meadow", BUG-265): his survey takes the
// east meadows and refuses the mountain, the ground inside the fence is dead level, the lane climbs from the plants' pad
// without a step and no steeper than 1 in 7.5, and a farm saved there at the old level 2.9 stands on the same flat ground.
// Measured on the game's own ground (the whole bundle in node).
const { it } = require('node:test'), assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle();
const J = code => JSON.parse(run(`JSON.stringify((() => { ${code} })())`));
const LAND = 'cleared: 1, graded: 1, drained: 0, fenced: 1, lane: 1, stones: 1';
const farm = (id, y, land = LAND) => `state.farm = farmDefaultState(); { const c = FARM_SITE_CANDIDATES.find(s => s.id === '${id}'); state.farm.site = null; state.farm.site = { ...c, y: ${y === null ? 'farmSurveySite(c).y' : y} }; Object.assign(state.farm.land, { ${land} }); }`;

it('the survey takes the meadows and refuses the mountain, for its climb', () => {
  const r = J('state.farm = farmDefaultState(); return FARM_SITE_CANDIDATES.map(farmSurveySite);');
  const east = r.find(s => s.id === 'east'), west = r.find(s => s.id === 'west');
  assert.deepEqual(east.problems, []);
  assert.ok(east.y > 0.5 && east.y < 2, `the meadows' own level: ${east.y}`);
  assert.ok(west.problems.some(p => /climb/.test(p)), `the mountain: ${west.problems}`);
});

for (const [name, y] of [['a new farm', null], ['a farm saved at the old level', 2.9]]) it(`${name}: dead level inside the fence, a lane without a step`, () => {
  const r = J(`${farm('east', y)} const S = farmSite(), G = getAnalyticalGroundHeight; let a = 1e9, b = -1e9, steep = 0;
    for (let x = S.minX; x <= S.maxX; x += 5) for (let z = S.minZ; z <= S.maxZ; z += 5) { const h = G(x, z); a = Math.min(a, h); b = Math.max(b, h); }
    for (let z = -28; z <= -18; z += 2) for (let x = 296; x < 326; x += 0.5) steep = Math.max(steep, Math.abs(G(x + 0.5, z) - G(x, z)) / 0.5);
    return { a, b, steep, foot: G(303, -23), level: farmSiteY() };`);
  assert.ok(r.b - r.a < 0.001, `${((r.b - r.a) / 1.6 * 100).toFixed(1)} cm of difference inside the fence`);
  assert.ok(Math.abs(r.a - r.level) < 0.001, `at the farm's level (${r.a}, ${r.level})`);
  assert.ok(Math.abs(r.foot - 0.05) < 0.02, `the plants' pad stays where it is (${r.foot})`);
  assert.ok(r.steep < 1 / 7.5, `the lane's steepest is 1 in ${(1 / r.steep).toFixed(1)}`);
});

it('a vehicle he left on the meadow is taken home before the land is worked; the machine that works it is not', () => {
  const r = J(`${farm('east', null, 'cleared: 0, graded: 0, drained: 0, fenced: 0, lane: 0, stones: 0')}
    state.belongings.push({ name: 'A pickup truck', category: 'vehicle' }, { name: 'A crawler bulldozer with a six-way blade', category: 'vehicle' });
    const at = (name, x, z) => { registerVehicle(name); const v = state.vehicles.find(q => q.name === name); v.x = x; v.z = z; return v; };
    const dozer = at('A crawler bulldozer with a six-way blade', 420, -100), a = farmStrayVehicle(), p = at('A pickup truck', 400, -60), b = farmStrayVehicle(); p.x = 40; const c = farmStrayVehicle();
    return { a: a && a.name, b: b && b.name, c: c && c.name, dozer: rwGearOwned('dozer') === dozer };`);
  assert.deepEqual(r, { a: null, b: 'A pickup truck', c: null, dozer: true });
});

it('a spot of the west farm turned into the same place of the east one: same metres in the farm, headings mirrored', () => {
  const r = J(`state.farm = farmDefaultState(); const W = FARM_SITE_CANDIDATES.find(s => s.id === 'west'), E = FARM_SITE_CANDIDATES.find(s => s.id === 'east'), out = [];
    const on = (S, f) => { state.farm.site = { ...S, y: 1 }; return f(); }, L = [[0, 0], [30, 14], [74, 100], [196, 212], [12.5, 170]];
    for (const [xm, dm] of L) { const p = on(W, () => farmWorld(xm, dm)), q = farmWestToEast(p), l = on(E, () => farmLocalOf(q.x, q.z)); out.push(Math.hypot(l.xm - xm, l.dm - dm)); }
    // (a nose pointing from one place to another still points from the one to the other)
    let turn = 0; for (const a of [0, 0.7, 2, -2.5, 3.1]) { const p = on(W, () => farmWorld(50, 50)), n = { x: p.x + Math.cos(a) * 5, z: p.z - Math.sin(a) * 5 }, q = farmWestToEast({ ...p, rotY: a, face: a + Math.PI / 2 }), m = farmWestToEast(n);
      turn = Math.max(turn, Math.hypot(q.x + Math.cos(q.rotY) * 5 - m.x, q.z - Math.sin(q.rotY) * 5 - m.z), Math.hypot(q.x + Math.sin(q.face) * 5 - m.x, q.z + Math.cos(q.face) * 5 - m.z)); }
    const rect = FARM_FIELDS_LAYOUT.map(F => { const w = on(W, () => farmFieldRect(F)), e = on(E, () => farmFieldRect(F)), a = farmWestToEast({ x: w.x0, z: w.z0 }), b = farmWestToEast({ x: w.x1, z: w.z1 }); return Math.abs(Math.min(a.x, b.x) - e.x0) + Math.abs(Math.max(a.x, b.x) - e.x1) + Math.abs(a.z - e.z0) + Math.abs(b.z - e.z1); });
    return { off: Math.max(...out), turn, rect: Math.max(...rect) };`);
  assert.ok(r.off < 1e-6 && r.turn < 1e-6 && r.rect < 1e-6, JSON.stringify(r));
});
it('the dozer that clears the land pushes the trees over and is not held by them, and after it they are solid again; a machine from the town comes out by Farm Road', () => {
  const r = J(`state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES.find(s => s.id === 'east'), y: 1.3 };
    const mesh = { name: 'farmTrunks', userData: { spots: [] } }; farmWildMeshes = [mesh]; farmFellStart({ id: 'd' }); const during = Boolean(mesh.userData.solidPass); farmFellStop(); const after = Boolean(mesh.userData.solidPass);
    const down = farmWildPose({ key: 't0', strip: 0, slot: 0, t: { x: 400, z: -20, s: 1, fell: { ran: () => 5000, ox: 3, oz: 0, dx: 1, dz: 0 } } }); farmWildMeshes = null;
    const L = farmLanePoints()[0], way = typeof farmRoadWay === 'function' ? farmRoadWay({ x: 60, z: -161 }, { x: 324, z: -28 }) : null, inside = typeof farmRoadWay === 'function' ? farmRoadWay({ x: 400, z: -100 }, { x: 500, z: -28 }) : null;
    return { during, after, down: down.tilt === 1, aside: down.x - 400, L, way, inside, stop: farmGateStop('out', true, false), beside: farmRoadWay({ x: 316, z: -36 }, { x: 324, z: -28 }) };`);
  assert.equal(r.during, true); assert.equal(r.after, false); assert.equal(r.down, true); assert.equal(r.aside, 3);
  if (r.way) { assert.equal(r.way.length, 2); assert.ok(Math.abs(r.way[1].x - r.stop.x) < 1e-6 && Math.abs(r.way[1].z - r.stop.z) < 1e-6, 'he stops where he opens the gate'); assert.deepEqual(r.beside, [r.stop]); assert.equal(r.inside.length, 0); }
});
it('the farm on the east meadow is no hillside: little earth to move, as much to fill as to cut (BUG-286), and the hills as they were 300 units in', () => {
  const r = J(`state.farm = farmDefaultState(); const q = farmSurveySite(FARM_SITE_CANDIDATES.find(s => s.id === 'east')); return { cut: q.cutM3, fill: q.fillM3, relief: q.reliefM, in300: siteMeadowFoot(480, 300), west: siteMeadowFoot(100, 90), foot: siteMeadowFoot(480, 90) };`);
  assert.ok(r.cut < 10000 && r.fill < 10000 && Math.abs(r.cut - r.fill) < 2500, JSON.stringify(r)); assert.ok(r.relief <= 3);
  assert.equal(r.in300, 300); assert.equal(r.west, 90); assert.equal(r.foot, 0);
});
it('the header of the combine is no vehicle, and a save that made it one has it back as an implement; the combine stays', () => {
  const r = J(`const kind = n => (vehicleTypeFor(n) || {}).kind || null; state.farm = farmDefaultState(); state.vehicles = [{ id: 'h', name: FARM_IMPLEMENTS.header.ask, kind: 'combine' }, { id: 'c', name: FARM_MACHINES.combine.ask, kind: 'combine' }];
    const first = farmMachineOf('combine').id; farmHeaderNoVehicle(); return { header: kind(FARM_IMPLEMENTS.header.ask), combine: kind(FARM_MACHINES.combine.ask), first, left: state.vehicles.map(v => v.id), others: Object.values(FARM_IMPLEMENTS).filter(i => i.ask && vehicleTypeFor(i.ask)).length };`);
  assert.deepEqual(r, { header: null, combine: 'combine', first: 'c', left: ['c'], others: 0 });
});
it('nothing he clears off the land goes by itself: every tree and stone of a strip ends in its deck outside the east fence, none in another, none twice; a farm cleared before keeps its piles', () => {
  const r = J(`state.farm = farmDefaultState(); const S = state.farm.site = { ...FARM_SITE_CANDIDATES.find(s => s.id === 'east'), y: 1.3 }, L = state.farm.land; farmWildLayout();
    const all = farmWildList(), before = all.every(q => { const p = farmWildPose(q); return p.x === q.t.x && p.tilt === 0; });
    L.cleared = 1; const old = all.every(q => farmWildPose(q) === null); L.deckFrom = 0; const P = all.map(q => ({ q, ...farmWildPose(q) }));
    const mid = p => p.q.stone ? p : { x: p.x + Math.sin(p.a) * 1.1 * p.q.t.s, z: p.z + Math.cos(p.a) * 1.1 * p.q.t.s, h: p.h }; let near = 9; const M = P.map(mid);
    for (let i = 0; i < M.length; i++) for (let j = 0; j < i; j++) near = Math.min(near, Math.hypot(M[i].x - M[j].x, M[i].z - M[j].z, M[i].h - M[j].h));
    L.lie = { t3: [500, -40, 1, 1] }; const lying = farmWildPose(all[3]);
    return { n: all.length, before, old, out: Math.min(...M.map(m => m.x)) - S.maxX, far: Math.max(...M.map(m => m.x)) - S.maxX, side: Math.max(...M.map((m, i) => Math.abs(m.z - farmDeckAt(P[i].q.strip).z))), near, lying, most: Math.max(...all.filter(q => !q.stone).map(q => q.slot)) + 1 };`);
  assert.ok(r.n > 200 && r.before && r.old, JSON.stringify(r)); assert.ok(r.out > 3 && r.far < 25 && r.side < 3.2 && r.near > 0.45, JSON.stringify(r)); assert.equal(r.lying.x, 500); assert.equal(r.lying.limbs, 0);
});
it('the blade: a standing tree goes over and then lies there, saved; a limbed log rides along in the heap; one already on the deck does not fall again where its tree stood', () => {
  const r = J(`state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES.find(s => s.id === 'east'), y: 1.3 }; const L = state.farm.land; farmWildLayout(); farmWildMeshes = [];
    const strip = farmWildOf(0).filter(q => !q.stone), [a, b] = strip, ride0 = drvRiding, clock0 = keloClock; let ms = 0; keloClock = () => { const t = ms; return () => ms - t; }; drvRiding = () => ({ len: 8.7, half: 2.65 });
    state.riding = 'd'; farmFellStart({ id: 'd' }); L.deckFrom = 0; b.t.decked = true; state.botRotY = Math.PI / 2; const over = q => { state.botPos = { x: q.t.x - 3, z: q.t.z }; farmFellFrame(); };
    over(b); const again = Boolean(b.t.fell); over(a); const fell = Boolean(a.t.fell); ms = 2000; farmFellFrame(); const lie = L.lie[a.key].slice(); lie[3] = L.lie[a.key][3] = 1;
    farmFelling.strip = 0; farmFelling.blade = []; state.botPos = { x: lie[0] - 3, z: lie[1] }; farmFellFrame(); ms = 4000; const one = farmWildPose(a); state.botPos.x += 50; const two = farmWildPose(a), on = farmFelling.blade.map(q => q.key), gone = !L.lie[a.key];
    farmFellStop(); const down = L.lie[a.key]; drvRiding = ride0; keloClock = clock0; farmWildMeshes = null; state.riding = null; delete b.t.decked;
    return { again, fell, lie, on: on.includes(a.key), gone, moved: two.x - one.x, down, limbs: farmWildPose(a).limbs };`);
  assert.equal(r.again, false); assert.equal(r.fell, true); assert.equal(r.lie.length, 4); assert.ok(r.on && r.gone && Math.abs(r.moved - 50) < 1e-6, JSON.stringify(r)); assert.equal(r.down[3], 1); assert.equal(r.limbs, 0);
});
it('short of a strip he only goes to a spot with room to turn: not 2.6 u beside the dryer\'s propane tank, where the tractor with the plough stood for good', async () => {
  const r = JSON.parse(await run(`(async () => { const kept = [farmDrive, farmLineUpPath, farmTurnPath, farmRoundPath, farmFollow, segmentClear, drvRiding, worldObstacles], to = [];
    try { state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES.find(s => s.id === 'east'), y: 1.3 }; state.riding = 't'; state.botPos = { x: 346, z: -75 };
      drvRiding = () => ({ len: 7.87, half: 2.04, turnR: 4.88 }); farmTurnPath = () => null; farmRoundPath = () => false; farmLineUpPath = () => null; farmFollow = async () => true; segmentClear = () => true; farmDrive = async (v, q) => { to.push([q.x, q.z]); return true; };
      const go = async obs => { worldObstacles = obs; to.length = 0; await farmApproachStrip({ id: 't' }, { x: 444.8, z: -129.71 }, 1); return to[0]; };
      return JSON.stringify({ tank: await go([{ x: 430.24, z: -129.36, hw: 0.96, hd: 2.4 }]), open: await go([]) }); }
    finally { [farmDrive, farmLineUpPath, farmTurnPath, farmRoundPath, farmFollow, segmentClear, drvRiding, worldObstacles] = kept; state.riding = null; } })()`));
  assert.ok(r.open[0] < 444.8, 'in the open: short of it ' + r.open); assert.ok(r.tank[0] > 444.8, 'beside the tank: into the field first ' + r.tank);
});
it('clearing (BUG-560): what stands before the blade goes along with it, the crowns take trees at its sides too, the heap keeps its trees whole till they are sawn, and a reload in between loses nothing', () => {
  const r = J(`state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES.find(s => s.id === 'east'), y: 1.3 }; const L = state.farm.land; farmWildLayout(); farmWildMeshes = []; L.deckFrom = 0;
    const T = farmWildOf(0).filter(q => !q.stone), ride0 = drvRiding, clock0 = keloClock; let ms = 0; keloClock = () => { const t = ms; return () => ms - t; }; drvRiding = () => ({ len: 8.7, half: 2.65 });
    state.riding = 'd'; farmFellStart({ id: 'd' }); state.botRotY = Math.PI / 2; farmFelling.strip = 0; farmFelling.blade = []; const [a, b] = T; state.botPos = { x: a.t.x - 4, z: a.t.z }; farmFellFrame();
    const on = farmFelling.blade.includes(a), p0 = farmWildPose(a); ms = 600; const p1 = farmWildPose(a); ms = 60000; const p2 = farmWildPose(a), feet = Math.abs(p2.z - state.botPos.z), tip = Math.abs(p2.z + Math.cos(p2.a) * 5 - state.botPos.z);
    farmFellStop(); L.lie = {}; L.deck = {}; L.leafy = {}; for (const q of farmWildOf(0)) { q.t.ride = null; L.deck[q.key] = 1; if (!q.stone) L.leafy[q.key] = 1; }
    const kept = JSON.parse(JSON.stringify(L)); farmWildSpots.all = null; farmWildLayout(); state.farm.land = kept; const D = farmWildOf(0).map(q => ({ stone: q.stone, x: farmWildPose(q).x, limbs: farmWildPose(q).limbs })); const other = farmWildPose(farmWildOf(3)[0]).tilt;
    drvRiding = ride0; keloClock = clock0; farmWildMeshes = null; state.riding = null;
    return { on, t0: p0.tilt, t1: p1.tilt, t2: p2.tilt, limbs: p2.limbs, feet, tip, out: Math.min(...D.map(d => d.x)) - farmSite().maxX, whole: D.every(d => d.stone ? !d.limbs : d.limbs === 1), other,
      near: [farmByHeaps({ x: farmSite().maxX + 6, z: -30 }), farmByHeaps({ x: farmSite().maxX + 40, z: -30 })], fenced: (state.farm.land.fenced = 1, farmByHeaps({ x: farmSite().maxX + 6, z: -30 })) };`);
  assert.ok(r.on && r.t0 === 0 && r.t1 > 0.05 && r.t1 < 0.95 && r.t2 === 1 && r.limbs === 1, JSON.stringify(r)); assert.ok(r.tip > r.feet + 3, 'the crown points out to the side');
  assert.ok(r.out > 3 && r.whole && r.other === 0, JSON.stringify(r)); assert.deepEqual(r.near, [true, false]); assert.equal(r.fenced, false);
});
it('saved in the middle of a push, the trees before the blade lie where they were when it is loaded again, and are not in the save once they are in the heap', () => {
  const r = J(`state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES.find(s => s.id === 'east'), y: 1.3 }; const L = state.farm.land; farmWildLayout(); farmWildMeshes = []; L.deckFrom = 0;
    const ride0 = drvRiding, clock0 = keloClock; let ms = 0; keloClock = () => { const t = ms; return () => ms - t; }; drvRiding = () => ({ len: 8.7, half: 2.65 });
    const a = farmWildOf(0).find(q => !q.stone); state.riding = 'd'; farmFellStart({ id: 'd' }); state.botRotY = Math.PI / 2; farmFelling.strip = 0; farmFelling.blade = []; state.botPos = { x: a.t.x - 4, z: a.t.z }; farmFellFrame(); ms = 60000; farmBladeKept = 0; farmFellFrame();
    const p = farmWildPose(a), kept = JSON.parse(JSON.stringify(L)), n = farmFelling.blade.length; farmFellStop(); const down = 'push' in L; for (const q of farmWildList()) { q.t.ride = null; q.t.decked = false; }
    state.farm.land = kept; const had = Object.keys(kept.push || {}).length; farmPushLoaded(); const q = farmWildPose(a); drvRiding = ride0; keloClock = clock0; farmWildMeshes = null; state.riding = null;
    return { n, had, down, left: 'push' in kept, off: Math.hypot(p.x - q.x, p.z - q.z), tilt: q.tilt, limbs: q.limbs };`);
  assert.ok(r.n > 0 && r.had === r.n && !r.down && !r.left, JSON.stringify(r)); assert.ok(r.off < 0.02 && r.tilt === 1 && r.limbs === 1, JSON.stringify(r));
});
it('behind the dozer the wild land is bare earth, only where it went, till the ground is graded; a farm with nothing cleared has none', () => {
  const r = J(`state.farm = farmDefaultState(); const S = state.farm.site = { ...FARM_SITE_CANDIDATES.find(s => s.id === 'east'), y: 1.3 }, L = state.farm.land, ride0 = drvRiding, mesh0 = farmGroundMesh; farmTorn.set.clear(); farmTorn.from = -1; farmTorn.x = 1e9;
    const p = { x: S.minX + 60, z: S.maxZ - 120 }, none = farmTornAt(p.x, p.z), at = new Float32Array([p.x, 0, p.z, p.x, 0, p.z + 7.5]), col = new Float32Array(6);
    const A = (arr) => ({ count: 2, getX: i => arr[i * 3], getY: i => arr[i * 3 + 1], getZ: i => arr[i * 3 + 2], setXYZ: (i, a, b, c) => { arr[i * 3] = a; arr[i * 3 + 1] = b; arr[i * 3 + 2] = c; } });
    farmGroundMesh = { geometry: { attributes: { position: A(at), color: A(col) } } }; drvRiding = () => ({ len: 8.7, half: 2.65 }); state.riding = 'd'; state.botPos = { ...p }; state.botRotY = Math.PI / 2; farmFelling.on = true; farmFelling.v = { id: 'd' }; farmTearFrame();
    const under = farmTornAt(p.x, p.z), beside = farmTornAt(p.x, p.z + 7.5); L.graded = 1; const graded = farmTornAt(p.x, p.z); L.graded = 0;
    farmTorn.set.clear(); farmTorn.from = 0.5; L.cleared = 0.5; let n = 0, m = 0; for (let x = S.minX + 5; x < S.maxX; x += 5) for (let z = S.maxZ - 1; z > S.minZ; z -= 3) { if (!farmTornAt(x, z)) continue; if (z > S.maxZ - (S.maxZ - S.minZ) / 2) n++; else m++; }
    farmFelling.on = false; farmFelling.v = null; state.riding = null; drvRiding = ride0; farmGroundMesh = mesh0; farmTorn.set.clear(); farmTorn.from = -1; return { none, under, beside, graded, n, m };`);
  assert.deepEqual([r.none, r.under, r.beside, r.graded, r.m], [false, true, false, false, 0]); assert.ok(r.n > 500, 'after a reload ' + r.n);
});
