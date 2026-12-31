'use strict';
// The inside of the LA train (assets/models/la-vehicles/train-inside.glb, tools/blender/la-vehicles/train_inside.py) at real size and in its places:
// js/latrain.js puts it into the car it draws, js/insidecam.js looks at it from 1.3 units away.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), train = read('js/latrain.js'), script = read('tools/blender/la-vehicles/train_inside.py');
const lit = (re, s = train) => Function(`return (${s.match(re)[1]})`)(), CAR = lit(/const LA_CAR = (\{[^}]*\});/), BAYS = lit(/const LA_BAYS = (\[[^\]]*\]);/), SEAT_H = lit(/const LA_SEAT_H = ([\d.]+)/), SEAT_Z = lit(/const LA_SEAT_Z = (\[[^\]]*\])/), U = 1.6;

// { part: [{ mat, P: [[x, y, z]...], T: [[a, b, c]...], C: [[r, g, b]...] }] } in the game's units, each part in its own frame
const PARTS = (() => {
  const b = fs.readFileSync(path.join(__dirname, '../assets/models/la-vehicles/train-inside.glb')), n = b.readUInt32LE(12), J = JSON.parse(b.subarray(20, 20 + n)), D = b.subarray(28 + n), out = {};
  const at = i => { const a = J.accessors[i], v = J.bufferViews[a.bufferView]; return [a, (v.byteOffset || 0) + (a.byteOffset || 0), v.byteStride]; };
  J.nodes.forEach(N => { if (N.children) { out[N.name] = N.children.map(k => J.nodes[k]).filter(q => q.mesh !== undefined).flatMap(q => J.meshes[q.mesh].primitives.map(p => {
    const [a, o] = at(p.attributes.POSITION), [x, w] = at(p.indices), s = x.componentType === 5123 ? 2 : 4, P = [], I = [], T = [], C = [];
    for (let i = 0; i < a.count; i++) P.push([0, 4, 8].map((k, c) => (D.readFloatLE(o + i * 12 + k) + ((q.translation || [])[c] || 0)) * U));
    for (let i = 0; i < x.count; i++) I.push(s === 2 ? D.readUInt16LE(w + i * 2) : D.readUInt32LE(w + i * 4)); for (let i = 0; i < I.length; i += 3) T.push(I.slice(i, i + 3));
    if (p.attributes.COLOR_0 !== undefined) { const [c, e] = at(p.attributes.COLOR_0); for (let i = 0; i < c.count; i++) C.push([0, 1, 2].map(k => D[e + i * 4 + k])); }
    return { mat: J.materials[p.material].name, P, T, C }; })); } });
  return out;
})();
const points = (n, m) => PARTS[n].filter(q => !m || q.mat === m).flatMap(q => q.P), span = (L, c) => [Math.min(...L.map(p => p[c])), Math.max(...L.map(p => p[c]))];

