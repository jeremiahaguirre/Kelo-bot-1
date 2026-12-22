'use strict';
// BUG-169: the forks went no lower than 33 cm and through the goods. BUG-170: moving a pallet added one while the racking's
// stayed, always on one spot. BUG-171: a stall was caught up in one frame. Measured on the drawn truck and the real loads.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');

const SETUP = `setTimeout = (f, ms) => { if (!ms) Promise.resolve().then(f); return 0; }; renderAllUI = () => {}; savePersistentBrainState = () => {}; keloNextFrame = async () => {};
  forkliftAnim = async (ms, fn) => { for (let i = 1; i <= 25; i++) { fn(i / 25); if (globalThis.__see) __see(); } };
  state.workshop = state.workshop || {};
  var U = 1.6, FM = forkliftModel(), FV = { id: 'fl', name: 'An electric forklift' }; FM.userData.mini.scale.setScalar(1); scene.add(FM);
  vehicleMeshes.fl = FM; state.vehicles = [FV];
  // every solid box of an object, those joined into one mesh each by itself (a box is 36 corners of triangles)
  var boxesOf = (o, inv = null) => { const out = []; o.updateWorldMatrix(true, true); o.traverse(m => { if (!m.isMesh) return; const g = m.geometry, p = g.attributes.position, N = g.index ? g.index.count : p.count, n = N % 36 ? N : 36;
    for (let i = 0; i < N; i += n) { const b = new THREE.Box3(), q = new THREE.Vector3(); for (let k = i; k < i + n; k++) b.expandByPoint(q.fromBufferAttribute(p, g.index ? g.index.getX(k) : k).applyMatrix4(m.matrixWorld).applyMatrix4(inv || ONE)); out.push(b); } }); return out; };
  var ONE = new THREE.Matrix4(), tineBoxes = inv => FM.userData.carriage.userData.tines.flatMap(t => boxesOf(t, inv));
  // how deep the forks are in it (cm), measured along the forks as they tilt: the least overlap of the deepest pair
  var into = o => { let d = 0; FM.updateMatrixWorld(true); const inv = FM.userData.carriage.matrixWorld.clone().invert(), T = tineBoxes(inv); for (const b of boxesOf(o, inv)) for (const t of T) d = Math.max(d, Math.min(...['x', 'y', 'z'].map(a => Math.min(b.max[a], t.max[a]) - Math.max(b.min[a], t.min[a])))); return d / U * 100; };`;

