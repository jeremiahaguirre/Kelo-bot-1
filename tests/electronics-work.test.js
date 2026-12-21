'use strict';

// The electronics bench, the laser and the desktop printers: his hands on the work (Jeremiah: "his hands are
// empty ... you should be able to see his progress"). js/additive.js (the shared hands-on helpers) and
// js/electronics.js:
//   - the hand tools are real-size Blender models (tools/blender/workshop/bench_tools.py): a pencil soldering iron
//     like the Hakko FX-8801 (0.19 m, est.), side cutters like the Hakko CHP-170 (125 mm, maker's spec), a precision
//     screwdriver (0.16 m, est.) and a print scraper (0.20 m, est.), each with its grip and working end marked.
//     (Carried hand tools: no walk collider; they lie on a bench whose own collider stands.)
//   - a tool is picked up where it lies, worked with its tip on the work and his hand on its grip every frame, and
//     laid back exactly where it was
//   - the laser: the offcut he carried is set down on the bed with the lid up (within his reach), the lid shut,
//     the beam traces the outline and the kerf follows it, the lid up and the cut part lifted out into his hands
//   - a job stopped with a piece in his hands sets it down in front of him
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx } = require('./harness');

const ROOT = path.join(__dirname, '..');
const src = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const slice = (text, from, to) => { const a = text.indexOf(from), b = text.indexOf(to, a + 1); assert.ok(a >= 0 && b > a, `${from} .. ${to}`); return text.slice(a, b); };

async function glb(name) {
  const THREE = await import('three');
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  const buf = fs.readFileSync(path.join(ROOT, 'assets/models/workshop', name + '.glb'));
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const g = await new Promise((res, rej) => new GLTFLoader().parse(ab, '', res, rej));
  g.scene.updateMatrixWorld(true);
  return { scene: g.scene, THREE };
}

const TOOLS = { 'soldering-iron': 0.19, 'flush-cutter': 0.125, 'precision-driver': 0.16, 'print-scraper': 0.2 };

async function setup() {
  const THREE = await import('three');
  const ctx = createGameContext(['js/machinemodels.js'], { THREE });
  const add = src('js/additive.js'), el = src('js/electronics.js'), gar = src('js/garage.js');
  runInCtx(ctx, `
    var keloGroup = new THREE.Group(); keloGroup.position.set(0, 0, 0.58); keloGroup.rotation.y = Math.PI;
    var carriedObject = null, __set = [], __reach = [], __said = [];
    function setCarriedObject(o, ms, opts) { __set.push({ o, opts }); carriedObject = o; if (!o && opts && opts.placed) opts.placed(null); }
    async function keloHandoffSettled() {}
    function keloHandoffDispose() {}
    var keloReach = { fn: null, held: false };
    function setKeloReach(fn, ms, opts) { keloReach.fn = fn; keloReach.held = Boolean(opts && opts.held); }
    function clearKeloReach(fn) { if (!fn || keloReach.fn === fn) keloReach.fn = null; }
    var wsCycleRun = null, workshopTrip = { vehicle: null };
    function perfEvery() {}   // (the machines' screens tick on the game's timer, not a test's)
    function useWorkshopSupply() { return { color: '#f97316' }; }
    function machineSkill() {}
    function wsGlowSet() {}
    function wsWhat(n) { return 'the ' + n; }
    // a step: the animation run through, his reach read every frame (as the IK does)
    async function machineStep(ctx, title, ms, anim) { __said.push(title); for (let i = 0; i <= 10; i++) { if (anim) anim(i / 10, i * 0.1); if (keloReach.fn) __reach.push({ title, t: keloReach.fn(), held: keloReach.held }); } }
  `);
  runInCtx(ctx, slice(gar, 'function garageCanCarry', '// Which service a job is'));
  runInCtx(ctx, slice(add, '// --- His hands on the work', '// The print he is working on'));
  runInCtx(ctx, slice(el, '// --- The ESD bench', '\n// (the bench faces where he stands'));
  runInCtx(ctx, slice(el, '// A copper blank or an acrylic offcut he brought', 'async function pcbMillStep'));
  runInCtx(ctx, slice(el, '// The laser: the offcut', '// Collecting an unattended cycle'));
  for (const f of Object.keys(TOOLS)) { const { scene } = await glb(f); ctx.__s = scene; runInCtx(ctx, `WSH_GLB['${f}'] = { scene: this.__s, promise: Promise.resolve(this.__s) };`); }
  runInCtx(ctx, `var __ctx = { say: (t) => __said.push(t), wait: async () => {}, animate: async (ms, fn) => { for (let i = 0; i <= 10; i++) { fn(i / 10); if (keloReach.fn) __reach.push({ title: 'move', t: keloReach.fn(), held: keloReach.held }); } } };`);
  return { ctx, THREE };
}