describe('LA train: its inside', () => {
  it('the five parts are there, and every material of theirs is one the car knows', () => {
    const known = [...train.match(/const LA_INSIDE_MATS = \{([^}]*)\}/)[1].matchAll(/(tr_\w+):/g)].map(m => m[1]);
    for (const n of ['seat', 'cabin', 'leaf', 'seat_far', 'cabin_far']) { assert.ok(PARTS[n] && PARTS[n].length, n); PARTS[n].forEach(q => assert.ok(known.includes(q.mat), n + ' ' + q.mat)); }
  });
  it('coach seats at real size: cushion 0.43 m up, back to 1.06 m, a pair no wider than its place, its feet on the floor', () => {
    for (const n of ['seat', 'seat_far']) {
      const all = points(n), cloth = points(n, 'tr_cloth').filter(p => p[0] > -0.2), y = span(all, 1), z = span(all, 2), x = span(all, 0);
      assert.ok(Math.abs(y[0]) < 0.005, n + ' stands at ' + y[0]); assert.ok(y[1] / U > 1.02 && y[1] / U < 1.1, n + ' ' + y[1] / U);
      assert.ok(Math.abs(Math.max(...cloth.map(p => p[1])) - SEAT_H) < 0.03, n + ' cushion');
      assert.ok(z[1] - z[0] <= 1.5 + 1e-3, n + ' wide ' + (z[1] - z[0]));
      assert.ok(x[0] > -0.6, n + ': back to back with the next row ' + x[0]);   // (rows stand 1.2 apart)
    }
  });
  it('there is room behind him for his backpack: nothing of the back nearer than it reaches (0.32 behind his seat, 0.74 to 1.34 up)', () => {
    const z0 = (SEAT_Z[1] - SEAT_Z[0]) / 2;
    for (const n of ['seat', 'seat_far']) for (const s of [-1, 1]) {
      const near = points(n).filter(p => p[1] > 0.74 && p[1] < 1.36 && Math.abs(p[2] - s * z0) < 0.24 && p[0] < 0);
      assert.ok(near.every(p => p[0] < -0.325), n + ' ' + Math.max(...near.map(p => p[0])));
    }
  });
  it('the cabin is made for the car it stands in: the same bays, doors and floor; all of it inside the walls and under the ceiling', () => {
    assert.deepEqual(lit(/^BAYS = (\[[^\]]*\])/m, script), BAYS);
    assert.deepEqual([...script.match(/HALF, W, H, DOOR, DW, DH, SILL, HEAD = ([^;]*);/)[1].split(',').map(Number)], [CAR.len / 2, CAR.w, CAR.inside, CAR.doorX, CAR.doorW, CAR.doorH, 1.2, 2.75]);
    for (const n of ['cabin', 'cabin_far']) { const all = points(n), z = span(all, 2), y = span(all, 1), x = span(all, 0); assert.ok(z[0] > -CAR.w / 2 && z[1] < CAR.w / 2, n + ' ' + z); assert.ok(y[0] > -0.03 && y[1] < CAR.inside + 0.02, n + ' ' + y); assert.ok(x[0] > -CAR.len / 2 && x[1] < CAR.len / 2 - 2.6, n + ' ' + x); }
  });
  it('the yellow line lies at each door\'s sill, never in the aisle', () => {
    const yellow = c => c[0] > 200 && c[1] > 110 && c[1] < 170 && c[2] < 20, q = PARTS.cabin.find(o => o.mat === 'tr_trim'), L = q.P.filter((p, i) => yellow(q.C[i]) && p[1] < 0.05);
    assert.ok(L.length >= 16, String(L.length)); L.forEach(p => { assert.ok(Math.abs(p[2]) > 1.8, 'z ' + p[2]); assert.ok(Math.abs(Math.abs(p[0]) - CAR.doorX) <= CAR.doorW / 2 + 1e-3, 'x ' + p[0]); });
  });
  it('the way he walks is free: nothing of the cabin in the aisle up to 2.7 but the poles, nor in a doorway', () => {
    const bad = points('cabin').filter(p => p[1] > 0.05 && p[1] < 2.7 && Math.abs(p[2]) < 0.75 && Math.abs(p[0]) < 14.9 && !(Math.abs(Math.abs(Math.abs(p[0]) - CAR.doorX) - 1.45) < 0.1 && Math.abs(Math.abs(p[2]) - 0.55) < 0.1));
    assert.deepEqual(bad.slice(0, 3), []);
    const door = points('cabin').filter(p => p[1] > 0.05 && p[1] < 2.95 && Math.abs(p[2]) > 0.75 && Math.abs(Math.abs(p[0]) - CAR.doorX) < CAR.doorW / 2 - 0.02); assert.deepEqual(door.slice(0, 3), []);
  });
  it('a door leaf fills half its doorway and has a real pane: nothing but glass in the middle of its window', () => {
    const all = points('leaf'), x = span(all, 0), y = span(all, 1); assert.ok(x[1] - x[0] > 1.08 && x[1] - x[0] < CAR.doorW / 2 + 0.02, String(x)); assert.ok(y[1] <= CAR.doorH && y[1] > CAR.doorH - 0.03);
    for (const q of PARTS.leaf) if (q.mat !== 'tr_glass') for (const t of q.T) { const [a, b, c] = t.map(i => q.P[i]), s = (p, r) => (r[0] - p[0]) * (1.92 - p[1]) - (r[1] - p[1]) * (0 - p[0]), k = [s(a, b), s(b, c), s(c, a)]; assert.ok(!(k.every(v => v > 1e-9) || k.every(v => v < -1e-9)), q.mat + ' across the window'); }
  });
  it('far seats are a few plain shapes, and in full only those about the lens', () => {
    const n = p => PARTS[p].reduce((t, q) => t + q.T.length, 0); assert.ok(n('seat') < 2500 && n('seat_far') < 260 && n('cabin_far') < 2600, [n('seat'), n('seat_far'), n('cabin_far')].join());
    const src = train.slice(train.indexOf('const LA_INSIDE_FULL'), train.indexOf('if (typeof keloEveryFrame')), THREE = require('three');
    const near = Function('THREE', 'LA_CAR', 'camera', src + '; return laInsideNear;')(THREE, CAR, null), mesh = () => ({ count: 0, visible: true, at: [], setMatrixAt(k, m) { this.at[k] = m.elements[12]; }, instanceMatrix: {} });
    const pairs = BAYS.flatMap(b => [-1, 1].flatMap(d => [-1, 1].map(s => new THREE.Matrix4().setPosition(b - d * 0.8, 0, s * 1.44)))), car = { group: new THREE.Group(), inside: { pairs, near: null, x: 0, seats: [mesh()], seatsFar: [mesh()], room: {}, roomFar: {} } }, I = car.inside;
    near(car, null); assert.deepEqual([I.seats[0].count, I.seatsFar[0].count, I.room.visible, I.roomFar.visible], [0, pairs.length, false, true]);
    near(car, { position: new THREE.Vector3(14, 4, 1.7) }); assert.equal(I.seats[0].count + I.seatsFar[0].count, pairs.length); assert.ok(I.seats[0].count > 0 && I.seats[0].at.every(x => Math.abs(x - 14) < 7.5)); assert.ok(I.room.visible && !I.roomFar.visible);
    near(car, { position: new THREE.Vector3(14, 4, 25) }); assert.deepEqual([I.seats[0].count, I.room.visible], [0, false]);
  });
  it('nothing hangs in the air: every part holds on to the next, down to the floor or to the car\'s wall, end wall or ceiling', () => {
    const { read: open, shapes, loose } = require('./machine-attach.js'), S = shapes(open(path.join(__dirname, '../assets/models/la-vehicles/train-inside.glb')));
    // (the car's own shell, js/latrain.js: linings 2.191 aside, the ceiling's underside 3.455 up, end wall and cab wall)
    const z0 = { cabin_: 0, cabin_far: -14 }, held = s => { const k = /^cabin_far/.test(s.name) ? 'cabin_far' : /^cabin_/.test(s.name) ? 'cabin_' : null; if (!k) return /^leaf/.test(s.name) && s.lo[1] < 0.02; const a = z0[k], u = (v, c) => v * U - (c === 2 ? a * U : 0);
      return Math.max(-u(s.lo[2], 2), u(s.hi[2], 2)) > 2.189 || u(s.hi[1]) > 3.453 || u(s.lo[0]) < -17.399 || u(s.hi[0]) > 15.238; };
    assert.equal(loose(S, held).map(l => `${l.name} x${l.n} at ${l.at} cm`).join('; '), '');
  });
  it('it is there before the train is built, both ways', () => {
    const trip = read('js/latrip.js'); for (const m of ['laTrip.train = await laInFrames(laBuildTrainSteps()', 'laTrip.train = laBuildTrain();']) { const i = trip.indexOf(m); assert.ok(i > 0 && trip.slice(i - 220, i).includes('await laTrainInsideLoad()'), m); }
  });
});
