'use strict';
// The LA clothing store (Sunset Threads, js/lahollywood.js) with real clothes, and trying them on (js/lashops.js):
// garments are real-size models on hangers and folded on tables, in his reach; the fitting booths have real
// doorways; his way from a rack to a booth and to the cash wrap passes clear of the fixtures; a top he buys is
// worn on his body and saved, one he only tries on is never saved.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const { createGameContext, loadScript, runInCtx } = require('./harness');

const ROOT = path.join(__dirname, '..');
const U = 1.6;   // units a metre
// his size, from js/kelo-body.js
const body = fs.readFileSync(path.join(ROOT, 'js/kelo-body.js'), 'utf8');
const num = re => Number(body.match(re)[1]);
const SHOULDER_Y = num(/KELO_SHOULDER = (?:KELO_ADULT \? \{[^}]*\} : )?\{ x: [\d.]+, y: ([\d.]+) \}/), UPPER = num(/KELO_UPPER_ARM = (?:KELO_ADULT \? [\d.]+ : )?([\d.]+)/), FORE = num(/KELO_FOREARM = (?:KELO_ADULT \? [\d.]+ : )?([\d.]+)/);
const KELO_HALF = 0.45;   // half his width across the shoulder balls (0.33 + 0.088), and a little more, units

const setup = () => {
  const ctx = createGameContext([]);
  runInCtx(ctx, `var LA_BUILDERS = [], LA_K = 0.416, LA_LAYER = 5; function laSheet(px, py) { return { x: (px - 1000) * LA_K, z: (py - 746) * LA_K }; } function laOnReady() {}`);
  for (const f of ['js/latrain.js', 'js/lacity.js', 'js/lashops.js', 'js/lahollywood.js', 'js/lafronts.js']) loadScript(ctx, f);
  return ctx;
};
// the store as built on its lot
const layout = ctx => runInCtx(ctx, `JSON.parse(JSON.stringify((() => { const lot = laLot('sunsetThreads'), Wd = lot.w - laM(0.5), D = lot.d - laM(0.5); return { Wd, D, L: laSunsetLayout(Wd, D) }; })()))`);

// a model file's parts: node name -> [{ material, min, max }] (metres, y up)
function glbParts(file) {
  const b = fs.readFileSync(path.join(ROOT, 'assets/models/items', file)), len = b.readUInt32LE(12);
  const j = JSON.parse(b.slice(20, 20 + len).toString()), out = {};
  j.nodes.forEach(n => { if (n.mesh === undefined) return; out[n.name] = j.meshes[n.mesh].primitives.map(p => ({ material: j.materials[p.material].name, min: j.accessors[p.attributes.POSITION].min, max: j.accessors[p.attributes.POSITION].max })); });
  return out;
}
const bounds = list => list.reduce((b, p) => ({ min: b.min.map((v, i) => Math.min(v, p.min[i])), max: b.max.map((v, i) => Math.max(v, p.max[i])) }), { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] });
// distance from a point to a segment, and from a segment to a box (sampled), units
const segPt = (a, b, p) => { const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / l2)); return Math.hypot(a.x + dx * t - p.x, a.z + dz * t - p.z); };
const segBox = (a, b, r) => { let m = Infinity; for (let k = 0; k <= 200; k++) { const t = k / 200, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; const dx = Math.max(Math.abs(x - r.x) - r.w / 2, 0), dz = Math.max(Math.abs(z - r.z) - r.d / 2, 0); m = Math.min(m, Math.hypot(dx, dz)); } return m; };

