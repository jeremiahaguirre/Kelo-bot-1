'use strict';
// BUG-196: on foot he keeps out of the lake and off ice he hasn't tested, finds a lane between two rows of the walk
// grid's cells, and a build stands only where he can walk to and work on dry ground.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const { ctx, run } = loadBundle();
const ask = code => { run(`globalThis.__o = JSON.stringify((() => { ${code} })())`); return JSON.parse(ctx.__o); };
run(`worldObstacles.length = 0; state.riding = null; state.landFills = [];
  globalThis.__wettest = (from, way) => { let d = -9, l = from; for (const q of way) { const n = Math.ceil(Math.hypot(q.x - l.x, q.z - l.z) / 0.3); for (let i = 1; i <= n; i++) d = Math.max(d, waterDepthAt({ x: l.x + (q.x - l.x) * i / n, z: l.z + (q.z - l.z) * i / n })); l = q; } return d; };`);

test('a walk along the shore keeps off ice he has not tested, and gets there', () => {
  const r = ask(`lakeFrozen = () => true; iceKnownSafeNow = () => false;
    const out = []; for (const [a, b] of [[{ x: 1.3, z: 7 }, { x: -38.9, z: 6 }], [{ x: -48, z: 8.6 }, { x: 4, z: 8.6 }], [{ x: -9.5, z: -8 }, { x: -30, z: 8.4 }]]) { const way = findPath(a, b); out.push([currentPathPartial, __wettest(a, way)]); } return out;`);
  for (const [shut, wet] of r) { assert.equal(shut, false); assert.ok(wet < 0.12, `${wet} deep`); }
});

test('standing at the very edge of the ice he still walks round it, not across', () => {
  const r = ask(`lakeFrozen = () => true; iceKnownSafeNow = () => false; const out = [];
    for (let x = -45; x <= 6; x += 3) { let z = 7; while (z < 12 && waterDepthAt({ x, z }) < 0.09) z += 0.02; if (z >= 12) continue;
      for (const b of [{ x: 25, z: 5.5 }, { x: -48, z: 6 }]) { const a = { x, z }, way = findPath(a, b); out.push([x, currentPathPartial, __wettest(a, way)]); } } return out;`);
  assert.ok(r.length > 20);
  for (const [x, shut, wet] of r) { assert.equal(shut, false, 'from x ' + x); assert.ok(wet < 0.12, `${wet} deep from x ${x}`); }
});

test('to a place on the ice (to test it) he goes along the shore and out only close to it', () => {
  const r = ask(`lakeFrozen = () => true; iceKnownSafeNow = () => false; const out = [], b = { x: -14, z: 9 };
    for (const a of [{ x: -37, z: 5 }, { x: 1.3, z: 7 }, { x: -9.5, z: -8 }]) { const way = findPath(a, b), near = []; let l = a;
      for (const q of way) { const n = Math.ceil(Math.hypot(q.x - l.x, q.z - l.z) / 0.2); for (let i = 1; i <= n; i++) { const p = { x: l.x + (q.x - l.x) * i / n, z: l.z + (q.z - l.z) * i / n }; if (waterDepthAt(p) >= 0.12) near.push(Math.hypot(p.x - b.x, p.z - b.z)); } l = q; }
      out.push([currentPathPartial, Math.max(0, ...near), Math.hypot(l.x - b.x, l.z - b.z)]); } return out;`);
  for (const [shut, out, end] of r) { assert.equal(shut, false); assert.ok(out < 2.6, `on the ice ${out} u from it`); assert.ok(end < 0.01); }
});

test('the rule: ice he tested and a walk into the water are free, in summer only deep water is not', () => {
  const r = ask(`const a = { x: -30, z: 5 }, dry = { x: -20, z: 5 }, out = { x: -30, z: 13 }, L = {};
    lakeFrozen = () => true; iceKnownSafeNow = () => false; L.ice = footWetLimit({ x: -30, z: 7 }, { x: -20, z: 7 }); L.wade = footWetLimit(a, out) === Infinity; L.north = footWetLimit(a, dry) === Infinity;
    iceKnownSafeNow = () => true; L.safe = footWetLimit({ x: -30, z: 7 }, { x: -20, z: 7 }) === Infinity;
    lakeFrozen = () => false; L.summer = footWetLimit({ x: -30, z: 7 }, { x: -20, z: 7 });
    state.riding = 'x'; L.ride = footWetLimit({ x: -30, z: 7 }, { x: -20, z: 7 }) === Infinity; state.riding = null;
    L.off = footLakeDepth(144, 12); return L;`);
  assert.ok(r.ice < 0.12); assert.ok(r.summer > 0.5 && r.summer < 1);
  assert.deepEqual([r.wade, r.north, r.safe, r.ride, r.off], [true, true, true, true, -1]);
});

