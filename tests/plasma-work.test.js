'use strict';

// The CNC plasma table by his hands (js/garage.js plasmaCut): a sheet of 10-gauge plate off the stack on the
// table's right end, carried (light enough for his hands: under 25 kg) and laid on the slats at the cutting end,
// the kerf grows behind the torch along the part's outline, the part lifted out of the skeleton and laid across
// the middle of the slats, the skeleton (now with the part's hole in it) carried to the scrap pile on the floor.
// Every piece is taken from where it is shown and set down where it then shows: nothing appears or vanishes.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx } = require('./harness');

const ROOT = path.join(__dirname, '..');
const src = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const slice = (text, from, to) => { const a = text.indexOf(from), b = text.indexOf(to, a + 1); assert.ok(a >= 0 && b > a, `${from} .. ${to}`); return text.slice(a, b); };

async function setup() {
  const THREE = await import('three');
  const ctx = createGameContext(['js/signs.js', 'js/machinemodels.js'], { THREE });
  const gar = src('js/garage.js'), cnc = src('js/cnc.js');
  runInCtx(ctx, slice(cnc, 'function strokePoints', '\nfunction cncProgram'));
  runInCtx(ctx, `
    var keloGroup = new THREE.Group();
    var carriedObject = null, __set = [], __reach = [], __said = [], __walk = [], __supply = [];
    function setCarriedObject(o, ms, opts) { __set.push({ o, opts }); carriedObject = o; if (!o && opts && opts.placed) opts.placed(null); }
    async function keloHandoffSettled() {}
    async function gloveFor() {} async function gloveDone() {}   // (js/workgloves.js: its own test)
    async function garageStepTo() {}   // (js/garage.js: his step up to the piece and his bend to it; neither here)
    async function garageBendTo() {}
    function keloHandoffDispose() {}
    var keloReach = { fn: null };
    function setKeloReach(fn) { keloReach.fn = fn; }
    function clearKeloReach(fn) { if (!fn || keloReach.fn === fn) keloReach.fn = null; }
    var wsCycleRun = null, workshopTrip = { vehicle: null }, WORKSHOP_SUPPLIES = { steelPlate: { re: /steel plate/i } };
    function perfEvery() {}   // (the screen ticks on the game's timer, not a test's)
    function useWorkshopSupply(k) { __supply.push(k); }
    function machineSkill() {}
    function wsGlowSet() {}
    function wsSpray() {} const jets = []; function weldLooseSparks(at, floor) { jets.push([at.y, floor]); }
    function wsClearSpray() {}
    function wsWhat(n) { return 'the ' + n; }
    async function writeCam(ctx, def, name) { __said.push('CAM ' + name); }
    async function machineStep(ctx, title, ms, anim) { __said.push(title); for (let i = 0; i <= 10; i++) { if (anim) anim(i / 10, i * 0.1); if (keloReach.fn) __reach.push({ title, t: keloReach.fn() }); } }
  `);
  runInCtx(ctx, slice(gar, 'function garageCanCarry', '// The side of the car on the lift'));
  runInCtx(ctx, slice(gar, 'async function garageTake', '\n// A job stopped part way (he was called away'));
  runInCtx(ctx, src('js/realplaces.js'));
  runInCtx(ctx, slice(src('js/additive.js'), '// A point in a model\'s own space', '// Which side of a model'));
  runInCtx(ctx, slice(src('js/additive.js'), '// His hands on points', '// A hand tool picked up'));
  runInCtx(ctx, slice(src('js/additive.js'), '// A piece into his hands from where it is shown', '// Whether this visit is over'));
  const a = gar.indexOf('const PLASMA_U'), e = gar.indexOf('\n\n', gar.indexOf('async function plasmaCut')), b = e < 0 ? gar.length : e;
  assert.ok(a > 0 && b > a, 'the plasma step');
  runInCtx(ctx, 'var WORKSHOP_MACHINES = {}; function registerWorkshopMachine(d) { return WORKSHOP_MACHINES[d.key] = d; }');
  runInCtx(ctx, gar.slice(a, b));
  return { ctx, THREE };
}

