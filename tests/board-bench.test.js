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
