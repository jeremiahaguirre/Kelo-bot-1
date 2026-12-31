'use strict';

// The L-102 coast checked on the real plans (js/lamap.js, js/lacity.js, js/laboulevard.js, js/lapier.js, js/lacoast.js,
// js/lalook.js loaded together, as the LA bundle has them): the beach walk's slabs, its links and the props round it,
// the pier's real footprint, the promenade's flags
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createGameContext, runInCtx, loadScript } = require('./harness');

function laCtx(withThree) {
  const ctx = withThree ? createGameContext([], { THREE: require(path.join(__dirname, '..', 'node_modules', 'three', 'build', 'three.cjs')) }) : createGameContext([]);
  // (latrain.js holds LA_U and laBox, needed only to build meshes; lawallet.js's laOnReady hook is not needed here)
  runInCtx(ctx, (withThree ? '' : 'var LA_U = 1.6; ') + 'function laOnReady() {}');
  // (lalife.js before the coast: it holds LA_ACTIVITIES, which the coast adds to)
  for (const f of (withThree ? ['latrain'] : []).concat(['lamap', 'lalife', 'lacity', 'lamotors', 'laboulevard', 'lapier', 'lacoast', 'lalook'])) loadScript(ctx, `js/${f}.js`);
  // the pier as the world keeps it (W.pier), from its real layout and ramp
  runInCtx(ctx, 'var PIER = laPierRecord(laPierPlan(), laPierRampPlan()), FOOT = laPierFootprint({ pier: PIER }), BW = laBeachWalkPlan();');
  return ctx;
}

