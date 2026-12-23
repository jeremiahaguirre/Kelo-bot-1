'use strict';

// The board line on Workshop floor 2 at real size (Jeremiah 2026-12-22, layout A): each machine within 5% of its published
// size, standing on the floor, in its place without touching another, with room to walk, and a board that rides through the
// whole line without a jump.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx } = require('./harness.js');
const ROOT = path.join(__dirname, '..');
const src = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
async function glb(name) {
  const THREE = await import('three');
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  const buf = fs.readFileSync(path.join(ROOT, 'assets/models/workshop', name + '.glb'));
  const g = await new Promise((res, rej) => new GLTFLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '', res, rej));
  g.scene.updateMatrixWorld(true);
  return { scene: g.scene, THREE };
}
// Published sizes, metres (js/../tools/blender/workshop/smt_line.py names maker or reseller), the bench-top ones without
// their stands: [file, width, depth, height, height of the stand under it, moving parts]
const SPEC = {
  paste: ['smt-printer', 2.06, 1.50, 1.57, 0, ['hood', 'squeegee', 'stencil', 'paste']],
  pnp: ['smt-placer', 1.50, 1.81, 1.44, 0, ['hood', 'beam', 'head', 'feeders']],
  reflow: ['smt-oven', 2.00, 1.40, 1.60, 0, ['hood', 'zone_0', 'zone_5']],
  aoi: ['smt-aoi', 0.975, 1.20, 0.595, 0.80, ['door', 'table', 'cam', 'ring']],
  pcbmill: ['smt-mill', 0.68, 0.80, 0.56, 0.74, ['hood', 'gantry', 'head']],
  laser: ['smt-laser', 0.973, 0.765, 0.457, 0.743, ['lid', 'gantry', 'head', 'beam']]
};
const near = (got, want, what) => assert.ok(Math.abs(got - want) <= want * 0.05, `${what}: ${got.toFixed(3)} m for ${want}`);

async function game() {
  const THREE = await import('three');
  const ctx = createGameContext(['js/machinemodels.js'], { THREE });
  const add = src('js/additive.js');
  runInCtx(ctx, `function perfEvery() {} var WORKSHOP_MACHINES = { gloves2: { floor: 2, at: { x: 0, z: 0 } } }; function registerWorkshopMachine(d) { return WORKSHOP_MACHINES[d.key] = { floor: 1, ...d }; }
    function wsGlowSet(m, k) { m.material.emissiveIntensity = k; } var wsModels = {}; function machineSkill() {}`);
  runInCtx(ctx, add.slice(add.indexOf('const WSH_U'), add.indexOf('// A tool from its loaded model')));
  runInCtx(ctx, src('js/electronicsline.js'));
  const el = src('js/electronics.js');
  runInCtx(ctx, el.slice(el.indexOf('function e2('), el.indexOf('// --- Using what he built')));
  for (const f of ['smt-conveyor', ...Object.values(SPEC).map(s => s[0])]) { ctx.__s = (await glb(f)).scene; runInCtx(ctx, `WSH_GLB['${f}'] = { scene: this.__s, promise: null };`); }
  return { ctx, THREE };
}

