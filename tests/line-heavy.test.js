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
  it('the placer: its right pair comes out on a slant between its feet, clear of the left pair, the ESD bench and the oven, its pads under the raised side', () => {
    const key = 'pnp', H = HVY[key], sz = J(`smtSize('${key}')`), W = sz.w / 3.2, D = sz.d / 3.2, at = J(`smtAt('${key}')`), T = J(`HVY_TRIP.${key}`), b = J("WORKSHOP_MACHINES.esd.at"), bs = J('WORKSHOP_MACHINES.esd.size'), o = J("smtAt('reflow')"), os = J("smtSize('reflow')");
    const box = (x0, x1, z0, z1) => ({ x0, x1, z0, z1 }), far = (q, x, z) => Math.hypot(Math.max(q.x0 - x, 0, x - q.x1), Math.max(q.z0 - z, 0, z - q.z1)), m = (x, z, w, d) => box((x - w / 2 - at.x) / 1.6, (x + w / 2 - at.x) / 1.6, (z - d / 2 - at.z) / 1.6, (z + d / 2 - at.z) / 1.6);
    const bench = m(b.x, b.z, bs.d, bs.w), oven = m(o.x, o.z, os.w, os.d), left = box(-H.under - 0.18, -H.under + 0.18, -HALF, HALF), feet = low(FILE[key], 0.088);
    const p = J(`hvyPose({ key: '${key}', on: { l: 'pads', r: 'feet' }, jackAt: 'r', toe: HVY.${key}.up || HV.up })`), way = [[H.under, 0, 0], ...T.room.r.slant];
    for (let i = 1; i < way.length; i++) for (let u = 0; u <= 1; u += 0.05) {
      const [x, z, h] = way[i].map((v, k) => way[i - 1][k] + (v - way[i - 1][k]) * u), on = `leg ${i} at ${u.toFixed(2)}`, P = k => [x + Math.sin(h) * k, z + Math.cos(h) * k];
      for (const k of [-0.45, 0.45]) {
        const [a, c] = P(k);
        for (const q of [bench, oven, left]) assert.ok(far(q, a, c) > 0.18, `${on}: ${far(q, a, c).toFixed(2)} m`);
        for (const [fx, , fz] of feet) assert.ok(Math.hypot(fx - a, fz - c) > 0.18, `${on}: a foot`);
        if (Math.abs(a) < W + 0.084 && Math.abs(c) < D + 0.084) for (const e of [-0.084, 0.084]) assert.ok(HV.feet + p.y + Math.tan(p.roll) * (a + e) > HV.pad, `${on}: a pad under it`);
      }
      const [hx, hz] = P(0.575 + H.reach + HV.rod * Math.cos(HV.tip) + 0.26); assert.ok(far(bench, hx, hz) > 0.19 && far(oven, hx, hz) > 0.19, `${on}: he has ${far(bench, hx, hz).toFixed(2)} m to the bench`);
    }
  });
  it('each heavy machine has its whole way: pushed by hand to its very place, and room settings for both its sides', () => {
    for (const key of ['reflow', 'pnp', 'paste']) { const T = J(`HVY_TRIP.${key}`), n = J(`lineWay('${key}').length`); assert.equal(T.by[T.by.length - 1][2], n - 1); assert.ok(T.room.l && T.room.r && T.wait && T.out && T.up); assert.ok(J(`LINE_BUY.${key}.usd`) > 0); }
  });
});
