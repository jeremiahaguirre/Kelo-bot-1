'use strict';
// BUG-319: he welds, and a rack's post stands before his hands, a hand's breadth beside the line from the lens to his middle. It fades as anything
// between the lens and him does (js/followcam.js fcamFadeStep), while he stands at his work; walking past, only what hides his body counts.
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const src = fs.readFileSync(path.join(__dirname, '../js/followcam.js'), 'utf8'), a = src.indexOf('const _fcamHand'), b = src.indexOf('\n}', src.indexOf('function fcamFadeStep')) + 2;
const atWork = src.slice(src.indexOf('function fcamAtWork('), src.indexOf('\n', src.indexOf('function fcamAtWork('))) + '\n';
function faded(state, post = 0.24) {
  const THREE = require('../node_modules/three'), hand = (x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); o.updateMatrixWorld(true); return o; };
  const ctx = vm.createContext({ THREE, performance: { now: () => 1000 }, state, keloRightHand: hand(-0.3, 1.5, -0.7), keloLeftHand: hand(0.45, 1.5, -0.7), FCAM_FADE_HOLD_S: 0.4, FCAM_FADE_TO: 0.16, FCAM_FADE_OUT_S: 0.16, FCAM_FADE_BACK_S: 0.45,
    fcamFadeLook: 0, fcamOpened: new Map(), fcamFades: new Map(), begun: [], fcamView: { p: { x: 0, y: 2.4, z: 4 } }, camera: { fov: 56, aspect: 16 / 9 }, fcamPivot: { x: 0, y: 1.9, z: 0 }, fcamFadeable: () => true, fcamFadeEnd() {} });
  // (a post 0.12 thick, upright, at x 0.24 and z 2: the ray's way across that depth says whether it is met)
  ctx.keloGroup = { position: { x: 0, y: 0, z: 0 } }; ctx.fcamOwn = null; ctx.fcamBeside = ctx.fcamLowBeside = ctx.fcamHisMachine = () => false; ctx.fcamHisLook = ctx.fcamHisHides = ctx.fcamBesideHides = () => {}; ctx.fcamIsHis = ctx.fcamWallNow = () => false;
  vm.runInContext(atWork + `var fcamNotHis = () => false, fcamFadeKin = () => null, fcamNear = [{ o: 'post', solid: true, box: [${post} - 0.06, 0, 1.94, ${post} + 0.06, 4, 2.06] }], fcamMeshHit = (c, P, d, lo, hi) => { const t = (2 - P.z) / d.z, x = P.x + d.x * t; return t > lo && t < hi && Math.abs(x - ${post}) < 0.06 ? t : Infinity; }, fcamFadeStart = o => { begun.push(o); };\n` + src.slice(src.indexOf('function fcamFadeKeep('), src.indexOf('function fcamFadeEnd(')) + src.slice(a, b), ctx);
  vm.runInContext('var fcamMeets = () => true, fcamAlong = () => fcamNear, fcamWarmLine = [], fcamWarmStep = () => {}; fcamFadeStep({ x: 0, y: 1.9, z: 0 }, 0.016)', ctx); return Array.from(ctx.begun);
}
test('a post before his hands fades while he works, and not while he only walks by', () => {
  assert.ok(faded({ isPracticing: true, isWalking: false }).includes('post')); assert.ok(faded({ isBusy: true, isWalking: false }).includes('post'));
  // (right beside them: over his forearm; and one well off to the side stays as it is)
  assert.ok(faded({ isPracticing: true, isWalking: false }, 0.36).includes('post')); assert.ok(faded({ isPracticing: true, isWalking: false }, -0.28).includes('post')); assert.deepEqual(faded({ isPracticing: true, isWalking: false }, 0.9), []);
  assert.deepEqual(faded({ isPracticing: true, isWalking: true }), []); assert.deepEqual(faded({ isPracticing: false, isBusy: false, isWalking: false }), []);
});
test('the see-through copy of a material keeps its defines: its colours, and the soft light of the welding arc on it', () => {
  const THREE = require('../node_modules/three'), i = src.indexOf('function fcamFadeCopy'), ctx = vm.createContext({ Object }), copy = vm.runInContext(src.slice(i, src.indexOf('\n}', i) + 2) + '; fcamFadeCopy', ctx);
  const m = new THREE.MeshStandardMaterial(); m.defines = { ...m.defines, KELO_LINEAR_COLORS: '', KELO_ARC: 2 }; const c = copy(m);
  assert.deepEqual({ ...c.defines }, { STANDARD: '', KELO_LINEAR_COLORS: '', KELO_ARC: 2 }); assert.notEqual(c.defines, m.defines); assert.ok(c.transparent && !m.transparent);
});
// BUG-332: on its way round behind him the lens passed the welding bay's crane post a hand's breadth off, beside the line to him: three black pictures.
function close(box, eye = { x: 0, y: 2.4, z: 4 }, step = 0) {
  const ctx = vm.createContext({ THREE: require('../node_modules/three'), Map, Set, Math, performance: { now: () => 1000 }, state: { isWalking: true }, fcamFades: new Map(), fcamNear: [{ o: 'thing', solid: true, box }], camera: { fov: 56, aspect: 16 / 9 }, fcamMeshHit: (c, P, d, lo, hi) => { let t0 = lo, t1 = hi; ['x', 'y', 'z'].forEach((k, i) => { const a = (c.box[i] - P[k]) / d[k], b = (c.box[i + 3] - P[k]) / d[k]; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); }); return t0 <= t1 ? t0 : Infinity; } });
  const i = src.indexOf('const FCAM_CLOSE'), out = new Set(); vm.runInContext(src.slice(i, src.indexOf('const fcamCloseSet')) + '; globalThis.go = fcamCloseBy;', ctx); ctx.go(eye, { x: 0, y: 1.9, z: 0 }, out); return out.size === 1;
}
test('BUG-332: a post right before the lens fades though it is beside the line to him; a wall, a deck and what is further off stay', () => {
  assert.ok(close([0.35, 0, 3.2, 0.57, 5, 3.42]), 'the crane post, 60 cm off and to the side'); assert.ok(close([-0.7, 0, 3.4, -0.48, 5, 3.62]), 'on the other side');
  assert.ok(!close([0.35, 0, 1.2, 0.57, 5, 1.42]), 'the same post 2.7 units off'); assert.ok(!close([0.35, 0, 4.4, 0.57, 5, 4.62]), 'behind the lens');
  assert.ok(!close([0.6, 0, -8, 0.8, 5, 8]), 'a wall beside it'); assert.ok(!close([-9, 0, -9, 9, 9, 9]), "the house's shell"); assert.ok(!close([-3, 1.7, -3, 3, 1.9, 3.8]), 'a deck');
});

