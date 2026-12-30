'use strict';

// js/lamotors.js Pacific Motors after sheets C-101 and A-102: plan, sizes, ways, nothing floating (read from the models themselves), roof and lamp, car carrier,
// parked cars' bounds, and a smooth, abort-safe visit to the lounge.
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
      setColorAt() {}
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
        concreteDark: { name: 'concreteDark', userData: {} }, concrete: { name: 'concrete', userData: {} }, grass: { name: 'grass', userData: {} }
      };
    };
    globalThis.laShopLampMat = function laShopLampMat() { return { name: 'shopLamp', emissive: 0xfff8e6, userData: {} }; };
    globalThis.laPolNightMat = function laPolNightMat(W, o) { return { name: 'nightMat', ...o, userData: {} }; };
    globalThis.laPolRooftopUnits = function laPolRooftopUnits() {};
    globalThis.laLampPools = q => { W.pooled = q.poolSpots.length; q.nightMats.push({ mat: {}, on: 0.3, prop: 'opacity' }); };   // (no canvas here)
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
    globalThis.laLoadStudioGlb = async () => null;
    globalThis.laDisposeObject = () => {};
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

const fs = require('node:fs'), path = require('node:path');
const PLAN = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'tools', 'blender', 'la-motors', 'plan.json'), 'utf8'));
// The files' faces in metres: { part: [[x, y, z] three times] }
function readGlb(file) {
  const b = fs.readFileSync(path.join(__dirname, '..', 'assets', 'models', 'la-motors', file)), n = b.readUInt32LE(12), j = JSON.parse(b.toString('utf8', 20, 20 + n)), bin = b.subarray(28 + n), out = {};
  for (const q of j.nodes) {
    if (q.mesh === undefined) continue;
    const pr = j.meshes[q.mesh].primitives[0], A = j.accessors[pr.attributes.POSITION], v = j.bufferViews[A.bufferView], I = j.accessors[pr.indices], w = j.bufferViews[I.bufferView], T = out[q.name.split('_')[0]] = out[q.name.split('_')[0]] || [];
    const at = i => [0, 1, 2].map(k => bin.readInt16LE((v.byteOffset || 0) + i * v.byteStride + k * 2) / 32767 * q.scale[k] + q.translation[k]), ix = i => (I.componentType === 5125 ? bin.readUInt32LE((w.byteOffset || 0) + i * 4) : bin.readUInt16LE((w.byteOffset || 0) + i * 2));
    for (let i = 0; i < I.count; i += 3) T.push([at(ix(i)), at(ix(i + 1)), at(ix(i + 2))]);
  }
  return out;
}
const B = readGlb('building.glb'), SITE = readGlb('site.glb'), FENCE = SITE.Fence; B.Rooms = B.Rooms.concat(B.Show); SITE.Site = SITE.Site.concat(FENCE);
const bounds = T => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const t of T) for (const p of t) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); } return { lo, hi }; };
const near = (a, b, t, what) => assert.ok(Math.abs(a - b) <= t, `${what}: ${a.toFixed(3)}, wanted ${b.toFixed(3)}`);
// The loose pieces of some faces (faces that share a corner), each a box
function pieces(T) {
  const up = [], find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, ids = new Map(), id = p => { const k = p.map(v => Math.round(v * 2000)).join(); if (!ids.has(k)) { ids.set(k, up.length); up.push(up.length); } return ids.get(k); };
  const first = T.map(t => { const q = t.map(id); up[find(q[1])] = find(q[0]); up[find(q[2])] = find(q[0]); return q[0]; }), sets = new Map();
  T.forEach((t, i) => { const r = find(first[i]); if (!sets.has(r)) sets.set(r, []); sets.get(r).push(t); });
  return [...sets.values()].map(bounds);
}
// The distance from a line on the floor to a triangle seen from above, 0 where it lies under it
function lineToTri([ax, az], [bx, bz], t) {
  const P = t.map(p => [p[0], p[2]]), seg = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz, k = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l)) : 0; return Math.hypot(p[0] - a[0] - k * dx, p[1] - a[1] - k * dz); };
  let d = 1e9; for (let i = 0; i < 3; i++) { const c = P[i], e = P[(i + 1) % 3]; d = Math.min(d, seg(c, [ax, az], [bx, bz]), seg([ax, az], c, e), seg([bx, bz], c, e)); const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]), A = [ax, az], Z = [bx, bz]; if (o(A, Z, c) * o(A, Z, e) < 0 && o(c, e, A) * o(c, e, Z) < 0) return 0; }
  return d;
}

