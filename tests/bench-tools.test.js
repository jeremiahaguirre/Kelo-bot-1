'use strict';
// A big build's bench steps with their own tools (js/benchtools.js): which tool a step takes, and each tool's work on the board.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), THREE = require('three');
const src = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');
const ctx = { THREE, Math, performance, console, WOOD_U: 1.6, finishMaterial: () => {}, WORK_BENCH: { locKey: 'workbench', face: Math.PI } };
vm.createContext(ctx);
vm.runInContext(src('woodtools.js') + '\n' + src('benchtools.js'), ctx);
const run = c => JSON.parse(vm.runInContext(`JSON.stringify((() => { ${c} })())`, ctx));

describe('Bench tools of a big build', () => {
  it('a cut or a hole at the work bench takes its own tool, or its piece to the drill press or the band saw; welding and work at the build do not', () => {
    const r = run(`const at = { bench: true, locKey: 'workbench' }, k = (verb, name, spot = at) => benchToolKind({ verb }, { name }, spot);
      return [k('cut', 'Circular saw'), k('cut', 'Jigsaw'), k('cut', 'Router'), k('drill', 'Cordless drill'), k('drill', 'Drill press'), k('cut', 'Bandsaw'), k('cut', 'CNC router'), k('weld', 'Circular saw'), k('cut', 'Circular saw', { bench: false }), k('cut', 'Circular saw', { bench: true, locKey: 'weld' }), k('solder', 'Soldering iron'), k('solder', 'Drill press'), k('cut', 'Abrasive chop saw')];`);
    assert.deepEqual(r, ['circ', 'jig', 'router', 'drill', 'press', 'saw', null, null, null, null, 'iron', null, null]);
  });
  it('each works on the board: on its top, across it no further than it reaches, no jump from frame to frame', () => {
    const r = run(`const out = {};
      for (const kind of Object.keys(BENCH_TOOLS).filter(k => !BENCH_TOOLS[k].at && k !== 'iron')) {
        const root = new THREE.Group(), tool = new THREE.Group(); root.add(tool);
        const J = { kind, tool, O: new THREE.Vector3(5, 2, -7), f: Math.PI }, p = new THREE.Vector3(), was = new THREE.Vector3(), T = BENCH_TOOLS[kind];
        let low = 9, wide = 0, step = 0;
        for (let i = 0; i < 1500; i++) {
          benchToolStroke(J, i / 60); tool.updateWorldMatrix(true, false);
          p.set(T.tip || 0, T.axis || T.foot || 0, 0).applyMatrix4(tool.matrixWorld);
          low = Math.min(low, (p.y - 2) / 1.6); wide = Math.max(wide, Math.abs(p.z + 7) / 1.6, Math.abs(p.x - 5) / 1.6);
          if (i) step = Math.max(step, p.distanceTo(was) / 1.6); was.copy(p);
        }
        out[kind] = { low, wide, step, size: tool.getWorldScale(p).x };
      }
      return out;`);
    for (const [k, q] of Object.entries(r)) {
      assert.ok(Math.abs(q.size - 1.6) < 1e-9, `${k} at its real size`);
      assert.ok(k === 'drill' ? q.low < -0.015 && q.low > -0.025 : Math.abs(q.low) < 1e-9, `${k}: lowest ${q.low} m from the board's top`);
      assert.ok(q.wide < 0.135, `${k}: ${q.wide} m from the board's middle`);
      assert.ok(q.step < 0.02, `${k}: ${q.step} m in one frame`);
    }
  });
  it('soldering: the tip on the little board joint after joint; at the drill press the bit goes through the bar on its table, the saw\'s blade through the board', () => {
    const r = run(`const out = {}, wrap = new THREE.Group(), M = benchMachinesBuild(wrap); wrap.position.set(5, 0, -7);
      for (const kind of ['iron', 'press', 'saw']) {
        const root = new THREE.Group(), tool = new THREE.Group(), reel = new THREE.Group(); root.add(tool, reel);
        const J = { kind, tool, O: new THREE.Vector3(5, 2, -7), f: Math.PI, reel: { node: reel }, mach: M[BENCH_TOOLS[kind].at] }, p = new THREE.Vector3(), was = new THREE.Vector3(); let step = 0, low = 9, wide = 0, near = 9;
        for (let i = 0; i < 1500; i++) {
          benchToolStroke2(J, kind, i / 60); wrap.updateMatrixWorld(true); tool.updateWorldMatrix(true, false);
          p.set(kind === 'iron' ? BENCH_TOOLS.iron.tip : 0, 0, 0).applyMatrix4(tool.matrixWorld);
          if (i) step = Math.max(step, p.distanceTo(was) / 1.6); was.copy(p);
          if (kind === 'iron') { low = Math.min(low, (p.y - 2) / 1.6); wide = Math.max(wide, Math.abs(p.x - 5) / 1.6, Math.abs(p.z + 7) / 1.6); }
          else if (kind === 'press') low = Math.min(low, new THREE.Box3().setFromObject(M.press.bit, true).min.y - (0.95 + 0.2 * 1.6));
          else { const b = tool.worldToLocal(M.saw.m.localToWorld(new THREE.Vector3(0.05, 0.33, 0.02))); low = Math.min(low, b.z); near = Math.max(near === 9 ? -9 : near, b.z); wide = Math.max(wide, Math.abs(b.x)); }
        }
        out[kind] = { step, low, wide, near };
      }
      return out;`.replace('benchToolStroke2(J, kind, i / 60)', "(kind === 'iron' ? benchToolStroke : benchMachStroke)(J, i / 60)"));
    for (const k of ['iron', 'press', 'saw']) assert.ok(r[k].step < 0.02, `${k}: ${r[k].step} m in one frame`);
    assert.ok(Math.abs(r.iron.low - 0.004) < 0.002 && r.iron.wide < 0.05, 'the tip on the pads: ' + JSON.stringify(r.iron));
    assert.ok(r.press.low < 0.03 * 1.6 && r.press.low > -0.02, 'the bit through the bar, not through the table: ' + r.press.low);
    assert.ok(r.saw.low < -0.12 && r.saw.near > 0.01 && r.saw.wide < 0.075, 'the blade from in front of the board to past its middle: ' + JSON.stringify(r.saw));
  });
});