describe('LA beach walk (L-102) on the real plan', () => {
  const ctx = laCtx();

  it('is 3 m wide, its links 2 m', () => {
    const r = runInCtx(ctx, '({ w: BW.w / 1.6, lw: BW.lw / 1.6 })');
    assert.ok(Math.abs(r.w - 3) < 1e-9 && Math.abs(r.lw - 2) < 1e-9, JSON.stringify(r));
  });

  it('each built slab lies on the sand: its top at both ends 0.09 above it, within 0.02 of where he walks (0.1 above)', () => {
    // (the slab mesh as laBuildBeach makes it (laWalkSlab), its top's middle line at each end through its own matrix)
    const c3 = laCtx(true);
    const r = runInCtx(c3, `(() => { const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial(), BW = laBeachWalkPlan(), segs = [];
      BW.runs.forEach(rr => { for (let i = 1; i < rr.length; i++) segs.push([rr[i - 1], rr[i], BW.w]); });
      BW.links.forEach(([a, b]) => segs.push([a, b, BW.lw]));
      let worst = 0, n = 0;
      segs.forEach(([a, b, w]) => {
        const m = laWalkSlab(g, a, b, w, mat); m.updateMatrixWorld(true);
        const half = m.geometry.parameters.depth / 2, l = Math.hypot(b.x - a.x, b.z - a.z);
        // (along the slab from its middle to each end's point over a or b: the slope's length for half the run)
        const along = (l / 2) / Math.cos(m.rotation.x);
        [[-1, a], [1, b]].forEach(([k, q]) => { const v = new THREE.Vector3(0, 0.05, k * along).applyMatrix4(m.matrixWorld);
          worst = Math.max(worst, Math.abs(v.y - (laGroundLocal(q.x, q.z) + 0.1)), Math.hypot(v.x - q.x, v.z - q.z) > 0.05 ? 9 : 0); n++; });
        if (half * 2 < l) worst = 9;
      });
      return { worst, n }; })()`);
    assert.ok(r.n > 100, `${r.n} ends`);
    assert.ok(r.worst <= 0.02, `worst ${r.worst.toFixed(3)}`);
  });

  it('never on or beside the turned pier: every run and link, all along (each 0.5 units), clear of its real footprint by its half width', () => {
    const r = runInCtx(ctx, `(() => { let bad = 0, n = 0;
      const along = (a, b, hw) => { const l = Math.hypot(b.x - a.x, b.z - a.z), k = Math.max(1, Math.ceil(l / 0.5));
        for (let i = 0; i <= k; i++) { n++; if (laInBoxes(FOOT, a.x + (b.x - a.x) * i / k, a.z + (b.z - a.z) * i / k, hw)) bad++; } };
      BW.runs.forEach(rr => { for (let i = 1; i < rr.length; i++) along(rr[i - 1], rr[i], BW.w / 2); });
      BW.links.forEach(([a, b]) => along(a, b, BW.lw / 2));
      return { bad, n }; })()`);
    assert.ok(r.n > 500, `${r.n}`);
    assert.equal(r.bad, 0);
  });

  it("its links end at the boardwalk's west edge: none on the boardwalk or across its bike path", () => {
    const r = runInCtx(ctx, `(() => { const pr = laPromenadePlan(), B = laBikePathPlan(pr);
      return { tops: BW.links.map(([, b]) => b.x - pr.x0), east: Math.max(...BW.links.map(([a, b]) => Math.max(a.x, b.x))), x0: pr.x0, bikeX0: B.x0 }; })()`);
    assert.ok(r.tops.every(d => Math.abs(d) < 1e-9), JSON.stringify(r.tops));
    assert.ok(r.east <= r.x0 + 1e-9 && r.east < r.bikeX0);
  });

  it('every prop (courts, towers, racks, umbrellas) clear of the walk and its links by a metre past its size, and off the pier', () => {
    const r = runInCtx(ctx, `(() => { const P = laBeachPropPlan(BW), bad = [];
      P.towers.concat(P.racks, P.umbrellas).forEach(q => { const g = laBeachWalkGap(BW, q.x, q.z) - q.r; if (g < LA_BEACH_PROP_GAP - 1e-9 || laInBoxes(FOOT, q.x, q.z, q.r)) bad.push([q.x, q.z, g]); });
      P.courts.forEach(ct => laCourtEdge(ct).forEach(q => { if (laBeachWalkGap(BW, q.x, q.z) < LA_BEACH_PROP_GAP - 1e-9 || laInBoxes(FOOT, q.x, q.z, 0)) bad.push([q.x, q.z]); }));
      return { bad, n: { towers: P.towers.length, racks: P.racks.length, umbrellas: P.umbrellas.length, courts: P.courts.length } }; })()`);
    assert.equal(r.bad.length, 0, JSON.stringify(r.bad));
    assert.ok(r.n.towers === 3 && r.n.racks === 2 && r.n.courts === 2 && r.n.umbrellas >= 10, JSON.stringify(r.n));
  });

  it('measured on its own (segment by segment), every prop is a metre clear of each run and each link of the walk', () => {
    const r = runInCtx(ctx, `(() => { const P = laBeachPropPlan(BW), bad = [];
      const segs = []; BW.runs.forEach(rr => { for (let i = 1; i < rr.length; i++) segs.push([rr[i - 1], rr[i], BW.w / 2, 'run']); });
      BW.links.forEach(([a, b], k) => segs.push([a, b, BW.lw / 2, 'link' + k]));
      const pts = P.towers.concat(P.racks, P.umbrellas).map(q => [q.x, q.z, q.r]);
      P.courts.forEach(ct => laCourtEdge(ct).forEach(q => pts.push([q.x, q.z, 0])));
      pts.forEach(([x, z, rr]) => segs.forEach(([a, b, hw, name]) => { const g = laSegDist(x, z, a, b) - hw - rr; if (g < 1 - 1e-9) bad.push([name, +x.toFixed(1), +z.toFixed(1), +g.toFixed(2)]); }));
      return { bad, links: BW.links.length }; })()`);
    assert.ok(r.links >= 3);
    assert.equal(r.bad.length, 0, JSON.stringify(r.bad));
  });

  it('every prop stands on the sand, a metre short of the boardwalk at its top (none on the boardwalk or its bike path)', () => {
    const r = runInCtx(ctx, `(() => { const P = laBeachPropPlan(BW), x0 = laPromenadePlan().x0, bad = [];
      P.towers.concat(P.racks, P.umbrellas).forEach(q => { if (q.x + q.r > x0 - 1 + 1e-9) bad.push([q.x, q.z, q.r]); });
      P.courts.forEach(ct => laCourtEdge(ct).forEach(q => { if (q.x > x0 - 1 + 1e-9) bad.push([q.x, q.z]); }));
      return bad; })()`);
    assert.equal(r.length, 0, JSON.stringify(r));
  });

  it("an umbrella's radius covers its towel (1.4 by 2.8, its middle 1.5 from the pole)", () => {
    const r = runInCtx(ctx, `laBeachPropPlan(BW).umbrellas.map(q => q.r)`);
    assert.ok(r.length && r.every(x => x >= Math.hypot(1.5 + 0.7, 1.4) - 1e-9), JSON.stringify(r));
  });
});

