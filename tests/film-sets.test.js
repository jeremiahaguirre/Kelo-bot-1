// The film sets of Sound Stage 2 and of the backlot's street that are models (js/lastudio.js LA_SETS, tools/blender/studio/set_*.py): real size, their things where the code looks for them,
// a free way for him round what stands in them, few meshes
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), src = fs.readFileSync(path.join(ROOT, 'js', 'lastudio.js'), 'utf8');
const SETS = Function('return ' + src.match(/const LA_SETS = (\{[\s\S]*?\n\});/)[1])();
const glb = f => { const b = fs.readFileSync(path.join(ROOT, 'assets/models/studio', f)), n = b.readUInt32LE(12), j = JSON.parse(b.toString('utf8', 20, 20 + n)); return { b, j, bin: 28 + n }; };
function points(G, name) {
  const top = G.j.nodes.find(n => n.name === name), out = [];
  // (16 bits a place, tools/blender/studio/shrink.mjs)
  for (const i of top.children) { const d = G.j.nodes[i], a = G.j.accessors[G.j.meshes[d.mesh].primitives[0].attributes.POSITION], v = G.j.bufferViews[a.bufferView], o = G.bin + (v.byteOffset || 0), s = v.byteStride; assert.equal(a.componentType, 5122); for (let k = 0; k < a.count; k++) out.push([0, 1, 2].map(q => G.b.readInt16LE(o + k * s + q * 2) / 32767 * d.scale[q] + d.translation[q])); }
  return out;
}
const U = 1.6, MARKS = [[-3.5, -11.5], [0.5, -14.5], [4.0, -12.5]].map(([x, z]) => [x / U, (z + 17.5) / U]);
const markOf = act => MARKS[/\d$/.test(act) ? +act.slice(-1) : 1], turned = ([x, y, z], tip, ry) => { const c = Math.cos(tip), s = Math.sin(tip), a = x * c - y * s, b = x * s + y * c; return [a * Math.cos(ry) + z * Math.sin(ry), b, -a * Math.sin(ry) + z * Math.cos(ry)]; };
test('every one of the eleven jobs has its set from Blender, and every line that names a thing has it', () => {
  const roles = Function('return ' + src.match(/const LA_ROLES = (\[[\s\S]*?\n\]);/)[1])(); assert.equal(roles.length, 11);
  for (const r of roles) { const D = SETS[r.set]; assert.ok(D, r.id + ' has no set'); for (const b of r.scripts.flat()) if (/^(water|typeStand|twist|machine|paint)$/.test(b.act)) assert.ok(D.hand[b.act + b.mark] || (b.mark === 1 && D.hand[b.act]), `${r.id}: "${b.line}" (${b.act} at ${b.mark}) with empty hands`); }
});
// (what he pours, stirs, writes and turns: the way of its spout or tip and of the hand)
for (const kind in SETS) for (const act in SETS[kind].hand) { const H = SETS[kind].hand[act], P = H.pour; if (!P) continue;
  test(kind + ', ' + act + ': its tip is where it works and the grip within his reach', () => {
    const a = turned(P.spout, P.tip, P.ry === undefined ? H.ry || 0 : P.ry), grip = [P.to[0] - a[0], P.to[1] + (P.over || 0) - a[1], P.to[2] - a[2]], m = markOf(act);
    assert.ok(Math.hypot(grip[0] - m[0], grip[2] - m[1]) < 0.8, 'reach ' + grip); assert.ok(grip[1] < 1.36 && grip[1] > 0.7, 'height ' + grip[1]);
    if (P.fill) { assert.ok(grip[1] > P.to[1]); assert.ok(P.fill[1] > P.fill[0] && P.fill[3] >= P.fill[2]); assert.ok(P.to[1] + P.over > P.fill[1] + 0.05, 'the spout is over the surface'); }
  });
}
for (const kind in SETS) {
  const D = SETS[kind], G = glb(D.file), P = points(G, 'Set'), high = D.high || 3.75;
  test(kind + ': as wide and high as a set of the stage, its foot on the floor, no more than six meshes', () => {
    const lo = [0, 1, 2].map(i => P.reduce((m, p) => Math.min(m, p[i]), 9)), hi = [0, 1, 2].map(i => P.reduce((m, p) => Math.max(m, p[i]), -9));
    assert.ok(lo[1] > -0.06 && lo[1] < 0.01, 'foot ' + lo[1]); assert.ok(hi[1] >= 3 && hi[1] <= high, 'height ' + hi[1]);
    // (a front of the backlot: 22 m wide, its rooms and the scaffold that holds it clear of the lot's way 6.9 m behind it)
    if (D.out) assert.ok(lo[0] > -11.15 && lo[0] < -10.8 && hi[0] < 11.15 && hi[0] > 10.8 && lo[2] > -6.7 && hi[2] < 5.6, [lo, hi].join()); else assert.ok(lo[0] > -6.4 && hi[0] < 6.4 && lo[2] > -3.2 && hi[2] < 5, [lo, hi].join());
    assert.ok(G.j.nodes.find(n => n.name === 'Set').children.length <= (D.out ? 7 : 6)); assert.ok(G.b.length < 3e6);
    for (const m of G.j.meshes) assert.ok(m.primitives[0].attributes.COLOR_0 !== undefined, m.name + ' has its colours');
    for (const n in D.moves || {}) assert.ok(points(G, n).length, n);
  });
  test(kind + ': what he takes in a line is there and stands on something', () => {
    for (const act in D.hand) {
      const H = D.hand[act], m = markOf(act); if (typeof H === 'string') { assert.ok(D.hand[H]); continue; } if (!H.part) continue;
      const q = points(G, H.part), foot = Math.min(...q.map(p => p[1])) + H.at[1], under = P.filter(p => Math.hypot(p[0] - H.at[0], p[2] - H.at[2]) < 0.9 && p[1] <= foot + 0.02).reduce((t, p) => Math.max(t, p[1]), 0);
      assert.ok(Math.abs(foot - under) < 0.03, `${H.part}: foot ${foot.toFixed(3)}, under it ${under.toFixed(3)}`);
      assert.ok(Math.hypot(H.at[0] - m[0], H.at[2] - m[1]) < 0.76, H.part + ' within his reach at his mark');
    }
  });
  test(kind + ': where he lays his hands there is something', () => {
    for (const act in D.hand) { const H = D.hand[act]; if (!H.hands) continue; const m = markOf(act), W = H.hands.part && D.moves[H.hands.part], own = W ? points(G, H.hands.part).map(p => p.map((v, i) => v + H.hands.at[i])) : [], all = P.concat(own);
      for (const s of ['l', 'r']) { const h = H.hands[s]; if (!h) continue; assert.ok(Math.hypot(h[0] - m[0], h[2] - m[1]) < 0.76, act + s + ' reach'); const d = Math.min(...all.map(p => Math.hypot(p[0] - h[0], p[1] - h[1], p[2] - h[2]))); assert.ok(d < (kind === 'forest' ? 0.3 : 0.08), act + s + ' ' + d.toFixed(3)); } }
  });
  test(kind + ': his marks and the ways between them are free (0.22 m round him)', () => {
    const via = D.via.map(([x, z]) => [x / U, (z + 17.5) / U]), ways = [[MARKS[0], via[0], MARKS[1]], [MARKS[1], via[1], MARKS[2]], [MARKS[2], ...(via[2] ? [via[2]] : []), MARKS[0]]], low = P.filter(p => p[1] > 0.06 && p[1] < 1.2);
    for (const w of ways) for (let i = 1; i < w.length; i++) for (let t = 0; t <= 1; t += 0.02) { const x = w[i - 1][0] + (w[i][0] - w[i - 1][0]) * t, z = w[i - 1][1] + (w[i][1] - w[i - 1][1]) * t, near = low.find(p => Math.hypot(p[0] - x, p[2] - z) < 0.22); assert.ok(!near, `at ${x.toFixed(2)},${z.toFixed(2)}: ${near}`); }
  });
}
// (js/lastudiolot.js LA_ROOMS: the origin on the floor in the middle of the front, the room at -z; his ways as js/lastudio.js laAudition and laMakeup walk them, in units)
for (const [file, half, deep, ways] of [
  ['room-casting.glb', 24.05, 15, [[[0, 0], [0, -2], [-36.9, -4.2], [-36.9, -7.7]], [[-36.9, -4.2], [-33.9, -4.2], [-34.3, -7.7], [1, -7.7], [3.2, -7.5], [8.6, -10.8], [9, -7.5], [3.2, -7.5]], [[1, -7.7], [0, -2]]]],
  ['room-costume.glb', 14.3, 12.5, [[[0, 0], [0, -2], [-4.7, -3.5], [-4.7, -16.5], [-2.8, -16.6], [-2.95, -17.55]], [[-4.7, -16.5], [-5.05, -17.55]], [[-2.8, -16.6], [0, -2]]]]
]) test(file + ': inside its walls, on the floor, his ways free, small enough to fetch', () => {
  const G = glb(file), P = points(G, 'Set'), lo = i => P.reduce((m, p) => Math.min(m, p[i]), 99), hi = i => P.reduce((m, p) => Math.max(m, p[i]), -99);
  assert.ok(lo(0) > -half + 0.15 && hi(0) < half - 0.15 && lo(2) > -deep + 0.15 && hi(2) < 0, [lo(0), hi(0), lo(2), hi(2)].join()); assert.ok(lo(1) > -0.01 && lo(1) < 0.01 && hi(1) < 5.25); assert.ok(G.b.length < 2.6e6 && G.j.meshes.length <= 7);
  const low = P.filter(p => p[1] > 0.06 && p[1] < 1.4);
  for (const w of ways) for (let i = 1; i < w.length; i++) for (let t = 0; t <= 1; t += 0.01) { const x = (w[i - 1][0] + (w[i][0] - w[i - 1][0]) * t) / U, z = (w[i - 1][1] + (w[i][1] - w[i - 1][1]) * t) / U, n = low.find(p => Math.hypot(p[0] - x, p[2] - z) < 0.2); assert.ok(!n, `at ${x.toFixed(2)},${z.toFixed(2)}: ${n}`); }
});
test('the shelves and the counter of the costume room are where he takes his things from', () => {
  const P = points(glb('room-costume.glb'), 'Set'), T = Function('LA_U', 'return ' + src.match(/const LA_COSTUME_TABLE = (\{[^\n]*\});/)[1])(U), top = Number(src.match(/LA_MAKEUP_COUNTER = \{[^}]*top: ([\d.]+)/)[1]);
  for (const y of T.levels) assert.ok(P.some(p => Math.abs(p[1] - y / U) < 0.004 && Math.abs(p[0] - T.x / U) < T.d / U / 2 + 0.01), 'a board at ' + y / U);
  assert.ok(P.some(p => Math.abs(p[1] - top / U) < 0.004 && p[0] > -3.6 && p[0] < -1.4 && p[2] < -11.2), 'the counter');
});
test('the hall: as big as the building, everything on the floor, his way in and the crew\'s places free, small enough to fetch', () => {
  const H = Function('return ' + src.match(/const LA_HALL = (\{[\s\S]*?\n.*\});/)[1])(), G = glb(H.file), P = points(G, 'Set'), F = points(G, 'Front'), R = points(G, 'Roof'), lo = i => P.reduce((m, p) => Math.min(m, p[i]), 99), hi = i => P.reduce((m, p) => Math.max(m, p[i]), -99);
  assert.ok(lo(0) > -16.3 && hi(0) < 16.3 && lo(2) > -37.5 && hi(2) < 0 && Math.abs(lo(1)) < 0.03, [lo(0), hi(0), lo(1), lo(2)].join()); assert.ok(R.every(p => p[1] > 7.9 && p[1] < 12.5)); assert.ok(F.every(p => p[2] > -0.75 && p[2] < -0.25));
  // (his way: the door, 3 -6.5, his marks; the camera's track, the man at the boom, the one with the slate)
  const low = P.filter(p => p[1] > 0.06 && p[1] < 1.5), way = [[7, -2], [3, -6.5], [-3.5, -11.5], [0.5, -14.5], [4, -12.5], [3, -6.5]].map(q => q.map(v => v / U)), spots = [[-2.5, -4.5], [-2.5, -9.1], [-5.5, -8.6], [-4, -7.1], [-0.9, -8.3], [8.75, -8.5]].map(q => q.map(v => v / U));
  const free = (x, z, r, what) => { const n = low.find(p => Math.hypot(p[0] - x, p[2] - z) < r); assert.ok(!n, what + ' ' + [x, z].map(v => v.toFixed(2)) + ': ' + n); };
  for (let i = 1; i < way.length; i++) for (let t = 0; t <= 1; t += 0.02) free(way[i - 1][0] + (way[i][0] - way[i - 1][0]) * t, way[i - 1][1] + (way[i][1] - way[i - 1][1]) * t, 0.3, 'his way');
  for (const [x, z] of spots) free(x, z, 0.25, 'the crew at'); assert.ok(!F.some(p => p[0] > 3.8 && p[0] < 4.95 && p[1] < 2.3 && p[1] > 0.02), 'the door is open');
  assert.ok(fs.statSync(path.join(ROOT, 'assets/models/studio', H.file)).size < 2.6e6);
});
test('the set is asked for when the shoot is, and is there before the room is shown', () => {
  const s = src.slice(src.indexOf('async function laShootStage')); assert.ok(s.indexOf('laSetAsk(') < s.indexOf('laStageSet(') && s.indexOf('laStageSet(') < s.indexOf('laShowRoomOf(st, true)'));
});