test('BUG-333: while he welds the view stands at his side, not behind his back; walking or done it is behind him', () => {
  const i = src.indexOf('const FCAM_WORK_SIDE'), side = (rig, isWalking = false) => vm.runInNewContext(src.slice(i, src.indexOf('\n}', src.indexOf('function fcamWorkSide')) + 2) + '; fcamWorkSide()', { Math, weldRig: rig, state: { isWalking }, fcamLineSide: () => 0, fcamToolSide: () => 0, keloGroup: { position: { x: 0, z: 0 }, rotation: { y: 0 } }, fcamSightSpot: y => y, fcamSightCost: y => (beam && y > Math.PI ? 2 : 0) }), beamed = () => { beam = true; return side({ active: true, arc: true }); };
  let beam = false;
  assert.ok(side({ active: true, arc: true }) > 0.7); assert.ok(side({ active: true, pose: { kind: 'weld' } }) > 0.7); assert.ok(side({ active: true, grinding: true }) > 0.7);
  assert.ok(beamed() < -0.7, 'the other side where a machine stands before him on that one'); assert.equal(side({ active: true, pose: { kind: 'reach' } }), 0); assert.equal(side({ active: true, arc: true }, true), 0); assert.equal(side({ active: false, arc: true }), 0);
});

test('chopping, digging, sweeping and work both his hands are put on are seen from the side; a door handle, a seat, a walk are not', () => {
  const THREE = require('../node_modules/three'), hand = (x, z) => { const o = new THREE.Object3D(); o.position.set(x, 1.2, z); o.updateMatrixWorld(true); return o; }, i = src.indexOf('const FCAM_TOOL_S');
  const ctx = vm.createContext({ Math, FCAM_WORK_SIDE: 0.95, FCAM_NEED: 2.8, state: { isWalking: false }, keloClip: { cur: null }, keloReach: { fn: null }, keloGroup: { position: { x: 0, y: 0, z: 0 }, rotation: { y: 0 } }, keloRightHand: hand(-0.2, 0.5), keloLeftHand: hand(0.2, 0.5),
    fcamSightW: new THREE.Vector3(), fcamView: { s: {}, base: 6, zoom: 1 }, fcamAtWork: () => ctx.work, fcamSits: () => ctx.sits, fcamCarrier: () => null, fcamSightSpot: y => ({ y, room: 6 }), fcamSightCost: P => (P.y > Math.PI ? ctx.right : 0), right: 0, work: true, sits: false });
  vm.runInContext(src.slice(i, src.indexOf('// Where the view belongs on foot (exploreCam.goal)')) + '; globalThis.go = fcamToolSide;', ctx);
  const clip = (name, mode) => { ctx.keloClip.cur = name ? { A: { name, mode }, phase: 'loop' } : null; };
  clip('chop', 'dig'); assert.equal(ctx.go(0.1), 0.95, 'at once'); ctx.right = 2; assert.equal(ctx.go(0.1), 0.95, 'the same side from stroke to stroke');
  ctx.state.isWalking = true; assert.equal(ctx.go(0.1), 0); ctx.state.isWalking = false; assert.equal(ctx.go(0.1), -0.95, 'the side where he is seen');
  clip(null); ctx.state.isWalking = true; ctx.go(0.1); ctx.state.isWalking = false; assert.equal(ctx.go(0.1), 0, 'at work, no tool');
  ctx.keloReach.fn = () => null; assert.equal(ctx.go(0.3), 0, 'a moment only'); assert.ok(ctx.go(0.4), 'packing, probing, scrubbing');
  ctx.state.isWalking = true; ctx.go(0.1); ctx.state.isWalking = false; ctx.keloLeftHand = hand(0.2, 0); assert.equal(ctx.go(5), 0, 'one hand on a door'); ctx.keloLeftHand = hand(0.2, 0.5); ctx.sits = true; assert.equal(ctx.go(5), 0, 'on his seat');
});