describe('LA pier (L-102) on the real plan', () => {
  const ctx = laCtx();
  it("the far end's deck is out at sea: all four of its turned corners well west of the waterline", () => {
    const r = runInCtx(ctx, `(() => { const E = laPierEndPlan(PIER), d = E.deck;
      return [[d.x0, d.z0], [d.x1, d.z0], [d.x1, d.z1], [d.x0, d.z1]].map(([x, z]) => { const p = laPierPt({ x, z }); return laBeachEdge(p.z) - p.x; }); })()`);
    assert.ok(r.every(d => d > 50), JSON.stringify(r));
  });
});

describe('LA pier end lamps', () => {
  const ctx = laCtx();
  it('are real pier lamp posts, 4 m tall, every one standing on the far end\'s walk or deck', () => {
    const r = runInCtx(ctx, `(() => { const E = laPierEndPlan(PIER), L = laPierEndLampPlan(E);
      const on = q => [E.walk, E.deck].some(b => q.x > b.x0 && q.x < b.x1 && q.z > b.z0 && q.z < b.z1);
      return { h: L.h / LA_U, d: L.rBase * 2 / LA_U, n: L.spots.length, off: L.spots.filter(q => !on(q)).length }; })()`);
    assert.ok(Math.abs(r.h - 4) < 1e-9, `${r.h} m`);
    assert.ok(r.d >= 0.1 && r.d <= 0.2, `${r.d} m across`);
    assert.ok(r.n === 4 && r.off === 0, JSON.stringify(r));
  });
});

describe('LA pier walking network (the real plans)', () => {
  const ctx = laCtx();
  // (the coast's lines and the pier's places as the builder lays them, on a world made of the plans: no coaster here)
  const r = runInCtx(ctx, `(() => {
    const PL = laPierPlan(), RP = laPierRidesPlan(PL), W = { nav: { nodes: [], adj: new Map(), byId: new Map() }, navLines: [],
      promenade: laPromenadePlan(), pier: PIER, pierRamp: laPierRampPlan(), wheel: { c: RP.wc }, carousel: { c: RP.cc }, beachWalk: BW, pierStalls: {} };
    RP.stalls.forEach(st => { W.pierStalls[st.id] = st; });
    laPierPlaces(W, laCoastNav(W));
    const cP = laPierPt(RP.cc), out = {};
    RP.stalls.forEach(st => { out[st.id] = {};
      ['wheel', 'pierObs'].forEach(from => { const p = laNavPath(W, W.places[from].node, W.places[st.id].node);
        out[st.id][from] = p ? Math.min(...p.slice(1).map((q, i) => laSegDist(cP.x, cP.z, p[i], q))) : null; }); });
    return out; })()`);
  it('no point of the coast\'s walking network goes past the rock groin at the south end of the beach', () => {
    const q = runInCtx(ctx, `(() => { const PL = laPierPlan(), RP = laPierRidesPlan(PL), W = { nav: { nodes: [], adj: new Map(), byId: new Map() }, navLines: [],
      promenade: laPromenadePlan(), pier: PIER, pierRamp: laPierRampPlan(), wheel: { c: RP.wc }, carousel: { c: RP.cc }, beachWalk: BW, pierStalls: {} };
      laCoastNav(W); const G = laSouthGroinPlan(), north = Math.min(...G.rocks.map(r => r.z - r.r * 1.1));
      return { n: W.nav.nodes.length, past: W.nav.nodes.filter(n => n.z > north - 0.5).length, north }; })()`);
    assert.ok(q.n > 100, `${q.n}`);
    assert.equal(q.past, 0, JSON.stringify(q));
  });
  it("every way to each pier stall (from the wheel and from the observation deck) keeps clear of the carousel's posts (r 8.0) by more than his half width", () => {
    for (const [id, m] of Object.entries(r)) for (const [from, d] of Object.entries(m)) assert.ok(d !== null && d >= 8.0 + 0.35, `${id} from ${from}: ${d}`);
  });
  it("the observation deck is in the pier's footprint: its four turned corners", () => {
    const n = runInCtx(ctx, `(() => { const O = PIER.obs; return [[O.x0, O.z0], [O.x1, O.z0], [O.x1, O.z1], [O.x0, O.z1]].filter(([x, z]) => { const p = laPierPt({ x, z }); return !laInBoxes(FOOT, p.x, p.z, 1e-6); }).length; })()`);
    assert.equal(n, 0);
  });
});

