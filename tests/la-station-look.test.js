'use strict';
// LA Station after the owner's drawing: the game's numbers are the models' (tools/blender/la-station/plan.json), the models have
// the drawing's sizes, and every way on foot meets the platforms, the stairs and the hall
const { it, describe } = require('node:test'); const assert = require('node:assert/strict'); const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const plan = JSON.parse(rd('tools/blender/la-station/plan.json')), src = rd('js/lastation.js');
const H = vm.runInNewContext('(' + src.match(/const LA_STATION_HALL = (\{[\s\S]*?\n\});/)[1] + ')');
const glb = n => { const b = fs.readFileSync(path.join(ROOT, `assets/models/la-station/${n}.glb`)), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()); const box = {};
  j.meshes.forEach(m => m.primitives.forEach(p => { const a = j.accessors[p.attributes.POSITION], k = m.name; const q = box[k] = box[k] || { lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] }; for (let i = 0; i < 3; i++) { q.lo[i] = Math.min(q.lo[i], a.min[i] * 1.6); q.hi[i] = Math.max(q.hi[i], a.max[i] * 1.6); } })); return box; };
const laHalf = z => z <= plan.bow.z ? plan.bow.a : plan.bow.a * Math.sqrt(Math.max(0, 1 - ((z - plan.bow.z) / plan.bow.b) ** 2));
const near = (a, b, d, m) => assert.ok(Math.abs(a - b) <= d, `${m}: ${a} and not ${b}`);
const P0 = (b, k) => Object.entries(b).filter(([n]) => n.startsWith(k + '__')).reduce((a, [, q]) => ({ lo: a.lo.map((v, i) => Math.min(v, q.lo[i])), hi: a.hi.map((v, i) => Math.max(v, q.hi[i])) }), { lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] });
// Every triangle of a model in game units: [{ part, t: [[x, y, z] x 3] }]
const tris = n => { const raw = fs.readFileSync(path.join(ROOT, `assets/models/la-station/${n}.glb`)), jl = raw.readUInt32LE(12), j = JSON.parse(raw.subarray(20, 20 + jl).toString()), bin = raw.subarray(28 + jl), out = [];
  for (const m of j.meshes) for (const p of m.primitives) { const a = j.accessors[p.attributes.POSITION], v = j.bufferViews[a.bufferView], o = (v.byteOffset || 0) + (a.byteOffset || 0), i = j.accessors[p.indices], w = j.bufferViews[i.bufferView], q = (w.byteOffset || 0) + (i.byteOffset || 0), big = i.componentType === 5125;
    const at = k => { const e = big ? bin.readUInt32LE(q + k * 4) : bin.readUInt16LE(q + k * 2); return [0, 1, 2].map(c => bin.readFloatLE(o + e * (v.byteStride || 12) + c * 4) * 1.6); };
    for (let k = 0; k < i.count; k += 3) out.push({ part: m.name.split('__')[0], t: [at(k), at(k + 1), at(k + 2)] }); } return out; };