describe('the CNC plasma table: sheet in, cut, part out', () => {
  it('a sheet is light enough for his hands, and the part fits between the stack and the cutting end', async () => {
    const { ctx } = await setup();
    const r = runInCtx(ctx, `({ s: PLASMA_SHEET, stack: PLASMA_STACK_X, cut: PLASMA_CUT_X })`);
    const m = 1.6, kg = (r.s.w / m) * (r.s.d / m) * (r.s.t / m) * 7850;
    assert.ok(kg < 25, `sheet ${kg.toFixed(1)} kg`);
    assert.ok(Math.abs(r.s.t / m * 1000 - 3.4) < 0.1, `10-gauge: ${(r.s.t / m * 1000).toFixed(2)} mm`);
    assert.ok(r.stack - r.s.w / 2 > 0.1 && r.cut + r.s.w / 2 < -0.1, 'a gap between the stack and the cut sheet');
  });

  it('he carries the sheet in, the kerf follows the torch, the part and the skeleton go out in his hands', async () => {
    const { ctx, THREE } = await setup();
    const out = await runInCtx(ctx, `(async () => {
      const def = WORKSHOP_MACHINES.plasma;
      const model = plasmaTableModel();
      model.position.set(def.at.x, 0, def.at.z); model.rotation.y = def.at.ry; model.updateMatrixWorld(true);
      const ctx = { model, say: t => __said.push(t), wait: async () => {}, face: () => {},
        animate: async (ms, fn) => { for (let i = 0; i <= 10; i++) fn(i / 10); },
        walk: async (x, z) => { __walk.push({ x, z }); keloGroup.position.set(x, 0, z); } };
      const kerfSeen = [];
      const ms0 = machineStep;
      machineStep = async (c, title, ms, anim) => ms0(c, title, ms, (k, t) => { anim && anim(k, t); let vis = 0; model.traverse(o => { if (o.userData.kerf && o.visible && o.scale.x > 0.001) vis++; }); kerfSeen.push(vis); });
      const ok = await plasmaCut(ctx, 'A plasma-cut steel bracket');
      const takes = __set.filter(e => e.o).map(e => e.opts.from), puts = __set.filter(e => !e.o).map(e => e.opts.to);
      const u = model.userData;
      const box = o => { o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o); return b; };
      const lb = o => { const b = box(o).clone(); b.applyMatrix4(new THREE.Matrix4().copy(model.matrixWorld).invert()); return b; };
      return { ok, takes: takes.length, puts: puts.length, takesShown: takes.every(f => f && f.isObject3D), walk: __walk, supply: __supply, said: __said,
        reach: __reach.filter(r => /^Cutting/.test(r.title)).length, kerfSeen,
        part: u.plasmaPart && { b: lb(u.plasmaPart), vis: u.plasmaPart.visible, inModel: u.plasmaPart.parent === model },
        stack: lb(u.plateStack),
        scrap: u.plasmaScrap && { b: lb(u.plasmaScrap), vis: u.plasmaScrap.visible, pieces: u.plasmaScrap.children.filter(c => c.isMesh && c.material && c.scale.y > 0.004 && c.scale.y < 0.006).length },
        onSlats: model.children.filter(c => c.isGroup && c !== u.plateStack && c !== u.plasmaPart && c !== u.plasmaScrap && c.position.y > 1.3 && c.position.y < 1.4 && !c.userData.machineModel).length,
        holding: carriedObject };
    })()`);
    assert.equal(out.ok, true);
    // sheet, part, skeleton: three times into his hands from where each shows, three times set down
    assert.equal(out.takes, 3, 'three pieces taken');
    assert.equal(out.puts, 3, 'three pieces set down');
    assert.ok(out.takesShown, 'each taken from where it was shown');
    assert.equal(out.holding, null, 'nothing left in his hands');
    assert.equal(JSON.stringify(out.supply), JSON.stringify(['steelPlate', 'plasmaKit']));
    // he walks along the front: stack end, cutting end, console, back, middle, scrap end
    assert.ok(out.walk.length >= 6, `${out.walk.length} walks`);
    assert.ok(out.walk.every(w => Math.abs(w.z - (-14.62 + 1.721)) < 1e-9), 'all along the table front');
    // (beside the console while it cuts, not with the screen in his face: BUG-491)
    assert.ok(Math.abs(out.walk[2].x - (4.2 + 0.55)) < 1e-9, 'beside the console');
    assert.ok(Math.abs(out.walk[0].x - (4.2 + 0.55)) < 1e-9 && Math.abs(out.walk[1].x - (4.2 - 0.55)) < 1e-9, 'stack end, then cutting end');
    // the kerf grows: none at the start, all 8 strips by the end
    assert.equal(out.kerfSeen[0], 0, 'no kerf before the arc');
    assert.ok(out.kerfSeen.some((v, i) => i > 0 && v > out.kerfSeen[0] && v < 8), 'part way through');
    assert.ok(out.reach >= 10, 'his hands at the console while it cuts');
    // the part across the middle of the slats, clear of the stack, shown
    assert.ok(out.part && out.part.vis && out.part.inModel, 'part shown on the table');
    assert.ok(out.part.b.max.x < out.stack.min.x, `part ${out.part.b.max.x.toFixed(3)} clear of the stack ${out.stack.min.x.toFixed(3)}`);
    assert.ok(out.part.b.min.x > -0.55 + 0.32, 'part clear of the cutting end');
    // the plate lies on the slats' tops (0.86 m), not sunk in them
    assert.ok(out.stack.min.y >= 1.376 - 1e-6 && out.part.b.min.y >= 1.376 - 1e-6, `stack ${out.stack.min.y.toFixed(3)}, part ${out.part.b.min.y.toFixed(3)}`);
    // the skeleton on the floor by the table's end, with the hole: four strips
    assert.ok(out.scrap && out.scrap.vis, 'skeleton shown on the scrap pile');
    assert.ok(out.scrap.b.min.y >= -1e-6 && out.scrap.b.max.y < 0.02, 'on the floor');
    assert.ok(out.scrap.b.max.x < -1.504, `beyond the table end (${out.scrap.b.max.x.toFixed(3)})`);
    assert.equal(out.scrap.pieces, 4, 'the frame round the part\'s hole');
    assert.equal(out.onSlats, 0, 'nothing else left on the slats');
  });
});