describe('LA clothing store: real clothes', () => {
  it('hangers and garments are real size, and the tee and jacket fit round his torso', () => {
    // his torso at its widest (js/kelo-body.js KELO_SHAPE_CLASSIC: r 0.245 units, depth x 0.82): the girth, metres
    const a = 0.245 / U, c = a * 0.82, girth = Math.PI * (3 * (a + c) - Math.sqrt((3 * a + c) * (a + 3 * c)));
    for (const [file, len, chest] of [['hanger-tee.glb', 0.664, 0.46], ['hanger-jacket.glb', 0.764, 0.48]]) {
      const P = glbParts(file);
      assert.ok(P.Hanger && P.Garment, `${file}: named Hanger and Garment nodes`);
      const h = bounds(P.Hanger), g = bounds(P.Garment);
      // a 14 in (0.356 m) kids' hanger, the hook's top at the origin
      assert.ok(Math.abs((h.max[0] - h.min[0]) - 0.356) < 0.01, `${file}: hanger ${(h.max[0] - h.min[0]).toFixed(3)} m wide`);
      assert.ok(Math.abs(h.max[1]) < 0.005, 'the hook top is the origin');
      assert.ok(Math.abs(-g.min[1] - len) < 0.005, `${file}: hangs ${(-g.min[1]).toFixed(3)} m below the hook`);
      // the body (the hem band) across, front and back round him, with some ease; a youth size, not an adult's
      const hem = P.Garment.filter(p => p.material === 'hem').map(p => p.max[0] - p.min[0])[0];
      assert.ok(Math.abs(hem - chest) < 0.005, `${file}: ${hem} m across`);
      assert.ok(2 * hem >= girth && 2 * hem < girth * 1.2, `${file}: ${(2 * hem).toFixed(3)} m round vs his ${girth.toFixed(3)} m`);
    }
    const F = bounds(Object.values(glbParts('t-shirt.glb')).flat());
    assert.ok(Math.abs((F.max[2] - F.min[2]) - 0.3) < 0.01 && F.max[1] < 0.04, 'the folded tee: 0.3 m long, flat');
  });

  it('every garment is on a rack, rail or table, and the racks he shops from are in his reach', () => {
    const ctx = setup();
    const { L } = layout(ctx);
    const slots = runInCtx(ctx, `(() => { const L = laSunsetLayout(80.32, 37.888), out = [];
      L.racks.forEach((r, i) => out.push(...laRoundRackSlots(r.x, r.z, r.r, L.RY + laM(0.012), [{ id: 'r' + i, kind: 'tee', color: 0 }])));
      L.tables.forEach(t => out.push(...laTableSlots(t.x, t.z, 2.4, 1.2, laM(0.875), [{ id: 't', kind: 'tee', color: 0 }])));
      return JSON.parse(JSON.stringify(out)); })()`);
    const round = slots.filter(s => s.id[0] === 'r'), folded = slots.filter(s => s.kind === 'folded');
    assert.equal(round.length, 6 * 20, '20 on each of the 6 round racks');
    round.forEach(s => { const r = L.racks[+s.id.slice(1)]; assert.ok(Math.abs(Math.hypot(s.x - r.x, s.z - r.z) - r.r) < 1e-6, 'on its ring'); });
    // the one facing the aisle (+z) on each rack faces out (turned to face the aisle), the others hang out from the ring
    L.racks.forEach((r, i) => { const f = round.filter(s => s.id === 'r' + i).sort((a, b) => b.z - a.z)[0]; assert.ok(Math.abs(f.x - r.x) < 1e-6 && f.ry === 0); });
    assert.equal(folded.length, 6 * 6 * 5, 'piles of five, six to a table');
    folded.forEach(s => assert.ok(L.tables.some(t => Math.abs(s.x - t.x) <= t.w / 2 && Math.abs(s.z - t.z) <= t.d / 2), 'on a table top'));
    // the hook of a rack and of a booth no higher than he reaches (shoulder + arm), units
    const reach = SHOULDER_Y + UPPER + FORE;
    assert.ok(L.RY + 0.02 < reach, `rack rail ${L.RY} under his reach ${reach}`);
    L.booths.forEach(b => assert.ok(b.hook.y < reach));
  });

  it('the fitting booths have doorways he goes through, and his ways to a booth and to the cash wrap are clear', () => {
    const ctx = setup();
    const { L } = layout(ctx);
    // a doorway 1.3 m wide and 2.1 m high: he is 0.9 units across and about 2.4 tall
    L.booths.forEach(b => { assert.ok(b.door / 2 > KELO_HALF + 0.2); assert.ok(b.doorH > 2.45 * 1.3); });
    const ways = runInCtx(ctx, `(() => { const L = laSunsetLayout(80.32, 37.888);
      const shop = { racks: L.racks, fitting: { booths: L.booths, cross: L.cross } }, booth = laFittingBooth(shop), out = [];
      L.racks.forEach(r => { const spot = { x: r.x, z: -laM(11.6) }; out.push({ rack: r, booth, pts: [spot, ...laFittingWayIn(shop, spot, booth), { x: booth.x, z: booth.z }] }); });
      // from the booth to the cash wrap (its spot)
      out.push({ booth, pts: [{ x: booth.x, z: booth.front + laM(0.9) }, { x: booth.x, z: L.cross }, { x: 0, z: L.cross }, { x: -laM(4.2), z: L.cross }, { x: -laM(4.2), z: -laM(14.4) }] });
      return JSON.parse(JSON.stringify(out)); })()`);
    const garmentOut = 0.3 * U;   // the garments on a round rack hang out 0.3 m past its ring
    ways.forEach(w => {
      for (let i = 1; i < w.pts.length; i++) {
        const a = w.pts[i - 1], b = w.pts[i];
        L.racks.forEach(r => { if (w.rack && r === w.rack) return; const d = segPt(a, b, r) - r.r - garmentOut; assert.ok(d > KELO_HALF, `clear of the rack at ${r.x.toFixed(1)} by ${d.toFixed(2)}`); });
        if (w.rack && i > 1) { const d = segPt(a, b, w.rack) - w.rack.r - garmentOut; assert.ok(d > KELO_HALF, `clear of his own rack once he turns away (${d.toFixed(2)})`); }
        L.tables.forEach(t => assert.ok(segBox(a, b, t) > KELO_HALF, 'clear of the tables'));
        L.counters.forEach(c => assert.ok(segBox(a, b, c) > KELO_HALF - 0.05, 'clear of the cash wrap'));
        L.rails.forEach(r => assert.ok(Math.min(Math.abs(a.x - r.x), Math.abs(b.x - r.x)) > 0.3 * U + KELO_HALF, 'clear of the wall rails'));
      }
      // into the booth straight through the middle of its doorway
      const last = w.pts[w.pts.length - 1];
      if (w.rack) assert.ok(Math.abs(last.x - w.booth.x) < 1e-6 && last.z < w.booth.front && last.z > w.booth.back);
    });
  });
});

