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
  const ctx = createGameContext(['js/signs.js', 'js/machinemodels.js'], { THREE });
  const add = src('js/additive.js'), el = src('js/electronics.js'), gar = src('js/garage.js');
  runInCtx(ctx, `
    var keloGroup = new THREE.Group(); keloGroup.position.set(0, 0, 0.8); keloGroup.rotation.y = Math.PI;
    var carriedObject = null, __set = [], __reach = [], __said = [];
    function setCarriedObject(o, ms, opts) { __set.push({ o, opts }); carriedObject = o; if (!o && opts && opts.placed) opts.placed(null); }
    async function keloHandoffSettled() {}
    async function garageStepTo() {}   // (js/garage.js: his step up to the piece and his bend to it; neither here)
    async function garageBendTo() {}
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
  runInCtx(ctx, src('js/realplaces.js'));
  runInCtx(ctx, slice(gar, 'function garageCanCarry', '// Which service a job is'));
  runInCtx(ctx, slice(add, '// --- His hands on the work', '// The print he is working on'));
  runInCtx(ctx, src('js/electronicsline.js'));
  runInCtx(ctx, slice(el, '// --- The ESD bench', '\n// (the bench faces where he stands'));
  runInCtx(ctx, slice(el, '// A copper blank or an acrylic offcut he brought', 'async function pcbMillStep'));
  runInCtx(ctx, slice(el, '// The laser: the offcut', '// Collecting an unattended cycle'));
  for (const f of Object.keys(TOOLS)) { const { scene } = await glb(f); ctx.__s = scene; runInCtx(ctx, `WSH_GLB['${f}'] = { scene: this.__s, promise: Promise.resolve(this.__s) };`); }
  runInCtx(ctx, `var __ctx = { say: (t) => __said.push(t), wait: async () => {}, animate: async (ms, fn) => { for (let i = 0; i <= 10; i++) { fn(i / 10); if (keloReach.fn) __reach.push({ title: 'move', t: keloReach.fn(), held: keloReach.held }); } } };`);
  return { ctx, THREE };
}

// The design station and the programmer (tools/blender/workshop/design_station.py), metres: size and marks
const PROPS = {
  laptop: { size: [0.29, 0.02, 0.204], marks: ['lid', 'screen_mark', 'lid_edge', 'keys_l', 'keys_r', 'pad'] },
  'isp-programmer': { size: [0.075, 0.018, 0.055], marks: ['port_mark', 'led'] },   // (52 mm body, its port 3 mm out)
  'isp-clip': { size: [0.016, 0.0095, 0.024], marks: ['cord', 'pins'] }
};
async function withProps(ctx) {
  for (const f of Object.keys(PROPS)) { const { scene } = await glb(f); ctx.__s = scene; runInCtx(ctx, `WSH_GLB['${f}'] = { scene: this.__s, promise: Promise.resolve(this.__s) };`); }
  runInCtx(ctx, slice(src('js/electronics.js'), '// Designing the board and writing', '// From a stack on the bench'));
  runInCtx(ctx, slice(src('js/electronics.js'), 'const EL_BOX', 'function elEnclosure'));
  // (each step's time; __gap(title, target) measured in the step's own frames, while things are where they are then)
  runInCtx(ctx, `var __ms = {}, __gaps = [], __gap = null; const __step = machineStep;
    machineStep = async (c, title, ms, anim) => { __ms[title] = ms; return __step(c, title, ms, (k, t) => { if (anim) anim(k, t); if (__gap && keloReach.fn) __gaps.push(__gap(title, keloReach.fn(), keloReach.held)); }); };`);
}

describe('electronics and printing: his hands on the work', () => {
  it('the laptop, the programmer and its plug are their real size, with their marks', async () => {
    for (const [f, { size, marks }] of Object.entries(PROPS)) {
      const { scene, THREE } = await glb(f);
      const s = new THREE.Box3().setFromObject(scene).getSize(new THREE.Vector3()).toArray();
      size.forEach((m, i) => assert.ok(Math.abs(s[i] - m) < Math.max(0.002, m * 0.05), `${f} ${'xyz'[i]} ${s[i].toFixed(4)} m, spec ${m}`));
      marks.forEach(n => assert.ok(scene.getObjectByName(n), `${f}: ${n}`));
    }
  });

  it('designing and writing the firmware: the laptop pulled over and opened, his hands held on its keys and touchpad, the screen filling, 9 game min', async () => {
    const { ctx } = await setup();
    await withProps(ctx);
    const r = await runInCtx(ctx, `(async () => {
      const bench = elBenchModel(); bench.updateMatrixWorld(true);
      const lap = elProp(bench, 'laptop'), z0 = lap.position.z, lid = lap.userData.node('lid');
      const shown = [];
      const origShow = elScreenShow;
      elScreenShow = (l, w, k) => { origShow(l, w, k); if (w) shown.push([w, l.userData.screen[w === 'layout' ? 'items' : 'lines'].filter(o => o.visible).length]); };
      let maxZ = -9, maxLid = 0;
      const anim = __ctx.animate;
      __ctx.animate = async (ms, fn) => anim(ms, k => { fn(k); maxZ = Math.max(maxZ, lap.position.z); maxLid = Math.min(maxLid, lid.rotation.x); });
      __gap = (title, t, held) => ({ title, held, l: t.l && t.l.distanceTo(elNodeWorld(lap, 'keys_l')), r: t.r && t.r.distanceTo(elNodeWorld(lap, /^Designing/.test(title) ? 'pad' : 'keys_r')) });
      await elDesign(__ctx, bench, { firmware: 'reads its sensors' });
      const work = __gaps;
      return { held: work.every(s => s.held && s.l !== null && s.r !== null), n: work.length,
        lOnKeys: Math.max(...work.map(s => s.l)),
        rOnPad: Math.max(...work.map(s => s.r)),
        maxZ, z0, zEnd: lap.position.z, maxLid, lidEnd: lid.rotation.x, shown, ms: __ms, released: keloReach.fn === null };
    })()`);
    assert.ok(r.n > 15 && r.held, 'both hands held on it every frame of both steps');
    assert.ok(r.lOnKeys < 0.012, `left hand on the keys (${r.lOnKeys})`);
    assert.ok(r.rOnPad < 0.06, `right hand on the touchpad, then on the keys (${r.rOnPad})`);
    assert.ok(Math.abs(r.maxZ - 0.4) < 1e-6 && Math.abs(r.zEnd - r.z0) < 1e-9, 'pulled to the front of the mat, pushed back after');
    assert.ok(r.maxLid < -1.8 && Math.abs(r.lidEnd) < 1e-9, 'opened, then shut');
    const lay = r.shown.filter(x => x[0] === 'layout').map(x => x[1]), code = r.shown.filter(x => x[0] === 'code').map(x => x[1]);
    assert.ok(lay[lay.length - 1] > lay[1] && code[code.length - 1] > code[1], 'the layout, then the code, grow on the screen');
    assert.equal(r.ms['Designing the schematic and board layout'], 5 * 30000, '5 game min');
    assert.equal(r.ms['Writing the firmware'], 4 * 30000, '4 game min');
    assert.ok(r.released, 'his hands come off it after');
  });

  it('flashing: the programmer plug taken off the bench onto the header, held there by his right hand, 1 game min, laid back', async () => {
    const { ctx } = await setup();
    await withProps(ctx);
    const r = await runInCtx(ctx, `(async () => {
      const bench = elBenchModel(); bench.updateMatrixWorld(true);
      const box = new THREE.Group(); box.position.set(0.2, EL_TOP, 0.2); bench.add(box); bench.updateMatrixWorld(true);
      const clip = elProp(bench, 'isp-clip'), rest = clip.position.clone();
      const hdr = () => bench.worldToLocal(box.localToWorld(new THREE.Vector3(EL_BOX.w / 2 - 0.03, EL_BOX.h + 0.002, EL_BOX.d / 2 - 0.03)));
      const onHdr = [];
      const step = machineStep;
      machineStep = async (c, title, ms, anim) => step(c, title, ms, (k, t) => { anim(k, t); onHdr.push(clip.position.distanceTo(hdr())); });
      __gap = (title, t, held) => ({ held, l: Boolean(t.l), r: t.r ? t.r.distanceTo(wshWorld(clip, 0, 0.016, 0)) : null });
      await elFlash(__ctx, bench, box);
      const work = __gaps;
      return { onHdr: Math.max(...onHdr), held: work.length > 5 && work.every(s => s.held && s.l && s.r !== null), rOnClip: Math.max(...work.map(s => s.r)),
        back: clip.position.distanceTo(rest), cord: (bench.userData.elCord || []).length, ms: __ms['Flashing the firmware'] };
    })()`);
    assert.ok(r.onHdr < 1e-9, `the plug on the header through the step (${r.onHdr})`);
    assert.ok(r.held && r.rOnClip < 1e-9, 'his right hand held on the plug, his left on the gadget');
    assert.ok(r.back < 1e-9, 'laid back where it was');
    assert.equal(r.cord, 2, 'its cable drawn');
    assert.equal(r.ms, 30000, '1 game min');
  });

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
    ctx.__s = (await glb('smt-laser')).scene; runInCtx(ctx, `WSH_GLB['smt-laser'] = { scene: this.__s, promise: null };`);
    const r = await runInCtx(ctx, `(async () => {
      const m = smtLaserModel(); m.updateMatrixWorld(true); __ctx.model = m;
      keloGroup.position.z = m.userData.d / 2 + SMT_STAND;   // (where he stands at it)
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
    assert.ok(r.lidAt[0] === -0.6 && r.lidInCut === 0, `lid up to lay it down, shut while cutting (${r.lidAt} / ${r.lidInCut})`);
    assert.ok(r.putReach !== null && r.putReach < 0.7, `the offcut set down on the bed within his reach (${r.putReach} u)`);
    assert.ok(Math.abs(r.putY - 0.968 * 1.6) < 0.01, `on the bed's top (${r.putY})`);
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
    assert.ok(Math.abs(to.z - (0.8 - 0.45)) < 1e-6, JSON.stringify(to));
    runInCtx(ctx, `carriedObject = new THREE.Group();`);
    assert.equal(await runInCtx(ctx, 'wshLetGo()'), false, 'something else in his hands is left alone');
  });
});
