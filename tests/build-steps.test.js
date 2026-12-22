'use strict';
// Every step of every building plan is really done (BUG-192, BUG-197): cutting, notching, drilling and soldering at the bench with a
// piece and its own tool or machine, welding at the welding rig, the rest at the build with the step's own tool and that tool's
// movement; and the card says where he does it. Jeremiah: "I can see the card but he isn't doing what it says".
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { loadReal } = require('./north-real');
const { run } = loadReal();
const J = s => JSON.parse(run(`JSON.stringify(${s})`));
const steps = J(`Object.keys(BOM_TEMPLATES).flatMap(k => { const bom = bomFromTemplate(k), p = { id: 't-' + k, status: 'building', bom, site: null, parcels: 0 };
  return bom.subs.flatMap(s => { benchPartKey = bom.templateKey + '/' + s.key; return s.steps.map((q, i) => { const a = assemblyStepAct(p, s, q, i); return { k, sub: s.key, verb: q.verb, say: q.say, tool: a.tool ? a.tool.name : '', kind: a.kind || '', weld: !!a.weld, hold: a.hold || '', look: !!a.look, clip: a.clip || '', loc: a.ws.locKey, place: a.ws.place, piece: a.kind && BENCH_TOOLS[a.kind].at ? benchPieceFor('own') : '' }; }); }); })`);
const id = q => `${q.k}/${q.sub}: ${q.verb} "${q.say}" (${q.tool || 'no tool'})`;

describe('every step of every plan is acted out', () => {
  it('all the plans\' steps are here', () => { assert.ok(steps.length >= 209, `${steps.length} steps`); });
  it('a machine that stands on a bench is never "held": the step goes to it with a piece', () => {
    const bad = steps.filter(q => /drill press|band ?saw|table saw|chop saw|notcher|welder/i.test(q.tool) && !q.kind && !q.weld);
    assert.deepEqual(bad.map(id), []);
  });
  it('cutting, notching and soldering have their piece on the bench; holes too, but for the trunk of the tree', () => {
    const bad = steps.filter(q => /^(cut|notch|solder|drill)$/.test(q.verb) && !q.kind && !(q.verb === 'drill' && q.k === 'treefort'));
    assert.deepEqual(bad.map(id), []);
  });
  it('welding is done at the rig', () => { assert.deepEqual(steps.filter(q => (q.verb === 'weld') !== q.weld).map(id), []); assert.ok(steps.filter(q => q.weld).every(q => q.loc === 'weld')); });
  it('each tool is moved the way it works: nothing but a hammer is swung', () => {
    const want = [[/hammer/i, 'hammer'], [/drill|driver(?!s| set)|jigsaw/i, 'drillBench'], [/wrench|screwdriver|hex driver|pliers|crimper|swag|clamps/i, 'twist'], [/shovel/i, 'dig'], [/spray|brush/i, 'paint'], [/sander|sanding|plane|file|roller|iron/i, 'sand']];
    const hand = steps.filter(q => !q.kind && !q.weld && !q.look);
    assert.deepEqual(hand.filter(q => q.clip === 'hammer' && !/hammer/i.test(q.hold)).map(id), []);
    const bad = hand.filter(q => { const w = want.find(([re]) => re.test(q.hold)); return w && !(w[1] === q.clip || (/glue brush/i.test(q.hold) && q.clip === 'sand')); });
    assert.deepEqual(bad.map(q => id(q) + ' ' + q.clip), []);
  });
  it('painting, gluing, sanding and filling up are never done with empty hands', () => {
    assert.deepEqual(steps.filter(q => /^(paint|glue|sand|fuel)$/.test(q.verb) && !q.hold && !q.kind).map(id), []);
  });
  it('every machine and tool of the bench has a piece to work on, and each metal plan its own metal', () => {
    const r = J(`Object.keys(BENCH_TOOLS).filter(k => BENCH_TOOLS[k].at).map(k => { const m = BENCH_TOOLS[k].make(), b = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3()); return [k, +Math.max(b.x, b.z).toFixed(3)]; })`);
    r.forEach(([k, l]) => assert.ok(l > 0.2 && l < 0.6, `${k}: a piece of ${l} m`));
    const wood = steps.filter(q => q.k === 'ultralight' && /press|saw/.test(q.kind) && q.kind !== 'tubesaw' && q.piece === 'own');
    assert.deepEqual(wood.map(id), []);
  });
  it('the card\'s place is set at every step from where the step is done, not only when he walks', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'js/assembly.js'), 'utf8'), at = src.indexOf('for (let i = sub.stepsDone; i < n; i++)'), loop = src.slice(at, src.indexOf('sub.stepsDone = i + 1', at));
    assert.match(loop, /kit = act\.kind \|\| null;\n\s*sayPlace\(ws\);/);
    assert.deepEqual(steps.filter(q => q.kind && q.loc !== 'workbench').map(id), []);
  });
});