describe('LA surf sound', () => {
  const ctx = laCtx();
  it('is out on the breakers 12 units from the slanted waterline, level with the listener along the coast', () => {
    const r = runInCtx(ctx, `[-400, -152, 0, 120, 300, 500].map(z => { const s = laSurfSoundSpot(z, {}); const sp = laSurfSpan({ minZ: laSheet(0, 0).z, maxZ: laSheet(0, 1493).z }); return { z, sz: s.z, d: laBeachEdge(s.z) - s.x, zN: sp.zN, zS: sp.zS }; })`);
    for (const q of r) {
      assert.ok(Math.abs(q.d - 12) < 1e-9, JSON.stringify(q));
      assert.equal(q.sz, Math.max(q.zN, Math.min(q.zS, q.z)));
    }
    // (on past the groin at the south end, as far as the surf runs)
    assert.ok(runInCtx(ctx, 'laSurfSoundSpot(400, {}).z > laSouthGroinPlan().z + 50'));
    assert.ok(runInCtx(ctx, 'laSurfSoundSpot(300, {}).x < laSurfSoundSpot(-152, {}).x - 100'), 'south of the bend the breakers are well west of the north end');
  });
});

describe('LA south end (the ground skirt and the rock groin)', () => {
  const ctx = laCtx();
  const G = runInCtx(ctx, `(() => { const G = laSouthGroinPlan(), edge = laSheet(0, 1493).z, bw = BW.runs.flat().concat(BW.links.flat());
    const near = Math.min(...G.rocks.map(r => Math.min(...bw.map(q => Math.hypot(r.x - q.x, r.z - q.z) - r.r * 1.1)) ));
    const runEdge = Math.max(...BW.runs.flat().map(q => q.z)) + BW.w / 2;
    return { G: { z: G.z, x0: G.x0, x1: G.x1, xw: G.xw, n: G.rocks.length }, edge, near, runEdge,
      rockN: Math.min(...G.rocks.map(r => r.z - r.r * 1.1)), rockS: Math.max(...G.rocks.map(r => r.z + r.r * 1.1)),
      sizes: [Math.min(...G.rocks.map(r => r.r * 2 / 1.6)), Math.max(...G.rocks.map(r => r.r * 2 / 1.6))],
      above: Math.min(...G.rocks.filter(r => r.k === 0).map(r => r.y + LA_GROIN_LOW * r.r * r.sy - Math.max(laGroundLocal(r.x, r.z), LA_SEA_Y))),
      sandEnd: laSheet(LA_PLAN.sandEnd, 0).x }; })()`);
  it('crosses the whole beach at its south end: from the top of the sand to 40 units past the waterline', () => {
    assert.ok(Math.abs(G.G.x0 - G.sandEnd) < 1e-9 && G.G.x1 <= G.G.xw - 40 + 1e-9, JSON.stringify(G.G));
  });
  it("lies south of the beach walk (nothing he walks comes near it) and inside the map's edge", () => {
    assert.ok(G.rockN > G.runEdge + 0.5, `${G.rockN} vs ${G.runEdge}`);
    assert.ok(G.near > 2, `${G.near}`);
    assert.ok(G.rockS < G.edge, `${G.rockS} vs ${G.edge}`);
  });
  it('is real granite boulders, 0.9-1.8 m across, its crest standing out of the sand or the water', () => {
    assert.ok(G.sizes[0] >= 0.9 - 1e-9 && G.sizes[1] <= 1.8 + 1e-9, JSON.stringify(G.sizes));
    assert.ok(G.above > 0.2, `${G.above}`);
    assert.ok(G.G.n > 300, `${G.G.n}`);
  });
  it('no boulder floats: each crest boulder stands on the sand or on boulders stacked down to the sea floor (their real lowest points)', () => {
    const c3 = laCtx(true);
    const r = runInCtx(c3, `(() => { const G = laSouthGroinPlan(), geo = new THREE.DodecahedronGeometry(1, 0), p = geo.attributes.position;
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), w = new THREE.Vector3();
      const span = rk => { laGroinRockMatrix(rk, m4, q, v, sc); let lo = Infinity, hi = -Infinity; for (let i = 0; i < p.count; i++) { w.fromBufferAttribute(p, i).applyMatrix4(m4); lo = Math.min(lo, w.y); hi = Math.max(hi, w.y); } return { lo, hi }; };
      const cols = new Map(); G.rocks.forEach(rk => { if (!cols.has(rk.col)) cols.set(rk.col, []); cols.get(rk.col).push(rk); });
      let floating = 0, gaps = 0, worst = -Infinity, stacked = 0;
      cols.forEach(list => { list.sort((a, b) => a.k - b.k); stacked += list.length - 1;
        for (let i = 1; i < list.length; i++) if (span(list[i]).hi < span(list[i - 1]).lo) gaps++;
        const low = list[list.length - 1], d = span(low).lo - laGroundLocal(low.x, low.z); worst = Math.max(worst, d); if (d > 0.05) floating++; });
      geo.dispose(); return { floating, gaps, worst, stacked, cols: cols.size }; })()`);
    assert.equal(r.gaps, 0, JSON.stringify(r));
    assert.equal(r.floating, 0, JSON.stringify(r));
    assert.ok(r.stacked > 0 && r.cols > 300, JSON.stringify(r));
  });
  // (the ground as laBuildGround builds it: laGroundPieces, the map's mesh, the skirts north and south, the sea floor west)
  const ground = `const ext = { minX: laSheet(0, 0).x, maxX: laSheet(2000, 0).x, minZ: laSheet(0, 0).z, maxZ: laSheet(0, 1493).z };
      const P = laGroundPieces(ext), by = n => P.find(q => q.name === n).geo;
      const main = by('la-ground'), south = by('la-ground-skirt'), north = by('la-ground-skirt-n'), gz0 = ext.minZ - 60, gz1 = ext.maxZ + 60;`;
  it('the skirts carry the ground on to LA_SOUTH_REACH past the south and north edges, on the same heights, sharing their edge vertices with the map mesh', () => {
    const c3 = laCtx(true);
    const r = runInCtx(c3, `(() => { ${ground}
      const zr = g => { const p = g.attributes.position; let a = Infinity, b = -Infinity, off = 0; for (let i = 0; i < p.count; i++) { a = Math.min(a, p.getZ(i)); b = Math.max(b, p.getZ(i)); off = Math.max(off, Math.abs(p.getY(i) - laGroundLocal(p.getX(i), p.getZ(i)))); } return { a, b, off }; };
      const row = (g, z) => { const p = g.attributes.position, out = []; for (let i = 0; i < p.count; i++) if (Math.abs(p.getZ(i) - z) < 1e-3) out.push(+p.getX(i).toFixed(3)); return out.join(','); };
      const ma = zr(main), r = { main: ma, south: zr(south), north: zr(north), seamS: row(main, ma.b) === row(south, ma.b) && row(main, ma.b).length > 0, seamN: row(main, ma.a) === row(north, ma.a) && row(main, ma.a).length > 0, want: [ext.maxZ + LA_SOUTH_REACH, ext.minZ - LA_SOUTH_REACH] };
      P.forEach(q => q.geo.dispose()); return r; })()`);
    assert.ok(Math.abs(r.south.b - r.want[0]) < 1e-3 && Math.abs(r.north.a - r.want[1]) < 1e-3, JSON.stringify(r));
    assert.ok(r.main.off < 1e-4 && r.south.off < 1e-4 && r.north.off < 1e-4, 'heights are laGroundLocal (float32)');
    assert.ok(r.seamS && r.seamN, 'the skirts and the map mesh share the vertices where they meet');
  });
  it('the waterline the ground mesh draws follows the slanted coast within half a unit (no saw-teeth across its cells)', () => {
    const c3 = laCtx(true);
    const r = runInCtx(c3, `(() => { ${ground}
      // (where each triangle crosses the sea's level on the coast, not the track cutting inland: its points against the
      // true waterline at their z)
      let worst = 0, n = 0;
      [main, south, north].forEach(g => { const p = g.attributes.position, ix = g.index.array;
        for (let t = 0; t < ix.length; t += 3) {
          const v = [0, 1, 2].map(k => ({ x: p.getX(ix[t + k]), y: p.getY(ix[t + k]) - LA_SEA_Y, z: p.getZ(ix[t + k]) }));
          for (let k = 0; k < 3; k++) { const a = v[k], b = v[(k + 1) % 3], on = Math.abs(a.y) <= 1e-4;
            // (a vertex at the sea's level, or an edge whose ends lie either side of it)
            if (on || (a.y > 1e-4 && b.y < -1e-4) || (a.y < -1e-4 && b.y > 1e-4)) { const f = on ? 0 : a.y / (a.y - b.y), x = a.x + (b.x - a.x) * f, z = a.z + (b.z - a.z) * f;
              if (z > laSheet(0, LA_COAST.pivotPy).z + 1 && x < laSheet(LA_PLAN.sandEnd, 0).x) { worst = Math.max(worst, Math.abs(x - laBeachEdge(z)) * Math.cos(Math.atan(LA_COAST.slope))); n++; } } } } });
      P.forEach(q => q.geo.dispose()); return { worst, n }; })()`);
    assert.ok(r.n > 50, `${r.n} crossings`);
    assert.ok(r.worst < 0.5, `worst ${r.worst.toFixed(3)} units off the line`);
  });
});