describe('the plasma table and the welder in the wing', () => {
  const glb = () => {
    const b = fs.readFileSync(path.join(ROOT, 'assets/models/workshop/plasma-table.glb')), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()), lo = [9, 9, 9], hi = [-9, -9, -9], names = {};
    const walk = (i, t) => { const N = j.nodes[i], p = t.map((v, k) => v + (N.translation || [0, 0, 0])[k]); names[N.name] = p;
      if (N.mesh !== undefined && !N.rotation) j.meshes[N.mesh].primitives.forEach(q => { const a = j.accessors[q.attributes.POSITION]; for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], a.min[k] + p[k]); hi[k] = Math.max(hi[k], a.max[k] + p[k]); } });
      (N.children || []).forEach(c => walk(c, p)); };
    j.scenes[0].nodes.forEach(n => walk(n, [0, 0, 0]));
    return { lo, size: hi.map((v, k) => v - lo[k]), names };
  };
  it('the model is a Torchmate 4400: 74 x 67 x 63 in, standing on the floor, its moving parts named', () => {
    const g = glb();
    [1.880, 1.600, 1.702].forEach((want, k) => assert.ok(Math.abs(g.size[k] / want - 1) < 0.01, `${k}: ${g.size[k].toFixed(3)} m, real ${want}`));
    assert.ok(Math.abs(g.lo[1]) < 0.002, `stands ${g.lo[1]} off the floor`);
    ['gantry', 'torch', 'mark_arc', 'mark_screen', 'mark_estop'].forEach(n => assert.ok(g.names[n], n));
  });
  it('it stands on floor 1 in the wing, clear of the bar rack, the aisle, the bench and the crane, with room for him behind and before it', async () => {
    const { loadBundle } = require('./bundle-sandbox');
    const r = JSON.parse(await loadBundle().run(`(() => { const d = WORKSHOP_MACHINES.plasma, B = WS_WING.spots.barRack, st = WORKSHOP_STATIONS, b = wsWingBounds();
      return JSON.stringify({ floor: d.floor, x0: d.at.x - d.size.w / 2, x1: d.at.x + d.size.w / 2, z0: d.at.z - d.size.d / 2, z1: d.at.z + d.size.d / 2, bar: B.x - B.w / 2, aisle: WS_WING.aisleZ - WS_WING.aisleW / 2,
        rack: WS_WING.spots.rack, spares: WELD_SPARES.map(q => [st.weld.local.x + q.x, st.weld.local.z + q.z]), bench: st.bench.local.z + st.bench.foot[0][3], benchStand: MAP_LAYOUT.workBench.z - WORKSHOP_SITE.z, pillar: st.weld.local.x + WELD_CRANE.x + 0.48, wing: b, stand: d.stand, migtig: WORKSHOP_MACHINES.migtig.floor,
        circles: machineCircles(d), upstairs: workshopMachinesOn(2).map(m => m.key) }); })()`));
    assert.equal(r.floor, 1); assert.equal(r.migtig, 1);
    assert.ok(!r.upstairs.includes('plasma') && !r.upstairs.includes('migtig'), 'neither is upstairs any more');
    assert.ok(r.x1 < r.bar - 0.1, 'clear of the bar rack'); assert.ok(r.z1 < r.aisle - 0.05, 'clear of the forklift aisle');
    assert.ok(r.x0 > r.pillar + 0.8, 'a way past the crane pillar'); assert.ok(r.z0 - r.benchStand > 0.96, `60 cm behind him at the bench (${(r.z0 - r.benchStand).toFixed(2)})`);
    r.spares.forEach(q => assert.ok(Math.abs(q[0] - r.rack.x) + 0.96 < r.rack.w / 2 - 0.1 && Math.abs(q[1] - r.rack.z) < 1e-6, 'the spare pallets are in under the racking, between its posts'));
    assert.ok(r.circles.every(c => Math.hypot(c.x - r.stand.x, c.z - r.stand.z) > c.r), 'where he stands is free'); assert.ok(r.stand.z - r.z1 < 0.5, 'near enough to reach over it');
  });
});
