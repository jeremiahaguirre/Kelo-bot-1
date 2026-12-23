'use strict';
// BUG-319: he welds, and a rack's post stands before his hands, a hand's breadth beside the line from the lens to his middle. It fades as anything
// between the lens and him does (js/followcam.js fcamFadeStep), while he stands at his work; walking past, only what hides his body counts.
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const src = fs.readFileSync(path.join(__dirname, '../js/followcam.js'), 'utf8'), a = src.indexOf('const _fcamHand'), b = src.indexOf('\n}', src.indexOf('function fcamFadeStep')) + 2;
function faded(state, post = 0.24) {
  const THREE = require('../node_modules/three'), hand = (x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); o.updateMatrixWorld(true); return o; };
  const ctx = vm.createContext({ THREE, performance: { now: () => 1000 }, state, keloRightHand: hand(-0.3, 1.5, -0.7), keloLeftHand: hand(0.45, 1.5, -0.7), FCAM_FADE_HOLD_S: 0.4, FCAM_FADE_TO: 0.16, FCAM_FADE_OUT_S: 0.16, FCAM_FADE_BACK_S: 0.45,
    fcamFadeLook: 0, fcamOpened: new Map(), fcamFades: new Map(), begun: [], fcamView: { p: { x: 0, y: 2.4, z: 4 } }, fcamFadeable: () => true, fcamFadeEnd() {} });
  // (a post 0.12 thick, upright, at x 0.24 and z 2: the ray's way across that depth says whether it is met)
  ctx.keloGroup = { position: { x: 0, y: 0, z: 0 } };
  vm.runInContext(`var fcamFadeKin = () => null, fcamNear = [{ o: 'post', solid: true }], fcamMeshHit = (c, P, d, lo, hi) => { const t = (2 - P.z) / d.z, x = P.x + d.x * t; return t > lo && t < hi && Math.abs(x - ${post}) < 0.06 ? t : Infinity; }, fcamFadeStart = o => { begun.push(o); };\n` + src.slice(a, b), ctx);
  vm.runInContext('fcamFadeStep({ x: 0, y: 1.9, z: 0 }, 0.016)', ctx); return Array.from(ctx.begun);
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
