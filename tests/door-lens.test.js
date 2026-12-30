'use strict';
// BUG-687: the lens goes in and out of the town's doors after him; a porch is no room; what he stands beside stays solid; what lies on a thing fades with it.
// BUG-688: dark shade is never cut to black, dark paint of a building's file has the colour it was drawn with.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const read = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8');
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return s.slice(i, j); };
const F = read('followcam.js'), room = { x0: -6, x1: 3, z0: 0, z1: 5, y0: 0.4, y1: 6 };
let clock = 0;
const doors = (clear = () => true) => {
  const c = vm.createContext({ Math, performance: { now: () => (clock += 60) }, FCAM_UP: 0.3, FCAM_MIN: 1.2, fcamCast: null, fcamClear: (q, a, b) => clear(a, b), fcamFarmRoom: () => null, laTrip: {}, FCAM_ROOMS: ['cyber'], fcamRoomKnown: () => room });
  vm.runInContext(cut(F, 'const FCAM_LEAVE_S', '// The lens is still on its way') + cut(F, 'function fcamInBox', 'function fcamRoomAt') + cut(F, 'const FCAM_PORCH', '// How far from S that way') + '\nglobalThis.step = fcamLeaveStep; globalThis.porch = fcamPorch;', c);
  return c;
};
// his steps: from the desk to the door at x 1, out, and off along the front; or the same way back
const way = [[-4, 2], [1, 2], [1, 7], [-9, 7]];
const walk = pts => { const out = []; for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let d = 0; d < L; d += 0.25) out.push({ x: a[0] + (b[0] - a[0]) * d / L, y: 1.7, z: a[1] + (b[1] - a[1]) * d / L }); } return out; };

for (const [name, pts, start] of [['out', way, { x: -3, z: 2 }], ['in', [...way].reverse(), { x: -3, z: 7 }]]) test(`${name} by the door: the lens keeps to his steps, never through the front beside the door, never on top of him`, () => {
  const c = doors(), V = { trail: [], p: { x: name === 'out' ? -3 : -8, y: 2, z: start.z }, still: 0, rideT: 0 };
  let went = 0;
  for (const q of walk(pts)) {
    V.trail.push(q); const g = c.step(V, q, 0.06);
    if (g) { went++; assert.ok(Math.hypot(g.x - q.x, g.z - q.z) > 2.2, `${Math.hypot(g.x - q.x, g.z - q.z)} from him`); if (Math.abs(g.z - room.z1) < 0.5) assert.ok(Math.abs(g.x - 1) < 0.01, 'through the front'); V.p = { x: g.x, y: g.y, z: g.z }; }
  }
  assert.ok(went > 10, 'the lens never went by the door'); assert.equal(V.leave, null, 'let go once it is through');
  assert.equal(V.p.z > room.z1, name === 'out');
});

test('he came in by the same door a moment ago: out goes by the newer steps', () => {
  const c = doors(), V = { trail: walk([...way].reverse()), p: { x: -3, y: 2, z: 2 }, still: 0, rideT: 0 };
  c.step(V, V.trail[V.trail.length - 1], 0.06); let went = 0;
  for (const q of walk(way)) { V.trail.push(q); const g = c.step(V, q, 0.06); if (g) { went++; V.p = g; } }
  assert.ok(went > 10); assert.ok(V.p.z > room.z1);
});

test('he turns off right behind the door and stands there: beside the wall is not near enough, the lens goes on to where he is seen', () => {
  // (the packing shed's cooler: 1.5 u from him with the wall between, for four seconds. Seen only once the lens is at the door, x 1)
  const pts = walk([[-1, 7], [1, 7], [1, 4], [-0.6, 4]]), run = clear => { const c = doors(clear), V = { trail: [], p: { x: -2, y: 2, z: 7 }, still: 0, rideT: 0 }; let q; const go = () => { const g = c.step(V, q, 0.03); if (g) V.p = g; }; for (q of pts) { V.trail.push(q); go(); } for (let i = 0; i < 40; i++) go(); return V.p; };
  assert.ok(Math.abs(run(a => a.x > 0.9 && a.z < 6)['x'] - 1) < 0.2); assert.ok(run(a => a.x > 0.9 && a.z < 6).z < 6); assert.ok(run(() => true).z > 5.9, 'seen from outside: it stops there');
});

test('under the porch he is out of doors, in the room he is not', () => {
  const c = doors(); assert.equal(c.porch({ x: 1, y: 1.7, z: 6.5 }), true); assert.equal(c.porch({ x: 1, y: 1.7, z: 3 }), false); assert.equal(c.porch({ x: 1, y: 1.7, z: 12 }), false); assert.equal(c.porch({ x: 1, y: 1.7, z: -2 }), false);
});