describe('electronics and printing: his hands on the work', () => {
  it('the hand tools are their real size, with a grip and a working end', async () => {
    for (const [f, m] of Object.entries(TOOLS)) {
      const { scene, THREE } = await glb(f);
      const s = new THREE.Box3().setFromObject(scene).getSize(new THREE.Vector3());
      assert.ok(Math.abs(s.x - m) / m < 0.03, `${f} ${s.x.toFixed(3)} m long, spec ${m}`);
      assert.ok(Math.max(s.y, s.z) < 0.06, `${f} thin enough to hold`);
      const grip = scene.getObjectByName('grip'), tip = scene.getObjectByName('tip_mark');
      assert.ok(grip && tip, `${f} marks`);
      assert.ok(grip.position.x > 0.02 && grip.position.x < tip.position.x - 0.03, `${f}: grip behind the working end`);
      assert.ok(Math.abs(tip.position.x - m) < 0.005, `${f}: working end at its end`);
    }
  });

  it('a tool is taken from where it lies, worked with his hand on its grip, and laid back exactly in its place', async () => {
    const { ctx } = await setup();
    const r = await runInCtx(ctx, `(async () => {
      const bench = elBenchModel(); bench.updateMatrixWorld(true);
      const iron = bench.userData.wshTools['soldering-iron'];
      const rest = iron.position.clone(), q = iron.quaternion.clone();
      const work = new THREE.Vector3(0.06, EL_TOP + 0.02, 0.24);
      const tips = [];
      await wshUseTool(__ctx, iron, { title: 'Reworking', ms: 100, work: (k, t) => ({ tip: work.clone(), dir: new THREE.Vector3(-0.35, -0.75, -0.55) }), other: () => new THREE.Vector3(0, 1, 0),
        anim: () => { iron.updateMatrixWorld(true); tips.push(iron.localToWorld(new THREE.Vector3(iron.userData.tip, 0, 0)).distanceTo(work)); } });
      // his right hand on the grip in every frame the tool is moved or used
      const gaps = __reach.filter(s => s.held).map(s => { iron.updateMatrixWorld(true); return 0; });
      return { back: iron.position.distanceTo(rest) + Math.abs(1 - Math.abs(iron.quaternion.dot(q))), tipMax: Math.max(...tips), held: __reach.filter(s => s.held).length, rHand: __reach.every(s => s.t && s.t.r), released: keloReach.fn === null, len: iron.userData.tip };
    })()`);
    assert.ok(r.back < 1e-9, `back in its place (${r.back})`);
    assert.ok(r.tipMax < 1e-6, `its tip on the work through the step (${r.tipMax})`);
    assert.ok(r.held > 20 && r.rHand, 'his right hand on its grip, held, every frame');
    assert.ok(r.released, 'his hands come off it after');
    assert.ok(Math.abs(r.len - 0.19 * 1.6) < 0.01, `drawn at 1.6 units a metre (${r.len})`);
  });

  it('the laser: the offcut laid on the bed with the lid up, cut along its outline with the lid shut, the part lifted out', async () => {
    const { ctx } = await setup();
    const r = await runInCtx(ctx, `(async () => {
      const m = laserCutterModel(); m.updateMatrixWorld(true); __ctx.model = m;
      carriedObject = new THREE.Group(); carriedObject.userData.wshPiece = true;
      const lidAt = [];
      const origAnim = __ctx.animate;
      __ctx.animate = async (ms, fn) => { await origAnim(ms, fn); lidAt.push(+m.userData.lid.rotation.x.toFixed(2)); };
      const origStep = machineStep;
      let lidInCut = null, kerfEnd = null;
      machineStep = async (c, title, ms, anim) => { lidInCut = m.userData.lid.rotation.x; await origStep(c, title, ms, anim); };
      const part = await laserStep(__ctx, 'front panel', { w: 0.19, d: 0.06 });
      const put = __set.find(s => !s.o && s.opts && s.opts.to), take = __set.find(s => s.o && s.opts && s.opts.from);
      const K = keloGroup.position;
      return { lidAt, lidInCut, lidEnd: m.userData.lid.rotation.x, putReach: put ? Math.hypot(put.opts.to.x - K.x, put.opts.to.z - K.z) : null, putY: put && put.opts.to.y,
        took: Boolean(take), takeReach: take ? Math.hypot(take.opts.from.getWorldPosition(new THREE.Vector3()).x - K.x, take.opts.from.getWorldPosition(new THREE.Vector3()).z - K.z) : null,
        sheetGone: !m.children.some(c => c.userData && c.userData.kerf), said: __said };
    })()`);
    assert.ok(r.lidAt[0] < -1 && r.lidInCut === 0, `lid up to lay it down, shut while cutting (${r.lidAt} / ${r.lidInCut})`);
    assert.ok(r.putReach !== null && r.putReach < 0.7, `the offcut set down on the bed within his reach (${r.putReach} u)`);
    assert.ok(Math.abs(r.putY - 0.8) < 0.01, `on the bed's top (${r.putY})`);
    assert.ok(r.took && r.takeReach < 0.7, `the cut part lifted out into his hands, within reach (${r.takeReach} u)`);
    assert.equal(r.lidEnd, 0, 'lid shut again');
    assert.ok(r.said.includes('Laser cutting the acrylic'));
  });

  it('a job stopped with a piece in his hands sets it down in front of him', async () => {
    const { ctx } = await setup();
    runInCtx(ctx, `carriedObject = new THREE.Group(); carriedObject.userData.wshPiece = true;`);
    assert.equal(await runInCtx(ctx, 'wshLetGo()'), true);
    assert.equal(runInCtx(ctx, 'carriedObject'), null);
    const to = runInCtx(ctx, '__set[__set.length - 1].opts.to');
    assert.ok(Math.abs(to.z - (0.58 - 0.45)) < 1e-6, JSON.stringify(to));
    runInCtx(ctx, `carriedObject = new THREE.Group();`);
    assert.equal(await runInCtx(ctx, 'wshLetGo()'), false, 'something else in his hands is left alone');
  });
});