describe('tube work on the steel bench (js/metalbench.js)', () => {
  const play = (kind, n = 1500) => J(`(() => { const wrap = new THREE.Group(), M = benchMachinesBuild(wrap), root = new THREE.Group(), T = BENCH_TOOLS.${kind}, tool = new THREE.Group(); wrap.position.set(5, 0, -7); wrap.updateMatrixWorld(true); tool.add(T.make()); root.add(tool);
    const D = { kind: '${kind}', tool, mach: M[T.at], live: true, phase: -1, total: 60, t0: 0, change(f) { f(); } }, p = new THREE.Vector3(), was = new THREE.Vector3(), ends = [], q = metalPiecesOf(D); let step = 0; scene = scene || new THREE.Scene();
    for (let i = 0; i <= ${n}; i++) { T.stroke(D, i / ${n} * 60); root.updateMatrixWorld(true); tool.getWorldPosition(p); if (i) step = Math.max(step, p.distanceTo(was) / 1.6); was.copy(p); }
    q.forEach(o => { const g = o.children[0].geometry; g.computeBoundingBox(); const P = g.attributes.position, z0 = [], z1 = []; for (let i = 0; i < 33; i++) { z0.push(P.getX(i)); z1.push(P.getX(33 + i)); } ends.push([Math.max(...z0) - Math.min(...z0), Math.max(...z1) - Math.min(...z1), P.getX(33) - P.getX(0)]); });
    return { step, ends, pos: q.map(o => o.position.toArray()), arm: M.chop.parts.chop_arm.rotation.x, lever: M.notch.parts.notch_lever.rotation.x, car: M.notch.parts.notch_carriage.position.y, grinder: M.vise.parts.grinder.position.toArray() }; })()`);
  it('the notcher fish-mouths both ends of the tube and stops with the saw up', () => {
    const r = play('notch');
    assert.ok(r.ends[0][0] > 0.008 && r.ends[0][1] > 0.008 && Math.abs(r.ends[0][2] - 0.328) < 1e-3, 'both ends cut to the round of a 32 mm saw: ' + r.ends[0]);
    assert.ok(Math.abs(r.lever - run('METAL_BENCH.notch.up')) < 1e-6 && Math.abs(r.car - run('METAL_BENCH.notch.y + 0.045')) < 1e-6);
    assert.ok(r.step < 0.03, r.step + ' m in one frame');
  });
  it('the grinder cuts the end in the vise and lies on the bench again', () => {
    const r = play('grind');
    assert.ok(r.ends[0][0] < 1e-6 && r.ends[0][1] > 0.001, 'one end: ' + r.ends[0]);
    assert.deepEqual(r.grinder.map(v => +v.toFixed(3)), J('METAL_BENCH.grinder.p'));
  });
  it('the chop saw and the band saw leave two cut lengths beside the stock', () => {
    for (const k of ['chop', 'tubesaw']) {
      const r = play(k);
      assert.ok(r.step < 0.03, `${k}: ${r.step} m in one frame`);
      assert.ok(Math.abs(r.pos[1][2] - r.pos[2][2]) > 0.028 && Math.abs(r.pos[1][0] - r.pos[2][0]) < 1e-6, `${k}: the two side by side ${JSON.stringify(r.pos)}`);
    }
    assert.ok(Math.abs(play('chop').arm - run('METAL_BENCH.chop.up')) < 1e-6);
  });
  it('the models are at real size and their moving parts where the game turns them', () => {
    const glb = f => { const b = fs.readFileSync(path.join(__dirname, '..', 'assets/models/workshop', f)); return JSON.parse(b.slice(20, 20 + b.readUInt32LE(12))); };
    const G = glb('metal-bench.glb'), H = glb('metal-hand-tools.glb');
    const box = (D, name) => { const n = D.nodes.find(q => q.name === name), P = D.meshes[n.mesh].primitives.map(q => D.accessors[q.attributes.POSITION]); return [0, 1, 2].map(i => Math.max(...P.map(a => a.max[i])) - Math.min(...P.map(a => a.min[i]))); };
    const near = (a, b, tol, m) => assert.ok(Math.abs(a - b) <= tol, `${m}: ${a} for ${b}`);
    near(box(G, 'bench_fixed')[0], 1.99, 0.01, 'the bench'); near(box(G, 'chop_disc_mesh')[1], 0.355, 0.004, 'a 14 in disc'); near(box(G, 'notch_saw_mesh')[0], 0.032, 0.002, 'a 1-1/4 in hole saw');
    near(box(H, 'grinder_disc_mesh')[0], 0.115, 0.002, 'a 4-1/2 in disc'); near(run('BENCH_MACH.w / 1.6'), 1.99, 0.005, 'the bench in the game'); near(run('BENCH_MACH.top / 1.6'), run('METAL_BENCH.top'), 0.001, 'its top');
    const at = J(`(() => { const M = benchMachinesBuild(new THREE.Group()); return Object.fromEntries(Object.entries(M.notch.parts).map(([k, o]) => [k, o.position.toArray()])); })()`);
    for (const k of ['notch_carriage', 'notch_lever', 'notch_clamp', 'chop_arm']) at[k].forEach((v, i) => near((G.nodes.find(q => q.name === k).translation || [0, 0, 0])[i], v, 0.002, k));
  });
});