test('a lane he fits through between two rows of cells is found (house to garden: 40 u round for 13)', () => {
  // two long walls with 1.6 u between them (he needs 1.46), at every place of the lane against the grid's cells
  const r = ask(`const out = []; for (let s = 0; s < 0.75; s += 0.05) { worldObstacles.length = 0; const x = -30 + s;
      worldObstacles.push({ x: x - 0.8 - 10, z: -4, r: 11, hw: 10, hd: 3 }, { x: x + 0.8 + 10, z: -4, r: 11, hw: 10, hd: 3 }); obstacleVersion++;
      const a = { x, z: -9 }, way = findPath(a, { x: x + 2, z: 1 }); out.push([currentPathPartial, pathLength(a, way)]); } worldObstacles.length = 0; obstacleVersion++; return out;`);
  for (const [shut, len] of r) { assert.equal(shut, false); assert.ok(len < 14, `${len} u`); }
});

test('he works on a build from dry ground: the greenhouse at (-38.9, 8.1), whose place was 3 u under the lake', () => {
  const r = ask(`const s = { x: -38.9, z: 8.1, rotY: 0 }, own = buildSiteToWorld(s, 0, 2.8), w = buildStandAt(s, 0, 2.8, 3.4), inn = buildStandAt({ ...s, inWorkshop: true }, 0, 2.8);
    return { own: waterDepthAt(own), now: waterDepthAt(w), far: Math.hypot(w.x - s.x, w.z - s.z), was: Math.hypot(own.x - s.x, own.z - s.z), inn: [inn.x - own.x, inn.z - own.z] };`);
  assert.ok(r.own > 2); assert.ok(r.now < 0); assert.ok(Math.abs(r.far - r.was) < 0.01, 'as far from it as before'); assert.deepEqual(r.inn, [0, 0]);
});

test('new spots for a shed, a cabin and a greenhouse: dry under them and where he works, with a way there', () => {
  const r = ask(`const out = []; for (let i = 0; i < 24; i++) { const bom = BOM_TEMPLATES[['shed', 'cabin', 'greenhouse'][i % 3]], s = { ...buildGroundSpot(bom), rotY: 0 };
      const at = [...bom.subs.map(q => q.stand || [0, 1.2]), [0.8, 1.8]].map(q => buildSiteToWorld(s, q[0], q[1]));
      out.push([Math.max(...at.map(waterDepthAt)), waterDepthAt(s), at.every(q => walkReaches(q))]); } return out;`);
  for (const [stand, mid, way] of r) { assert.ok(stand < 0 && mid < 0, `${stand} ${mid}`); assert.equal(way, true); }
});
test('a step over the edge of the ice turns along the shore and does not end the walk; a goal out on the ice does', () => {
  const r = ask(`lakeFrozen = () => true; iceKnownSafeNow = () => false; const out = [];
    for (const x of [-24.4, 6]) { let z = 7; while (z < 12 && waterDepthAt({ x, z }) < 0.118) z += 0.005; const p = { x, z }, goal = { x: x + 20, z: 2 };
      let q = p, far = 0; for (let i = 0; i < 60; i++) { const n = iceShoreStep(q, 0.6, 0.8, 0.05, goal); if (!n) break; far = Math.max(far, Math.hypot(n.x - q.x, n.z - q.z)); q = n; if (waterDepthAt(q) >= 0.12) return ['on the ice']; }
      out.push([far, waterDepthAt(q) < waterDepthAt(p), iceShoreStep(p, 0, 1, 0.05, { x, z: z + 4 })]); }
    let n = 0; const g = { x: 1, z: 2 }, e = { x: -24.4, z: 8 }; while (n < 2000 && iceShoreStep(e, 0, 1, 0.05, g)) n++; out.push(n); return out;`);
  assert.equal(r[2], 600);   // (in the end he stops: no walking up and down the shore for ever)
  for (const [far, up, onIce] of r.slice(0, 2)) { assert.ok(far > 0.04 && far < 0.0501); assert.equal(up, true); assert.equal(onIce, null); }
});
