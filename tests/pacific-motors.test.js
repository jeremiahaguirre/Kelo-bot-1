'use strict';

// js/lamotors.js Pacific Motors: showroom cutaway & lighting, rotating turntable, E-Mobility display,
// service bay lift contact & grounded tire rack, car carrier clearances, parked-car frustum bounds,
// and smooth, abort-safe lounge visit.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, loadScript, runInCtx } = require('./harness');

const LA_ADD = require('fs').readFileSync(require('path').join(__dirname, '..', 'js', 'lalife.js'), 'utf8').match(/function laAddActivity[\s\S]*?\n    }/)[0];
function setupMotorsContext() {
  const ctx = createGameContext([]);
  runInCtx(ctx, `
    var LA_ORIGIN = { x: 12000, z: 0 };
    var LA_LAYER = 1;
    var LA_U = 1.6;
    var LA_ACTIVITIES = [];
    ${LA_ADD}
    var KELO_LEG_Y = 1.04;
    var KELO_THIGH_R = 0.1;
    var indoorTrip = { pos: { x: 0, y: 0, z: 0 }, pose: null };
    var laTrip = { room: null, camCur: null, abort: false };
    var state = { speechBubble: '', moodTitle: '', diaryEntries: [] };
    var laWorld = null;
    function perfEvery() {}
    function laOnReady() {}
    function laOnLayers() {}

    // Upgrade harness THREE stubs with real InstancedMesh, Matrix4, PointLight, CylinderGeometry, BoxGeometry
    // so laBuildMotors, laParkedCars, laShowRoomOf and laInteriorLight execute with real coordinates.
    THREE.Vector3.prototype.applyQuaternion = function (q) {
      const x = this.x, y = this.y, z = this.z;
      const qx = q.x, qy = q.y, qz = q.z, qw = q.w;
      const ix = qw * x + qy * z - qz * y;
      const iy = qw * y + qz * x - qx * z;
      const iz = qw * z + qx * y - qy * x;
      const iw = -qx * x - qy * y - qz * z;
      this.x = ix * qw + iw * -qx + iy * -qz - iz * -qy;
      this.y = iy * qw + iw * -qy + iz * -qx - ix * -qz;
      this.z = iz * qw + iw * -qz + ix * -qy - iy * -qx;
      return this;
    };
    THREE.Quaternion.prototype.setFromAxisAngle = function (axis, angle) {
      const half = angle / 2, s = Math.sin(half);
      this.x = axis.x * s; this.y = axis.y * s; this.z = axis.z * s; this.w = Math.cos(half);
      return this;
    };
    THREE.Matrix4 = class Matrix4 {
      constructor() { this.elements = [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]; }
      compose(pos, q, sc) {
        this.elements[12] = pos.x; this.elements[13] = pos.y; this.elements[14] = pos.z;
        this.elements[0] = sc.x; this.elements[5] = sc.y; this.elements[10] = sc.z;
        return this;
      }
      copy(m) { this.elements = m.elements.slice(); return this; }
      invert() { return this; }
      multiplyMatrices() { return this; }
    };
    THREE.Object3D.prototype.layers = { enable() {}, set() {} };
    THREE.Object3D.prototype.localToWorld = function (v) {
      const ry = this.rotation ? this.rotation.y || 0 : 0;
      const c = Math.cos(ry), s = Math.sin(ry);
      const nx = v.x * c + v.z * s + (this.position ? this.position.x : 0);
      const ny = v.y + (this.position ? this.position.y : 0);
      const nz = -v.x * s + v.z * c + (this.position ? this.position.z : 0);
      v.set(nx, ny, nz);
      return this.parent ? this.parent.localToWorld(v) : v;
    };
    THREE.BoxGeometry = class BoxGeometry {
      constructor(w, h, d) { this.type = 'BoxGeometry'; this.parameters = { width: w, height: h, depth: d }; }
      translate(dx, dy, dz) { this.translated = { dx, dy, dz }; return this; }
      dispose() {}
    };
    THREE.CylinderGeometry = class CylinderGeometry {
      constructor(rt, rb, h, seg) { this.type = 'CylinderGeometry'; this.parameters = { radiusTop: rt, radiusBottom: rb, height: h, radialSegments: seg }; }
      rotateX(a) { this.rotX = a; return this; }
      dispose() {}
    };
    THREE.PlaneGeometry = class PlaneGeometry {
      constructor(w, h) { this.type = 'PlaneGeometry'; this.parameters = { width: w, height: h }; }
      dispose() {}
    };
    THREE.MeshStandardMaterial = class MeshStandardMaterial {
      constructor(o = {}) { Object.assign(this, o); this.userData = {}; }
      dispose() {}
    };
    THREE.MeshBasicMaterial = class MeshBasicMaterial {
      constructor(o = {}) { Object.assign(this, o); this.userData = {}; }
      dispose() {}
    };
    THREE.PointLight = class PointLight extends THREE.Object3D {
      constructor(color, intensity, distance, decay) {
        super();
        this.color = color; this.intensity = intensity; this.distance = distance; this.decay = decay;
        this.layers = { enable() {}, set() {} };
      }
    };
    THREE.InstancedMesh = class InstancedMesh extends THREE.Mesh {
      constructor(geo, mat, count) {
        super(geo, mat);
        this.isInstancedMesh = true;
        this.count = count;
        this.matrices = new Array(count);
        this.instanceMatrix = { needsUpdate: false };
        this.boundingSphereComputed = false;
        this.boundingBoxComputed = false;
      }
      setMatrixAt(i, m) { this.matrices[i] = m.elements.slice(); }
      computeBoundingSphere() { this.boundingSphereComputed = true; }
      computeBoundingBox() { this.boundingBoxComputed = true; }
    };
  `);

  loadScript(ctx, 'js/lamap.js');
  loadScript(ctx, 'js/lacity.js');
  loadScript(ctx, 'js/lashops.js');
  loadScript(ctx, 'js/lamotors.js');
  runInCtx(ctx, require('./la-seat.js'));

  runInCtx(ctx, `
    var recordedBoxes = [];
    var recordedCyls = [];
    globalThis.laBox = function laBox(parent, w, h, d, mat, x, y, z, opts = {}) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      if (opts.rx) m.rotation.x = opts.rx;
      if (opts.ry) m.rotation.y = opts.ry;
      if (opts.rz) m.rotation.z = opts.rz;
      m.castShadow = opts.shadow !== false;
      parent.add(m);
      recordedBoxes.push({ parent, mesh: m, w, h, d, x, y, z, mat, opts });
      return m;
    };
    globalThis.laCyl = function laCyl(parent, rt, rb, h, mat, x, y, z, seg, opts = {}) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
      m.position.set(x, y, z);
      if (opts.rx) m.rotation.x = opts.rx;
      if (opts.ry) m.rotation.y = opts.ry;
      if (opts.rz) m.rotation.z = opts.rz;
      m.castShadow = opts.shadow !== false;
      parent.add(m);
      recordedCyls.push({ parent, mesh: m, rt, rb, h, x, y, z, mat, opts });
      return m;
    };
    globalThis.laMaterials = function laMaterials() {
      return {
        asphalt: { name: 'asphalt', userData: {} },
        proxy: { name: 'proxy', userData: {} },
        steel: { name: 'steel', userData: {} },
        roof: { name: 'roof', userData: {} },
        white: { name: 'white', userData: {} },
        dark: { name: 'dark', userData: {} },
        yellow: { name: 'yellow', userData: {} },
        concreteDark: { name: 'concreteDark', userData: {} }
      };
    };
    globalThis.laShopLampMat = function laShopLampMat() { return { name: 'shopLamp', emissive: 0xfff8e6, userData: {} }; };
    globalThis.laPolNightMat = function laPolNightMat(W, o) { return { name: 'nightMat', ...o, userData: {} }; };
    globalThis.laPolRooftopUnits = function laPolRooftopUnits() {};
    globalThis.laSignBack = m => m;
    globalThis.laPolSignNight = function laPolSignNight(W, text, w, h) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), {});
      m.userData.signText = text;
      return m;
    };
    globalThis.laSignPlane = function laSignPlane(text, w, h) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), {});
      m.userData.signText = text;
      return m;
    };
    globalThis.laCounter = function laCounter(parent, x, z, w, d, ry) {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
      g.userData.counter = { x, z, w, d, ry };
      parent.add(g);
      return g;
    };
    globalThis.laProducts = function laProducts() {};
    globalThis.laMergeStatic = function laMergeStatic() {};
    globalThis.laRunAll = steps => { let r; do r = steps.next(); while (!r.done); return r.value; };
    globalThis.laPlace = function laPlace(W, id, name, pt) { W.places[id] = { id, name, pt }; };
    globalThis.laShopActivity = function laShopActivity(id, weight) { W.shopActivities.push({ id, weight }); };

    var W = {
      group: new THREE.Group(),
      floors: new THREE.Group(),
      roofs: [],
      ticks: [],
      done: {},
      shops: {},
      places: {},
      shopActivities: [],
      roomLight: new THREE.PointLight(0xfff1dc, 0, 46, 1.1)
    };
    W.group.add(W.roomLight);
    laWorld = W;
    laRunAll(laBuildMotors(W));
  `);
  return ctx;
}

