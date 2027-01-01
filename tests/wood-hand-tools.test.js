'use strict';

// The woodshop's hand tools (js/woodtools.js, assets/models/workshop/wood-hand-tools.glb): real sizes, a grip for each hand
// where a woodworker holds it, their places on the bench clear of the board he works on and of each other.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..');
const b = fs.readFileSync(path.join(ROOT, 'assets/models/workshop/wood-hand-tools.glb')), J = JSON.parse(b.slice(20, 20 + b.readUInt32LE(12)));
const node = n => J.nodes.find(q => q.name === n);
// a tool's bounds in its own frame (metres), from the file's own accessor bounds
function bounds(n) {
  const min = [9, 9, 9], max = [-9, -9, -9];
  const walk = (i, at) => { const q = J.nodes[i], t = q.translation || [0, 0, 0], p = at.map((v, k) => v + t[k]);
    if (q.mesh !== undefined) J.meshes[q.mesh].primitives.forEach(r => { const a = J.accessors[r.attributes.POSITION]; for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p[k] + a.min[k]); max[k] = Math.max(max[k], p[k] + a.max[k]); } });
    (q.children || []).forEach(c => walk(c, p)); };
  walk(J.nodes.indexOf(node(n)), [0, 0, 0]);
  return { min, max, size: max.map((v, k) => v - min[k]) };
}
const src = fs.readFileSync(path.join(ROOT, 'js/woodtools.js'), 'utf8');
const HOME = Function('return ' + src.match(/const WOOD_TOOL_HOME = (\{[\s\S]*?\n\});?/)[1])();

describe('Woodshop hand tools', () => {
  it('real sizes (within 5%)', () => {
    [['plane', 0.356], ['chisel', 0.270], ['saw', 0.604], ['block', 0.125], ['rule', 0.62], ['clamp', 0.75]].forEach(([n, L]) => assert.ok(Math.abs(bounds(n).size[0] / L - 1) < 0.05, `${n} ${bounds(n).size[0].toFixed(3)} m long, not ${L}`));
    assert.ok(Math.abs(bounds('plane').size[2] / 0.0635 - 1) < 0.05);
  });
  it('the plane by its tote and knob, the saw by its handle, the chisel behind and on the blade', () => {
    const g = n => node(n).translation, P = bounds('plane');
    assert.ok(g('plane_r')[0] < -0.08 && g('plane_l')[0] > 0.10, 'tote behind, knob in front');
    [['plane_r'], ['plane_l']].forEach(([n]) => assert.ok(g(n)[1] > 0.04 && g(n)[1] < P.max[1], n));
    assert.ok(g('saw_r')[0] < -0.27 && g('chisel_r')[0] < -0.15 && g('chisel_l')[0] > -0.115);
  });
  it('on the bench: on its top, off its edges, clear of the board at the work mark and of each other', () => {
    const boxes = Object.entries(HOME).map(([n, H]) => {
      const B = bounds(n), x = H.x, y = H.y, z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], lo = [9, 9, 9], hi = [-9, -9, -9];
      for (let i = 0; i < 8; i++) { const c = [i & 1, i & 2, i & 4].map((s, k) => (s ? B.max[k] : B.min[k])); for (let k = 0; k < 3; k++) { const v = H.at[k] + x[k] * c[0] + y[k] * c[1] + z[k] * c[2]; lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v); } }
      return { n, lo, hi };
    });
    boxes.push({ n: 'the board', lo: [0.10 - 0.305, 0.9, 0.02 - 0.0445], hi: [0.10 + 0.305, 0.92, 0.02 + 0.0445], board: true });
    boxes.forEach(q => {
      assert.ok(q.lo[0] > -0.948 && q.hi[0] < 0.862 && q.lo[2] > -0.306 && q.hi[2] < 0.306, `${q.n} over the bench's edge ${q.lo} ${q.hi}`);
      assert.ok(Math.abs(q.lo[1] - 0.9) < 0.004, `${q.n} ${(q.lo[1] - 0.9).toFixed(4)} m off the bench`);
      boxes.forEach(r => { if (r.n > q.n) assert.ok(q.hi[0] <= r.lo[0] || r.hi[0] <= q.lo[0] || q.hi[2] <= r.lo[2] || r.hi[2] <= q.lo[2], `${q.n} on ${r.n}`); });
    });
  });
  it('each within his reach from the bench\'s front, and his trunk clear of its edge where he stands', () => {
    // (woodToolTake: so far before the bench's middle; what he leans to is the middle between his two hands. The bench's edge: 0.306; his trunk's half: 0.2, and 3 cm is what the checker lets pass)
    const TAKE = +src.match(/const WOOD_TOOL_TAKE = ([\d.]+)/)[1], STAND = Function('return ' + src.match(/const WOOD_TOOL_STAND = (\{[^}]*\})/)[1])();
    for (const [n, d] of [['taken', TAKE], ...Object.entries(STAND).map(([k, v]) => [k, v + 0.02])]) assert.ok(d >= 0.306 + 0.2, `${n}: ${d} m before the bench's middle`);
    Object.entries(HOME).forEach(([n, H]) => {
      const z = [`${n}_r`, `${n}_l`].map(g => J.nodes.find(q => q.name === g)).filter(Boolean).map(g => { const t = g.translation, x = H.x, y = H.y; return H.at[2] + x[2] * t[0] + y[2] * t[1] + (x[0] * y[1] - x[1] * y[0]) * t[2]; });
      const out = TAKE - z.reduce((a, v) => a + v, 0) / z.length;
      assert.ok(z.length && out < 0.41, `${n}: ${out.toFixed(3)} m out from him`);
    });
  });
});
