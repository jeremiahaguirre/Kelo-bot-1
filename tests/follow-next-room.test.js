'use strict';
// The lens comes after him: out of the farmhouse by a step it can reach (it hung on the front wall beside the door for three seconds while he walked off), into the next room
// along his steps; and LA's lamp posts and traffic lights, drawn many at a time, fade one by one and whole (js/followcam.js, js/lacity.js)
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path'), THREE = require('../node_modules/three');
const src = f => fs.readFileSync(path.join(__dirname, '../js/' + f), 'utf8'), F = src('followcam.js'), C = src('lacity.js');
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return s.slice(i, j) + '\n'; };

// A front wall at z = 0 with a door from x = -0.6 to 0.6
function door() {
  const ctx = vm.createContext({ Math, Infinity, FCAM_UP: 0.3, FCAM_MIN: 1.2, EXPLORE_ARM_HARD: 0.12, fcamView: {}, fcamTownRoom: () => null, fcamInBox: () => false, fcamCast: (o, d, near, far) => { const t = Math.abs(d.z) < 1e-9 ? -1 : -o.z / d.z, x = o.x + d.x * t; return t >= near && t <= far && Math.abs(x) > 0.6 ? t : Infinity; } });
  vm.runInContext(cut(F, 'function fcamClear(', '\n}') + '}\n' + cut(F, 'const FCAM_LEAVE_S', '\n') + 'function fcamCoolDoor() { return false; }\n' + cut(F, 'function fcamLeaveStep(', '\n}') + '}\nglobalThis.leave = fcamLeaveStep;', ctx);
  return ctx;
}
test('the lens beside the door inside: to the step in line with the door first, not into the wall beside it', () => {
  const c = door(), t = []; for (let z = -3; z <= 4; z += 0.5) t.push({ x: 0, y: 1, z });
  const V = { p: { x: -1.6, y: 2.5, z: -0.5 }, trail: t, still: 0, rideT: 0, homeRoom: null, leave: { x: 0, z: 0.5, t: 0, home: true, step: t[t.length - 1], out: {} } };
  const S = { x: 0, y: 1.8, z: 4 }, G = c.leave(V, S, 0.03); assert.ok(G, 'on its way out');
  assert.equal(c.fcamCast(V.p, (() => { const x = G.x - V.p.x, y = G.y - V.p.y, z = G.z - V.p.z, L = Math.hypot(x, y, z); return { x: x / L, y: y / L, z: z / L }; })(), 0, Math.hypot(G.x - V.p.x, G.z - V.p.z)), Infinity, 'the way there is free: ' + JSON.stringify(G));
  // (in line with the door it goes on to the steps outside)
  V.p = { x: 0, y: 2.1, z: -0.5 }; assert.ok(c.leave(V, S, 0.03).z > 0, 'through the door');
});
test('into the next room it goes along his steps as soon as the wall between hides him', () => {
  const step = cut(F, 'function fcamLensStep(', '\n}'); assert.match(step, /V\.box && !V\.boxed && V\.lostT > 0\.05 && !\(V\.rideT > 0\) && V\.still < 0\.4\) hid = true/);
  assert.match(step, /V\.rideT > 0 \|\| \(V\.inside && !fcamWallsStay\(S\)\) \? fcamBoxCast : fcamWallsCast/);
});
test('the same number in every mesh of the traffic lights is the same signal, and its lamps go with it', () => {
  const steel = new THREE.MeshStandardMaterial(), group = new THREE.Group(), window = {}, crossings = [{ x: 0, z: 0 }, { x: 200, z: 50 }], W = { streets: { crossings }, group, ticks: [] };
  const ctx = vm.createContext({ THREE, Math, window, LA_ROAD_HALF: 10, LA_WALK_W: 6, LA_CURB: 0.2, LA_U: 1.4, laMaterials: () => ({ steel }) });
  vm.runInContext(cut(C, 'function laBuildSignals(', '\n    }') + '}\nglobalThis.go = laBuildSignals;', ctx); ctx.go(W);
  assert.equal(window.KELO_ROWS.length, 1); const row = window.KELO_ROWS[0], m = new THREE.Matrix4(), n = crossings.length * 4; assert.equal(row.length, 9); assert.equal(row[0].count, n); assert.equal(W.postSpots.length, n);
  const at = (q, i) => { if (i >= q.count) return null; q.getMatrixAt(i, m); return m.elements[5] === 0 ? null : [m.elements[12], m.elements[14], m.elements[0]].map(v => v.toFixed(3)).join(); }, seen = new Set();
  for (let i = 0; i < n; i++) { const p = at(row[0], i); seen.add(p); assert.equal(at(row[1], i), p); assert.equal(at(row[2], i), p); const lamps = row.slice(3).map(q => at(q, i)).filter(Boolean); assert.equal(lamps.length, 3, 'three lamps each'); lamps.forEach(l => assert.equal(l, p)); }
  assert.equal(seen.size, n, 'each its own place');
  assert.match(cut(C, 'function laStreetLamps(', '\n    }'), /KELO_ROWS = window\.KELO_ROWS \|\| \[\]\)\.push\(\[\.\.\.meshes, halos\]\)/);
});