test('a thing fades as a whole or not at all: every mesh of a parked scooter with its stem, and what never fades is left alone', () => {
  const THREE = require('../node_modules/three'), mesh = n => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial()); m.name = n; return m; };
  const scooter = new THREE.Group(), stem = mesh('stem'), bar = mesh('bar'), off = mesh('hidden'), table = mesh('table'), post = mesh('post'); off.visible = false; scooter.add(stem, bar, off);
  const begun = [], ctx = vm.createContext({ THREE, Object, Map, vehicleMeshes: { v1: scooter }, fcamCarTops: () => new Set([scooter]), performance, weldFadeThing: o => (o === table ? [] : null), fcamFades: new Map(), fcamMeshes: new Map(), fcamFadeable: () => true, FCAM_FADE_HOLD_S: 0.4 });
  vm.runInContext(src.slice(src.indexOf('// A machine\'s look (js/machinelooks.js)'), src.indexOf('function fcamFadeEnd(')) + 'var fcamFadeStart = o => { fcamFades.set(o, { ready: true, k: 0, hold: 0.4 }); }; globalThis.keep = fcamFadeKeep;', ctx);
  ctx.keep(stem, 1); begun.push(...[...ctx.fcamFades.keys()].map(o => o.name)); assert.deepEqual(begun, ['stem', 'bar']);
  ctx.fcamFades.get(bar).hold = 0; ctx.keep(stem, 2); assert.equal(ctx.fcamFades.get(bar).hold, 0.4, 'held together');
  assert.equal(ctx.keep(table, 3), 0); assert.ok(!ctx.fcamFades.has(table)); assert.equal(ctx.keep(post, 4), 1); assert.ok(ctx.fcamFades.has(post));
});