test('what lies flat on a thing fades with it, what stands on it does not', () => {
  const box = (...b) => { const o = {}; return { o, box: b }; }, deck = box(0, 0, 0, 6, 2, 74), strip = box(0.2, 1.98, 0, 0.5, 2.05, 74), sign = box(5.98, 0.5, 5, 6.04, 1.5, 9), bin = box(2, 2, 5, 2.5, 3, 5.5), far = box(8, 1.98, 0, 9, 2.02, 5), all = [deck, strip, sign, bin, far];
  const c = vm.createContext({ Math, fcamMeshes: new Map(all.map(q => [q.o, q])), fcamNear: all, fcamFades: new Map(), fcamVehicleOf: () => null, fcamFadeable: () => true });
  vm.runInContext(cut(F, 'const FCAM_FLAT', 'const FCAM_KIN_A_LOOK') + '\nglobalThis.kin = fcamFadeOnIt;', c);
  const k = c.kin(deck.o); assert.equal(k.length, 3); assert.ok(k.includes(strip.o) && k.includes(sign.o)); assert.equal(c.kin(bin.o), null);
});

test('the trip hands the lens back where it is (out of a Kuber, a lift, a film shot)', () => {
  const s = cut(read('latrip.js'), 'function laInstallHooks', "if (typeof basementCamClaims"); let synced = 0, let_ = 0, his = 0;
  const c = vm.createContext({ performance, Math, state: { cameraMode: 'follow' }, laTrip: { kuber: {}, camCur: {} }, exploreCam: { ready: true, goalWas: {} }, laCamFrame: () => true, fcamFadeRest() {}, exploreSyncFromCamera: () => synced++, fcamLetGo: () => let_++, exploreCameraUpdate: () => ++his });
  vm.runInContext(s + '} laInstallHooks();', c); c.exploreCameraUpdate(); assert.equal(his, 0); c.laTrip.kuber = null; c.exploreCameraUpdate(); c.exploreCameraUpdate();
  assert.deepEqual([synced, let_, his, c.laTrip.camCur], [1, 1, 2, null]);
});

test('the grading keeps the dark: rises all the way from black, and is the old line above the toe', () => {
  const L = read('look.js'), k = +/contrast: ([\d.]+), toe/.exec(L)[1], t = +/toe: ([\d.]+)/.exec(L)[1], f = (t - 0.5) * k + 0.5;
  assert.ok(L.includes('mix( max( s, 0.0 ) * kf / kt, kc, step( kt, s ) )')); assert.ok(f > 0 && f / t > 0.7 && f / t < 1);
});

test("a building's dark paint has the colour it was drawn with, once; light ones and pictures are left", () => {
  const c = vm.createContext({}); vm.runInContext(cut(read('buildingmodels.js'), 'const BUILDING_MODEL_DARK', '// own: false') + '\nglobalThis.dark = buildingModelDark;', c);
  const m = (l, map) => { const q = { n: 0, map, userData: {}, color: { r: l, g: l, b: l, convertLinearToSRGB() { q.n++; } } }; return q; }, a = m(0.02), b = m(0.4), p = m(0.02, {}); for (const q of [a, a, b, p]) c.dark(q); assert.deepEqual([a.n, b.n, p.n], [1, 0, 0]);
});

test('a packed normal goes through surfaceUVs as it is stored (the mower flared white)', () => {
  const s = read('surfaces.js'), i = s.indexOf('const D = a.isInterleavedBufferAttribute'), body = s.slice(s.indexOf('Object.keys(geo.attributes).forEach', i - 900), s.indexOf("g2.setAttribute('uv'", i));
  const array = new Int8Array([1, 2, 3, 0, 124, 27, 0, 0, 9, 9, 9, 0, 0, -127, 5, 0]), a = { isInterleavedBufferAttribute: true, data: { array, stride: 8 }, offset: 4, itemSize: 3, normalized: true, get array() { return array; } };
  const out = {}, c = vm.createContext({ geo: { attributes: { normal: a } }, src: [1, 0], g2: { setAttribute: (n, q) => { out[n] = q; } }, THREE: { BufferAttribute: class { constructor(arr, z, n) { Object.assign(this, { arr: Array.from(arr), z, n }); } } }, Object });
  vm.runInContext(body, c); assert.deepEqual(out.normal.arr, [0, -127, 5, 124, 27, 0]); assert.equal(out.normal.n, true);
});

test('the low sun: its glint stops at the ceiling, small ones are untouched, and the swaps found their place', () => {
  const glint = (l, cap) => { const h = cap / 2; return l > h ? h + h * (1 - Math.exp((h - l) / h)) : l; };
  assert.equal(glint(0.3, 1), 0.3); assert.ok(glint(400, 1) <= 1 && glint(400, 1) > 0.99); for (let l = 0; l < 5; l += 0.1) assert.ok(glint(l + 0.1, 1) >= glint(l, 1));
  const L = read('lighting.js'); assert.ok(L.includes('return l > h ? c * ( ( h + h * ( 1.0 - exp( ( h - l ) / h ) ) ) / l ) : c;'));
  const V = read('vendor/three/three-global.js'); for (const a of ['#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )\\n', '#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )\\n']) assert.equal(V.split(a).length, 2, a);
});