describe('Pacific Motors after C-101 and A-102 (BUG-723)', () => {
  it('has the same plan in the game and in the models', () => {
    const P = runInCtx(setupMotorsContext(), 'JSON.stringify({ ...LA_MOTORS, X: 0, Z: 0, w: laMotorsFrame(W).w / LA_U, d: laMotorsFrame(W).d / LA_U })'), J = JSON.parse(P);
    near(J.w, PLAN.W, 0.01, 'the lot is as wide as the streets leave it'); near(J.d, 91.44, 0.01, 'the 300 ft of C-101');
    const same = (a, b, what) => { assert.equal(a.length, b.length, what); a.forEach((q, i) => q.forEach((v, k) => (typeof v === 'number' ? near(v, b[i][k], 0.0021, `${what} ${i}`) : assert.equal(v, b[i][k])))); };
    same(J.stalls, PLAN.stalls, 'bays'); same(J.green, PLAN.green, 'beds'); same(J.shrubs, PLAN.shrubs, 'shrubs'); same(J.lamps, PLAN.lamps, 'lamps'); same(J.angled, PLAN.angled, 'angled');
    for (const k of ['west', 'shop', 'off', 'serv', 'east', 'front', 'ofront', 'rear', 'mid', 'parts']) near(J[k], PLAN.walls[k], 0.002, k);
  });
  it('is as big as drawn: the workshop 75 ft, bays, doors, fence 8 ft', () => {
    near(PLAN.walls.serv - PLAN.walls.shop, 22.86, 0.002, "75'-0\""); const s = bounds(B.Shell);
    near(s.hi[0] - s.lo[0], 36.9 + 0.35, 0.25, 'the building long'); near(s.hi[1], PLAN.HS, 0.01, 'its height'); assert.ok(s.lo[1] > -0.005, 'nothing of it under its floor');
    near(bounds(B.RestDoor).hi[1], 2.07, 0.02, 'a door'); near(bounds(SITE.Site).hi[1], 4.23, 0.02, 'the wash bay'); near(bounds(SITE.Lamp).hi[1], 8.02, 0.02, 'a lamp post');
    const fence = pieces(SITE.Site.filter(t => t.every(p => p[0] > 20 && p[0] < 40 && Math.abs(p[2] - PLAN.lot.z0) < 0.1))).map(b => b.hi[1]); near(Math.max(...fence), 2.49, 0.01, 'fence posts, 2.44 m of fence');
    for (const [k, x, z, way] of PLAN.stalls.map(q => q)) assert.ok(x > 0 && x < PLAN.W && z > 0 && z < PLAN.D, `${k} ${way} lies on the lot`);
  });
  it('has furniture at real heights: desk 0.74, counters 1.05 and 0.9, workbench 0.9, sofa 0.44, stool 0.68', () => {
    const top = (T, x, z, lo, hi) => { const y = T.filter(t => t.every(p => Math.abs(p[1] - t[0][1]) < 0.02) && t[0][1] > lo && t[0][1] < hi && lineToTri([x, z], [x + 0.01, z], t) === 0 | inside(t, x, z)).map(t => t[0][1]); return y.length ? Math.max(...y) : NaN; };
    const inside = (t, x, z) => { const s = [0, 1, 2].map(i => { const a = t[i], b = t[(i + 1) % 3]; return Math.sign((b[0] - a[0]) * (z - a[2]) - (b[2] - a[2]) * (x - a[0])); }); return s[0] === s[1] && s[1] === s[2] && s[0] !== 0; };
    const W = PLAN.walls, k = 22.86 / 765, X = p => 9 + (p - 150) * k, Z = p => 1.5 + (1862 - p) * k;
    near(top(B.Rooms, (X(690) + X(820)) / 2 + 0.65, W.mid - 1.15, 0.5, 0.741), 0.74, 0.011, 'a sales desk'); near(top(B.Rooms, X(603), Z(1674) + 0.4, 0.9, 1.2), 1.065, 0.02, 'the greeting desk'); near(top(B.Rooms, X(1200), Z(1703) + 0.1, 0.9, 1.2), 1.07, 0.02, 'the service counter');
    near(top(B.Rooms, X(1190), Z(1787) + 0.1, 0.7, 0.901), 0.9, 0.011, 'the kitchenette'); near(top(B.Work, X(560), W.mid + 0.7, 0.7, 0.95), 0.91, 0.02, 'the workbench'); near(top(B.Rooms, X(674), 4.0, 0.3, 0.6), 0.44, 0.02, 'a sofa'); near(top(B.Rooms, X(1215), Z(1703) + 0.78, 0.5, 0.8), 0.69, 0.02, 'a stool');
  });
  it('holds about a hundred vehicles, each in its own bay, aisles 24 ft', () => {
    const rects = PLAN.stalls.map(([, x, z, way]) => (way === 'x' ? [x - 2.743, x + 2.743, z - 1.3715, z + 1.3715] : [x - 1.3715, x + 1.3715, z - 2.743, z + 2.743]));
    rects.forEach((a, i) => rects.slice(i + 1).forEach((b, j) => assert.ok(Math.min(a[1], b[1]) - Math.max(a[0], b[0]) < 0.01 || Math.min(a[3], b[3]) - Math.max(a[2], b[2]) < 0.01, `bays ${i} and ${i + 1 + j}`)));
    const n = PLAN.stalls.filter(q => q[4]).length + PLAN.angled.length; assert.ok(n + 4 + 4 + 4 + 1 >= 95, `${n} on the lot`);
    near(PLAN.rows[0] - (PLAN.lot.x0 + 5.486), 7.315, 0.01, 'west aisle'); near(PLAN.rows[1] - PLAN.rows[0] - 2 * 5.486, 7.315, 0.01, 'middle aisle'); near(PLAN.lot.x1 - PLAN.rows[1] - 2 * 5.486, 7.63, 0.4, 'east aisle');
  });
  it('lets nothing float: every piece stands on the floor, on a wall, on a roof or on another piece', () => {
    const bad = [];
    for (const [name, T, extra] of [['rooms', B.Rooms, B.Shell], ['workshop', B.Work, B.Shell.concat(B.WorkRoof)], ['parts', B.Parts, B.Shell], ['roofs', B.Roof.concat(B.WorkRoof), B.Shell], ['site', SITE.Site, []], ['lamp', SITE.Lamp, []]]) {
      const P = pieces(T), H = pieces(extra).map(b => ({ ...b, held: true })), all = P.concat(H), e = 0.012, touch = (a, b) => [0, 1, 2].every(k => a.lo[k] <= b.hi[k] + e && b.lo[k] <= a.hi[k] + e);
      const todo = all.filter(b => b.held || b.lo[1] < 0.036); todo.forEach(b => { b.held = true; });
      const cell = new Map(), keys = b => { const o = []; for (let x = Math.floor(b.lo[0] - e); x <= Math.floor(b.hi[0] + e); x++) for (let z = Math.floor(b.lo[2] - e); z <= Math.floor(b.hi[2] + e); z++) o.push(x * 1000 + z); return o; };
      all.forEach(b => keys(b).forEach(k => { if (!cell.has(k)) cell.set(k, []); cell.get(k).push(b); }));
      while (todo.length) { const b = todo.pop(); for (const k of keys(b)) for (const c of cell.get(k)) if (!c.held && touch(b, c)) { c.held = true; todo.push(c); } }
      const loose = P.filter(b => !b.held); if (loose.length) bad.push(`${name}: ${loose.length} float, e.g. ${loose.slice(0, +process.env.LOOSE || 4).map(b => b.lo.map(v => v.toFixed(2)) + ' to ' + b.hi.map(v => v.toFixed(2))).join(' | ')}`);
    }
    assert.deepEqual(bad, []);
  });
  it('leaves him ways of 90 cm: in, to the desk, the bike, the pickup, the lounge, the coffee, the basin', () => {
    const ctx = setupMotorsContext(), info = JSON.parse(runInCtx(ctx, `JSON.stringify({ s: W.shops.motors, show: LA_MOTORS.show, U: LA_U, car: LA_MOTORS_CARS }, (k, v) => (k === 'g' || k === 'frame' || k === 'sunAt' ? undefined : v))`)), s = info.s, m = q => [q.x / info.U, q.z / info.U], D = PLAN.door[0] / 2 + PLAN.door[1] / 2;
    const solid = B.Shell.concat(B.Rooms).filter(t => Math.max(...t.map(p => p[1])) > 0.16 && Math.min(...t.map(p => p[1])) < 1.75);
    for (const [x, z, r, , kind] of info.show) { const c = info.car[kind], l = c.l, w = c.w, q = [[l, w], [l, -w], [-l, -w], [-l, w]].map(([a, b]) => [x + a * Math.cos(r) + b * Math.sin(r), 0.5, z - a * Math.sin(r) + b * Math.cos(r)]); solid.push([q[0], q[1], q[2]], [q[0], q[2], q[3]]); }
    const W = { entry: [m(s.door), m(s.entryIn)], counter: [m(s.entryIn), ...s.counter.via.map(m), m(s.counter)], bikes: [m(s.entryIn), ...s.browse[0].via.map(m), m(s.browse[0])], pickup: [m(s.entryIn), ...s.browse[1].via.map(m), m(s.browse[1])], lounge: [[D, 3.2], [D, 5.55], [23.3, 5.55], [23.8, 5.55]], restroom: [[D, 5.55], [D, 8.35], [23.25, 8.45], [23.35, 8.78]] };
    const suv = info.show[0], on = ([a, b]) => [suv[0] + a * Math.cos(suv[2]) + b * Math.sin(suv[2]), suv[1] - a * Math.sin(suv[2]) + b * Math.cos(suv[2])], Q = JSON.parse(runInCtx(ctx, 'JSON.stringify(LA_MOTORS_SUV)')); W.price = [[D, 8.35], [18.1, 7.05], [17.6, 7.33]]; W.suv = [[17.6, 7.33], on(Q.tail), on(Q.clear), on(Q.shut)];
    const thin = []; for (const k in W) for (let i = 1; i < W[k].length; i++) { let d = 1e9, at; for (const t of solid) { const q = lineToTri(W[k][i - 1], W[k][i], t); if (q < d) { d = q; at = t[0]; } } if (d < 0.44) thin.push(`${k} ${i}: ${d.toFixed(2)} m to ${at.map(v => v.toFixed(2))}`); }
    assert.deepEqual(thin, []);
  });
  it('takes the roof and ceiling off while he is in, and its lamp stands in the showroom', () => {
    const res = runInCtx(setupMotorsContext(), `(() => {
      const shop = W.shops.motors, Fr = laMotorsFrame(W), roof = W.roofs.find(r => r.group === shop.g && !r.tag).roof, ease = () => { for (let i = 0; i < 240; i++) laRoomLightEase(W.roomLight, 1 / 60); };
      laShowRoomOf(shop, true); ease(); const L = W.roomLight, a = { off: roof.visible === false, on: L.intensity, x: (L.position.x - Fr.x0) / LA_U, z: (L.position.z - Fr.z0) / LA_U };
      laShowRoomOf(shop, false); ease(); return { ...a, back: roof.visible === true && L.intensity === 0, camOut: shop.camOut };
    })()`);
    assert.ok(res.off && res.back && res.on > 0 && res.camOut < 0); assert.ok(res.x > PLAN.walls.west && res.x < PLAN.walls.off && res.z > PLAN.walls.front && res.z < PLAN.walls.mid);
  });
  it('keeps the lot\'s lamps off by day, clouds or not, and lights them after dark', () => {
    const r = runInCtx(setupMotorsContext(), `(() => { const D = W.motors, n = D.nights[0], out = { pooled: W.pooled, town: (W.poolSpots || []).length }; globalThis.controls = { target: { x: 0, y: 0, z: 0 } }; globalThis.camera = { position: { x: 1e6, y: 0, z: 1e6 } }; D.now = false; D.building = D.site = true; D.lampU = null; D.parts = null; D.parked = { sort() {} };
      for (const [k, sky] of Object.entries({ cloudy: { night: 0, dusk: 0, overcast: 1, hour: 13 }, night: { night: 1, dusk: 0, overcast: 0, hour: 22 } })) { globalThis.SKY_STATE = sky; D.at = -1e9; laMotorsTick(W, 0.016); out[k] = n.mat.opacity; } return out; })()`);
    assert.equal(r.pooled, PLAN.lamps.length + 2); assert.equal(r.town, 0, 'none in the town\'s list, which clouds light'); assert.equal(r.cloudy, 0); near(r.night, 0.3, 1e-6, 'after dark');
  });
  it('seats him in the SUV where its seat and wheel are, the door clear of him', () => {
    const Q = JSON.parse(runInCtx(setupMotorsContext(), 'JSON.stringify(LA_MOTORS_SUV)')), C = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'tools', 'blender', 'la-motors', 'cars.json'), 'utf8')).suv;
    near(Q.seat[0], C.seat[0], 0.07, 'the seat, run forward'); near(Q.seat[1], C.seat[1], 0.055, 'its cushion'); near(Q.seat[2], C.seat[2], 0.001, 'its middle'); Q.wheel.forEach((v, i) => near(v, C.wheel[i], 0.001, 'the wheel')); assert.equal(Q.rim, C.rim); assert.equal(Q.tilt, C.tilt);
    // (the door, 0.99 m from its hinge at 0.86, -0.895: where he stands while it moves lies outside its swing)
    for (const k of ['clear', 'shut']) assert.ok(Math.hypot(Q[k][0] - 0.86, Q[k][1] + 0.895) > 0.99 + 0.2, k);
  });
  it('leaves out only the fence\'s faces across it from further off, and the rooms no window shows', () => {
    const few = FENCE.filter((_, i) => i % 4 < 2); assert.equal(FENCE.length % 8, 0); for (const t of few.slice(0, 400)) { const w = Math.max(...t.map(p => Math.hypot(p[0] - t[0][0], p[2] - t[0][2]))); near(w, 0.02, 0.002, 'a picket\'s face'); const dx = Math.max(...t.map(p => p[0])) - Math.min(...t.map(p => p[0])); if (t.every(p => Math.abs(p[2] - PLAN.lot.z0) < 0.05)) near(dx, 0.02, 0.002, 'along the fence'); }
    const see = (x, z, y = 1.7) => JSON.parse(runInCtx(ctx, `JSON.stringify(laMotorsSees(W, { x: LA_ORIGIN.x + W.motors.g.position.x + ${x} * LA_U, y: ${y} * LA_U, z: LA_ORIGIN.z + W.motors.g.position.z + ${z} * LA_U }))`)), ctx = setupMotorsContext(), all = q => Object.keys(q).filter(k => q[k] === true).join();
    assert.equal(all(see(20, -6)), 'Show,Rooms', 'from Ocean Avenue'); assert.equal(all(see(30, 40)), 'Work,Parts', 'from the lot'); assert.equal(all(see(3, 20)), 'Show,Work', 'from the customers\' parking'); assert.equal(all(see(20, 8)), 'Show,Rooms', 'in the showroom'); assert.equal(all(see(25, 16)), 'Rooms,Work,Parts', 'in the workshop');
    // cars behind the building are not drawn; one can be seen past its corner, from above and from the lot
    const behind = (x, z, y, cx, cz) => runInCtx(ctx, `laMotorsBehind(W.motors, { x: LA_ORIGIN.x + W.motors.g.position.x + ${x} * LA_U, y: ${y} * LA_U, z: LA_ORIGIN.z + W.motors.g.position.z + ${z} * LA_U })({ x: ${cx} * LA_U, z: ${cz} * LA_U }, 'suv')`);
    assert.equal(behind(30, -9, 1.7, 30, 50), true, 'behind the offices and the workshop'); assert.equal(behind(30, -9, 1.7, 70, 30), false, 'past the corner'); assert.equal(behind(30, -9, 12, 30, 50), false, 'from above'); assert.equal(behind(30, 60, 1.7, 30, 35), false, 'from the lot'); assert.equal(behind(-9, 34, 1.7, 30, 50), false, 'from Studio Way');
    runInCtx(ctx, 'W.motors.roof.visible = false'); assert.equal(all(see(20, -6)), 'Show,Rooms,Work,Parts', 'its roof off');
  });
  it('drops the kerb where its drive meets Studio Way and Station Street', () => {
    for (const [x0, x1, road] of [[-4.7, 0.5, -4.62], [PLAN.W - 0.5, PLAN.W + 4.7, PLAN.W + 4.62]]) { const T = SITE.Site.filter(t => t.every(p => p[0] > x0 && p[0] < x1 && p[2] > 24 && p[2] < 33 && p[1] < 0.06)), b = bounds(T.filter(t => t.some(p => Math.abs(p[0] - road) < 0.02))); near(b.lo[1], -0.0205, 0.003, 'its lip lies on the road'); near(b.hi[1], 0.041, 0.003, 'and comes up to the pavement'); assert.ok(b.hi[2] - b.lo[2] > 6.6, 'as wide as the drive'); }
  });
  it('has cars of the size the game reckons with, six kinds on the lot and four different ones indoors', () => {
    const { read } = require('./machine-attach.js'), J = JSON.parse(runInCtx(setupMotorsContext(), `JSON.stringify({ cars: LA_MOTORS_CARS, show: LA_MOTORS.show, kinds: LA_LOT_KINDS, mix: LA_LOT_MIX })`));
    assert.equal(new Set(J.show.map(q => q[4])).size, 4); assert.deepEqual([...new Set(J.mix)].sort(), Object.keys(J.cars).sort());
    const size = (file, want) => { const g = read(path.join(__dirname, '../assets/models/la-motors', file)), lo = [9, 9, 9], hi = [-9, -9, -9]; g.updateMatrixWorld(true); g.traverse(n => { if (!want.test(n.name)) return; n.traverse(o => { const e = o.matrixWorld.elements; (o.prims || []).forEach(({ P }) => { for (let k = 0; k < P.length; k += 3) for (let i = 0; i < 3; i++) { const x = e[i] * P[k] + e[4 + i] * P[k + 1] + e[8 + i] * P[k + 2] + e[12 + i]; lo[i] = Math.min(lo[i], x); hi[i] = Math.max(hi[i], x); } }); }); }); return { lo, hi }; };
    for (const [k, c] of Object.entries(J.cars)) { const b = size(J.kinds[k], new RegExp('_' + k + '$')); near(b.hi[0] - b.lo[0], c.l * 2, 0.09, k + ' length'); near(b.hi[1], c.roof, 0.075, k + ' height'); near(b.lo[1], 0, 0.004, k + ' stands on its tyres'); }
  });
  it('stands its cars on their pads and lifts', () => {
    const res = runInCtx(setupMotorsContext(), `(() => { const g = W.shops.motors.g, F = LA_CURB + 0.06, y = n => g.children.find(c => c.name === n).position.y; return { show: [1, 2, 3, 4].map(i => y('la-motors-show-' + i) - F), lift: [1, 3, 4].map(i => (y('la-motors-bay-' + i) - F) / LA_U + LA_MOTORS_CARS[g.children.find(c => c.name === 'la-motors-bay-' + i).userData.kind].sill), five: (y('la-motors-bay-5') - F) / LA_U }; })()`);
    res.show.forEach(v => near(v / 1.6, 0.03, 0.002, 'on its pad')); res.lift.forEach((v, i) => near(v, [1.45, 0.1, 1.0][i] + 0.15, 0.002, 'the sill on the lift\'s rubber')); near(res.five, 0.18, 0.002, 'bay 5, on the ramps');
  });
});