describe('LA Station', () => {
  it('the roof (sheet A-105) from above: one rectangle, four corners, straight edges; it rises to both ends and hangs lowest over the hall', () => {
    const T = tris('hall').filter(q => /^(band|beams|bentskin|bentvault|bay)$/.test(q.part)), x0 = -H.eave, x1 = H.roof.east, z0 = -H.len / 2 - H.roofNorth, z1 = H.len / 2 + H.roofSouth, V = T.flatMap(q => q.t);
    V.forEach(p => assert.ok(p[0] > x0 - 0.1 && p[0] < x1 + 0.1 && p[2] > z0 - 0.1 && p[2] < z1 + 0.1, `nothing out of the rectangle: ${p}`));
    [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].forEach(c => assert.ok(V.some(p => Math.hypot(p[0] - c[0], p[2] - c[1]) < 0.12), `a corner at ${c}`));
    const skin = T.filter(q => q.part === 'bentskin').flatMap(q => q.t), y = z => { const l = skin.filter(p => Math.abs(p[2] - z) < 1.6); return l.reduce((a, p) => a + p[1], 0) / l.length; };
    near(y(H.roofDip), H.roofLow, 0.3, 'lowest'); assert.ok(y(z0) > H.roofLow + 4 && y(z1) > H.roofLow + 8, 'up at both ends');
  });
  it('no rain falls into the hall: panes, clear strips and the bay cover the whole rectangle, and the bent glass goes up to them', () => {
    const T = tris('hall'), roof = T.filter(q => /^(bentskin|bentvault)$/.test(q.part) || (q.part === 'bay')), side = (a, b, x, z) => (b[0] - a[0]) * (z - a[2]) - (b[2] - a[2]) * (x - a[0]);
    const over = (x, z) => roof.some(({ t: [a, b, c] }) => { const p = side(a, b, x, z), q = side(b, c, x, z), r = side(c, a, x, z); return (p >= -1e-6 && q >= -1e-6 && r >= -1e-6) || (p <= 1e-6 && q <= 1e-6 && r <= 1e-6); });
    for (let x = -H.eave + 0.3; x < H.roof.east - 0.2; x += 0.93) for (let z = -H.len / 2 - H.roofNorth + 0.3; z < H.len / 2 + H.roofSouth - 0.2; z += 1.07) assert.ok(over(x, z), `open over ${x.toFixed(1)}, ${z.toFixed(1)}`);
    const under = T.filter(q => q.part === 'bentunder').flatMap(q => q.t), glass = T.filter(q => q.part === 'bentglass').flatMap(q => q.t).filter(p => p[1] > 5 && p[0] > H.roof.band + 0.4);
    glass.forEach(p => { const l = under.map(q => [Math.abs(q[2] - p[2]), q[1]]).sort((a, b) => a[0] - b[0]).slice(0, 2); assert.ok(p[1] < Math.max(...l.map(q => q[1])) + 0.4 && p[1] > Math.min(...l.map(q => q[1])) - 0.8, `up to the panes: ${p}`); });
  });
  it('nothing of the hall floats: every piece touches another, down to the ground', () => {
    const T = tris('hall'), key = p => p.map(v => Math.round(v * 500)).join(), up = T.map((_, i) => i), top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, at = new Map();
    T.forEach((q, i) => q.t.forEach(p => { const k = q.part + key(p); if (at.has(k)) up[top(i)] = top(at.get(k)); else at.set(k, i); }));
    const B = new Map(); T.forEach((q, i) => { const k = top(i), b = B.get(k) || B.set(k, { part: q.part, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] }).get(k); q.t.forEach(p => p.forEach((v, c) => { b.lo[c] = Math.min(b.lo[c], v); b.hi[c] = Math.max(b.hi[c], v); })); });
    const L = [...B.values()], on = L.filter(b => b.lo[1] < 0.2), left = new Set(L.filter(b => b.lo[1] >= 0.2)); while (on.length) { const a = on.pop(); for (const b of left) if ([0, 1, 2].every(c => a.lo[c] < b.hi[c] + 0.03 && a.hi[c] > b.lo[c] - 0.03)) { left.delete(b); on.push(b); } }
    assert.deepEqual([...left].map(b => `${b.part} at ${b.lo.map(v => v.toFixed(1))}`), []);
  });
  it('three chandeliers in the hall: each on a beam, round, clear of the bay, the bent glass, the gallery and heads', () => {
    const C = H.chandeliers, T = tris('hall'), V = p => T.filter(q => p.test(q.part)), B = V(/^bentlight$/).flatMap(q => q.t), beams = V(/^beams$/), at = 1, r = Math.max(...B.map(p => Math.hypot(p[0] - C.x, p[2] - C.z[at]))), low = C.y[at] - Math.min(...B.map(p => p[1]));
    assert.ok(2 * r / 1.6 > 3 && 2 * r / 1.6 < 4.4, `${(2 * r / 1.6).toFixed(2)} m across`); assert.ok(low / 1.6 > 3 && low / 1.6 < 4.5, `${(low / 1.6).toFixed(2)} m of drop`);
    const bay = V(/^bay$/).flatMap(q => q.t).filter(p => p[0] < H.roof.bay[0] * 50.8 / 30 - H.eave + 1);
    C.z.forEach((z, i) => { const k = C.k[i], side = (a, b, x, w) => (b[0] - a[0]) * (w - a[2]) - (b[2] - a[2]) * (x - a[0]);
      const over = beams.filter(({ t: [a, b, c] }) => { const p = side(a, b, C.x, z), q = side(b, c, C.x, z), s = side(c, a, C.x, z); return (p > 0 && q > 0 && s > 0) || (p < 0 && q < 0 && s < 0); }).map(({ t: [a, b, c] }) => { const d = side(a, b, c[0], c[2]), u = side(b, c, C.x, z) / d, v = side(c, a, C.x, z) / d; return u * a[1] + v * b[1] + (1 - u - v) * c[1]; });
      near(Math.min(...over), C.y[i], 0.06, `the underside of a beam over number ${i}`);
      assert.ok(C.y[i] - low * k > 9.5, 'high over the floor'); assert.ok(C.x + r * k < H.bow.cx + laHalf(z + r * k) - 0.5 && C.x - r * k > H.bow.cx - laHalf(z + r * k) + 0.5, 'clear of the glass'); assert.ok(z - r * k > -17.3 + 5, 'clear of the gallery');
      if (i) assert.ok(z - C.z[i - 1] > r * (k + C.k[i - 1]) + 3, 'room between them'); });
    const top = Math.max(...B.filter(p => Math.hypot(p[0] - C.x, p[2] - C.z[at]) > 0.6).map(p => p[1])); assert.ok(top < Math.min(...bay.filter(p => Math.abs(p[2] - C.z[at]) < 6).map(p => p[1]).concat(99)) - 0.5, 'under the bay');
  });
  it('large panes: three to a bay in front and round the bend, and two cross beams', () => {
    const T = tris('hall').filter(q => q.part === 'frame'), at = y => { const Z = new Set(); T.forEach(({ t }) => { const lo = Math.min(...t.map(p => p[1])), hi = Math.max(...t.map(p => p[1])); if (lo < y && hi > y && t.every(p => Math.abs(p[0]) < 0.13)) Z.add(Math.round(t.reduce((a, p) => a + p[2], 0) / 3 * 2) / 2); }); return [...Z].sort((a, b) => a - b); };
    const bars = at(13.5).filter((z, i, a) => !i || z - a[i - 1] > 0.6); assert.ok(bars.length >= 10 && bars.length <= 14, `bars and posts in front: ${bars}`); bars.slice(1).forEach((z, i) => assert.ok(z - bars[i] < 5 && z - bars[i] > 1.9, `a pane from ${bars[i]} to ${z}`));
    const long = T.filter(({ t }) => t.every(p => p[1] > 9.5 && p[1] < 15.4) && Math.max(...t.map(p => p[2])) - Math.min(...t.map(p => p[2])) > 1 && t.every(p => p[0] < 1 && p[2] > 0)); assert.equal(long.length, 0, 'no third cross bar');
  });
  it('the glass is clear from inside and from the platforms, by day and after dark, and golden from the street', () => {
    const m = { opacity: 0.44, emissiveIntensity: 0.34 }, n = { mat: m, on: 0.34 }, W = { nightMats: [n], ticks: [] }, c = { LA_STATION_HALL: H, laStationMaterials: () => ({ glass: m }), LA_ORIGIN: { x: 12000, z: 0 }, camera: { position: { x: 0, y: 3, z: 0 } }, dark: 1, skyDarkness: () => c.dark, Math };
    vm.createContext(c); vm.runInContext(src.match(/function laHallHalf.*/)[0] + src.match(/const LA_GLASS_IN[\s\S]*?\n    \}\n/)[0] + ';this.f = laStationGlassFrame;', c); c.f(W, { x0: 300, cz: 130 });
    const at = (x, z, dark) => { Object.assign(c.camera.position, { x: 12300 + x, z: 130 + z }); c.dark = dark; for (let i = 0; i < 200; i++) W.ticks[0](0, 1 / 60); return [+m.opacity.toFixed(3), +n.on.toFixed(3)]; };
    assert.deepEqual(at(15, 0, 1), [0.12, 0.02]); assert.deepEqual(at(-20, 0, 1), [0.44, 0.34]); assert.deepEqual(at(15, 0, 0), [0.13, 0.02]); assert.deepEqual(at(-20, 0, 0), [0.44, 0.34]); c.camera.position.y = 11; assert.deepEqual(at(35, -10, 0), [0.13, 0.02], 'the platform'); c.camera.position.y = 3; assert.deepEqual(at(35, -10, 0), [0.44, 0.34], 'the street beneath it'); assert.deepEqual(at(2, 24, 1), [0.44, 0.34], 'outside the bend');
  });
  it('the game and the models share their numbers', () => {
    const L = plan.line, same = (a, b, at) => { for (const k of Object.keys(a)) { const p = b[k]; if (p === undefined) continue; if (typeof a[k] === 'object') same(a[k], p, at + k + '.'); else assert.equal(a[k], p, at + k); } };
    same(H, plan, ''); same(H, L, 'line.');
    const m = rd('js/lamap.js'); assert.equal(+m.match(/LA_RAIL_Y = ([\d.]+)/)[1], L.rail); assert.equal(+m.match(/LA_RAIL_FALL = \{ z: [\d.]+, k: ([\d.]+)/)[1], L.fall);
  });
  it('the hall: low in the north, 15.4 m at its peak, the letters 1.4 m high, in their natural width and one behind the other', () => {
    const b = glb('hall'), top = Math.max(...Object.values(b).map(q => q.hi[1])); near(top / 1.6, 15.4, 0.2, 'peak (m)');
    near(P0(b, 'band').lo[1] > 12.75 ? 1 : 0, 1, 0, 'clear over the footbridge');
    const l = b.letters__st_letters; near((l.hi[1] - l.lo[1]) / 1.6, 1.44, 0.06, 'letters (m)'); assert.ok(l.lo[2] < -13 && l.hi[2] > 7); assert.ok(l.hi[0] - l.lo[0] < 0.35, 'slim');
    near(b.columns__st_steel.lo[1], 0, 0.05, 'the columns stand on the ground');
  });
  it('the line: platforms level with the train floor, 2.7 m clear under the girders, the stairs 32 even risers', () => {
    const b = glb('line'); near(b.platform__st_platform.hi[1], 9, 0.01, 'platform'); assert.ok(b.girders__st_girder.lo[1] <= 0.01, 'the front stair post stands on the ground'); near(b.piers__st_concrete.lo[1], 0, 0.01, 'piers');
    const under = plan.line.rail - 0.5 - 2.35; assert.ok(under / 1.6 >= 2.7, `clear under the girders ${under / 1.6} m`);
    const r = (9 - H.ground) / H.risers / 1.6; assert.ok(r > 0.15 && r < 0.18, `riser ${r}`); near(H.tread / 1.6, 0.28, 1e-9, 'tread');
    const c = { LA_STATION_HALL: H, LA_PLATFORM_Y: 9 }; vm.runInNewContext(src.match(/function laStationStairPoints[\s\S]*?\n    \}/)[0] + ';this.f = laStationStairPoints;', c);
    const p = c.f(0, 0, 1); assert.equal(p.length, 34); near(p[1].y, 9, 1e-9, 'level to the edge'); near(p[0].y, 9, 1e-9, 'top'); near(p[p.length - 1].y, 0.15, 1e-9, 'foot');
    for (let i = 1; i < p.length; i++) assert.ok(p[i - 1].y - p[i].y < 0.30 && p[i - 1].y >= p[i].y - 1e-9, `step ${i}`);
  });
  it('the south end is one bent sheet of glass: no corner in it, floor to roof, and the walk map keeps him out of it', () => {
    const b = glb('hall').bentglass__st_glass, B = plan.bow; near(b.lo[0], 0, 0.02, 'from the front'); near(b.hi[0], B.cx + B.a, 0.02, 'to the platform'); near(b.hi[2], B.z + B.b, 0.02, 'as far as it bows'); assert.ok(b.lo[1] < 0.5 && b.hi[1] > 20, 'floor to roof');
    const raw = fs.readFileSync(path.join(ROOT, 'assets/models/la-station/hall.glb')), jl = raw.readUInt32LE(12), j = JSON.parse(raw.subarray(20, 20 + jl).toString()), bin = raw.subarray(28 + jl), m = j.meshes.find(q => /^bentglass/.test(q.name)).primitives[0].attributes;
    const vec = k => { const a = j.accessors[k], v = j.bufferViews[a.bufferView], o = (v.byteOffset || 0) + (a.byteOffset || 0); return Array.from({ length: a.count }, (_, i) => [0, 1, 2].map(c => bin.readFloatLE(o + i * (v.byteStride || 12) + c * 4))); };
    const N = vec(m.NORMAL), P = vec(m.POSITION), pts = P.map((p, i) => ({ t: Math.atan2(p[2] * 1.6 - B.z, B.cx - p[0] * 1.6), n: N[i] })).sort((p, q) => p.t - q.t);
    for (let i = 1; i < pts.length; i++) { const d = Math.abs(pts[i].n[0] * pts[i - 1].n[0] + pts[i].n[1] * pts[i - 1].n[1] + pts[i].n[2] * pts[i - 1].n[2]); assert.ok(d > Math.cos(4 * Math.PI / 180), `it turns ${(Math.acos(Math.min(1, d)) * 57.3).toFixed(1)} degrees at once`); }
    const c = { LA_STATION_HALL: H }; vm.runInNewContext(src.match(/function laHallBow.*/)[0] + src.match(/function laHallHalf.*/)[0] + ';this.f = laHallBow; this.h = laHallHalf;', c);
    c.f(40).forEach(p => near(Math.abs(p.x - B.cx), c.h(p.z), 1e-6, 'the two say the same curve'));
  });
  it('the train stands where the drawing has it, on straight and level track beside its platform', () => {
    const L = plan.line, T = 2 * 35.8 + 0.8, nose = H.stop + T / 2; near(nose, 57, 0.1, 'its nose'); assert.ok(nose < H.z1 && nose < L.fallAt && H.stop - T / 2 > H.z0, 'the platform is longer than the train');
    const m = rd('js/lamap.js'); near(+m.match(/LA_RAIL_FALL = \{ z: ([\d.]+)/)[1], L.fallAt + 131.26, 0.01, 'the fall begins where the model has it');
  });
  it('the lifts: from floor to floor at 1 m/s at most, no door open while the car moves', () => {
    const c = {}; vm.runInNewContext(src.match(/const LA_STATION_LIFT = .*/)[0] + src.match(/function laStationLiftAt[\s\S]*?\n    \}/)[0] + ';this.f = laStationLiftAt;', c);
    let was = c.f(0), low = 1, high = 0; for (let t = 0.1; t < 140; t += 0.1) { const q = c.f(t), v = Math.abs(q.y - was.y) * (9 - H.ground) / 1.6 / 0.1; assert.ok(v < 1.05, `${v} m/s`); if (v > 1e-6) assert.ok(q.low < 1e-6 && q.high < 1e-6, 'shut'); if (q.low > 1e-6) assert.equal(q.y, 0); if (q.high > 1e-6) assert.ok(q.y > 1 - 1e-9); low = Math.min(low, q.y); high = Math.max(high, q.y); was = q; }
    assert.ok(low === 0 && high === 1); const b = glb('line'); near(b.cab__st_white.hi[1] - 0.16, 3.7, 0.01, 'car (inside, 2.3 m)');
  });
  it('the taxi lane: 3.5 m wide, the rank 2.5 m for three taxis, level with the pavement where he crosses it', () => {
    const C = H.court, b = glb('court'); near((C.east - C.west) / 1.6, 3.5, 0.01, 'lane (m)'); near((C.rankEast - C.east) / 1.6, 2.5, 0.01, 'rank (m)'); assert.equal(C.taxis.length, 3); C.taxis.slice(1).forEach((z, i) => assert.ok(z - C.taxis[i] > 7.68 + 0.8, 'room between two taxis'));
    near(b.lane__st_asphalt.lo[1], C.road, 0.001, 'road'); near(b.paving__st_paving.hi[1], C.top, 0.001, 'plaza');
    const c = { LA_STATION_HALL: H, laHallAt: () => ({ x0: 0, cz: 0 }) }; vm.runInNewContext(src.match(/function laCourtY[\s\S]*?\n    \}/)[0] + ';this.f = laCourtY;', c);
    const x = (C.west + C.east) / 2; near(c.f(x, 0), C.top, 1e-9, 'the crossing'); near(c.f(x, 30), C.road, 1e-9, 'the lane'); near(c.f((C.west + C.street) / 2, C.in), C.top, 1e-9, 'over the pavement'); near(c.f(-40, 0), C.road, 1e-9, 'the street');
    let y = c.f(x, -40); for (let z = -40; z < 40; z += 0.1) { const n = c.f(x, z); assert.ok(Math.abs(n - y) < 0.012, 'no step'); y = n; }
  });
  it('the way up inside: stair 3 m wide with a landing half way, escalator with 1.0 m steps at 30 degrees, both level with hall and platform', () => {
    const U = H.up, w = rd('js/lastationway.js'), c = { LA_STATION_HALL: H, Math }; vm.runInNewContext('let laEscLineAt = null;' + w.match(/function laEscLine[\s\S]*?\n    \}/)[0] + w.match(/function laStationUpSteps[\s\S]*?\n    \}/)[0] + w.match(/const LA_ESC = .*/)[0] + '\n' + w.match(/function laEscGone.*/)[0] + '\n;this.L = laEscLine(); this.S = laStationUpSteps(); this.E = LA_ESC; this.gone = laEscGone;', c);
    const S = c.S, L = c.L, r = 8.7 / U.risers; near((U.x1 - U.x0) / 1.6, 3, 0.07, 'the stair (m)'); assert.ok(r / 1.6 > 0.15 && r / 1.6 < 0.18, 'riser'); assert.equal(S.length, 30); near(S[0].y - r, plan.floor, 1e-9, 'foot'); near(S[29].y + r, plan.platform, 1e-9, 'head'); near(S[29].z - S[29].w / 2, U.head, 1e-6, 'up to the landing');
    S.slice(1).forEach((p, i) => near(p.y - S[i].y, r, 1e-9, 'even')); near(S[15].w / 1.6, 1.5, 1e-9, 'landing half way (m)');
    near(U.esc.half * 2 / 1.6, 1, 1e-9, 'steps (m)'); near(L.at(0).y, plan.floor, 1e-9, 'below'); near(L.at(L.len).y, plan.platform, 1e-9, 'above'); near(L.at(L.len).z, U.head, 1e-9, 'upper comb'); near(L.at(0).z, L.comb, 1e-9, 'lower comb');
    for (let s = 0.02; s < L.len; s += 0.02) { const a = L.at(s - 0.02), b = L.at(s); near(Math.hypot(b.z - a.z, b.y - a.y), 0.02, 2e-4, `no jump at ${s.toFixed(2)}`); assert.ok(Math.atan2(b.y - a.y, a.z - b.z) < Math.PI / 6 + 0.02, 'never steeper than 30 degrees'); }
    near(c.gone(60) - c.gone(59), 0.8, 1e-9, '0.5 m/s'); near(c.gone(c.E.UP_S), c.E.V * c.E.UP_S / 2, 1e-9, 'no jump as it gets up to speed');
    const T = tris('way'), step = T.filter(q => q.part === 'step').flatMap(q => q.t); near((Math.max(...step.map(p => p[0])) - Math.min(...step.map(p => p[0]))) / 1.6, 1, 0.001, 'the model of a step (m)');
    const belt = T.filter(q => q.part === 'belt').flatMap(q => q.t); near(Math.max(...belt.map(p => p[1])) - plan.platform, 1.5, 0.02, 'belts 0.94 m over the steps');
  });
  it('the doors up there: two leaves close the opening, go aside clear of the frame, and the way through is 1.8 m wide', () => {
    const w = rd('js/lastationway.js'), D = vm.runInNewContext('(' + w.match(/const LA_SLIDE = (\{.*?\});/)[1] + ')'), leaf = tris('way').filter(q => q.part === 'slide').flatMap(q => q.t), half = Math.max(...leaf.map(p => p[2])), W = H.up.door.w;
    assert.ok(2 * half >= W / 2, 'they meet'); assert.ok(2 * D.go / 1.6 > 1.75, 'wide enough'); near(H.upperDoor.z1 - H.upperDoor.z0, W, 1e-9, 'the gallery\'s end has the same');
    const F = tris('hall').filter(q => q.part === 'frame').flatMap(q => q.t).filter(p => p[0] > 30 && p[1] > 9.3 && p[1] < 12.8); assert.ok(Math.min(...F.map(p => p[0])) > D.x + Math.max(...leaf.filter(p => Math.abs(p[2]) < half - 0.3).map(p => p[0])), 'the leaves pass before the posts');
    assert.ok(H.up.door.z + W / 4 + D.go + half < H.up.head - 0.45 + 0.02, 'open, they stand clear of the stair\'s rail');
  });
});
it('the floors of the hall and of the landing face up: every sheet of terrazzo is seen from above', () => {
  const raw = fs.readFileSync(path.join(ROOT, 'assets/models/la-station/inside.glb')), jl = raw.readUInt32LE(12), j = JSON.parse(raw.subarray(20, 20 + jl).toString()), bin = raw.subarray(28 + jl); let up = 0, down = 0;
  for (const m of j.meshes) for (const p of m.primitives) { if (!/terrazzo|paving|tactile/.test(j.materials[p.material].name)) continue;
    const g = (k, n) => { const a = j.accessors[k], v = j.bufferViews[a.bufferView], o = (v.byteOffset || 0) + (a.byteOffset || 0); return i => Array.from({ length: n }, (_, c) => (a.componentType === 5120 ? bin.readInt8(o + i * (v.byteStride || n) + c) / 127 : bin.readFloatLE(o + i * (v.byteStride || n * 4) + c * 4))); }, P = g(p.attributes.POSITION, 3), N = g(p.attributes.NORMAL, 3);
    for (let i = 0; i < j.accessors[p.attributes.POSITION].count; i++) { const y = P(i)[1] * 1.6, n = N(i)[1]; if (Math.abs(n) > 0.9 && (Math.abs(y - 0.302) < 0.001 || Math.abs(y - 9.002) < 0.001 || Math.abs(y - 9.004) < 0.001)) { if (n > 0) up++; else down++; } } }
  assert.ok(up > 60, `${up} corners`); assert.equal(down, 0);
});
it('one way up shut: he goes back only to where the ways part, and down by the stair from beyond the escalator', async () => {
  const w = rd('js/lastationway.js'), q = (x, ride) => ({ x, y: 0, z: 0, ...(ride ? { ride } : {}) }), went = [], c = { Math, indoorTrip: { pos: q(0) }, laWorld: { station: { stairDown: [q(100), q(101)] } }, shut: 0,
    laWalk: async pts => { for (const p of pts) { if (p.x === c.shut) throw Object.assign(new Error('shut'), { solid: true }); c.indoorTrip.pos = p; went.push(p.x); } },
    wayTry: async (L, f) => { for (const k of L) try { return await f(k); } catch (e) { if (!e.solid) throw e; } } };
  vm.runInNewContext(w.slice(w.indexOf('async function laStationWays')) + ';this.f = laStationWays;', c);
  const A = { pts: [q(1), q(2), q(3), q(4), q(5, true), q(6), q(7)] }, B = { pts: [q(1), q(2), q(3), q(20), q(21)] };
  c.shut = 4; await c.f([A, B]); assert.deepEqual(went.splice(0), [1, 2, 3, 20, 21]);
  c.shut = 7; assert.equal(await c.f([A, B]), B); assert.deepEqual(went.splice(0), [1, 2, 3, 4, 5, 6, 6, 100, 101, 3, 20, 21]);
});
it('the moving parts go by the names the game asks for: step, belt, leaf and glass sides, each mesh under its part', () => {
  const b = fs.readFileSync(path.join(ROOT, 'assets/models/la-station/way.glb')), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()), top = j.scenes[0].nodes.map(i => j.nodes[i]);
  assert.deepEqual(top.map(n => n.name).sort(), ['belt', 'sides', 'slide', 'step']); top.forEach(n => assert.ok(n.children.every(i => j.nodes[i].mesh !== undefined)));
  const w = rd('js/lastationway.js'); ['step', 'belt', 'slide'].forEach(k => assert.ok(w.includes(`make('${k}'`), k)); assert.ok(src.includes('/^(step|belt|slide)$/'), 'they are not laid out as things that stand still');
});
it('no post, bench or bin before the hall\'s two doors to platform 1', () => {
  const U = plan.up, h = plan.len / 2, doors = [[U.door.z - U.door.w / 2, U.door.z + U.door.w / 2], [plan.upperDoor.z0 - h, plan.upperDoor.z1 - h]], free = 1.2;
  const lit = fs.readFileSync(path.join(ROOT, 'tools/blender/la-station/laplatform.py'), 'utf8'), bench = [...lit.match(/BENCH = \[(.*?)\] \+/)[1].matchAll(/\(34\.2, (-?[\d.]+)\)/g)].map(m => +m[1]); assert.equal(bench.length, 3);
  const js = src.match(/\[\[n\.x, -40\.6\][^\n]*?\]\.forEach/)[0], own = [...js.matchAll(/\[n\.x, (-?[\d.]+)\]/g)].map(m => +m[1]); assert.deepEqual([...own].sort(), [...bench].sort(), 'the baked benches stand where the plain ones do');
  for (const [a, b] of doors) { for (const z of plan.line.postsSide) assert.ok(z + 0.21 < a - free || z - 0.21 > b + free, `post ${z} before ${a} to ${b}`); for (const z of bench) assert.ok(z + 2.6 < a - free || z - 1.2 > b + free, `bench ${z}`); }
  const posts = tris('line').filter(q => q.part === 'roofs' && q.t.every(p => Math.abs(p[0] - 34.2) < 0.22) && Math.min(...q.t.map(p => p[1])) < 9.1); assert.ok(posts.length > 20);
  for (const { t } of posts) for (const p of t) assert.ok(doors.every(([a, b]) => p[2] < a - free || p[2] > b + free), `the model's post at ${p[2]}`);
});
it('the old stair as it is baked lies where he walks: its steps and landing are js/labridge.js laBridgePlan\'s', () => {
  const py = fs.readFileSync(path.join(ROOT, 'tools/blender/la-station/mezz.py'), 'utf8'), n = k => +py.match(new RegExp(k))[1], br = fs.readFileSync(path.join(ROOT, 'js/labridge.js'), 'utf8');
  assert.equal(n('SZ, SW2, TR, NA, NB_, REST = (-?[\\d.]+)'), +(-plan.len / 2 + +br.match(/z2 = hall\.z0 \+ ([\d.]+)/)[1]).toFixed(3)); const q = br.match(/n1: (\d+), n2: (\d+), rise: r2, land: ([\d.]+)/).slice(1).map(Number);
  assert.deepEqual(py.match(/= -16\.1, 1\.92 \/ 2, ([\d.]+), (\d+), (\d+), ([\d.]+)/).slice(1).map(Number), [0.448, q[0], q[1], q[2]]);
});
describe('LA Station, the flaws found on its sheet stay cured', () => {
  const raw = fs.readFileSync(path.join(ROOT, 'assets/models/la-station/inside.glb')), jl = raw.readUInt32LE(12), j = JSON.parse(raw.subarray(20, 20 + jl).toString()), bin = raw.subarray(28 + jl), T = [];
  for (const m of j.meshes) for (const p of m.primitives) {
    const a = j.accessors[p.attributes.POSITION], v = j.bufferViews[a.bufferView], o = (v.byteOffset || 0) + (a.byteOffset || 0), i = j.accessors[p.indices], w = j.bufferViews[i.bufferView], q = (w.byteOffset || 0) + (i.byteOffset || 0), big = i.componentType === 5125, what = j.materials[p.material].name.replace(/^st:/, '').replace(/\.\d+$/, '');
    const at = k => { const e = big ? bin.readUInt32LE(q + k * 4) : bin.readUInt16LE(q + k * 2); return [0, 1, 2].map(c => bin.readFloatLE(o + e * (v.byteStride || 12) + c * 4) * 1.6); };
    for (let k = 0; k < i.count; k += 3) T.push({ what, t: [at(k), at(k + 1), at(k + 2)] });
  }
  const all = (f, t) => t.every(f), wallx = plan.deep - 0.36, wallz = -plan.len / 2 + 0.36;
  it('the mezzanine stair: its strings hide the steps from below, down to the floor', () => {
    const at = (x, L) => { const Y = []; for (const { t } of L) for (const [a, b] of [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]]) if ((a[0] - x) * (b[0] - x) < 0) Y.push(a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])); return Math.min(...Y); };
    const string = T.filter(q => q.what === 'bronze' && all(p => Math.abs(p[2] + 15.03) < 0.005, q.t)), steps = T.filter(q => q.what === 'terrazzo' && all(p => p[2] > -17.1 && p[2] < -15.1 && p[1] > 0.31 && p[1] < 8.9, q.t));
    for (let x = 16.3; x < 22.7; x += 0.211) assert.ok(at(x, string) <= Math.max(0.31, at(x, steps)), `at ${x.toFixed(1)}: string ${at(x, string).toFixed(2)}, steps ${at(x, steps).toFixed(2)}`);
  });
  it('the two walls meet in the north-east corner', () => {
    const S = T.filter(q => q.what === 'travertine'), n = Math.max(...S.filter(q => all(p => Math.abs(p[2] - wallz - 0.05) < 0.002, q.t)).flatMap(q => q.t.map(p => p[0]))), e = Math.min(...S.filter(q => all(p => Math.abs(p[0] - wallx + 0.05) < 0.002, q.t)).flatMap(q => q.t.map(p => p[2])));
    assert.ok(wallx - 0.05 - n < 0.03 && e - wallz - 0.05 < 0.03, `north wall to ${n}, east wall from ${e}`);
  });
  it('no buried side of a bronze edge lies along a floor up there (it was black in the light)', () => {
    const L = T.filter(q => q.what === 'bronze' && all(p => Math.abs(p[2] + 17.34) < 0.003, q.t) && Math.min(...q.t.map(p => p[1])) < 8.9 && Math.max(...q.t.map(p => p[1])) > 8.95); assert.equal(L.length, 0);
  });
  it('rolled steel is a neutral dark grey, and the benches have a wood of their own', () => {
    for (const k of ['steel', 'mullion']) { const h = parseInt(src.match(new RegExp(`${k}: \\['coat', 0x([0-9a-f]{6})\\]`))[1], 16), c = [h >> 16, h >> 8 & 255, h & 255]; assert.ok(Math.max(...c) - Math.min(...c) < 18 && Math.max(...c) < 135 && c[2] <= c[0], `${k} ${c}`); }
    assert.ok(T.filter(q => q.what === 'seat').length > 500);
  });
});
it('what the hall mirrors is on its right side: the picture has north in its middle, three.js looks for east there', () => {
  const s = rd('js/labaked.js'), c = { Uint16Array, Float32Array, Math, THREE: { DataUtils: { toHalfFloat: v => Math.round(v * 100) }, DataTexture: function (d, w, h) { Object.assign(this, { d, w, h }); } } }; vm.runInNewContext(s.match(/function laBakedRound\(L[\s\S]*?\n    \}/)[0] + ';this.f = laBakedRound;', c);
  const w = 8, p = new Uint8ClampedArray(w * 4 * 4); for (let y = 0; y < 4; y++) p[(y * w + 4) * 4] = 255;   // (red in the middle: north)
  const at = (x, z) => Math.floor(((Math.atan2(z, x) / (2 * Math.PI) + 0.5) % 1) * w), t = c.f([[{ w, h: 4, s: p }, 1]], w / 4); assert.equal(t.d[at(0, -1) * 4], 100, 'north'); assert.equal(t.d[at(1, 0) * 4], 0, 'east');
  assert.match(rd('js/lastationin.js'), /look: \{ day: LA_STATION_IN\.light\.day, lamps: LA_STATION_IN\.light\.lamps/);
});