test('no dark paint of any building file is darkened twice', () => {
  const dir = path.join(__dirname, '../assets/models/buildings'), B = read('buildingmodels.js'), srgb = v => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055), lin = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const c = vm.createContext({}); vm.runInContext(cut(B, 'const BUILDING_MODEL_DARK', '// own: false') + '\nglobalThis.dark = buildingModelDark;', c);
  const load = cut(B, 'function buildingModelMaterials', '// A building he goes into'); assert.ok(load.indexOf('buildingModelDark(src)') > 0 && load.indexOf('buildingModelDark(src)') < load.indexOf('src.color.getHexString()'), 'before anything reads the colour');
  let n = 0;
  for (const f of fs.readdirSync(dir).filter(q => q.endsWith('.glb'))) {
    const b = fs.readFileSync(path.join(dir, f)), j = JSON.parse(b.slice(20, 20 + b.readUInt32LE(12)));
    for (const m of j.materials || []) {
      const p = m.pbrMetallicRoughness || {}, [r, g, u] = p.baseColorFactor || [1, 1, 1], lum = 0.2126 * r + 0.7152 * g + 0.0722 * u; if (lum > 0.03 || p.baseColorTexture) continue;
      const col = { r, g, b: u, convertLinearToSRGB() { this.r = srgb(this.r); this.g = srgb(this.g); this.b = srgb(this.b); } }; c.dark({ color: col, userData: {} }); n++;
      for (const [k, was] of [['r', r], ['g', g], ['b', u]]) assert.ok(Math.abs(lin(col[k]) - was) < 1e-6, `${f} ${m.name}`);   // (what the shader makes of it is what the file says)
    }
  }
  assert.ok(n > 20);
});

test('a chair beside him does not fade for his legs or back; far off, or higher than his chest, it may', () => {
  const c = vm.createContext({ keloGroup: { position: { x: 0, y: 0, z: 0 } }, Math }); vm.runInContext(cut(F, 'function fcamLowBeside', '// Another vehicle') + cut(F, 'const fcamGap =', 'function fcamWorksWith') + '\nglobalThis.low = fcamLowBeside;', c);
  const low = (...box) => c.low({ box }); assert.equal(low(0.6, 0.9, -0.2, 1.2, 1.7, 0.1), true); assert.equal(low(3, 0, 0, 4, 1, 1), false); assert.equal(low(0.5, 0, 0, 1, 2.6, 1), false);
});

test('NetNode stays as it is while the lens is still in there, and is closed half a second after it is out', () => {
  const I = read('interiors.js'), o = v => ({ visible: v }), room = { root: { position: { x: 0, y: 0, z: 0 } }, inside: o(true), front: o(false), roof: o(false) };
  const c = vm.createContext({ interiorRooms: { cyber: room }, INTERIOR_SPECS: { cyber: { w: 8, d: 6, H: 4 } }, interiorScale: () => 1, interiorBuildInside() {}, inRoom: true, fcamLensInRoom: (a, b, d, e, f, was) => Boolean(was) || c.inRoom, fcamInDoorway: () => false });
  vm.runInContext(cut(I, 'function interiorShow(', 'if (typeof keloEveryFrame', ) + '\nthis.show = interiorShow; this.frame = interiorCloseFrame;', c);
  c.show('cyber', false); assert.ok(room.inside.visible && room.front.visible, 'its floor is there under the lens');
  c.frame(100); c.frame(103); assert.ok(room.inside.visible); c.inRoom = false; c.frame(103.1); assert.ok(room.inside.visible); c.frame(103.7); assert.ok(!room.inside.visible && room.roof.visible);
  c.show('cyber', true); c.show('cyber', false); assert.ok(!room.inside.visible, 'no lens in there: at once');
});

test('out of doors a house of the town is a wall for the lens, its glass and open door too', () => {
  const c = vm.createContext({ Math, FCAM_ROOMS: ['cyber', 'workshop'], fcamRoomKnown: k => (k === 'cyber' ? room : { x0: -99, x1: 99, z0: -99, z1: 99, y0: 0, y1: 9 }) });
  vm.runInContext(cut(F, 'const FCAM_HOUSES', '// The room of the town or the farm whose box he is in') + '\nthis.at = fcamHouseAt;', c);
  const S = { x: 1, y: 1.7, z: 9 }; assert.ok(Math.abs(c.at(S, 0, 0, -1) - 4) < 1e-9, 'before its door, looking at the lake'); assert.equal(c.at(S, 0, 0, 1), Infinity); assert.equal(c.at(S, 1, 0, 0), Infinity, 'to the side');
  assert.equal(c.at({ x: 1, y: 1.7, z: 3 }, 0, 0, -1), Infinity, 'he is in there himself');
});