describe('LA clothes on him', () => {
  const dress = (wearing, trying, inside) => {
    const ctx = setup();
    runInCtx(ctx, `
      var state = {}; THREE.Color.prototype.multiplyScalar = function (s) { this.r *= s; this.g *= s; this.b *= s; return this; }; THREE.Object3D.prototype.rotateX = function () { return this; };
      var parts = n => { const g = new THREE.Group(); g.name = n; return g; };
      var keloHead = parts('head'), keloBody = parts('body'), keloLeftArm = parts('lArm'), keloRightArm = parts('rArm'), keloLeftElbow = parts('lEl'), keloRightElbow = parts('rEl');
      var KELO_UPPER_ARM = 0.36, KELO_FOREARM = 0.32;
      function keloProfileR(p, y) { for (let i = 1; i < p.length; i++) { const [r0, y0] = p[i - 1], [r1, y1] = p[i]; if (y <= y1) return r0 + (r1 - r0) * Math.max(0, Math.min(1, (y - y0) / ((y1 - y0) || 1))); } return p[p.length - 1][0]; }
      function keloSkinShape() { return { torso: { kind: 'lathe', profile: [[0, 0], [0.17, 0.02], [0.245, 0.3], [0.09, 0.645], [0, 0.66]], sx: 1, sz: 0.82 }, pelvis: { profile: [[0, -0.14], [0.21, 0.03], [0, 0.1]], sx: 1.05 }, arm: { shoulder: 0.088, upper: [0.07, 0.058], fore: [0.064, 0.05] } }; }
      function laUnlocked() { return true; }
      var laWorld = { inside: ${JSON.stringify(inside)} };
      state.la = { wardrobe: [{ id: 'st-cap', name: 'Maroon ball cap', wear: { slot: 'head', kind: 'cap', color: 1 } }, { id: 'st-tee-navy', name: 'Navy cotton tee', wear: { slot: 'top', kind: 'tee', color: 2 } }], wearing: ${JSON.stringify(wearing)}, bought: [], bag: [] };
      function laState() { return state.la; }
      laTrying = ${JSON.stringify(trying)};
      laDressKelo();
    `);
    return ctx;
  };
  const names = (ctx, who) => runInCtx(ctx, `${who}.children.map(c => c.name).join(',')`);

  it('an old save (a cap, no top) dresses as before, with nothing on his body', () => {
    const ctx = dress({ head: 'st-cap' }, null, null);
    assert.equal(names(ctx, 'keloHead'), 'la-wearables');
    assert.equal(runInCtx(ctx, `keloHead.children[0].children.length`), 1);
    assert.equal(names(ctx, 'keloBody'), '');
  });

  it('a top he owns is on his body, with sleeves on both arms', () => {
    const ctx = dress({ head: 'st-cap', top: 'st-tee-navy' }, null, null);
    assert.equal(names(ctx, 'keloBody'), 'la-top');
    assert.equal(names(ctx, 'keloLeftArm'), 'la-sleeve');
    assert.equal(names(ctx, 'keloRightArm'), 'la-sleeve');
    // and it comes off cleanly (the expansion off: nothing of it on him)
    runInCtx(ctx, `laUnlocked = () => false; laDressKelo();`);
    assert.equal(names(ctx, 'keloBody') + names(ctx, 'keloLeftArm') + names(ctx, 'keloHead'), '');
  });

  it('a top he is trying on shows only in that shop, and is never saved', () => {
    const tryJ = { shopId: 'sunsetThreads', id: 'st-jacket-denim', wear: { slot: 'top', kind: 'jacket', color: 3 } };
    const inShop = dress({}, tryJ, 'sunsetThreads');
    assert.equal(names(inShop, 'keloBody'), 'la-top');
    assert.equal(names(inShop, 'keloLeftElbow'), 'la-sleeve,', 'a jacket: forearm sleeve and cuff');
    assert.ok(!JSON.stringify(runInCtx(inShop, 'state')).includes('jacket'), 'not in the save');
    const out = dress({}, tryJ, null);
    assert.equal(names(out, 'keloBody'), '', 'out of the shop it is not on him');
  });
});
