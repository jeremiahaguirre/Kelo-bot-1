'use strict';
// Floor 2's three heavy machines on and off their skates (js/electronicsheavy.js), measured in the models: the pairs run in between the feet and clear the
// jack, the underside clears the pads while the jack holds it, and at its place there is room for the jack beside each one and for him before it.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const { loadReal } = require('./north-real');
const { run } = loadReal(); run('renderAllUI = () => {}; savePersistentBrainState = () => {};');
const J = c => JSON.parse(run(`JSON.stringify(${c})`)), FILE = { reflow: 'smt-oven.glb', pnp: 'smt-placer.glb', paste: 'smt-printer.glb' };
// Every point of a model under `y` (metres), without what stays in the room
function low(file, y) {
  const b = fs.readFileSync(path.join(__dirname, '../assets/models/workshop', file)), n = b.readUInt32LE(12), j = JSON.parse(b.slice(20, 20 + n)), B = b.subarray(28 + n), out = [];
  const walk = (i, o) => { const N = j.nodes[i], t = (N.translation || [0, 0, 0]).map((v, k) => v + o[k]); if (/^(hookup|exhaust)$/.test(N.name)) return;
    if (N.mesh !== undefined) j.meshes[N.mesh].primitives.forEach(p => { const a = j.accessors[p.attributes.POSITION], v = j.bufferViews[a.bufferView], st = v.byteStride || 12, of = (v.byteOffset || 0) + (a.byteOffset || 0);
      for (let k = 0; k < a.count; k++) { const q = [0, 1, 2].map(d => B.readFloatLE(of + k * st + d * 4) + t[d]); if (q[1] < y) out.push(q); } });
    (N.children || []).forEach(c => walk(c, t)); };
  j.scenes[0].nodes.forEach(i => walk(i, [0, 0, 0]));
  return out;
}
const HV = J('HV'), HVY = J('HVY'), R = 0.18, HALF = 0.45 + R;   // (a skate: 0.14 m to its casters and their 0.04)

describe('The heavy machines and their skates', () => {
  for (const key of ['reflow', 'pnp', 'paste']) {
    const H = HVY[key], s = J(`smtSize('${key}')`), W = s.w / 3.2, D = s.d / 3.2;
    it(`${key}: only its feet are under 88 mm, and each pair runs in between them`, () => {
      const P = low(FILE[key], 0.088); assert.ok(P.length > 20);
      for (const [x, , z] of P) assert.ok(Math.abs(x) > H.under + R + 0.005, `a point at ${x.toFixed(2)} ${z.toFixed(2)} in the pair's way (to ${(H.under + R).toFixed(2)})`);
      const xs = P.map(p => Math.abs(p[0])); assert.ok(Math.abs((Math.min(...xs) + Math.max(...xs)) / 2 - H.foot) < 0.02, `feet at ${((Math.min(...xs) + Math.max(...xs)) / 2).toFixed(3)}`);
      assert.ok(HALF < D, 'the skates stand all under it'); assert.ok(W - 0.07 > H.under + 0.084, 'the toe clear of the pad');
      const hinge = 0.575 + H.reach - D; assert.ok(hinge > 0.015 && hinge < 0.04, `the rod's hinge ${(hinge * 100).toFixed(1)} cm before the front`);
    });
    it(`${key}: held by the jack it clears the pads by 2 mm or more, on either side, and is never tilted past 1.5 degrees`, () => {
      for (const [side, other] of [['l', 'feet'], ['r', 'pads'], ['l', 'pads'], ['r', 'feet']]) {
        const o = side === 'l' ? 'r' : 'l', p = J(`hvyPose({ key: '${key}', on: { ${side}: 'feet', ${o}: '${other}' }, jackAt: '${side}', toe: HVY['${key}'].up || HV.up })`), x = (side === 'l' ? -1 : 1);
        for (const e of [-0.084, 0.084]) { const under = HV.feet + p.y + Math.tan(p.roll) * (x * H.under + e); assert.ok(under > HV.pad + 0.002, `${side}, the other on its ${other}: ${(under * 1000).toFixed(0)} mm`); }
        assert.ok(Math.abs(p.roll) < 1.5 * Math.PI / 180, `${(p.roll * 57.3).toFixed(2)} degrees`);
      }
    });
    it(`${key}: on its feet it stands as before, on its skates 2 cm higher and level`, () => {
      const on = w => J(`hvyPose({ key: '${key}', on: { l: '${w}', r: '${w}' }, jackAt: null, toe: HV.low })`);
      assert.ok(Math.abs(on('feet').y) < 1e-9 && Math.abs(on('feet').roll) < 1e-9); assert.ok(Math.abs(on('pads').y - 0.02) < 1e-9 && Math.abs(on('pads').roll) < 1e-9);
    });
    it(`${key}: at its place the jack has room beside it, those before it standing`, () => {
      const order = J('LINE_ORDER'), at = J(`smtAt('${key}')`), before = order.slice(0, order.indexOf(key)).map(k => ({ k, at: J(`smtAt('${k}')`), s: J(`smtSize('${k}')`) }));
      for (const x of [-1, 1]) {
        const face = at.x + x * s.w / 2, walls = [x > 0 ? J('WS_IN.x') : -3.9, ...before.filter(b => Math.sign(b.at.x - at.x) === x).map(b => b.at.x - x * b.s.w / 2)], room = Math.min(...walls.map(w => (w - face) * x)) / 1.6;
        assert.ok(room > 0.21, `${x < 0 ? 'left' : 'right'}: ${room.toFixed(2)} m`);
      }
    });
  }
});