// Segment-vs-AABB intersection helper in 2D (lot-local x, z)
function segHitsBox(ax, az, bx, bz, x0, x1, z0, z1) {
  let t0 = 0, t1 = 1;
  const dx = bx - ax, dz = bz - az;
  const clip = (p, q) => {
    if (p === 0) return q >= 0;
    const r = q / p;
    if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; }
    else { if (r < t0) return false; if (r < t1) t1 = r; }
    return true;
  };
  return clip(-dx, ax - x0) && clip(dx, x1 - ax) && clip(-dz, az - z0) && clip(dz, z1 - az) && t0 <= t1;
}

describe('Pacific Motors: showroom cutaway, lighting, turntable & E-Mobility stand', () => {
  it('places the showroom ceiling and light panels on roof (none left on g) and lights inside the showroom', () => {
    const ctx = setupMotorsContext();
    const res = runInCtx(ctx, `(() => {
      const shop = W.shops.motors;
      const Fr = laMotorsFrame(W);
      const roofEntry = W.roofs.find(r => r.group === shop.g && !r.tag);
      const roofBoxes = recordedBoxes.filter(b => b.parent === roofEntry.roof);
      const ceilingOnRoof = roofBoxes.some(b => Math.abs(b.y - (shop.H - 0.06)) < 0.05 && b.w >= 30 && b.d >= 24);
      const lampsOnRoof = roofBoxes.filter(b => b.mat && b.mat.name === 'shopLamp').length;
      const ceilingLeftOnG = recordedBoxes.some(b => b.parent === shop.g && b.y >= shop.H - 0.5 && b.x >= 30 && b.x <= 62 && b.w >= 25 && b.d >= 20);

      laShowRoomOf(shop, true);
      const ease = () => { for (let i = 0; i < 240; i++) laRoomLightEase(W.roomLight, 1 / 60); };   // (it comes and goes over a second or two)
      ease();
      const hiddenWhenInside = roofEntry.roof.visible === false;
      const lightInside = { x: W.roomLight.position.x, y: W.roomLight.position.y, z: W.roomLight.position.z, intensity: W.roomLight.intensity };
      laShowRoomOf(shop, false); ease();
      const restoredWhenOut = roofEntry.roof.visible === true && W.roomLight.intensity === 0;
      return {
        Fr, H: shop.H, camOut: shop.camOut, camH: shop.camH,
        ceilingOnRoof, lampsOnRoof, ceilingLeftOnG,
        hiddenWhenInside, lightInside, restoredWhenOut
      };
    })()`);

    assert.equal(res.ceilingOnRoof, true, 'showroom ceiling must live on roof group');
    assert.ok(res.lampsOnRoof >= 6, `expected recessed showroom light panels on roof, got ${res.lampsOnRoof}`);
    assert.equal(res.ceilingLeftOnG, false, 'no opaque showroom ceiling slab may remain on static group g');
    assert.equal(res.hiddenWhenInside, true, 'laShowRoomOf(shop, true) hides showroom roof & ceiling');
    assert.equal(res.restoredWhenOut, true, 'laShowRoomOf(shop, false) restores roof and turns off room light');
    assert.ok(res.camOut < 0, 'camOut must be negative so cutaway camera looks from Ocean Ave glass front');
    assert.ok(res.lightInside.intensity > 0, 'room light turns on inside Pacific Motors');
    assert.ok(
      res.lightInside.x > res.Fr.x0 + 30 && res.lightInside.x < res.Fr.x0 + 62 &&
      res.lightInside.z > res.Fr.z0 + 3 && res.lightInside.z < res.Fr.z0 + 28,
      `roomLight (${res.lightInside.x.toFixed(1)}, ${res.lightInside.z.toFixed(1)}) must sit inside showroom bounds`
    );
  });

  it('seats the showcase red sedan flush on a rotating turntable and provides a grounded E-Mobility stand', () => {
    const ctx = setupMotorsContext();
    const res = runInCtx(ctx, `(() => {
      const shop = W.shops.motors;
      const tt = shop.g.children.find(c => c.name === 'la-motors-turntable');
      const heroCar = tt ? tt.children.find(c => c.userData && c.userData.rig) : null;
      const rotBefore = tt ? tt.rotation.y : 0;
      W.ticks.forEach(fn => fn(1.0, 0.05));
      const rotAfter = tt ? tt.rotation.y : 0;
      const emSign = shop.g.children.find(c => c.userData && /E-MOBILITY/i.test(c.userData.signText || ''));
      const emBase = recordedBoxes.find(b => b.parent === shop.g && Math.abs(b.x - 33.5) < 0.1 && Math.abs(b.z - 16.8) < 0.1 && Math.abs(b.h - 0.14) < 0.02);
      const emSignPosts = recordedBoxes.filter(b => b.parent === shop.g && Math.abs(b.x - 35.04) < 0.02 && Math.abs(b.h - 0.74) < 0.02);
      const emSignBack = recordedBoxes.find(b => b.parent === shop.g && Math.abs(b.x - 35.06) < 0.02 && Math.abs(b.d - 2.66) < 0.05);
      const seatPost = recordedBoxes.find(b => b.parent === shop.g && Math.abs(b.x - 33.04) < 0.05 && Math.abs(b.z - 16.1) < 0.05 && Math.abs(b.h - 0.86) < 0.05);
      const dividerOnG = recordedBoxes.filter(b => b.parent === shop.g && Math.abs(b.x - 62) < 0.05 && b.z > 3.2 && b.z < 27.9);
      const maxDividerTopOnG = dividerOnG.length ? Math.max(...dividerOnG.map(b => b.y + b.h / 2)) : 0;
      return {
        F: LA_CURB + 0.06,
        hasTurntable: Boolean(tt),
        keep: Boolean(tt && tt.userData.laKeep),
        ttY: tt ? tt.position.y : null,
        heroCarY: heroCar ? heroCar.position.y : null,
        rotDelta: rotAfter - rotBefore,
        hasEmSign: Boolean(emSign),
        hasEmBase: Boolean(emBase),
        emSignPostBottoms: emSignPosts.map(p => p.y - p.h / 2),
        hasEmSignBack: Boolean(emSignBack),
        hasSeatPost: Boolean(seatPost),
        maxDividerTopOnG,
        browse: shop.browse,
        counter: shop.counter,
        entryIn: shop.entryIn
      };
    })()`);

    assert.equal(res.hasTurntable, true, 'turntable group exists');
    assert.equal(res.keep, true, 'turntable must set laKeep so laMergeStatic preserves rotation');
    assert.ok(Math.abs(res.heroCarY - 0.16) < 1e-6, `hero sedan must rest flush on plinth top 0.16, got ${res.heroCarY}`);
    assert.ok(res.rotDelta > 0.005 && res.rotDelta < 0.05, `turntable should rotate smoothly on tick, got delta ${res.rotDelta}`);
    assert.equal(res.hasEmBase, true, 'E-Mobility display pedestal exists in showroom');
    assert.equal(res.hasEmSign, true, 'E-Mobility display sign exists in showroom');
    assert.equal(res.emSignPostBottoms.length, 2, 'E-Mobility sign must stand on 2 grounded steel posts');
    for (const b of res.emSignPostBottoms) assert.ok(Math.abs(b - res.F) < 1e-6, `E-Mobility sign post bottom ${b} must rest on floor ${res.F}`);
    assert.equal(res.hasEmSignBack, true, 'E-Mobility sign must have a backing board');
    assert.equal(res.hasSeatPost, true, 'E-Mobility bike saddle must be supported by a seat tube/post');
    assert.ok(res.maxDividerTopOnG <= 3.9, `x=62 divider on g (max y=${res.maxDividerTopOnG}) must clear cutaway camera ray to sales counter (y=4.60 at x=62)`);
    assert.deepEqual([...res.browse[0].items], ['pm-ebike', 'pm-scooter']);

    // Verify every showroom navigation transition clears turntable, reception desk, AND both lounge chairs (expanded by Kelo shoulder radius 0.42 u)
    const transitions = [
      [res.entryIn, ...res.browse[0].via, res.browse[0]],
      [res.browse[0], ...res.browse[1].via, res.browse[1]],
      [res.browse[1], ...res.browse[0].via, res.browse[0]],
      [res.browse[0], ...res.counter.via, res.counter],
      [res.browse[1], ...res.counter.via, res.counter]
    ];
    for (const pts of transitions) {
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        assert.equal(segHitsBox(a.x, a.z, b.x, b.z, 33.52, 42.48, 5.52, 14.48), false,
          `path (${a.x},${a.z})->(${b.x},${b.z}) must clear showroom turntable`);
        assert.equal(segHitsBox(a.x, a.z, b.x, b.z, 55.3, 56.7, 6.1, 10.9), false,
          `path (${a.x},${a.z})->(${b.x},${b.z}) must clear reception desk`);
        assert.equal(segHitsBox(a.x, a.z, b.x, b.z, 58.2, 59.8, 12.2, 13.8), false,
          `path (${a.x},${a.z})->(${b.x},${b.z}) must clear lounge chair 1`);
        assert.equal(segHitsBox(a.x, a.z, b.x, b.z, 58.2, 59.8, 15.2, 16.8), false,
          `path (${a.x},${a.z})->(${b.x},${b.z}) must clear lounge chair 2`);
      }
    }
  });
});

