'use strict';
// Two whole days in LA looked at (.claude/handoffs/la-days/finds.md): what was wrong there and is cured
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { createGameContext, loadScript, runInCtx } = require('./harness');
const J = (ctx, src) => JSON.parse(runInCtx(ctx, `JSON.stringify((() => { ${src} })())`));
const city = () => {
  const ctx = createGameContext([]);
  runInCtx(ctx, 'var LA_U = 1.6; function laOnReady() {}');
  for (const f of ['lamap', 'lalife', 'lacity']) loadScript(ctx, `js/${f}.js`);
  return ctx;
};
describe('LA pavements and roads', () => {
  const r = J(city(), `const S = laStreetsPlan(), Q = laWalkStrips(S), H = LA_ROAD_HALF, SW = LA_WALK_W, b = [...Q.h.map(q => ({ x0: q.x0, x1: q.x1, z0: q.z - SW / 2, z1: q.z + SW / 2 })), ...Q.v.map(q => ({ x0: q.x - SW / 2, x1: q.x + SW / 2, z0: q.z0, z1: q.z1 }))];
    const roads = [...S.hs.map(s => ({ n: s.name, x0: s.a, x1: s.b, z0: s.z - H, z1: s.z + H })), ...S.vs.map(s => ({ n: s.name, x0: s.x - H, x1: s.x + H, z0: s.a, z1: s.b }))];
    const lap = (p, q) => Math.max(0, Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0)) * Math.max(0, Math.min(p.z1, q.z1) - Math.max(p.z0, q.z0)), on = (x, z) => b.some(q => x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1);
    const over = [], bare = [], twice = []; b.forEach((q, i) => { roads.forEach(R => { if (lap(q, R) > 0.01) over.push([R.n, q]); }); b.forEach((p, k) => { if (k > i && lap(p, q) > 0.01) twice.push([p, q]); }); });
    S.crossings.forEach(c => [-1, 1].forEach(sx => [-1, 1].forEach(sz => { for (const d of [0.3, 1.2, 2.2, 5]) for (const e of [0.3, 1.2, 2.2, 5]) if (!on(c.x + sx * (H + d), c.z + sz * (H + e))) bare.push([c.x, c.z, sx * d, sz * e]); })));
    const tees = S.crossings.filter(c => ['w', 'e', 'n', 's'].some(k => !c.arms[k])), gap = tees.filter(c => ['w', 'e', 'n', 's'].some(a => { const dx = a === 'w' ? -1 : a === 'e' ? 1 : 0, dz = a === 'n' ? -1 : a === 's' ? 1 : 0; return !c.arms[a] !== on(c.x + dx * (H + 3), c.z + dz * (H + 3)); }));
    return { n: S.crossings.length, over, bare, twice, tees: tees.map(c => [Math.round(c.x), Math.round(c.z), ['w', 'e', 'n', 's'].filter(k => !c.arms[k]).join('')]), gap };`);
  it('no pavement lies over a road, none twice over another', () => { assert.ok(r.n >= 9); assert.deepEqual(r.over, []); assert.deepEqual(r.twice, []); });
  it('every corner is paved to the kerb, and so is the side of a T without a road', () => { assert.deepEqual(r.bare, []); assert.ok(r.tees.length >= 2, JSON.stringify(r.tees)); assert.deepEqual(r.gap, []); });
});
describe('a Kuber of his own wish', () => {
  const ctx = createGameContext([]); runInCtx(ctx, 'function laOnReady() {}'); for (const f of ['latrain', 'lamap', 'latraffic', 'lalife', 'lacity']) loadScript(ctx, `js/${f}.js`);
  runInCtx(ctx, `var LA_ORIGIN = { x: 12000, z: 0 }, S0 = laStreetsPlan(), W = { streets: S0, bounds: { minX: 11500, maxX: 12416, minZ: -400, maxZ: 310.8 } };`);
  it('the shortest ride of the four, never round the town for a place up the same street', () => {
    const r = J(ctx, `const a = { x: -166, z: 124 }, b = { x: -168, z: -57 }, q = laKuberPlan(W, a, b); return { len: q && q.len };`);
    assert.ok(r.len > 60 && r.len < 260, JSON.stringify(r));   // (it was over 900)
  });
  // (the park: list 10 of the early count)
  it('reckoned as long as it was played, a third off at most', () => {
    const r = J(ctx, `return laKuberSeconds(W, { x: 274.6, z: 128.5 }, { x: -53, z: 209 }, laKuberPlan(W, { x: 274.6, z: 128.5 }, { x: -53, z: 209 }));`);
    assert.ok(r > 142 * 0.67 && r < 142 * 1.33, `${r} s for the park, played 142 s`);
  });
  it('not for a way he is quicker on foot, now and then for a far one', () => {
    const r = J(ctx, `Math.random = () => 0.1; const a = { x: 274.6, z: 128.5 }, park = laKuberWorth(W, a, { x: -53, z: 209 }, 402), short = laKuberWorth(W, a, { x: 270, z: 20 }, 110), b = { x: -166, z: 124 }, c = { x: 275, z: 129 }, q = laKuberPlan(W, b, c), s = laKuberSeconds(W, b, c, q) * LA_KUBER_WISH.feet / LA_KUBER_WISH.slower;
      const far = laKuberWorth(W, b, c, s + 5), near = laKuberWorth(W, b, c, s - 5); Math.random = () => 0.9; return { park, short, far, near, no: laKuberWorth(W, b, c, s + 5) };`);
    assert.deepEqual(r, { park: false, short: false, far: true, near: false, no: false });
  });
});
describe('what he says about his food', () => {
  it('breakfast, lunch and dinner by the hour; fish tacos are not one', () => {
    assert.deepEqual(J(city(), `return [7.2, 12, 16, 19].map(laMealNow).concat(laOneFood('Fish tacos'), laOneFood('Garden salad'));`), ['breakfast', 'lunch', 'snack', 'dinner', 'Fish tacos, please.', 'One garden salad, please.']);
  });
});
it('film lamps are light, not drawn cones', () => { for (const f of ['lastudio', 'laclip']) assert.doesNotMatch(fs.readFileSync(path.join(__dirname, '..', 'js', f + '.js'), 'utf8'), /beamMat/); });
describe('the evenings: paving, ways, lamps, coaster', () => {
  it('a plaza ends at the kerb of the streets round it', () => {
    const r = J(city(), `const S = laStreetsPlan(), W = { streets: S }, H = LA_ROAD_HALF, at = (a, b, c, d) => laToKerb(W, { x0: laSheet(a, 0).x, x1: laSheet(b, 0).x, z0: laSheet(0, c).z, z1: laSheet(0, d).z });
      const roads = [...S.hs.map(s => [s.a, s.b, s.z - H, s.z + H]), ...S.vs.map(s => [s.x - H, s.x + H, s.a, s.b])], lap = q => roads.filter(([a, b, c, d]) => Math.min(b, q.x1) - Math.max(a, q.x0) > 0.01 && Math.min(d, q.z1) - Math.max(c, q.z0) > 0.01).length;
      const raw = { x0: laSheet(1250, 0).x, x1: laSheet(1590, 0).x, z0: laSheet(0, 445).z, z1: laSheet(0, 820).z }; return { raw: lap(raw), n: lap(at(1250, 1590, 445, 820)), s: lap(at(1250, 1590, 880, 1170)), w: at(1250, 1590, 445, 820) };`);
    assert.ok(r.raw > 0, 'the paving as the plan has it lies over a road'); assert.equal(r.n, 0); assert.equal(r.s, 0); assert.ok(r.w.x1 - r.w.x0 > 130, JSON.stringify(r.w));
  });
  it('from the sidewalk he starts at a point of the street, not at a nearer one behind a wall', () => {
    const r = J(city(), `laWalkKind = (W, x) => (x < -138 ? 1 : 0); const nodes = [{ x: -108, z: -8, y: LA_CURB }, { x: -141, z: 26, y: LA_CURB }], W = { walkMap: {}, nav: { nodes } }; return [laNavNearest(W, -143, -19).x, laNavFrom(W, -143, -19).x, laNavFrom(W, -120, -19).x];`);
    assert.deepEqual(r, [-108, -141, -108]);
  });
  it('a coaster car is open where he sits: its bench under him, as long as the cars stand apart', () => {
    const f = fs.readFileSync(path.join(__dirname, '..', 'assets/models/la-vehicles/coaster-car.glb')), j = JSON.parse(f.toString('utf8', 20, 20 + f.readUInt32LE(12)));
    const P = j.nodes.filter(n => n.mesh !== undefined && !/Far|Dist|Shade|LOD/i.test(n.name)).flatMap(n => j.meshes[n.mesh].primitives.map(p => j.accessors[p.attributes.POSITION])), lo = [0, 1, 2].map(k => Math.min(...P.map(a => a.min[k]))), hi = [0, 1, 2].map(k => Math.max(...P.map(a => a.max[k])));
    assert.ok(hi[0] - lo[0] < 1.70 && hi[0] - lo[0] > 1.5, 'length ' + (hi[0] - lo[0])); assert.ok(hi[2] - lo[2] < 1.2 && hi[1] > 1.1 && hi[1] < 1.2, JSON.stringify([lo, hi]));
  });
});
it('every street light reaches out over its road, and Sunset Boulevard has its own', () => {
  const r = J(city(), `laPalms = () => {}; laStreetLamps = () => {}; globalThis.laM = v => v * LA_U; const W = { streets: laStreetsPlan() }; laBuildStreetTrees(W);
    const d = LA_STREETS.diag[0], a = laSheet(...d.a), b = laSheet(...d.b), seg = (p, q, r) => { const l2 = (q.x - p.x) ** 2 + (q.z - p.z) ** 2, t = Math.max(0, Math.min(1, ((r.x - p.x) * (q.x - p.x) + (r.z - p.z) * (q.z - p.z)) / l2)); return Math.hypot(p.x + (q.x - p.x) * t - r.x, p.z + (q.z - p.z) * t - r.z); };
    const S = [...W.streets.hs.map(s => [{ x: s.a, z: s.z }, { x: s.b, z: s.z }]), ...W.streets.vs.map(s => [{ x: s.x, z: s.a }, { x: s.x, z: s.b }]), [a, b]], off = p => Math.min(...S.map(s => seg(s[0], s[1], p))), H = LA_ROAD_HALF;
    const bad = W.lampSpots.filter(p => !(off(p) > H && off({ x: p.x + Math.cos(p.r) * 3, z: p.z - Math.sin(p.r) * 3 }) < off(p) - 2.9)).length, sun = W.lampSpots.filter(p => seg(a, b, p) < H + 1 && p.z < b.z - 20);
    const gapWest = S.slice(0, -1).map(([p, q]) => { const l = Math.hypot(q.x - p.x, q.z - p.z); let worst = 0; for (let t = 12; t < l - 12; t += 4) { const o = { x: p.x + (q.x - p.x) * t / l, z: p.z + (q.z - p.z) * t / l }; worst = Math.max(worst, Math.min(...W.lampSpots.map(k => Math.hypot(k.x - o.x, k.z - o.z)))); } return Math.round(worst); });
    return { gapWest, n: W.lampSpots.length, bad, sun: sun.length, len: Math.hypot(b.x - a.x, b.z - a.z), gap: Math.min(...sun.map(p => Math.min(...W.palmSpots.map(q => Math.hypot(p.x - q.x, p.z - q.z))))) };`);
  assert.ok(r.n > 20, JSON.stringify(r)); assert.equal(r.bad, 0, JSON.stringify(r)); assert.ok(r.sun >= r.len / 45, JSON.stringify(r)); assert.ok(Math.max(...r.gapWest) < 62, 'no stretch of a street without a light: ' + r.gapWest); assert.ok(r.gap > 3, JSON.stringify(r));
});
describe('the studio rooms: notice, scarf, roof (BUG-740)', () => {
  const read = f => fs.readFileSync(path.join(__dirname, '..', 'js', f + '.js'), 'utf8'), cut = (s, a) => { const i = s.indexOf(a); assert.ok(i >= 0, a); return s.slice(i, s.indexOf('\n    }\n', i) + 6); };
  it('a roof taken off for the lens still throws its shadow, and is no wall or thing of its own', async () => {
    const THREE = await import('three'), src = read('lashops'), show = src.match(/^function laShellShow.*$/m)[0];
    const { laShellShow } = new Function('THREE', 'LA_LAYER', `${cut(src, 'function laShellShade(o)')}\n${show}\nreturn { laShellShow };`)(THREE, 3);
    const g = new THREE.Group(), roof = new THREE.Group(), lid = new THREE.Mesh(new THREE.BoxGeometry(10, 0.4, 8), new THREE.MeshStandardMaterial()), glass = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.3 }));
    g.position.set(50, 0, 20); g.rotation.y = 1; lid.position.y = 6; glass.position.y = 20; roof.add(lid, glass); g.add(roof);
    const r = { roof }, casts = () => { const out = []; g.traverseVisible(o => { if (o.isMesh && o.castShadow) out.push(o); }); return out; };
    laShellShow(r, true); assert.equal(g.children.length, 1, 'nothing made while it is on');
    laShellShow(r, false); assert.equal(roof.visible, false); assert.equal(roof.userData.solidKept, true);
    const [s] = casts(); assert.ok(s && !s.material.colorWrite && !s.material.depthWrite && s.layers.isEnabled(3), 'an unseen one throws the shadow');
    s.geometry.computeBoundingBox(); assert.deepEqual(s.geometry.boundingBox.max.toArray().map(v => +v.toFixed(3)), [5, 6.2, 4]);
    const hits = []; s.raycast(null, hits); assert.equal(hits.length, 0); assert.equal(s.userData.keloStandIn, true);
    laShellShow(r, true); assert.equal(casts().length, 0); laShellShow(r, false); assert.equal(casts().length, 1); assert.equal(g.children.length, 2, 'one, made once');
  });
  it('the scarf is soft cotton: a band that hangs over both hands, and a ring round his neck', () => {
    const size = n => { const f = fs.readFileSync(path.join(__dirname, '..', 'assets/models/items', n)), j = JSON.parse(f.toString('utf8', 20, 20 + f.readUInt32LE(12))), A = j.meshes.flatMap(m => m.primitives.map(p => j.accessors[p.attributes.POSITION])); return [0, 1, 2].map(k => [Math.min(...A.map(a => a.min[k])), Math.max(...A.map(a => a.max[k]))]); };
    const b = size('neck-scarf.glb'), w = size('neck-scarf-worn.glb'), len = b[0][1] - b[0][0];
    assert.ok(len * 1.6 > 0.72 && len * 1.6 < 1, 'long enough for both hands, no longer than its place on the shelf: ' + len); assert.ok(b[1][0] >= -1e-6 && b[1][1] < 0.02, 'flat on the shelf');
    assert.ok(w[0][1] * 1.6 > 0.22 && w[0][1] * 1.6 < 0.27, 'round his neck'); assert.ok(w[2][1] > -w[2][0], 'the knot in front');
    const s = read('lashops'); assert.match(cut(s, 'function laNeckScarf'), /surfaceMaterial\('cotton'/); assert.match(read('lastudio'), /laNeckScarf\(w, true\)/);
  });
  it('a casting notice has a back', () => assert.match(cut(read('lastudio'), 'function laOfficeProps(oi, ow)'), /new THREE\.Mesh\(n\.geometry, paper\)/));
});
it('a headlamp light shines from before the nose of its car, not from inside it on its own front', () => {
  const src = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');
  for (const [f, k] of [['latraffic.js', 'LA_CAR_SPOT'], ['lalife.js', 'LA_KUBER_SPOT']]) { const s = src(f); assert.ok(+new RegExp('const ' + k + ' = \\{[^}]*ahead: ([\\d.]+)').exec(s)[1] >= 0.2, f); assert.ok(s.includes('L / 2 + ' + k + '.ahead')); assert.doesNotMatch(s, /position\.set\(S?\.?L \/ 2 - 0\.1/); }
});