describe('Pacific Motors: car carrier', () => {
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
      const carriedYs = W.motors.parked.rows.flatMap(R => R.list.filter(s => Math.abs(s.x - carrier.position.x) < 0.01).map(s => +(s.m.elements[13] - carrier.position.y).toFixed(4))).sort((a, b) => a - b);
      // Carrier is rotated +PI/2 around Y: lot_z = carrier.position.z - local_x
      const carrierBoxes = recordedBoxes.filter(b => b.parent === carrier);
      const minLocalX = Math.min(...carrierBoxes.map(b => b.x - b.w / 2));
      const maxLocalX = Math.max(...carrierBoxes.map(b => b.x + b.w / 2));
      const lotMinZ = carrier.position.z - maxLocalX;
      const lotMaxZ = carrier.position.z - minLocalX;
      const yard = [32.3, 63.6].map(z => z * LA_U);
      return {
        leftCount: leftPosts.length,
        rightCount: rightPosts.length,
        minPostInnerZ: Math.min(...posts.map(p => Math.abs(p.z) - p.d / 2)),
        sedanHalfW: LA_CAR_SPECS.sedan.W / 2,
        tyreCount: tyres.length,
        tyreWidth: tyres[0] ? tyres[0].h : null,
        tyreBottoms: tyres.map(t => t.y - t.rt),
        carriedYs,
        lotMinZ, lotMaxZ, yard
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
    assert.deepEqual([...res.carriedYs], [1.6, 1.6, 4.55, 4.55], 'all 4 carried cars must rest flush on lower (1.6) and upper (4.55) decks');
    assert.ok(res.lotMinZ > res.yard[0] + 3 && res.lotMaxZ < res.yard[1] - 8, `it stands in the delivery yard: ${res.lotMinZ.toFixed(1)} to ${res.lotMaxZ.toFixed(1)}`);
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

  it('eases smoothly on to the sofa and up again', async () => {
    const ctx = setupMotorsContext();
    const res = await runInCtx(ctx, `(async () => {
      Math.random = () => 0.99;   // (no coffee, no wash)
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

    assert.ok(res.walks.length >= 4, 'in, to the sofa, back, out');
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