describe('Pacific Motors: service workshop lifts, tire rack & car carrier', () => {
  it('aligns Service Bay 1 lift pads flush with the raised sedan sill and grounds the tire rack clear of the workbench', () => {
    const ctx = setupMotorsContext();
    const res = runInCtx(ctx, `(() => {
      const F = LA_CURB + 0.06;
      const bayW = (112 - 8) / 5;
      const bay1Cx = 8 + 0.5 * bayW;
      const bay3Cx = 8 + 2.5 * bayW;
      const pads = recordedBoxes.filter(b => Math.abs(b.w - 0.32) < 0.01 && Math.abs(b.h - 0.06) < 0.01 && Math.abs(b.d - 0.32) < 0.01);
      const carriages = recordedBoxes.filter(b => Math.abs(b.w - 0.72) < 0.01 && Math.abs(b.h - 0.85) < 0.01 && Math.abs(b.d - 0.72) < 0.01);
      const bay1Pads = pads.filter(p => Math.abs(p.x - bay1Cx) < 2.0);
      const bay3Pads = pads.filter(p => Math.abs(p.x - bay3Cx) < 2.0);
      const wb = recordedBoxes.find(b => Math.abs(b.w - 20) < 0.01 && Math.abs(b.d - 1.6) < 0.01);
      const shelf = recordedBoxes.find(b => Math.abs(b.w - 10.9) < 0.05 && Math.abs(b.d - 0.58) < 0.02);
      const uprights = recordedBoxes.filter(b => Math.abs(b.w - 0.1) < 0.01 && Math.abs(b.h - 1.8) < 0.01 && Math.abs(b.d - 0.1) < 0.01);
      const tires = recordedCyls.filter(c => Math.abs(c.rt - 0.65) < 0.01 && Math.abs(c.h - 0.4) < 0.01);
      return {
        F,
        expectedRaisedSill: F + 1.4 + LA_CAR_SPECS.sedan.cl + 0.08,
        parkedFloorPan: F + LA_CAR_SPECS.sedan.cl,
        bay1PadTops: bay1Pads.map(p => p.y + p.h / 2),
        bay3PadTops: bay3Pads.map(p => p.y + p.h / 2),
        carriageBottoms: carriages.map(c => c.y - c.h / 2),
        wbMinX: wb ? wb.x - wb.w / 2 : null,
        shelfTop: shelf ? shelf.y + shelf.h / 2 : null,
        shelfMaxX: shelf ? shelf.x + shelf.w / 2 : null,
        uprightCount: uprights.length,
        uprightBottoms: uprights.map(u => u.y - u.h / 2),
        tireCount: tires.length,
        tireBottoms: tires.map(t => t.y - t.rt)
      };
    })()`);

    assert.equal(res.bay1PadTops.length, 4, 'Bay 1 must have 4 rubber lift pads');
    for (const top of res.bay1PadTops) {
      assert.ok(Math.abs(top - res.expectedRaisedSill) < 1e-6, `Bay 1 pad top ${top} must meet raised sedan rocker sill ${res.expectedRaisedSill}`);
    }
    assert.equal(res.bay3PadTops.length, 4, 'Bay 3 must have 4 lowered lift pads');
    for (const top of res.bay3PadTops) {
      assert.ok(top < res.parkedFloorPan, `Lowered Bay 3 pad top ${top} must clear parked sedan underbody ${res.parkedFloorPan}`);
    }
    assert.equal(res.carriageBottoms.length, 8, 'all 4 lift bays have 2 carriages each');
    for (const cb of res.carriageBottoms) {
      assert.ok(cb >= res.F - 1e-6, `lift carriage bottom ${cb} must never sink below workshop floor ${res.F}`);
    }
    assert.equal(res.uprightCount, 6, 'tire rack must have 6 grounded steel uprights');
    for (const b of res.uprightBottoms) {
      assert.ok(Math.abs(b - res.F) < 1e-6, `tire rack upright bottom ${b} must rest on floor ${res.F}`);
    }
    assert.equal(res.tireCount, 8);
    for (const tb of res.tireBottoms) {
      assert.ok(Math.abs(tb - res.shelfTop) < 1e-6, `tire bottom ${tb} must rest flush on tire rack shelf top ${res.shelfTop}`);
    }
    assert.ok(res.wbMinX > res.shelfMaxX + 1.0, `workbench minX (${res.wbMinX}) must clear tire rack maxX (${res.shelfMaxX})`);
    // Every display-lot palm must sit strictly outside showroom B (x 30..112, z 3..28) and workshop S (x 8..112, z 28..54)
    const palms = runInCtx(ctx, `(() => { const Fr = laMotorsFrame(W); return (W.palmExtra || []).map(p => ({ x: p.x - Fr.x0, z: p.z - Fr.z0 })); })()`);
    assert.equal(palms.length, 4);
    for (const p of palms) {
      const inShowroom = p.x >= 29.2 && p.x <= 112.8 && p.z >= 2.2 && p.z <= 28.8;
      const inWorkshop = p.x >= 7.2 && p.x <= 112.8 && p.z >= 27.2 && p.z <= 54.8;
      assert.equal(inShowroom, false, `palm (${p.x},${p.z}) must not overlap showroom`);
      assert.equal(inWorkshop, false, `palm (${p.x},${p.z}) must not grow inside service workshop`);
    }
  });

  it('builds the car carrier with symmetric outer posts, separate grounded wheels, flush cars, and clearance from sign and wash bay', () => {
    const ctx = setupMotorsContext();
    const res = runInCtx(ctx, `(() => {
      const Fr = laMotorsFrame(W);
      const shop = W.shops.motors;
      const carrier = shop.g.children.find(c => c.name === 'la-motors-carrier');
      const posts = recordedBoxes.filter(b => b.parent === carrier && Math.abs(b.h - 3.0) < 0.01);
      const leftPosts = posts.filter(p => p.z < 0);
      const rightPosts = posts.filter(p => p.z > 0);
      const tyres = recordedCyls.filter(c => c.parent === carrier && Math.abs(c.rt - 0.6) < 0.01);
      const carriedCars = carrier.children.filter(c => c.userData && c.userData.rig);
      // Carrier is rotated +PI/2 around Y: lot_z = carrier.position.z - local_x
      const carrierBoxes = recordedBoxes.filter(b => b.parent === carrier);
      const minLocalX = Math.min(...carrierBoxes.map(b => b.x - b.w / 2));
      const maxLocalX = Math.max(...carrierBoxes.map(b => b.x + b.w / 2));
      const lotMinZ = carrier.position.z - maxLocalX;
      const lotMaxZ = carrier.position.z - minLocalX;
      const washBayMinZ = Fr.d - 8 - 6; // center d - 8, depth 12
      return {
        leftCount: leftPosts.length,
        rightCount: rightPosts.length,
        minPostInnerZ: Math.min(...posts.map(p => Math.abs(p.z) - p.d / 2)),
        sedanHalfW: LA_CAR_SPECS.sedan.W / 2,
        tyreCount: tyres.length,
        tyreWidth: tyres[0] ? tyres[0].h : null,
        tyreBottoms: tyres.map(t => t.y - t.rt),
        carriedYs: carriedCars.map(c => c.position.y),
        lotMinZ, lotMaxZ, washBayMinZ
      };
    })()`);

    assert.equal(res.leftCount, 5);
    assert.equal(res.rightCount, 5);
    assert.ok(res.minPostInnerZ > res.sedanHalfW, `deck posts inner face (${res.minPostInnerZ}) must clear carried sedan half-width (${res.sedanHalfW})`);
    assert.equal(res.tyreCount, 8, 'car carrier must have 8 separate left/right tyres (4 axles x 2 sides)');
    assert.ok(res.tyreWidth <= 0.5, `tyres must be realistic width, got ${res.tyreWidth}`);
    for (const tb of res.tyreBottoms) {
      assert.ok(Math.abs(tb) < 1e-6, `carrier tyres must rest on local y = 0, got ${tb}`);
    }
    assert.deepEqual([...res.carriedYs], [1.6, 1.6, 4.55, 4.55], 'all 4 carried sedans must rest flush on lower (1.6) and upper (4.55) decks');
    assert.ok(res.lotMinZ > 58 + 1.5, `carrier north front (${res.lotMinZ.toFixed(2)}) must clear delivery sign at z = 58`);
    assert.ok(res.lotMaxZ < res.washBayMinZ - 1.5, `carrier south rear (${res.lotMaxZ.toFixed(2)}) must clear wash bay at z = ${res.washBayMinZ.toFixed(2)}`);
  });
});