describe('the board line at real size', () => {
  it('every machine is its published size within 5%, feet on the floor, with its moving parts and marks', async () => {
    for (const [key, [file, w, d, h, stand, parts]] of Object.entries(SPEC)) {
      const { scene, THREE } = await glb(file), size = o => new THREE.Box3().setFromObject(o), V = b => b.getSize(new THREE.Vector3());
      const body = V(size(scene.getObjectByName(stand && key !== 'aoi' ? 'machine_lightGrey' : 'machine_offWhite'))), all = size(scene);
      near(body.x, w, key + ' width'); near(body.z, d, key + ' depth');
      // (the top of the case, without the light tower and the screen on their arms)
      let top = 0; scene.traverse(o => { if (o.isMesh && !/^(lamp_|tower|exhaust)/.test(o.parent.name) && !/^label|plasticDark|rubber/.test(o.material.name)) top = Math.max(top, size(o).max.y); });
      near(top - stand, h, key + ' height');
      assert.ok(Math.abs(all.min.y) < 1e-3, key + ' on the floor');
      parts.forEach(p => assert.ok(scene.getObjectByName(p), `${key}: ${p}`));
    }
  });
  it('every part holds on to the next: no hose, screen, rail or lamp in the air', () => {
    const { read, shapes, loose } = require('./machine-attach.js');
    for (const f of ['smt-conveyor', ...Object.values(SPEC).map(s => s[0])]) assert.deepEqual(loose(shapes(read(path.join(ROOT, 'assets/models/workshop', f + '.glb')))), [], f);
  });
  it('the PCB mill\'s hood and the oven\'s lid shut without a slit; the oven\'s exhaust goes out through the wall, over the windows', async () => {
    const V = o => { const b = new THREE.Box3().setFromObject(o); return b; }, { scene: oven, THREE } = await glb('smt-oven'), { scene: mill } = await glb('smt-mill');
    const lid = V(oven.getObjectByName('hood_offWhite')), seal = V(oven.getObjectByName('machine_rubber')), hood = V(mill.getObjectByName('hood_lightGrey')), foot = V(mill.getObjectByName('machine_rubber'));
    assert.ok(lid.min.y - seal.max.y < 0.002, `oven: ${lid.min.y - seal.max.y}`);
    assert.ok(hood.min.y - foot.max.y < 0.002 && hood.min.z < -0.40 + 0.20 - 0.02, 'mill: its sides reach the seal and go past the case behind');
    // (the wall's inside face is 7.35 units north of the floor's middle, the oven's middle 4.77; the window band ends 3.8 over the floor)
    const ex = V(oven.getObjectByName('exhaust')), wall = (-7.35 - (-3.65 - 1.40 * 1.6 / 2)) / 1.6;
    assert.ok(ex.min.z < wall - 0.15, 'through the wall'); assert.ok((2.56 - 0.155) * 1.6 > 3.8, 'over the windows');
  });
  it('every lead and air line stands in a box on the floor, and he walks round what is behind a machine', async () => {
    const { read, shapes } = require('./machine-attach.js'), { run } = require('./north-real').loadReal();
    for (const [key, [f, , d]] of Object.entries(SPEC)) {
      const S = shapes(read(path.join(ROOT, 'assets/models/workshop', f + '.glb'))), mid = (s, k) => (s.lo[k] + s.hi[k]) / 2;
      const boxes = S.filter(s => s.lo[1] < 0.003 && s.lo[1] > -0.003 && s.hi[1] > 0.045 && s.hi[1] < 0.06 && s.hi[0] - s.lo[0] < 0.14 && s.hi[2] - s.lo[2] < 0.10);
      const want = { paste: 2, pnp: 2, reflow: 1, aoi: 2, pcbmill: 2, laser: 1 }[key];
      assert.equal(boxes.length, want, `${key}: ${boxes.length} floor boxes`);
      const circles = JSON.parse(run(`JSON.stringify(machineCircles({ ...WORKSHOP_MACHINES['${key}'], at: { x: 0, z: 0, ry: 0 } }))`));
      boxes.filter(b => b.lo[2] < -d / 2 - 0.02).forEach(b => assert.ok(circles.some(c => Math.hypot(mid(b, 0) * 1.6 - c.x, mid(b, 2) * 1.6 - c.z) < Math.max(0, c.r - 0.07)), `${key}: the box at ${mid(b, 0).toFixed(2)}, ${mid(b, 2).toFixed(2)}`));
    }
  });
  it('the laser\'s lid opens and shuts, no more (BUG-309)', () => {
    const js = src('js/electronics.js'), step = js.slice(js.indexOf('async function laserStep'), js.indexOf('// Collecting an unattended cycle'));
    const calls = [...step.matchAll(/await lidTo\(([^)]*)\)/g)].map(m => m[1]);
    assert.deepEqual(calls, ['0, 1', '1, 0', '0, 1', '1, 0']);
  });
  it('the board never jumps as he leaves the line or comes back to it (BUG-320)', async () => {
    const { run } = require('./north-real').loadReal();
    const r = JSON.parse(await run(`(async () => {
      renderAllUI = () => {}; savePersistentBrainState = () => {}; tripMood = () => {};
      const real = Date.now, realT = setTimeout; let T = real(); Date.now = () => T; performance.now = () => T; setTimeout = (f, ms) => { T += ms || 0; Promise.resolve().then(f); return 1; };
      const ks = [], out = {}, w = workshopState(); w.cycles = [];
      // (he watches the start of a line of 60 s)
      wsCycleRun = { key: 'pcbline', job: {}, plan: null }; workshopTrip.stop = { key: 'pnp', i: 3 };
      const f = Object.assign(k => { const c = w.cycles[0]; ks.push(Math.abs(k - (Date.now() - c.startAt) / c.durMs)); }, { byClock: true });
      await wsCycleStep({ say() {} }, { alone: true, hours: 60000 / wsWorldHourMs() }, 'The line runs: print, place, bake', f);
      out.watched = [ks.length > 20, Math.max(...ks) < 0.001, wsCycleRun.leave]; wsCycleRun = null; setTimeout = realT;
      // (floor 2 is out of sight for half the run; the first frame it shows, the board is where the line has got to)
      const rec = w.cycles[0], t0 = T; let now = t0; Date.now = () => now; rec.startAt = t0 - 0.1 * rec.durMs;
      const x = () => { wsGroup.updateMatrixWorld(true); return +elFindBoard().getWorldPosition(new THREE.Vector3()).x.toFixed(3); };
      workshopShowFloor(2, true); wsFloor2.visible = true; for (let i = 0; i < 400 && !(wsModels.paste && wsModels.reflow); i++) wsBuildQueued(1);
      out.built = Boolean(wsModels.paste && wsModels.reflow); if (!out.built) { Date.now = real; return JSON.stringify(out); }
      elLineFrame(); const a = x(); wsFloor2.visible = false; elLineFrame(); now = t0 + 0.6 * rec.durMs; elLineFrame(); out.hidden = x() === a;
      wsFloor2.visible = true; elLineFrame(); const b = x(); elCycleShow(); out.back = [b !== a, x() === b]; Date.now = real; return JSON.stringify(out); })()`));
    assert.deepEqual(r, { watched: [true, true, true], built: true, hidden: true, back: [true, true] });
  });
  it('every label and screen has its place in the one picture, none over another', () => {
    const js = src('js/electronicsline.js'), P = JSON.parse(js.match(/SMT_PICS = (\{[\s\S]*?\});/)[1]), L = Object.entries(P);
    L.forEach(([k, a], i) => { assert.ok(a[0] + a[2] <= 1024 && a[1] + a[3] <= 512, k); L.slice(i + 1).forEach(([n, b]) => assert.ok(a[0] + a[2] <= b[0] || b[0] + b[2] <= a[0] || a[1] + a[3] <= b[1] || b[1] + b[3] <= a[1], `${k} on ${n}`)); });
    const used = [...src('tools/blender/workshop/smt_line.py').matchAll(/'((?:scr|[npw])-[a-z]+|dial|air)'/g)].map(m => m[1]);
    assert.ok(used.length > 30); used.forEach(k => assert.ok(P[k], k));
  });
  it('the game\'s own sizes and places are the models\': nothing overlaps, walkways 0.91 m, the fronts in one line', async () => {
    const { ctx } = await game();
    const r = JSON.parse(runInCtx(ctx, 'JSON.stringify(Object.values(WORKSHOP_MACHINES).filter(d => d.at && d.size).map(d => ({ key: d.key, at: d.at, size: d.size, stand: d.stand })))'));
    const box = m => { const t = Math.abs(Math.sin(m.at.ry || 0)) > 0.5, w = t ? m.size.d : m.size.w, d = t ? m.size.w : m.size.d; return [m.at.x - w / 2, m.at.x + w / 2, m.at.z - d / 2, m.at.z + d / 2]; };
    for (const [key, s] of Object.entries(SPEC)) { const m = r.find(x => x.key === key); near(m.size.w / 1.6, s[1], key); near(m.size.d / 1.6, s[2], key); near(m.size.h / 1.6, s[3] + s[4], key); }
    for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) {
      const a = box(r[i]), b = box(r[j]);
      assert.ok(!(a[0] < b[1] && b[0] < a[1] && a[2] < b[3] && b[2] < a[3]), `${r[i].key} in ${r[j].key}`);
    }
    r.forEach(m => { const b = box(m); assert.ok(b[2] > -7.35 && b[3] < 7.35 && b[1] < 7.85 && b[0] > -3.9, m.key + ' inside the walls and the rail'); });
    ['paste', 'pnp', 'reflow'].forEach(k => assert.ok(Math.abs(box(r.find(m => m.key === k))[3] + 3.65) < 1e-9, k));
    const west = Math.max(...['aoi', 'pcbmill', 'laser', 'encbench'].map(k => box(r.find(m => m.key === k))[1])), east = Math.min(...['esd', 'scopebench'].map(k => box(r.find(m => m.key === k))[0]));
    assert.ok((east - west) / 1.6 > 1.5, `the aisle takes the 1.5 m wide placer: ${((east - west) / 1.6).toFixed(2)} m`);
    assert.ok((box(r.find(m => m.key === 'esd'))[2] + 3.65) / 1.6 >= 0.89, 'the strip in front of the line');
    r.filter(m => m.stand).forEach(m => r.forEach(o => { const b = box(o); assert.ok(!(m.stand.x > b[0] && m.stand.x < b[1] && m.stand.z > b[2] && m.stand.z < b[3]), `the spot for ${m.key} in ${o.key}`); }));
  });
  it('a board rides the whole line on its belts, printed, placed and baked, never jumping', async () => {
    const { ctx } = await game();
    const r = JSON.parse(runInCtx(ctx, `(() => {
      ['paste', 'pnp', 'reflow'].forEach(k => { const d = WORKSHOP_MACHINES[k], m = wsModels[k] = d.model(); m.position.set(d.at.x, 0, d.at.z); m.updateMatrixWorld(true); });
      const b = elNewBoard(), P = new THREE.Vector3(), out = { ready: ['paste', 'pnp', 'reflow'].every(k => wsModels[k].userData.ready), jump: 0, y: [9, -9], z: [9, -9], stages: {} };
      let last = null;
      for (let i = 0; i <= 4000; i++) {
        const k = i / 4000; elLineAt(b, k, i / 10); b.updateWorldMatrix(true, false); b.getWorldPosition(P);
        if (last) out.jump = Math.max(out.jump, P.x - last.x, last.x - P.x);
        last = P.clone(); out.y = [Math.min(out.y[0], P.y), Math.max(out.y[1], P.y)]; out.z = [Math.min(out.z[0], P.z), Math.max(out.z[1], P.z)];
        if (i % 1000 === 0) out.stages[i / 40] = [b.userData.paste.visible, b.userData.parts.filter(p => p.visible).length];
      }
      out.end = P.x; out.exit = wsModels.reflow.position.x + wsModels.reflow.userData.w / 2; return JSON.stringify(out);
    })()`));
    assert.ok(r.ready);
    assert.ok(r.jump < 0.15, `largest step in 1/4000 of the run ${r.jump}`);
    assert.ok(r.y[1] - r.y[0] < 1e-6 && r.z[1] - r.z[0] < 1e-6 && Math.abs(r.y[0] / 1.6 - 0.95) < 1e-6, 'level and in line on the belts');
    assert.deepEqual(r.stages['0'], [false, 0]); assert.deepEqual(r.stages['100'], [false, 10]);
    assert.ok(r.stages['25'][0] && r.stages['25'][1] > 0 && r.stages['25'][1] < 10, 'half its parts on a quarter of the way');
    assert.ok(r.end > r.exit, 'out of the oven at the end');
  });
  it('a lamp that is off has no glow of its own, so they are drawn together; lit, it has its colour back', () => {
    const { run } = require('./north-real').loadReal();
    const r = JSON.parse(run(`(() => {
      const lamp = hex => { const m = new THREE.Mesh(MM_GEO.box, mmGlow('hot')); m.material.emissive.setHex(hex); m.material.emissiveIntensity = 0.05; smtGlowTag(m.material); return m; };
      const t = new THREE.Group(), l = t.userData.lights = [0xef4444, 0xf59e0b, 0x22c55e].map(lamp), z = lamp(0xff6a00), look = () => [...l, z].map(o => o.material.emissive.getHexString() + '*' + o.material.emissiveIntensity);
      const out = [look()]; for (const m of ['run', 'wait', 'alarm', 'idle']) { mmSetTower(t, m); out.push(look()); } wsGlowSet(z, 0.5); out.push(look()[3]); wsGlowSet(z, 0); out.push(look()[3]); return JSON.stringify(out);
    })()`));
    assert.deepEqual(r, [['000000*1', '000000*1', '000000*1', '000000*1'], ['000000*1', '000000*1', '22c55e*1.4', '000000*1'], ['000000*1', 'f59e0b*1.2', '22c55e*0.25', '000000*1'], ['ef4444*1.4', '000000*1', '22c55e*0.25', '000000*1'],
      ['000000*1', '000000*1', '22c55e*0.25', '000000*1'], 'ff6a00*1.2', '000000*1']);
  });
  it('an electronics job still has its twelve stops in their old order, and the line is one cycle he leaves', async () => {
    const el = src('js/electronics.js'), plan = el.slice(el.indexOf("key: 'pcbline'"));
    const keys = [...plan.slice(0, plan.indexOf('collect:')).matchAll(/floor: 2, key: '(\w+)', act/g)].map(m => m[1]);
    assert.deepEqual(keys, ['esd', 'pcbmill', 'paste', 'pnp', 'reflow', 'aoi', 'wave', 'esd', 'laser', 'esd', 'encbench', 'esd']);
    assert.match(el, /\[\/\^The line runs\/, 19 \/ 60\]/); assert.match(el, /\[\/\^Placing the components\/, 10 \/ 60\], \[\/\^Reflow: \/, 8 \/ 60\]/);
  });
});