const FL_UNDER = 0.1055 * 1.5;   // (FL_PALLET.under: the pallet's lifting face over its foot)
describe('The forklift, its forks and its loads (BUG-169 to 171)', () => {
  const { run } = loadReal();
  run(SETUP);
  const J = c => JSON.parse(run(`JSON.stringify(${c})`));

  it('the forks go down to 5 cm, are 4 cm thick and about 1.05 m long; the pallet is 1200 x 1000 x 143 mm', () => {
    const r = J(`(() => { FM.position.set(0, 0, 0); FM.rotation.y = 0; forkliftMast(FV, 0, 0); FM.updateMatrixWorld(true); const b = new THREE.Box3(); FM.userData.carriage.userData.tines.forEach(t => b.union(boxesOf(t).sort((p, q) => p.min.y - q.min.y)[0]));
      const p = palletModel('an empty pallet'); p.scale.setScalar(FORKLIFT_SCALE); const q = new THREE.Box3().setFromObject(p).getSize(new THREE.Vector3());
      return { under: b.min.y / U, thick: (b.max.y - b.min.y) / U, len: (FL_SIZE.forkTip - FL_SIZE.bodyFront) / U, p: [q.x / U, q.z / U, q.y / U], kids: p.children.length }; })()`);
    assert.ok(r.under > 0.03 && r.under < 0.06, `underside ${r.under} m`);
    assert.ok(Math.abs(r.thick - 0.04) < 0.002, `thick ${r.thick}`);
    assert.ok(Math.abs(r.len / 1.07 - 1) < 0.05, `long ${r.len}`);
    [1.2, 1.0, 0.143].forEach((v, i) => assert.ok(Math.abs(r.p[i] / v - 1) < 0.01, `pallet ${r.p}`));
    assert.equal(r.kids, 8, 'nothing on an empty one');
  });

  const loads = { 'glass batch': `palletModel('glass batch')`, lumber: `palletModel('maple lumber')`, engine: `palletModel('a truck engine')`, parts: `palletModel('machine parts')`,
    'plywood sheet': `palletModel('plywood sheet stock', { sheet: {} })`, casting: `palletModel('big casting for the gantry mill')`, 'welding pallet': `weldPalletModel()`, crate: `poCrateModel()` };
  for (const [name, make] of Object.entries(loads)) for (const [where, y] of [['the floor', 0], ['the racking', 2.52]]) {
    if (where === 'the racking' && !/glass|lumber|parts|crate/.test(name)) continue;
    it(`${name} off ${where}: in under it, lifted, carried and set down without a jump or a fork in it`, async () => {
      const r = JSON.parse(await run(`(async () => { __see = null;
        const o = ${make}; if (!o.userData.poCrate && !o.userData.forkUnder) o.scale.setScalar(FORKLIFT_SCALE);
        const back = flUseLoad(${JSON.stringify(name)}), load = FL_SIZE.load; back();
        FM.position.set(3, 0.17, 5); FM.rotation.order = 'YXZ'; FM.rotation.y = Math.PI / 2; FM.rotation.z = 0.01; forkliftMast(FV, 0, 0);
        o.rotation.y = Math.PI / 2; o.position.set(3, 0.17 + ${y}, 5 - load); scene.add(o);
        const h = flEntryH(FV, o); forkliftMast(FV, h, flLevelTilt(FV));
        // (in from 2 units back at that height)
        let entry = 0; for (let i = 0; i <= 20; i++) { FM.position.z = 5 + 2 * (1 - i / 20); FM.updateMatrixWorld(true); entry = Math.max(entry, into(o)); }
        let step = 0, dig = 0, low = 9, last = null, was = o.parent;
        __see = () => { FM.rotation.z *= 0.95; o.updateWorldMatrix(true, true); const p = o.getWorldPosition(new THREE.Vector3()); if (last) step = Math.max(step, p.distanceTo(last)); last = p; dig = Math.max(dig, into(o));
          low = Math.min(low, new THREE.Box3().setFromObject(o).min.y - 0.17); };
        await flTake(FV, o); const on = o.parent === FM.userData.load; FM.updateMatrixWorld(true);
        const under = new THREE.Box3().setFromObject(o).min.y - 0.17, b = boxesOf(o), t = tineBoxes();
        const at = await flSetDown(FV, o, 0.17 + ${y}); __see(); const foot = new THREE.Box3().setFromObject(o).min.y - 0.17 - ${y};
        let out = 0; for (let i = 0; i <= 20; i++) { FM.position.z = 5 + 2 * i / 20; FM.updateMatrixWorld(true); out = Math.max(out, into(o)); }
        __see = null; scene.remove(o);
        return JSON.stringify({ h, entry, on, under: under / U * 100, dig, step: step / U * 100, low: low / U * 100, foot: foot / U * 100, out, moved: Math.hypot(at.x - 3, at.z - (5 - load)) / U * 100, tilt: Math.abs(o.rotation.x) + Math.abs(o.rotation.z) }); })()`));
      assert.ok(r.on, 'on the forks');
      assert.ok(r.entry < 0.15 && r.out < 0.15, `forks into it going in ${r.entry} cm, coming out ${r.out} cm`);
      assert.ok(r.dig < 0.3, `forks ${r.dig} cm into it as they bear it`);
      assert.ok(r.under > 5, `carried ${r.under} cm up`);
      assert.ok(r.step < 8, `moved ${r.step} cm in one step`);
      assert.ok(r.low > -0.2 && Math.abs(r.foot) < 0.1 && r.tilt < 1e-9, `stands on it, level: ${JSON.stringify(r)}`);
      assert.ok(r.moved < 4, `set down ${r.moved} cm from where it was`);
    });
  }

  it('on the yard\'s slope the forks stay level and in the openings all the way in and out', () => {
    const r = J(`(() => { __see = null; const out = []; for (const make of [() => palletModel('machine parts'), () => palletModel('big casting for the gantry mill'), poCrateModel]) {
        const o = make(); if (!o.userData.poCrate) o.scale.setScalar(FORKLIFT_SCALE); const back = flUseLoad(o.userData.skid ? 'casting' : 'parts'), load = FL_SIZE.load; back();
        o.position.set(3 + load, 0.3, 5); scene.add(o); FM.rotation.order = 'YXZ'; let worst = 0;
        // (the ground falls away from the load at up to 4 degrees as it rolls in: the yard at the crate pad)
        for (let i = 0; i <= 20; i++) { const back = 2 * (1 - i / 20), pitch = 0.07 * (0.4 + 0.6 * i / 20); FM.position.set(3 - back, 0.3 - 0.07 * (1.3 + back * 0.5), 5); FM.rotation.set(0, 0, pitch); FM.updateMatrixWorld(true);
          forkliftMast(FV, flEntryH(FV, o), flLevelTilt(FV)); worst = Math.max(worst, into(o)); }
        scene.remove(o); out.push(worst); } FM.rotation.set(0, 0, 0); return out; })()`);
    r.forEach(w => assert.ok(w < 0.2, `forks ${w} cm into it`));
  });

  it('a casting on its skid can be fetched off the Post Office\'s pad and out of the bay to the gantry mill, every pose clear', async () => {
    const r = JSON.parse(await run(`(async () => { const C = FORKLIFT_CHARGER.park, S = WORKSHOP_SITE, what = 'big casting for the gantry mill', site = workshopSite(), out = {}; FM.position.set(C.x, 0.17, C.z); FM.rotation.set(0, C.rotY, 0); workshopTrip.vehicle = FV;
      const back = flUseLoad(what), pd = northBuildingPD().find(q => q.key === 'A1'), a = flPDSpot(pd);
      for (const [w, to, dest] of [['pad', 'bay', wsSkidSpot('bay')], ['bay', 'A1', { x: S.x + a.x, z: S.z + a.z, ry: pd.ry, y: 0 }]]) { const p = await wsSkidPlan(site, FV, { where: w, key: 'bigCasting', name: 'x' }, wsSkidSpot(w), dest, what, w, to, to); out[w] = p.fail || p.legs.map(l => l.kind).join(' '); }
      back(); workshopTrip.vehicle = null; return JSON.stringify(out); })()`));
    assert.deepEqual(r, { pad: 'drive lift back drive lower back drive', bay: 'drive lift back drive lower back drive' });
  });

  it('one pallet is one thing: off the racking, into the free place in the hangar, back, and never two on one spot', async () => {
    const r = JSON.parse(await run(`(async () => {
      state.workshop.pallets = []; delete state.workshop.rack; flRackPallets.fill(null); forkliftPlacedPallets.length = 0; flRackDraw(); flRackDraw();
      const all = () => scene.children.filter(o => o.userData && o.userData.isPallet && o.name !== 'weldPallet' && !o.userData.skid).length, out = { n0: all(), rack0: state.workshop.rack.map(q => q && q.what), log: [] };
      const site = workshopSite(), C = FORKLIFT_CHARGER.park, S = WORKSHOP_SITE;
      readyToOperate = () => true; FV.charge = 90; state.isBusy = state.isBuilding = state.isPracticing = state.isSleeping = false;
      goIntoWorkshop = async o => { for (const s of o.stops) await s.act({ site, say: () => {} }); return [true]; };
      forkliftDrivePoses = async (v, poses) => { const e = poses[poses.length - 1]; FM.position.x = S.x + e.x; FM.position.z = S.z + e.z; FM.rotation.y = e.ry; FM.rotation.z = 0; FM.updateMatrixWorld(true); };
      const fails = []; const plan0 = flStorePlan; flStorePlan = async (...a) => { const p = await plan0(...a); if (p.fail) fails.push(p.fail); return p; };
      for (let i = 0; i < 4; i++) {
        FM.position.set(C.x, wsGroup.position.y + WS_F1, C.z); FM.rotation.set(0, C.rotY, 0); forkliftMast(FV, 0, 0);
        const ok = await forkliftMovePallet(), h = forkliftPlacedPallets[0];
        out.log.push({ ok, n: all(), rack: state.workshop.rack.map(q => q && q.what), floor: state.workshop.pallets.map(q => q.what), forks: FM.userData.load.children.length, y: h ? h.position.y - wsGroup.position.y - WS_F1 : null, ry: h ? h.rotation.y : null });
      }
      out.fails = fails; return JSON.stringify(out); })()`));
    assert.deepEqual(r.fails, []);
    assert.deepEqual(r.rack0, ['glass batch', 'maple lumber']);
    assert.equal(r.n0, 2, 'drawn once');
    r.log.forEach((l, i) => {
      assert.equal(l.ok, true, JSON.stringify(l)); assert.equal(l.n, 2, 'never a third'); assert.equal(l.forks, 0);
      assert.equal(l.rack.filter(Boolean).length + l.floor.length, 2, JSON.stringify(l));
      assert.equal(l.floor.length, i % 2 ? 0 : 1); assert.ok([...l.rack, ...l.floor].every(w => !w || r.rack0.includes(w)), 'by its own name');
      if (l.floor.length) assert.ok(Math.abs(l.y) < 1e-6, `on the floor: ${l.y}`);
    });
  });

  it('an old save: pallets piled on one spot each get a place of their own, none lost, once', () => {
    const r = J(`(() => { const P = workshopHangarBays('parking')[0]; forkliftPlacedPallets.length = 0;
      state.workshop.pallets = ['glass batch', 'machine parts', 'maple lumber', 'a truck engine', 'glass batch', 'machine parts'].map((what, i) => ({ what, x: P.x + i * 0.02, z: P.z, at: 100 - i }));
      const n = liftPalletsRestore(), again = liftPalletsRestore(), at = state.workshop.pallets.map(q => [q.x, q.z]);
      let near = 9; at.forEach((a, i) => at.forEach((b, j) => { if (i < j) near = Math.min(near, Math.hypot(a[0] - b[0], a[1] - b[1])); }));
      return { n, again, len: state.workshop.pallets.length, near, park: Math.min(...at.map(a => Math.hypot(a[0] - P.x, a[1] - P.z))), first: Math.hypot(at[0][0] - WORKSHOP_SITE.x - flHangarPlace().x, at[0][1] - WORKSHOP_SITE.z - flHangarPlace().z), drawn: forkliftPlacedPallets.length,
        north: at.slice(1).every(a => Math.abs(a[0] - NORTH_HANGAR.x) < NORTH_HANGAR.w / 2 - 1 && Math.abs(a[1] - NORTH_HANGAR.z) < NORTH_HANGAR.d / 2 - 1) }; })()`);
    assert.deepEqual([r.n, r.again, r.len, r.drawn], [6, 0, 6, 6]);
    assert.ok(r.near > 1.9, `apart ${r.near}`); assert.ok(r.park > 2.5, 'off the parts\' place'); assert.ok(r.first < 1e-6, 'the newest in the hangar'); assert.ok(r.north);
  });

  it('a crate waits for a free place: the hangar\'s pallet goes up on the racking first, else the oldest whose goods are used up goes, never one in view', async () => {
    const r = JSON.parse(await run(`(async () => { const S = WORKSHOP_SITE, P = flHangarPlace(), out = [], move = forkliftMovePallet; let moved = 0; forkliftMovePallet = async () => { moved++; return true; };
      const set = (rack, at) => { forkliftPlacedPallets.splice(0).forEach(o => o.parent && o.parent.remove(o)); state.workshop.pallets = [{ what: 'machine parts', x: S.x + P.x, z: S.z + P.z, ry: P.ry, at, store: true }]; state.workshop.rack = rack; liftPalletsRestore(); flRackDraw(); };
      const FVv = state.vehicles[0]; FVv.charge = 90; state.isBusy = state.isBuilding = state.isPracticing = state.isSleeping = forkliftBusy = false; driveVehicle = async () => false; forkliftGetOff = async () => {};
      const go = async () => { state.poCrate = { what: 'PA12 powder', at: 1 }; const r = await forkliftFetchPoCrate(); return [r, moved, state.workshop.rack.map(q => q && q.what), state.workshop.pallets.length]; };
      const now = Date.now(), old = now - 5 * WORLD_DAY_MS;
      set([null, { what: 'maple lumber', at: now }], now); out.push(await go());
      set([{ what: 'glass batch', at: now }, { what: 'maple lumber', at: now }], now); out.push(await go());
      set([{ what: 'glass batch', at: old }, { what: 'maple lumber', at: now }], now); out.push(await go());
      const seen = flSeen; flSeen = () => true; set([{ what: 'glass batch', at: old }, { what: 'maple lumber', at: now }], now); out.push(await go()); flSeen = seen;
      forkliftMovePallet = move; return JSON.stringify(out); })()`));
    assert.equal(r[0][1], 1, 'moved onto the racking'); assert.deepEqual(r[1], [false, 1, ['glass batch', 'maple lumber'], 1], 'all full and new: it waits on the pad');
    assert.deepEqual(r[2], [false, 2, [null, 'maple lumber'], 1], 'the old one used up, the other moved up'); assert.deepEqual(r[3], [false, 2, ['glass batch', 'maple lumber'], 1], 'not one that is in view');
  });

  it('making room never costs him anything: a crate whose goods are still in his books stays, whatever its age, and the delivery waits', async () => {
    const r = JSON.parse(await run(`(async () => { const S = WORKSHOP_SITE, P = flHangarPlace(), out = [], move = forkliftMovePallet, old = Date.now() - 9 * WORLD_DAY_MS, was = { s: flSeen, b: state.belongings, w: state.workshop.kept, d: driveVehicle, g: forkliftGetOff };
      forkliftMovePallet = async () => false; flSeen = () => false; driveVehicle = async () => false; forkliftGetOff = async () => {}; readyToOperate = () => true;
      const T = 'A 10 kg flask of Ti-6Al-4V titanium powder', N = 'A 10 kg bag of PA12 nylon powder', G = 'A 10 kg flask of 316L stainless steel powder', L = n => poCrateLabel(n);
      const go = async (owned, named) => {
        forkliftPlacedPallets.splice(0).forEach(o => o.parent && o.parent.remove(o)); flRackPallets.forEach(o => o && o.parent && o.parent.remove(o)); flRackPallets.fill(null);
        const c = (n, i) => ({ what: L(n), at: old + i, crate: true, ...(named ? { name: n } : {}) });
        state.workshop.rack = [c(T, 0), c(N, 1)]; state.workshop.pallets = [{ ...c(G, 2), x: S.x + P.x, z: S.z + P.z, ry: P.ry, store: true }];
        state.belongings = owned.map(name => ({ name, category: 'material' })); state.workshop.kept = {}; owned.forEach(n => { const k = n.toLowerCase(); state.workshop.kept[k] = (state.workshop.kept[k] || 0) + 1; });
        liftPalletsRestore(); flRackDraw(); state.isBusy = state.isBuilding = state.isPracticing = state.isSleeping = forkliftBusy = false; state.vehicles[0].charge = 90; delete state.vehicles[0].flCrate;
        const before = JSON.stringify([state.belongings, state.workshop.kept, state.wallet]);
        state.poCrate = { what: 'nylon PA12 powder', at: 1 }; const say = await forkliftFetchPoCrate();
        return [state.workshop.rack.map(q => (q ? q.what : null)), state.workshop.pallets.map(q => q.what), JSON.stringify([state.belongings, state.workshop.kept, state.wallet]) === before, scene.children.filter(o => o.userData && o.userData.poCrate).length, Boolean(state.poCrate)]; };
      for (const named of [true, false]) { out.push(await go([T, N, G], named)); out.push(await go([T, G], named)); out.push(await go([N, G], named)); }
      forkliftMovePallet = move; flSeen = was.s; state.belongings = was.b; state.workshop.kept = was.w; driveVehicle = was.d; forkliftGetOff = was.g; state.poCrate = null;
      return JSON.stringify({ out, L: [T, N, G].map(L) }); })()`));
    const [T, N, G] = r.L;
    for (const k of [0, 3]) {
      assert.deepEqual(r.out[k], [[T, N], [G], true, 3, true], 'all three still his: nothing goes');
      assert.deepEqual(r.out[k + 1], [[T, null], [G], true, 2, true], 'the nylon is used up: only its empty crate goes');
      assert.deepEqual(r.out[k + 2], [[null, N], [G], true, 2, true], 'the titanium is used up');
    }
  });

  it('the two-stage mast: as tall as before until the carriage is at its top, then to a shelf 2.14 m up, clear of floor 2\'s ceiling and everything hung there', () => {
    const r = J(`(() => { const m = FM.userData, S = WORKSHOP_SITE, box = o => boxesOf(o).reduce((a, b) => a.union(b), new THREE.Box3()), out = {}, L = WS_LIFT, x = S.x + L.x, z = S.z + L.z, y0 = wsGroup.position.y + WS_F2;
      const hid = FM.parent; FM.position.set(x, y0, z); FM.rotation.set(0, Math.PI / 2, 0); const rows = [];
      for (const h of [0, 1, FL_STAGE, 2.1, FL_MAST_MAX]) { forkliftMast(FV, h, 0); FM.updateMatrixWorld(true); FM.updateMatrixWorld(true); const i = box(m.mastInner), b = new THREE.Box3().setFromObject(m.mast), t = m.carriage.localToWorld(new THREE.Vector3(0.6, FL_TINE.top, 0)).y - y0;
        const rails = m.mast.children.filter(o => o.isMesh).map(o => new THREE.Box3().setFromObject(o)).reduce((a, q) => a.union(q), new THREE.Box3()); rows.push({ h, inner: i.max.y - y0, foot: i.min.y - y0, outer: rails.max.y - y0, top: b.max.y - y0, forks: t }); }
      // (what hangs over the truck's own place on the platform and the deck north of it, floor 2: the lowest underside over a man's height)
      let low = 99, at = ''; const reach = { x0: x - 1.3, x1: x + 1.3, z0: z - 4.6, z1: z + 1.8 }; FM.visible = false;
      const seen = o => { for (let q = o; q; q = q.parent) if (q === FM) return false; return true; };
      wsGroup.updateMatrixWorld(true); wsGroup.traverse(o => { if (!o.isMesh || !seen(o)) return; for (const b of boxesOf(o)) if (b.min.y > y0 + 3 && b.min.y < low && b.max.x > reach.x0 && b.min.x < reach.x1 && b.max.z > reach.z0 && b.min.z < reach.z1) { low = b.min.y; at = [o.name, b.min.toArray(), b.max.toArray()].join(' '); } });
      FM.visible = true; forkliftMast(FV, 0, 0); FM.updateMatrixWorld(true); return { rows, room: low - y0, at, up: WS_F3 - WS_F2 }; })()`);
    const [a, b, c, d, e] = r.rows;
    for (const q of [a, b, c]) assert.ok(Math.abs(q.inner - a.inner) < 1e-6, 'the inner stage stays down until then');
    assert.ok(d.inner > c.inner + 0.4 && e.inner > d.inner + 0.7, 'then it rises');
    for (const q of r.rows) { assert.ok(Math.abs(q.outer - a.outer) < 1e-6, 'the outer channels stay'); assert.ok(q.outer - q.foot > 1.2, `the stages overlap ${q.outer - q.foot}`); }
    assert.ok(e.forks > 3.42 + 0.12 + FL_UNDER, `forks to ${e.forks}`);
    assert.ok(r.room > e.top + 0.3, `mast top ${e.top}, the lowest thing over it ${r.room} (${r.at})`);
    if (process.env.SHOW) console.log(JSON.stringify(r));
  });

  it('a second\'s stall moves a leg on by a tenth of a second at most', () => {
    const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/workshopbuilding.js'), 'utf8');
    const fn = n => src.slice(src.indexOf('function ' + n + '('), src.indexOf('\n    }\n', src.indexOf('function ' + n + '(')) + 7);
    const sc = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/scene.js'), 'utf8'), clock = sc.slice(sc.indexOf('const KELO_CLOCK_MAX'), sc.indexOf('\n    }\n', sc.indexOf('function keloClock()')) + 7);
    let now = 0, raf = null;
    const make = new Function('performance', 'document', 'requestAnimationFrame', 'workshopTrip', 'wsOtherBuildingTrip', clock + fn('wsAnimate') + fn('wsDoorGatedAnimate') + 'return { wsAnimate, wsDoorGatedAnimate };');
    const { wsAnimate } = make({ now: () => now }, { hidden: false }, f => { raf = f; }, { active: true }, () => false);
    for (const gate of [null, { before() {}, blocked: () => false }]) {
      const ks = []; now = 0; wsAnimate(10000, k => ks.push(k), gate);
      for (const dt of [16, 16, 5000, 16]) { now += dt; raf(); }
      const jump = Math.max(...ks.map((k, i) => (i ? k - ks[i - 1] : 0)));
      assert.ok(jump <= 0.0101, `gate ${Boolean(gate)}: ${jump} of the leg in one step`);
      assert.ok(ks[ks.length - 1] < 0.02, `${ks[ks.length - 1]}`);
    }
  });
});
