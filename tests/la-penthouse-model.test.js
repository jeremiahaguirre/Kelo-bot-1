'use strict';
// The LA penthouse's shell (assets/models/la-penthouse/shell.glb, tools/blender/penthouse/shell.py) measured against sheet A-401.
// Metres in the model's own frame: x east, y up, z south, the origin the interior's north-west corner at the main floor.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const d = fs.readFileSync(path.join(__dirname, '../assets/models/la-penthouse/shell.glb'));
const J = JSON.parse(d.subarray(20, 20 + d.readUInt32LE(12)).toString());
// a node's bounds, over all it is made of, or only one material
const box = (name, mat) => {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], n = J.nodes.find(q => q.name === name); assert.ok(n, `node ${name}`);
  n.children.map(i => J.nodes[i]).filter(q => q.mesh !== undefined).forEach(q => J.meshes[q.mesh].primitives.forEach(p => {
    if (mat && J.materials[p.material].name !== 'ph:' + mat) return;
    const a = J.accessors[p.attributes.POSITION], t = q.translation || [0, 0, 0]; for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], a.min[k] + t[k]); hi[k] = Math.max(hi[k], a.max[k] + t[k]); }
  }));
  return { lo, hi, size: hi.map((v, k) => v - lo[k]) };
};
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a.toFixed(3)}, not ${b}`);

describe('the LA penthouse shell: the sizes on sheet A-401', () => {
  it('the pool is 12 x 4.2 m of water on a 1.6 m deep floor, all of it west of the tower, 4.8 m out', () => {
    const w = box('pool_water'); near(w.size[2], 12, 0.05, 'length'); near(w.size[0], 4.2, 0.05, 'width'); near(w.lo[1], -1.57, 0.02, 'its floor');
    assert.ok(w.hi[0] < -4.6, 'beyond the tower\'s west face (x -4.6)'); near(-4.6 - box('base', 'acrylic').lo[0], 4.8, 0.2, 'the cantilever');
  });
  it('the salon is 7.2 m clear; the storeys 3.4 m each, the upper floor at +3.8', () => {
    near(box('roof', 'plaster').lo[1], 7.2, 0.01, 'ceiling'); near(box('upper').lo[1], 3.4, 0.01, 'lower ceiling'); near(box('upper').hi[1], 3.8, 0.01, 'upper floor');
  });
  it('the helipad takes the helicopter (15.9 m long, rotor 15.3 m), the net round it whole, nothing on the roof as high as the deck', () => {
    const p = box('pad', 'padwhite'); assert.ok(p.size[0] >= 15.9 && p.size[2] >= 15.9, `${p.size}`); near(p.hi[1], 11.6, 0.01, 'deck');
    assert.ok(box('pad', 'net').size[0] > p.size[0] + 2.4, 'the net'); assert.ok(box('roof').hi[1] < 11, 'the roof stays under it');
  });
  it('every opening has its door leaf: 2.4 m high, 1.5 m wide', () => {
    for (const n of ['door_w1', 'door_w2', 'door_w3', 'door_w4', 'door_s1', 'door_s2', 'door_k1', 'door_k2']) { const b = box(n, 'zinc'); near(b.size[1], 2.4, 0.01, n); near(Math.max(b.size[0], b.size[2]), 1.5, 0.01, n); near(b.lo[1], 0, 0.01, n); }
  });
  it('the terraces\' guards are at least 1.1 m high and the floor lies at 0', () => {
    near(box('base', 'oak').hi[1], 0, 1e-3, 'floor'); assert.ok(box('base', 'glass').hi[1] >= 1.1 - 1e-6);
  });
});

// On the tower (js/lapenthouserooms.js, js/ladowntown.js): Jeremiah, 2026-12-30: "The tower should be the same height but just remove floors below the penthouse"
describe('the LA penthouse on Tower B', () => {
  const js = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8'), U = 1.6;
  const T = new Function('return ' + /const LA_TOWER_B = (\{.*\});/.exec(js('ladowntown.js'))[1])(), W = new Function('return ' + /const LA_PH_WAY = (\{.*?\});/.exec(js('lapenthouserooms.js'))[1])();
  const at = (px, pz) => ({ x: W.ox + W.xx * px + W.xz * pz, z: W.oz + W.zx * px + W.zz * pz });
  it('its roof\'s edge lies where the old one\'s did (64.988 units); whole storeys went, the floor lies on the tower', () => {
    const edge = +/const LA_PH_EDGE = ([\d.]+)/.exec(js('ladowntown.js'))[1], floor = T.roof - edge * U;
    near(box('roof', 'zinc').hi[1] > 8.64 ? edge : 0, 8.64, 0.001, 'the edge'); near((56 - T.h) / 6.0625, Math.round((56 - T.h) / 6.0625), 1e-6, 'storeys gone');
    const under = floor + box('base', 'concrete').hi[1] * U - 1.1 * U; assert.ok(floor > T.h && under < T.h, `floor ${floor}, tower ${T.h}`);
  });
  it('the lift stands where it always stood, in the opening the model leaves for it', () => {
    const c = /CX, CZ, SHW, SHD = ([\d., ]+)/.exec(fs.readFileSync(path.join(__dirname, '../tools/blender/penthouse/shell.py'), 'utf8'))[1].split(',').map(Number), p = at(c[0], c[1]);
    near(p.x, T.core.x, 0.01, 'x'); near(p.z, T.core.z, 0.01, 'z'); near(p.x, (T.was.x0 + T.was.x1) / 2, 0.01, 'as before, x'); near(p.z, (T.was.z0 + T.was.z1) / 2, 0.01, 'as before, z');
  });
  it('the pool hangs out over the plaza, not before Tower A', () => {
    const w = box('pool_water'), a = at(w.lo[0], w.lo[2]), b = at(w.hi[0], w.hi[2]); assert.ok(Math.min(a.z, b.z) > -77.4 + 10, `south of Tower A's front (${a.z}, ${b.z})`);
  });
});
