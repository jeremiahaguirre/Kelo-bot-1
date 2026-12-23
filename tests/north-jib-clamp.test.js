'use strict';

// The GM-2-5AX job's Clamping step (js/cnc.js, js/workshopnorth.js northJibClampCasting): the casting comes off its
// skid at P/D A1 onto the machine's table with the pillar jib, which Kelo works by its radio remote. Measured on the
// real built north building, every frame of every jib motion:
//   - he takes the remote at the pillar first and has it in his hands for every motion; he walks to the skid to hook
//     the casting on, and to the machine to unhook it; the remote is back in its holder at the end and the jib parked;
//   - the gantry is parked at the far end of its rails before the load goes over the table;
//   - the hook and the load are never inside the GM-2-5AX's parts other than the table (and what is under it), nor in
//     another machine or the jib's pillar, and nothing reaches deck 2;
//   - the casting set down is exactly the block then drawn on the table (nothing appears, nothing jumps).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');

describe('the Clamping step: the casting onto the GM-2-5AX table with the jib', () => {
  it('he works the jib by its remote, hooks the casting on, and it lands on the table clear of the machine', async () => {
    const { run } = loadReal();
    const r = JSON.parse(await run(`(async () => {
      const g = wnBuilt.north, B = NORTH_BUILDING, rig = northJibRig, model = northMachineModel('taurus'), u = model.userData;
      const log = [], bad = [];
      g.updateMatrixWorld(true);
      // the skid with the casting, set down at P/D A1 the way the forklift leaves it
      const pd = northBuildingPD().find(p => p.key === 'A1');
      const sk = palletModel('big casting for the gantry mill'); sk.scale.setScalar(FORKLIFT_SCALE); sk.userData.isPallet = true;
      sk.position.set(g.position.x + pd.x, g.position.y + B.floors[0], g.position.z + pd.z); sk.rotation.y = Math.PI / 2;
      scene.add(sk); forkliftPartsPallet = sk;
      state.workshop.pallets = [{ what: 'big casting for the gantry mill', x: sk.position.x, z: sk.position.z, ry: sk.rotation.y, floor: 1 }];
      let casting = null; sk.traverse(o => { if (o.name === 'casting') casting = o; });
      const tableShownBefore = u.work.visible;
      u.gantry.position.x = 0.4;   // (left over the table: it must be parked first)
      // what the load must stay out of: the GM-2-5AX's parts standing above the table top (the table, the rails and
      // the foundation are under it), the other machines on floor 1, the jib's pillar; deck 2's underside
      const tableTop = new THREE.Box3().setFromObject(u.work.children[0]).min.y;
      const solids = [];
      const addSolids = (root, what, keep) => { root.updateMatrixWorld(true); root.traverse(o => { if (!o.isMesh) return;
        let p = o, skip = false; while (p) { if (p === u.work) { skip = true; break; } p = p.parent; } if (skip) return;
        const b = new THREE.Box3().setFromObject(o); if (keep(b)) solids.push({ b, what }); }); };
      // (measured when the jib first moves, after the gantry has been parked: it moves)
      const measureSolids = () => {
        // (the table's two yellow fixture plates, 4.8 cm, count as the table: the casting is set between them)
        addSolids(model, 'the GM-2-5AX', b => b.max.y > tableTop + 0.06);
        northMachinesOn(1).filter(d => d.key !== 'taurus').forEach(d => { const m = northMachineModel(d.key); if (m) addSolids(m, 'the ' + d.key, () => true); });
        addSolids(rig.base, "the jib's pillar", () => true);
      };
      const deck2 = g.position.y + B.floors[1] - 0.3;
      let frames = 0, lastLoad = null, gantryAtMove = null;
      const check = () => {
        frames++;
        if (rig.operator !== 'kelo') bad.push('the jib moved without the remote in his hands');
        if (gantryAtMove === null) { gantryAtMove = u.gantry.position.x; measureSolids(); }
        rig.root.updateMatrixWorld(true);
        const hook = new THREE.Box3(); rig.hook.traverse(o => { if (o.isMesh && o.visible && o !== casting && !(casting && casting.getObjectById(o.id))) hook.union(new THREE.Box3().setFromObject(o)); });
        const parts = [['the hook', hook]];
        if (rig.load) { const lb = new THREE.Box3().setFromObject(rig.load); parts.push(['the casting', lb]); lastLoad = new THREE.Box3().setFromObject(rig.load.children[0]); }   // (its block, without the slings)
        parts.forEach(([n, b]) => {
          if (b.isEmpty()) return;
          if (b.max.y > deck2) bad.push(n + ' into deck 2');
          solids.forEach(s => { const i = b.clone().intersect(s.b); if (!i.isEmpty() && i.max.x - i.min.x > 0.01 && i.max.y - i.min.y > 0.01 && i.max.z - i.min.z > 0.01) bad.push(n + ' inside ' + s.what); });
        });
      };
      wsAnimate = async (ms, fn) => { const n = Math.max(8, Math.ceil(ms / 250)); for (let i = 0; i <= n; i++) { fn(i / n, i / n * ms / 1000); check(); } };
      machineStep = async (c, title, ms, anim) => { log.push(['step', title]); if (anim) anim(1, ms / 1000); return true; };
      keloGroup = new THREE.Group(); scene.add(keloGroup);
      tripWalk = async pts => { indoorTrip.pos = { ...pts[pts.length - 1] }; keloGroup.position.set(indoorTrip.pos.x, indoorTrip.pos.y, indoorTrip.pos.z); };
      // (where he stands as he takes hold of a thing, and how far from him it is, metres)
      const gh = gmHands; gmHands = (at, out) => { const p = at(), q = indoorTrip.pos; log.push(['hands', +(Math.hypot(p.x - q.x, p.z - q.z) / 1.6).toFixed(2), +((p.y - q.y) / 1.6).toFixed(2)]); return gh(at, out); };
      tripFace = () => {};
      setCarriedObject = (o, ms, opts) => { log.push(['carry', o ? o.name : null]); carriedObject = o; if (!o && opts && opts.placed) opts.placed(new THREE.Group()); };
      keloHandoffSettled = async () => {};
      savePersistentBrainState = () => {};
      const site = { group: g };
      indoorTrip.pos = siteToWorld(site, 0, 0, B.floors[0]);
      const ctx = { model, def: WORKSHOP_MACHINES.taurus, say: (t) => log.push(['say', t]), wait: async () => {}, idle: () => {}, reach: () => log.push(['reach']),
        face: () => {}, walk: async (x, z) => { log.push(['walk', +x.toFixed(2), +z.toFixed(2), rig.operator]); indoorTrip.pos = siteToWorld(site, x, z, B.floors[0]); } };
      const ok = await northJibClampCasting(ctx, u, model);
      const work = new THREE.Box3().setFromObject(u.work.children[0]);
      const box = b => b && [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].map(v => +v.toFixed(4));
      return JSON.stringify({ ok, log, bad: [...new Set(bad)], frames, tableShownBefore, shown: u.work.visible, gmTable: workshopState().gmTable,
        landed: box(lastLoad), work: box(work), castingGone: !casting.parent, gantryAtMove, gantryHome: u.home,
        operator: rig.operator, parked: rig.remote.parked.visible, pose: rig.pose, park: rig.park, stand: rig.remote.stand, empty: state.workshop.pallets[0].empty,
        skidLeft: Boolean(sk.parent) });
    })()`));
    assert.equal(r.ok, true, JSON.stringify(r.log.slice(-4)));
    assert.deepEqual(r.bad, [], r.bad.join('\n'));
    assert.ok(r.frames > 50, 'frames checked: ' + r.frames);
    assert.equal(r.tableShownBefore, false, 'no casting drawn on the table before it is set there');
    assert.ok(r.shown && r.gmTable === 'casting' && r.castingGone, 'the casting is the one on the table now');
    r.landed.forEach((v, i) => assert.ok(Math.abs(v - r.work[i]) < 0.01, `set down where the table's block is drawn: ${r.landed} vs ${r.work}`));
    assert.ok(Math.abs(r.gantryAtMove - r.gantryHome) < 1e-6, 'the gantry parked at the far end before the jib moved');
    const walks = r.log.filter(l => l[0] === 'walk');
    assert.deepEqual(walks[0].slice(1, 3), [r.stand.x, r.stand.z].map(v => +v.toFixed(2)), 'first to the remote');
    assert.equal(walks[0][3], null, 'remote still in its holder as he walks up');
    assert.ok(walks.slice(1).every(w => w[3] === 'kelo'), 'the remote in his hands for the rest of the lift');
    assert.ok(r.log.some(l => l[0] === 'say' && /^hooking the/i.test(l[1])) && r.log.some(l => l[0] === 'say' && /unhooking/i.test(l[1])), 'he hooks it on and off');
    const hands = r.log.filter(l => l[0] === 'hands');
    assert.ok(hands.length >= 4 && hands.every(h => h[1] <= 0.62 && h[2] > 0 && h[2] < 0.7), 'his hands at the hook and the lifting eye, near enough for his arms: ' + JSON.stringify(hands));
    assert.equal(r.operator, null); assert.ok(r.parked, 'the remote back in its holder');
    assert.deepEqual(r.pose, r.park, 'the jib parked');
    assert.ok(r.skidLeft && r.empty, 'the empty skid stays at P/D A1 (and in his records as empty)');
  });

  it('after a reload, a skid in his records at P/D A1 is drawn there again (with its casting, or empty), once', () => {
    const { run } = loadReal();
    const r = JSON.parse(run(`JSON.stringify((() => {
      const g = wnBuilt.north, B = NORTH_BUILDING, pd = northBuildingPD().find(p => p.key === 'A1');
      const x = g.position.x + pd.x, z = g.position.z + pd.z;
      state.workshop.pallets = [{ what: 'big casting for the gantry mill', x, z, ry: Math.PI / 2, floor: 1 }, { what: 'sheet aluminium', x: x + 3, z, floor: 1 }];
      northRestoreSkids(g); northRestoreSkids(g);
      const skids = scene.children.filter(o => o.userData && o.userData.skid);
      let cast = 0; skids.forEach(s => s.traverse(o => { if (o.name === 'casting') cast++; }));
      const at = skids[0] && [skids[0].position.x - x, skids[0].position.y - g.position.y - B.floors[0], skids[0].position.z - z, skids[0].rotation.y];
      scene.remove(skids[0]); state.workshop.pallets[0].empty = true; northRestoreSkids(g);
      let cast2 = 0; scene.children.filter(o => o.userData && o.userData.skid).forEach(s => s.traverse(o => { if (o.name === 'casting') cast2++; }));
      return { n: skids.length, cast, at, cast2 };
    })())`));
    assert.equal(r.n, 1, 'one skid, not one a call, and none for the sheet pallet');
    assert.equal(r.cast, 1, 'with the casting on it');
    r.at.slice(0, 3).forEach(v => assert.ok(Math.abs(v) < 1e-6, 'where the record says: ' + r.at));
    assert.ok(Math.abs(r.at[3] - Math.PI / 2) < 1e-6, 'turned as it was set down');
    assert.equal(r.cast2, 0, 'an emptied skid comes back empty');
  });
});
