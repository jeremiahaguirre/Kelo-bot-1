// The film sets of Sound Stage 2 that are models (js/lastudio.js LA_SETS, tools/blender/studio/set_*.py): real size, their things where the code looks for them,
// a free way for him round what stands in them, few meshes
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), src = fs.readFileSync(path.join(ROOT, 'js', 'lastudio.js'), 'utf8');
const SETS = Function('return ' + src.match(/const LA_SETS = (\{[\s\S]*?\n\});/)[1])();
const glb = f => { const b = fs.readFileSync(path.join(ROOT, 'assets/models/studio', f)), n = b.readUInt32LE(12), j = JSON.parse(b.toString('utf8', 20, 20 + n)); return { b, j, bin: 28 + n }; };
function points(G, name) {
  const top = G.j.nodes.find(n => n.name === name), out = [];
  for (const i of top.children) { const a = G.j.accessors[G.j.meshes[G.j.nodes[i].mesh].primitives[0].attributes.POSITION], v = G.j.bufferViews[a.bufferView], o = G.bin + (v.byteOffset || 0) + (a.byteOffset || 0), s = v.byteStride || 12; for (let k = 0; k < a.count; k++) out.push([0, 4, 8].map(q => G.b.readFloatLE(o + k * s + q))); }
  return out;
}
const U = 1.6, MARKS = [[-3.5, -11.5], [0.5, -14.5], [4.0, -12.5]].map(([x, z]) => [x / U, (z + 17.5) / U]);
// (what he pours, stirs and does with it: the way of the spout and the hand)
for (const kind in SETS) for (const act in SETS[kind].hand) { const H = SETS[kind].hand[act], P = H.pour; if (!P) continue;
  test(kind + ', ' + act + ': tipped, the spout is over the middle of what it goes into and the grip within his reach', () => {
    const c = Math.cos(P.tip), s = Math.sin(P.tip), a = [P.spout[0] * c - P.spout[1] * s, P.spout[0] * s + P.spout[1] * c], grip = [P.to[0] - a[0], P.to[1] + (P.over || 0) - a[1]];
    assert.ok(Math.hypot(grip[0] - MARKS[1][0], P.to[2] - MARKS[1][1]) < 0.8, 'reach'); assert.ok(grip[1] > P.to[1] && grip[1] < 1.35, 'height ' + grip[1]);
    if (P.fill) { assert.ok(P.fill[1] > P.fill[0] && P.fill[3] >= P.fill[2]); assert.ok(P.to[1] + P.over > P.fill[1] + 0.05, 'the spout is over the surface'); }
  });
}
for (const kind in SETS) {
  const D = SETS[kind], G = glb(D.file), P = points(G, 'Set');
  test(kind + ': as wide and high as a set of the stage, its foot on the floor, no more than six meshes', () => {
    const lo = [0, 1, 2].map(i => P.reduce((m, p) => Math.min(m, p[i]), 9)), hi = [0, 1, 2].map(i => P.reduce((m, p) => Math.max(m, p[i]), -9));
    assert.ok(Math.abs(lo[1]) < 0.01, 'foot ' + lo[1]); assert.ok(hi[1] >= 3 && hi[1] <= 3.75, 'height ' + hi[1]);
    assert.ok(G.j.nodes.find(n => n.name === 'Set').children.length <= 6);
    for (const m of G.j.meshes) assert.ok(m.primitives[0].attributes.COLOR_0 !== undefined, m.name + ' has its colours');
  });
  test(kind + ': what he takes in a line is there and stands on something', () => {
    for (const act in D.hand) {
      if (typeof D.hand[act] === 'string') { assert.ok(D.hand[D.hand[act]]); continue; } const H = D.hand[act], q = points(G, H.part), foot = Math.min(...q.map(p => p[1])) + H.at[1], under = P.filter(p => Math.hypot(p[0] - H.at[0], p[2] - H.at[2]) < 0.9 && p[1] <= foot + 0.02).reduce((m, p) => Math.max(m, p[1]), 0);
      assert.ok(Math.abs(foot - under) < 0.03, `${H.part}: foot ${foot.toFixed(3)}, under it ${under.toFixed(3)}`);
      assert.ok(Math.hypot(H.at[0] - MARKS[1][0], H.at[2] - MARKS[1][1]) < 0.75, H.part + ' within his reach at the middle mark');
    }
  });
  test(kind + ': his marks and the ways between them are free (0.22 m round him)', () => {
    const via = D.via.map(([x, z]) => [x / U, (z + 17.5) / U]), ways = [[MARKS[0], via[0], MARKS[1]], [MARKS[1], via[1], MARKS[2]], [MARKS[2], MARKS[0]]], low = P.filter(p => p[1] > 0.05 && p[1] < 1.2);
    for (const w of ways) for (let i = 1; i < w.length; i++) for (let t = 0; t <= 1; t += 0.02) { const x = w[i - 1][0] + (w[i][0] - w[i - 1][0]) * t, z = w[i - 1][1] + (w[i][1] - w[i - 1][1]) * t, near = low.find(p => Math.hypot(p[0] - x, p[2] - z) < 0.22); assert.ok(!near, `at ${x.toFixed(2)},${z.toFixed(2)}: ${near}`); }
  });
}
test('the set is asked for when the shoot is, and is there before the room is shown', () => {
  const s = src.slice(src.indexOf('async function laShootStage')); assert.ok(s.indexOf('laSetAsk(') < s.indexOf('laStageSet(') && s.indexOf('laStageSet(') < s.indexOf('laShowRoomOf(st, true)'));
});
