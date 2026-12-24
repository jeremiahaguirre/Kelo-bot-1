'use strict';

// The finished part comes off the GM-2-5AX's table (js/workshopnorth.js northJibUnloadPart, js/machines.js
// wsPalletAtEnd/wsHeavyMade): the reverse of the Clamping lift. The jib lifts it from the table onto the empty skid
// the casting came on at P/D A1, Kelo working it by its remote, and the forklift then takes the skid to parking bay 1
// in the hangar (js/forklift.js forkliftNorthDownPlan, floor 1). Measured on the real built north building, every
// frame of every jib motion:
//   - the remote is in his hands for every motion and back in its holder at the end, the jib parked;
//   - the hook and the load are never inside the GM-2-5AX's parts above the table, another machine or the pillar,
//     and nothing reaches deck 2;
//   - the block lifted is the one drawn on the table (nothing jumps) and it is set down on the skid's deck, squared
//     to the skid; the table is empty after (gmTable cleared, no block drawn), and his records say the skid carries
//     the part (so a second job's casting never lands on a block left there, and a reload draws it on the skid).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');

const PART = 'gantry-milled bronze ship propeller';

describe('the finished part off the GM-2-5AX table onto its skid with the jib', () => {
  it('he lifts it from the table onto the empty skid at P/D A1 by the remote, clear of the machine', async () => {
    const { run } = loadReal();
    const r = JSON.parse(await run(`(async () => {
      const g = wnBuilt.north, B = NORTH_BUILDING, rig = northJibRig, model = northMachineModel('taurus'), u = model.userData;
      const log = [], bad = [];
      g.updateMatrixWorld(true);
      // the empty skid the casting came on, at P/D A1 the way the forklift left it (the jib took the casting off)
      const pd = northBuildingPD().find(p => p.key === 'A1');
      const sk = palletModel('big casting for the gantry mill'); sk.scale.setScalar(FORKLIFT_SCALE); sk.userData.isPallet = true;
      sk.position.set(g.position.x + pd.x, g.position.y + B.floors[0], g.position.z + pd.z); sk.rotation.y = Math.PI / 2;
      sk.traverse(o => { if (o.name === 'casting' && o.parent) o.parent.remove(o); });
      scene.add(sk); forkliftPartsPallet = sk;
      state.workshop.pallets = [{ what: 'big casting for the gantry mill', x: sk.position.x, z: sk.position.z, ry: sk.rotation.y, floor: 1, empty: true }];
      // the machined part on the table
      workshopState().gmTable = 'casting'; u.work.visible = true; gmEyeLay(model);
      const before = new THREE.Box3().setFromObject(u.work.children[0]);
      u.gantry.position.x = 0.4;
      const tableTop = before.min.y, solids = [];
      const addSolids = (root, what, keep) => { root.updateMatrixWorld(true); root.traverse(o => { if (!o.isMesh) return;
        let p = o, skip = false; while (p) { if (p === u.work) { skip = true; break; } p = p.parent; } if (skip) return;
        const b = new THREE.Box3().setFromObject(o); if (keep(b)) solids.push({ b, what }); }); };
      const measureSolids = () => {
        addSolids(model, 'the GM-2-5AX', b => b.max.y > tableTop + 0.06);
        northMachinesOn(1).filter(d => d.key !== 'taurus').forEach(d => { const m = northMachineModel(d.key); if (m) addSolids(m, 'the ' + d.key, () => true); });
        addSolids(rig.base, "the jib's pillar", () => true);
      };
      const deck2 = g.position.y + B.floors[1] - 0.3;
      let frames = 0, firstLoad = null, lastLoad = null, gantryAtMove = null;
      const check = () => {
        frames++;
        if (rig.operator !== 'kelo') bad.push('the jib moved without the remote in his hands');
        if (gantryAtMove === null) { gantryAtMove = u.gantry.position.x; measureSolids(); }
        rig.root.updateMatrixWorld(true);
        const load = rig.load;
        const hook = new THREE.Box3(); rig.hook.traverse(o => { if (o.isMesh && o.visible && !(load && (o === load || load.getObjectById(o.id)))) hook.union(new THREE.Box3().setFromObject(o)); });
        const parts = [['the hook', hook]];
        if (load) { const lb = new THREE.Box3().setFromObject(load); parts.push(['the part', lb]); lastLoad = new THREE.Box3().setFromObject(load.children[0]); if (!firstLoad) firstLoad = lastLoad.clone(); }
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
      const ok = await northJibUnloadPart(ctx, u, model, ${JSON.stringify(PART)});
      let part = null; sk.traverse(o => { if (o.name === 'part') part = o; });
      sk.updateMatrixWorld(true);
      const skidB = new THREE.Box3(); sk.traverse(o => { if (o.isMesh && !(part && (o === part || part.getObjectById(o.id)))) skidB.union(new THREE.Box3().setFromObject(o)); });
      const pb = part && new THREE.Box3().setFromObject(part.children[0]);
      const box = b => b && [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].map(v => +v.toFixed(4));
      return JSON.stringify({ ok, log, bad: [...new Set(bad)], frames, shown: u.work.visible, gmTable: workshopState().gmTable === undefined ? null : workshopState().gmTable,
        before: box(before), first: box(firstLoad), onSkid: box(pb), skid: box(skidB), partOnHook: Boolean(rig.load),
        operator: rig.operator, parked: rig.remote.parked.visible, pose: rig.pose, park: rig.park, stand: rig.remote.stand, rec: state.workshop.pallets[0],
        gantryAtMove, gantryHome: u.home, near: (() => { const n = northSkidNear(sk.position.x, sk.position.z); return n && { casting: Boolean(n.casting), part: Boolean(n.part) }; })() });
    })()`));
    assert.equal(r.ok, true, JSON.stringify(r.log.slice(-4)));
    assert.deepEqual(r.bad, [], r.bad.join('\n'));
    assert.ok(r.frames > 50, 'frames checked: ' + r.frames);
    assert.ok(Math.abs(r.gantryAtMove - r.gantryHome) < 1e-6, 'the gantry parked at the far end before the jib moved');
    r.first.forEach((v, i) => assert.ok(Math.abs(v - r.before[i]) < 0.01, `lifted from where the table's block was drawn: ${r.first} vs ${r.before}`));
    assert.equal(r.shown, false, 'no block left drawn on the table');
    assert.equal(r.gmTable, null, 'the table is empty in his records');
    assert.ok(r.onSkid, 'the part is on the skid');
    assert.ok(Math.abs(r.onSkid[1] - r.skid[4]) < 0.01, `set down on the skid's deck: bottom ${r.onSkid[1]} vs deck ${r.skid[4]}`);
    [0, 2].forEach(i => assert.ok(Math.abs(r.onSkid[i] + r.onSkid[i + 3] - r.skid[i] - r.skid[i + 3]) < 0.04 && r.onSkid[i] > r.skid[i] - 0.01 && r.onSkid[i + 3] < r.skid[i + 3] + 0.01, `in the middle of the skid, square on it: ${r.onSkid} vs ${r.skid}`));
    assert.equal(r.partOnHook, false);
    const walks = r.log.filter(l => l[0] === 'walk');
    assert.deepEqual(walks[0].slice(1, 3), [r.stand.x, r.stand.z].map(v => +v.toFixed(2)), 'first to the remote');
    assert.equal(walks[0][3], null, 'remote still in its holder as he walks up');
    assert.ok(walks.slice(1).every(w => w[3] === 'kelo'), 'the remote in his hands for the rest of the lift');
    assert.ok(r.log.some(l => l[0] === 'say' && /^hooking the/i.test(l[1])) && r.log.some(l => l[0] === 'say' && /unhooking/i.test(l[1])), 'he hooks it on and off');
    const hands = r.log.filter(l => l[0] === 'hands');
    assert.ok(hands.length >= 4 && hands.every(h => h[1] <= 0.62 && h[2] > 0 && h[2] < 0.7), 'his hands at the hook and the lifting eye, near enough for his arms: ' + JSON.stringify(hands));
    assert.equal(r.operator, null); assert.ok(r.parked, 'the remote back in its holder');
    assert.deepEqual(r.pose, r.park, 'the jib parked');
    assert.equal(r.rec.empty, false); assert.equal(r.rec.part, PART, 'his records: the skid carries the part');
    assert.deepEqual(r.near, { casting: false, part: true }, 'the next Clamping lift does not take the finished part for a casting');
  });

  it('with no empty skid at P/D A1 the part stays on the table and nothing moves', async () => {
    const { run } = loadReal();
    const r = JSON.parse(await run(`(async () => {
      const model = northMachineModel('taurus'), u = model.userData;
      workshopState().gmTable = 'casting'; u.work.visible = true; state.workshop.pallets = [];
      const said = [];
      const ctx = { model, say: t => said.push(t), wait: async () => {}, idle: () => {}, reach: () => {}, face: () => {}, walk: async () => { said.push('walked'); } };
      const ok = await northJibUnloadPart(ctx, u, model, 'a part');
      return JSON.stringify({ ok, said, gmTable: workshopState().gmTable, shown: u.work.visible, operator: northJibRig.operator });
    })()`));
    assert.equal(r.ok, false);
    assert.equal(r.gmTable, 'part', 'his records: the finished part waits on the table');
    assert.equal(r.shown, true);
    assert.ok(!r.said.includes('walked') && r.operator === null, 'he does not take the remote for nothing');
  });

  it('after a reload a skid carrying the finished part is drawn with the part (not a casting)', () => {
    const { run } = loadReal();
    const r = JSON.parse(run(`JSON.stringify((() => {
      const g = wnBuilt.north, pd = northBuildingPD().find(p => p.key === 'A1');
      const x = g.position.x + pd.x, z = g.position.z + pd.z;
      scene.children.filter(o => o.userData && o.userData.skid).forEach(o => scene.remove(o));
      state.workshop.pallets = [{ what: 'big casting for the gantry mill', x, z, ry: Math.PI / 2, floor: 1, empty: false, part: ${JSON.stringify(PART)} }];
      northRestoreSkids(g);
      const n = northSkidNear(x, z);
      return { found: Boolean(n), casting: Boolean(n && n.casting), part: Boolean(n && n.part) };
    })())`));
    assert.deepEqual(r, { found: true, casting: false, part: true });
  });

  it('the GM-2-5AX job ends with the part on the skid and the forklift run to the hangar', async () => {
    const { run } = loadReal();
    const r = JSON.parse(await run(`(async () => {
      const def = WORKSHOP_MACHINES.taurus, calls = [];
      const made = wsHeavyMade(def, {}), pd = (wsHeavyPD('taurus') || {}).key;
      northJibUnloadPart = async (ctx, u, model, part) => { calls.push(['unload', part, Boolean(model)]); delete workshopState().gmTable; return true; };
      const stops = wsPalletAtEnd([{ act: async () => { calls.push(['stop']); return true; } }], wsHeavyPD('taurus'), ${JSON.stringify('A ' + PART)});
      const ctx = { say: (t) => calls.push(['say', t]), wait: async () => {} };
      const ret = await stops[0].act(ctx);
      forkliftNorthPartDown = async (k, what) => { calls.push(['forklift', k, what]); return true; };
      workshopState().upstairs = {}; workshopState().downWait = [];
      state.unstoredItems = [${JSON.stringify('A ' + PART)}];
      const down = await wsBringHeavyDown('taurus', def, {}, ${JSON.stringify('A ' + PART)});
      workshopState().gmTable = 'part';
      const held = await wsBringHeavyDown('taurus', def, {}, ${JSON.stringify('A ' + PART)});
      return JSON.stringify({ made, pd, ret, calls, down, held, flSkid: Boolean(flSkidLoad(${JSON.stringify(PART)})) });
    })()`));
    assert.equal(r.made, true, 'the GM-2-5AX part is too heavy to carry: it goes by the forklift');
    assert.equal(r.pd, 'A1');
    assert.equal(r.ret, true);
    assert.deepEqual(r.calls.filter(c => c[0] !== 'say').slice(0, 3), [['stop'], ['unload', PART, true], ['forklift', 'A1', PART]]);
    assert.equal(r.down, true);
    assert.equal(r.held, null, 'a part still on the table (no skid for it) is not sent for');
    assert.equal(r.flSkid, true, 'the forklift plans with the skid size for the finished part');
  });
});
