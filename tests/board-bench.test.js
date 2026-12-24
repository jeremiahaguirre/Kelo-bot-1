'use strict';
// While a gadget's enclosure prints he is away and Workshop floor 2 is taken down: the finished board and the front panel he
// laid on the ESD bench have to lie there when it is built again. (They were gone: the board never went into its enclosure, and
// his hands reached some 30 m away for a panel that hung on nothing.)
const { it } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');

it('the board and the front panel lie on the bench again after floor 2 was taken down, once, and stay away once used', () => {
  const { run } = loadReal();
  const r = JSON.parse(run(`(() => {
    renderAllUI = () => {}; savePersistentBrainState = () => {};
    workshopState().cycles = [{ id: 'c1', key: 'pcbline', stopKey: 'encbench', stopIdx: 10, title: 'Printing the enclosure', job: {}, alone: true, startAt: Date.now(), durMs: 1e6, floor: 2 }];
    const look = () => { wsGroup.updateMatrixWorld(true); const m = wsModels.esd, c = m.getWorldPosition(new THREE.Vector3()), got = []; wsGroup.traverse(o => { if (o.userData.elBoard || o.userData.elPanel) { const p = o.getWorldPosition(new THREE.Vector3()); got.push({ what: o.userData.elBoard ? 'board' : 'panel', on: o.parent === m, far: p.distanceTo(c), up: m.worldToLocal(p).y - EL_TOP, parts: o.userData.parts ? o.userData.parts.filter(q => q.visible).length : 0 }); } }); return got; };
    const out = {};
    workshopShowFloor(2, true); elCycleShow(); elCycleShow(); out.first = look();
    workshopShowFloor(2, false); workshopShowFloor(2, true); elCycleShow(); elCycleShow(); out.again = look();
    out.panel = EL_ON_BENCH.panel.parent === wsModels.esd && elFindBoard().parent === wsModels.esd;
    wsModels.esd.remove(EL_ON_BENCH.panel); wsModels.esd.remove(elFindBoard()); elCycleShow(); out.used = look().length;
    workshopState().cycles = []; workshopShowFloor(2, false); workshopShowFloor(2, true); elCycleShow(); out.none = look().length;
    return JSON.stringify(out);
  })()`));
  for (const got of [r.first, r.again]) {
    assert.deepEqual(got.map(g => g.what).sort(), ['board', 'panel']);
    assert.ok(got.every(g => g.on && g.far < 3 && Math.abs(g.up) < 1e-6), JSON.stringify(got));
    assert.ok(got.find(g => g.what === 'board').parts > 5, 'with its parts on');
  }
  assert.deepEqual([r.panel, r.used, r.none], [true, 0, 0]);
});

it('the kerf the laser leaves is a thin line of the part\'s size, never a block in the cutter', async () => {
  const { run } = loadReal();
  const r = JSON.parse(await run(`(async () => {
    renderAllUI = () => {}; savePersistentBrainState = () => {}; useWorkshopSupply = () => {}; smtOpen = async () => {}; wshHands = () => () => {}; wshHolding = () => false; wshTake = async () => true; machineSkill = () => {}; workshopShowFloor(2, true);
    const m = wsModels.laser, seen = [], B = new THREE.Box3(), box = o => { m.updateWorldMatrix(true, true); B.makeEmpty(); o.traverse(q => { if (q.isMesh && q.visible) B.expandByObject(q); }); return B.getSize(new THREE.Vector3()).toArray(); };
    machineStep = async (ctx, title, ms, fn) => { for (const k of [0, 0.1, 0.3, 0.6, 0.9, 1]) { fn(k, 0); const sheet = m.children[m.children.length - 1]; sheet.children.slice(1).forEach(s => seen.push(box(s))); seen.push(box(sheet)); } };
    await laserStep({ model: m, say() {}, animate: async () => {} }, 'a panel', { w: 0.19, d: 0.06 });
    return JSON.stringify({ most: [0, 1, 2].map(i => Math.max(...seen.map(q => q[i]))), n: seen.length, thin: Math.max(...seen.filter((q, i) => i % 5 < 4).map(q => Math.min(q[0], q[2]))) });
  })()`));
  assert.equal(r.n, 30);
  assert.ok(Math.max(r.most[0], r.most[2]) < 0.26 && r.most[1] < 0.02, `the sheet with its kerf is ${r.most}`);
  assert.ok(r.thin < 0.0035, `a kerf ${r.thin} wide`);
});