test('a light thing fades further than a dark one, so both are seen as little', () => {
  const THREE = require('../node_modules/three'), i = src.indexOf('function fcamFadeTo('), to = vm.runInNewContext('const FCAM_FADE_TO = 0.16; ' + src.slice(i, src.indexOf('\n}', i) + 2) + '; fcamFadeTo'), m = c => to(new THREE.MeshStandardMaterial({ color: c }));
  assert.ok(m(0xffffff) < 0.04); assert.ok(m(0x101010) > 0.14); assert.ok(m(0x1f7a35) > m(0xffffff) * 2); assert.equal(to({ color: { r: 1, g: 1, b: 1 }, map: {} }), 0.16);
});

test('BUG-424: what he works with never fades for his hands (pan, hob, lathe before him); a post behind him, a house in one mesh and things while he is idle do', () => {
  const THREE = require('../node_modules/three'), i = src.indexOf('const FCAM_HAND_ON'), state = { isPracticing: true }, keloGroup = { position: { x: 0, y: 0, z: 0 }, rotation: { y: 0 } };
  const ctx = vm.createContext({ Math, state, keloGroup, _fcamHand: [new THREE.Vector3(-0.3, 1.5, 0.7), new THREE.Vector3(0.3, 1.5, 0.7)] }); vm.runInContext('var fcamNotHis = () => false;' + src.slice(i, src.indexOf('// What stands right before the lens')) + '; globalThis.go = b => fcamWorksWith({ box: b });', ctx);
  assert.ok(ctx.go([0.2, 1.3, 0.8, 0.6, 1.4, 1.2]), 'the pan under his hand'); assert.ok(ctx.go([-0.6, 0, 1.2, 0.6, 1.1, 2]), 'the stove he stands at'); state.isWalking = true; assert.ok(ctx.go([-0.6, 0, 1.2, 0.6, 1.1, 2]), 'a step to the side is still the job');
  assert.ok(!ctx.go([0.7, 0, -1, 0.82, 4, -0.88]), "a rack's post beside and behind him"); assert.ok(!ctx.go([-6, 0, -1, 6, 5, 9]), 'a whole house'); assert.ok(!ctx.go([-0.6, 0, 3, 0.6, 1.1, 4]), 'out of his reach');
  state.isPracticing = false; assert.ok(!ctx.go([0.2, 1.3, 0.8, 0.6, 1.4, 1.2]), 'he does nothing');
});

test('BUG-352: a machine of the Workshop fades as one thing, shell, table and camera; the one he works at counts as his while he stands at it', () => {
  const THREE = require('../node_modules/three'), box = (w, h, d) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial());
  const m = new THREE.Group(), inner = new THREE.Group(), shell = box(2, 2.2, 1.6), table = box(1, 0.1, 1), cam = box(0.2, 0.2, 0.2), hidden = box(1, 1, 1), wall = box(9, 4, 0.2); hidden.visible = false;
  m.userData.machineKey = 'aoi'; inner.add(table, cam); m.add(shell, inner, hidden); m.updateMatrixWorld(true); const keloGroup = { position: { x: 0, y: 0, z: 2.4 } }, state = { isPracticing: true };
  const cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b)), ctx = vm.createContext({ THREE, Math, keloGroup, state, fcamFadeable: () => true });
  vm.runInContext(atWork + cut('function fcamFadeThing', 'const FCAM_KIN_A_LOOK') + cut('const fcamGap', 'function fcamWorksWith') + '; globalThis.go = fcamFadeThing; globalThis.his = fcamHisMachine;', ctx);
  const got = ctx.go(shell); assert.equal(got.length, 3); [shell, table, cam].forEach(q => assert.ok(got.includes(q))); assert.equal(ctx.go(cam).length, 3); assert.equal(ctx.go(wall), null, 'a wall goes by itself');
  assert.ok(!ctx.his(shell), '1.6 u off'); keloGroup.position.z = 1.3; assert.ok(ctx.his(shell)); assert.ok(ctx.his(cam)); state.isWalking = true; assert.ok(!ctx.his(shell), 'walking past');
});