describe('Pacific Motors: laParkedCars frustum bounds & motors:lounge activity', () => {
  it('updates instanceMatrix and recomputes bounding sphere & box on every InstancedMesh in laParkedCars', () => {
    const ctx = setupMotorsContext();
    const meshes = runInCtx(ctx, `(() => {
      const out = [];
      W.shops.motors.g.traverse(o => {
        if (o.isInstancedMesh) out.push({
          needsUpdate: o.instanceMatrix.needsUpdate,
          sphere: o.boundingSphereComputed,
          box: o.boundingBoxComputed,
          count: o.count
        });
      });
      return out;
    })()`);

    assert.ok(meshes.length >= 4, `expected at least 4 parked-car InstancedMeshes, got ${meshes.length}`);
    for (const m of meshes) {
      assert.equal(m.needsUpdate, true, 'instanceMatrix.needsUpdate must be true');
      assert.equal(m.sphere, true, 'computeBoundingSphere() must be called to prevent frustum pop-out');
      assert.equal(m.box, true, 'computeBoundingBox() must be called');
    }
  });

  it('routes motors:lounge cleanly around the reception desk and eases smoothly into and out of the chair', async () => {
    const ctx = setupMotorsContext();
    const res = await runInCtx(ctx, `(async () => {
      const walks = [];
      const tweenSamples = [];
      const roofCalls = [];
      globalThis.laGoTo = async () => true;
      globalThis.laWalkLocal = async (pts) => { walks.push(pts.map(p => ({ x: p.x - W.shops.motors.g.position.x, z: p.z - W.shops.motors.g.position.z }))); };
      globalThis.laFace = () => {};
      globalThis.laWait = async () => {};
      globalThis.keloAction = () => {};
      globalThis.laTween = async (ms, fn) => {
        const samples = [];
        for (const k of [0, 0.25, 0.5, 0.75, 1]) {
          fn(k);
          samples.push({ x: indoorTrip.pos.x, y: indoorTrip.pos.y, z: indoorTrip.pos.z });
        }
        tweenSamples.push(samples);
      };
      const origShow = laShowRoomOf;
      globalThis.laLeaving = globalThis.laLeaving || (() => {});
      globalThis.laShowRoomOf = (shop, inside) => { roofCalls.push(inside); origShow(shop, inside); };
      const act = LA_ACTIVITIES.find(a => a.key === 'motors:lounge');
      await act.run(W);
      return { walks, tweenSamples, roofCalls, finalPose: indoorTrip.pose, finalSpeech: state.speechBubble };
    })()`);

    assert.equal(res.walks.length, 2, 'entry and exit walks executed');
    for (const w of res.walks) {
      for (let i = 1; i < w.length; i++) {
        assert.equal(segHitsBox(w[i - 1].x, w[i - 1].z, w[i].x, w[i].z, 55.3, 56.7, 6.1, 10.9), false,
          `lounge walk (${w[i - 1].x.toFixed(1)},${w[i - 1].z.toFixed(1)})->(${w[i].x.toFixed(1)},${w[i].z.toFixed(1)}) must clear reception desk`);
      }
    }
    assert.equal(res.tweenSamples.length, 2, 'both sit-down and stand-up must use laTween');
    // His place is the seat's while he sits down, and where he stood while he gets up: the sit clip carries him between the two (tests/get-off-clear.test.js)
    const [sit, up] = res.tweenSamples;
    assert.ok(sit[0].x - up[0].x > 0.5 && sit[0].x === sit[4].x, `the seat ${sit[0].x}, before it ${up[0].x}`);
    assert.deepEqual([...res.roofCalls], [true, false]);
    assert.equal(res.finalPose, null);
    assert.equal(res.finalSpeech, '');
  });

  it('cleans up pose, speech, and roof safely when aborted mid-lounge (even if laWorld is already null)', async () => {
    const ctx = setupMotorsContext();
    const res = await runInCtx(ctx, `(async () => {
      let roofClosed = 0;
      globalThis.laGoTo = async () => true;
      globalThis.laWalkLocal = async () => {};
      globalThis.laFace = () => {};
      globalThis.keloAction = () => {};
      globalThis.laTween = async (ms, fn) => { fn(1); };
      const origShow = laShowRoomOf;
      globalThis.laShowRoomOf = (shop, inside) => { if (!inside) roofClosed++; if (laWorld) origShow(shop, inside); };

      // Case 1: abort while laWorld is still alive -> roof restored, pose & speech cleared
      let waitCalls = 0;
      globalThis.laWait = async () => { waitCalls++; if (waitCalls === 2) throw new Error('aborted'); };
      const act = LA_ACTIVITIES.find(a => a.key === 'motors:lounge');
      let err1 = null;
      try { await act.run(W); } catch (e) { err1 = e.message; }
      const after1 = { err1, pose: indoorTrip.pose, speech: state.speechBubble, roofClosed };

      // Case 2: abort after laWorld was disposed (null) -> does not throw inside finally
      waitCalls = 0;
      globalThis.laWait = async () => { waitCalls++; if (waitCalls === 2) { laWorld = null; throw new Error('aborted'); } };
      let err2 = null;
      try { await act.run(W); } catch (e) { err2 = e.message; }
      const after2 = { err2, pose: indoorTrip.pose, speech: state.speechBubble };
      return { after1, after2 };
    })()`);

    assert.equal(res.after1.err1, 'aborted');
    assert.equal(res.after1.pose, null);
    assert.equal(res.after1.speech, '');
    assert.equal(res.after1.roofClosed, 1, 'abort restores Pacific Motors roof');
    assert.equal(res.after2.err2, 'aborted', 'null laWorld does not mask abort error in finally');
    assert.equal(res.after2.pose, null);
    assert.equal(res.after2.speech, '');
  });
});

it('stays outside the showroom lounge when the route fails', async () => {
  const ctx = setupMotorsContext();
  const result = await runInCtx(ctx, `(async () => {
    const calls = [];
    globalThis.laGoTo = async id => { calls.push(id); return false; };
    globalThis.laWalkLocal = async () => { throw Error('walked into the showroom'); };
    globalThis.laShowRoomOf = () => { throw Error('opened the showroom'); };
    await LA_ACTIVITIES.find(a => a.key === 'motors:lounge').run(W);
    return calls;
  })()`);
  assert.deepEqual(Array.from(result), ['motors']);
});