describe('LA coast reach and its guards', () => {
  const ctx = laCtx();
  runInCtx(ctx, 'var LA_ORIGIN = { x: 12000, z: 0 };');   // (latrip.js's: where LA stands in the world)
  it("the surf and the sea's depth map run as far south as the ground skirt (LA_SOUTH_REACH past the map)", () => {
    const r = runInCtx(ctx, `(() => { const ext = { minZ: laSheet(0, 0).z, maxZ: laSheet(0, 1493).z }, sp = laSurfSpan(ext);
      const b = { minZ: LA_ORIGIN.z + ext.minZ, maxZ: LA_ORIGIN.z + ext.maxZ }, B = laLookSeaBox(b);
      return { zS: sp.zS, zN: sp.zN, boxS: B.z + B.d, boxN: B.z, want: [ext.maxZ + LA_SOUTH_REACH, ext.minZ - 60, b.maxZ + LA_SOUTH_REACH, b.minZ - 60], reach: LA_SOUTH_REACH }; })()`);
    assert.ok(r.reach >= 300, `${r.reach}`);
    assert.ok(Math.abs(r.zS - r.want[0]) < 1e-9 && Math.abs(r.zN - r.want[1]) < 1e-9, JSON.stringify(r));
    assert.ok(Math.abs(r.boxS - r.want[2]) < 1e-9 && Math.abs(r.boxN - r.want[3]) < 1e-9, JSON.stringify(r));
  });
  it('a prop clear of the walk and the pier is still turned away from the boardwalk', () => {
    const r = runInCtx(ctx, `(() => { const x0 = laPromenadePlan().x0, z = -135.6;
      // (a rack-sized prop, 1.6: on the boardwalk, at its edge, and on the sand)
      return { on: laBeachWalkGap(BW, x0 + 4, z), onClear: laBeachPropClear(BW, x0 + 4, z, 1.6), edge: laBeachPropClear(BW, x0 - 1, z, 1.6), sand: laBeachPropClear(BW, x0 - 12, z + 20, 1.6), sandGap: laBeachWalkGap(BW, x0 - 12, z + 20) }; })()`);
    assert.ok(r.on > 1.6 + 1, `the boardwalk spot is clear of the walk: ${r.on}`);
    assert.equal(r.onClear, false);
    assert.equal(r.edge, false);
    assert.ok(r.sandGap < 2.6 || r.sand === true, JSON.stringify(r));
  });
  it('the world sounds put the surf where laSurfSoundSpot says (js/worldsfx.js)', () => {
    const src = require('node:fs').readFileSync(path.join(__dirname, '..', 'js', 'worldsfx.js'), 'utf8');
    assert.match(src, /laSurfSoundSpot\(camera\.position\.z - LA_ORIGIN\.z, wsfxSurfSpot\);\s*surfAtt = wsfxDistAtten\(LA_ORIGIN\.x \+ wsfxSurfSpot\.x, 0, LA_ORIGIN\.z \+ wsfxSurfSpot\.z,/);
  });
});

describe('LA promenade flags', () => {
  const ctx = laCtx();
  it('stand on the boardwalk, off its bike path and out of every street', () => {
    const r = runInCtx(ctx, `(() => { const pr = laPromenadePlan(), B = laBikePathPlan(pr), S = laStreetsPlan();
      return laPromenadeFlagSpots(pr).map(q => ({ on: q.x > pr.x0 && q.x < pr.x1 && q.z > pr.z0 && q.z < pr.z1, offBike: q.x < B.x0 - 0.3,
        offStreet: !S.hs.some(h => q.x > h.a - LA_WALK_W && q.x < h.b && Math.abs(q.z - h.z) < LA_ROAD_HALF) && !S.vs.some(v => Math.abs(q.x - v.x) < LA_ROAD_HALF && q.z > v.a && q.z < v.b) })); })()`);
    assert.equal(r.length, 4);
    assert.ok(r.every(q => q.on && q.offBike && q.offStreet), JSON.stringify(r));
  });
});

// The coaster's platform as built: 13 rises of a stair's height up to it, nothing of its own between the platform and the train but the open gate
describe('LA coaster station', () => {
  it('has a real stair, and its safety rail on the side away from the train', () => {
    const ctx = laCtx(true);
    const r = JSON.parse(runInCtx(ctx, `(() => {
      const mats = new Proxy({}, { get: (t, k) => t[k] || (t[k] = new THREE.MeshBasicMaterial()) }); laMaterials = () => mats;
      for (const f of ['laPolSignNight', 'laSignPlane']) globalThis[f] = () => new THREE.Group(); laSignBack = m => m; laPolNightMat = () => new THREE.MeshBasicMaterial();
      if (typeof LA_ORIGIN === 'undefined') globalThis.LA_ORIGIN = { x: 0, y: 0, z: 0 }; if (typeof laM === 'undefined') globalThis.laM = v => v * LA_U;
      const W = { floors: new THREE.Group(), group: new THREE.Group(), ticks: [], places: {} }; for (const q of laBuildPier(W)) if (W.coaster) break;
      const C = W.coaster, D = C.stationDeck, top = C.stationRampTop, foot = C.stationFoot, box = new THREE.Box3(), out = { rise: top.y - foot.y, treads: [], between: [] }, side = C.stationSide, tan = { x: (top.x - D.x) / 2.6, z: (top.z - D.z) / 2.6 };
      const root = W.coaster.cars[0].parent.parent; root.updateMatrixWorld(true);
      root.traverse(o => { if (!o.isMesh || !o.geometry.parameters || o.geometry.type !== 'BoxGeometry') return; const p = o.getWorldPosition(new THREE.Vector3()), u = (p.x - D.x) * tan.x + (p.z - D.z) * tan.z, w = (p.x - D.x) * side.x + (p.z - D.z) * side.z, q = o.geometry.parameters;
        if (Math.abs(w) < 0.01 && u > 2.6 && u < 9.1 && q.height < 0.1 && p.y > foot.y && p.y < top.y) out.treads.push(p.y + q.height / 2 - foot.y);
        if (Math.abs(u) < 1.3 && w < -1.2 && w > -1.6 && p.y - q.height / 2 < top.y + 2 && p.y + q.height / 2 > top.y + 0.1) out.between.push([u, w, p.y - top.y]); });
      return JSON.stringify(out); })()`));
    assert.equal(r.treads.length, 12); const y = [0, ...r.treads.sort((a, b) => a - b), r.rise];
    for (let i = 1; i < y.length; i++) assert.ok(y[i] - y[i - 1] > 0.2 && y[i] - y[i - 1] < 0.3, `a rise of ${((y[i] - y[i - 1]) / 1.6 * 100).toFixed(0)} cm`);
    assert.deepEqual(r.between, [], 'nothing across his way into the car');
  });
});

// He eats what a stall on the pier sold him right by the rail: never where a bench stands (the pretzel stall's shut him out, pretzel in hand)
it('by the rail opposite every stall on the pier there is room for him beside the benches', () => {
  const out = runInCtx(laCtx(), `(() => { const PL = laPierPlan(), W = { pier: PL }; return JSON.stringify(laPierRidesPlan(PL).stalls.map(s => { const r = laPierRail(W, s.x); return [s.id, r.x - s.x, Math.min(...LA_PIER_BENCH.at.map(b => Math.abs(PL.walk.a.x + b - r.x) - LA_PIER_BENCH.half)), r.z < PL.walk.b.z - 1]; })); })()`);
  for (const [id, off, gap, on] of JSON.parse(out)) { assert.ok(Math.abs(off) < 2.4, id + ' ' + off); assert.ok(gap > 0.85, id + ' ' + gap); assert.ok(on, id); }
});
