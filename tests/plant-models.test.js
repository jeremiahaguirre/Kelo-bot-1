'use strict';
// The concrete and asphalt plants' Blender models (assets/models/plant/, tools/blender/plant/, js/plantsite.js):
// real plants at their published sizes (MEKA MB-100M central-mix; Astec Vantage with a 30,000 gal tank), every
// frame within 5 % of the spec; the colliders are the pieces' real bounds (js/plantmodeldata.js matches the files);
// each model rests on the slab; the far file is the same model (same bounds, fewer meshes); the trucks fit under
// the chute and the silo and between the legs; every spot he is sent to is outside every collider and on the site;
// the rail bridge's road stays 1 m or more from both plants. Measured from the files (three's GLTFLoader) and the
// game's own functions (the whole bundle in node, tests/bundle-sandbox.js).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { loadBundle } = require('./bundle-sandbox');

const ROOT = path.resolve(__dirname, '..');
const U = 1.6;
const near = (a, b, tol = 0.05) => Math.abs(a - b) <= tol * Math.abs(b);
const within = (what, got, spec) => assert.ok(near(got, spec), `${what}: ${got.toFixed(3)} m in the file, ${spec} m in the spec (more than 5 % off)`);

async function glb(file) {
  const THREE = await import('three');
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  const buf = fs.readFileSync(path.join(ROOT, 'assets/models/plant', file));
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const g = await new Promise((res, rej) => new GLTFLoader().parse(ab, '', res, rej));
  g.scene.updateMatrixWorld(true);
  const box = (o, skipDetail = false) => {
    const b = new THREE.Box3();
    o.traverse(c => {
      if (!c.isMesh) return;
      for (let p = c; p && p !== o; p = p.parent) if (skipDetail && /_detail$/.test(p.name)) return;
      b.expandByObject(c);
    });
    return b;
  };
  const find = name => g.scene.getObjectByName(name);
  let meshes = 0, tris = 0;
  g.scene.traverse(c => { if (c.isMesh) { meshes++; tris += (c.geometry.index ? c.geometry.index.count : c.geometry.attributes.position.count) / 3; } });
  return { scene: g.scene, box, find, meshes, tris, THREE, bytes: buf.length };
}
const D = JSON.parse(execFileSync(process.execPath, ['-e', `const fs = require('fs'); const s = fs.readFileSync(${JSON.stringify(path.join(ROOT, 'js/plantmodeldata.js'))}, 'utf8');
  process.stdout.write(JSON.stringify(new Function(s + '; return PLANT_MODEL_DATA;')()));`]).toString());

test('js/plantmodeldata.js is what the models\' solids files give', () => {
  execFileSync(process.execPath, [path.join(ROOT, 'scripts/plant-models.mjs'), '--check']);
});

test('concrete plant (MEKA MB-100M): an 18.71 x 3.10 m chassis, a 2.0 m³ twin-shaft mixer discharging at 4.3 m, four bins, a 1.0 x 15.63 m belt', async () => {
  const m = await glb('batch.glb'), S = D.batch.spec;
  const chassis = m.box(m.find('chassis_solid'), true), front = m.box(m.find('front_deck'));
  within('chassis length (rear to the raised front)', front.max.z - chassis.min.z, S.chassis_length_m);
  within('chassis width (over the tyres)', chassis.max.x - chassis.min.x, S.chassis_width_m);
  const chute = m.box(m.find('gate_chute'));
  within('concrete discharge height', chute.min.y, S.discharge_height_m);
  // the mixer: a twin-shaft trough with two shafts that turn about their own x
  const shafts = ['mixer_shaft_1', 'mixer_shaft_2'].map(m.find);
  assert.ok(shafts.every(Boolean), 'two named mixer shafts');
  assert.ok(Math.abs(shafts[0].position.z - shafts[1].position.z) > 0.5, 'side by side');
  const trough = m.find('mixer').children.find(c => c.isMesh && c.material.name === 'plant_white');
  const tb = new m.THREE.Box3().setFromObject(trough), [tx, th, tw] = S.mixer_trough_m_est;
  within('mixer trough length (est.)', tb.max.x - tb.min.x, tx); within('mixer trough height (est.)', tb.max.y - tb.min.y, th);
  // 2.0 m³ needs room: the trough's inside (less 0.1 m of steel and liners each side) holds it
  assert.ok((tx - 0.2) * (th - 0.2) * (tw - 0.2) * 0.8 >= S.mixer_m3, 'a 2.0 m³ batch fits the trough');
  const belt = m.find('belt_weigh').children.find(c => c.isMesh && c.material.name === 'belt');
  belt.geometry.computeBoundingBox();
  const bb = belt.geometry.boundingBox;   // (the belt runs north up the chassis' middle line: its length is the y-z diagonal)
  within('belt length', Math.hypot(bb.max.y - bb.min.y, bb.max.z - bb.min.z), S.belt_m[1]);
  within('belt width', bb.max.x - bb.min.x, S.belt_m[0]);
  for (let i = 1; i <= 4; i++) assert.ok(m.find('aggbin' + i + '_solid'), `aggregate bin ${i}`);
  for (const n of [1, 2]) {
    const sb = m.box(m.find('silo' + n + '_round'), true);
    within(`cement silo ${n} height (est.)`, sb.max.y, S.silo_height_m_est);
    const tube = m.find('screw_' + n).children.find(c => c.isMesh && c.material.name === 'galv');
    tube.geometry.computeBoundingBox();
    within(`screw ${n} diameter`, tube.geometry.boundingBox.max.x - tube.geometry.boundingBox.min.x, S.screw_dia_m);
  }
  const plant = new m.THREE.Box3();
  m.scene.children.filter(n => !/^silo|^mark_|_detail$/.test(n.name)).forEach(n => plant.union(m.box(n, true)));
  assert.ok(m.find('screw_1_spin') && m.find('screw_2_spin') && m.find('gate_chute') && m.find('belt_weigh'), 'the moving parts are named');
  const ctl = m.box(m.find('control_solid'), true);
  within('control cabin length (est., 20 ft)', ctl.max.z - ctl.min.z - 0.4, S.control_m_est[2]);
});

test('asphalt plant (Astec Vantage): a 1.52 m x 9.14 m drum, four 2.9 x 3.0 m bins, a 16.87 x 3.30 x 4.06 m tank, the silo 4.3 m over the lane', async () => {
  const m = await glb('asphalt.glb'), S = D.asphalt.spec;
  const shell = m.find('drum_spin').children.find(c => c.isMesh && c.material.name === 'drum_paint');
  assert.ok(shell, 'the drum\'s shell');
  shell.geometry.computeBoundingBox();
  const sb = shell.geometry.boundingBox;   // (in the drum's own frame: x along its axis)
  within('drum length', sb.max.x - sb.min.x, S.drum_len_m);
  within('drum diameter', sb.max.y - sb.min.y, S.drum_dia_m);
  for (let i = 1; i <= 4; i++) {
    const b = new m.THREE.Box3();
    m.find('coldbin' + i + '_solid').children.filter(c => c.isMesh).forEach(c => b.expandByObject(c));
    within(`cold-feed bin ${i} width`, b.max.x - b.min.x, S.bin_w_m);
    within(`cold-feed bin ${i} depth`, b.max.z - b.min.z, S.bin_d_m);
  }
  const tank = m.box(m.find('ac_tank_solid'), true), heater = m.box(m.find('heater_solid'), true);
  within('bitumen tank length (with its heater)', Math.max(tank.max.x, heater.max.x) - tank.min.x, S.tank_m_est[0]);
  within('bitumen tank width', tank.max.z - tank.min.z, S.tank_m_est[1]);
  within('bitumen tank height', tank.max.y, S.tank_m_est[2]);
  const gate = new m.THREE.Box3().union(m.box(m.find('gate_silo_n'))).union(m.box(m.find('gate_silo_s')));
  within('silo gate clearance (est.)', gate.min.y, S.gate_clearance_m_est);
  const silo = m.box(m.find('silo')).min.y;
  assert.ok(silo >= S.gate_clearance_m_est - 0.01, `the silo's lowest point ${silo.toFixed(2)} m`);
  for (const n of ['drum_spin', 'screen', 'flame', 'glow', 'belt_slat', 'belt_collect', 'belt_incline', 'beacon_green', 'beacon_amber']) assert.ok(m.find(n), `${n} is named`);
});

test('the colliders are the pieces\' real bounds; each model rests on the ground; the far file is the same model, lighter', async () => {
  for (const kind of ['batch', 'asphalt']) {
    const m = await glb(kind + '.glb'), f = await glb(kind + '-far.glb');
    D[kind].solids.forEach(s => {
      const b = m.box(m.find(s.piece), true);
      [[b.min.x, s.x - s.w / 2], [b.max.x, s.x + s.w / 2], [b.min.z, s.z - s.d / 2], [b.max.z, s.z + s.d / 2], [b.min.y, s.y0], [b.max.y, s.y1]]
        .forEach(([a, c]) => assert.ok(Math.abs(a - c) < 0.01, `${kind} ${s.piece}: file ${a.toFixed(3)}, collider ${c.toFixed(3)}`));
    });
    const all = m.box(m.scene, true), far = f.box(f.scene);
    assert.ok(Math.abs(all.min.y) < 0.005, `${kind}: the lowest point ${all.min.y.toFixed(3)} m (on the ground)`);
    ['min', 'max'].forEach(k => ['x', 'y', 'z'].forEach(a => assert.ok(Math.abs(all[k][a] - far[k][a]) < 0.05, `${kind} far ${k}.${a}: ${far[k][a].toFixed(2)} vs ${all[k][a].toFixed(2)}`)));
    assert.ok(f.meshes <= 20 && f.tris < m.tris, `${kind} far: ${f.meshes} meshes, ${f.tris} triangles (near ${m.meshes}, ${m.tris})`);
    assert.ok(m.bytes / 1024 < 600, `${kind}.glb ${(m.bytes / 1024).toFixed(0)} KB`);
  }
});

const { run, ctx } = loadBundle();
const J = code => JSON.parse(run(`JSON.stringify((() => { ${code} })())`));

test('in the game: the model sits on the slab, the colliders come from the data, every spot is clear and on the site', () => {
  const r = J(`const out = { slabGap: null, spots: [], solids: {} };
    // the slab's top (buildAggregatePlantGround: a 0.1 unit box at y - 0.01) and the model's base (root at the site's y)
    out.slabGap = (SITE.plants.y - 0.01 + 0.05) - (aggregatePlantSite().y + PLANT_SLAB_TOP);
    const obs = aggregatePlantObstacles();
    for (const kind of ['batch', 'asphalt']) {
      out.solids[kind] = PLANT_SOLIDS[kind].length;
      const want = kind === 'batch' ? ['control', 'bay', 'bins', 'silo', 'mixer', 'stockpile'] : ['control', 'bay', 'bins', 'baghouse', 'burner', 'stockpile'];
      want.forEach(w => { const p = plantSpot(kind, w); const hit = obs.filter(o => Math.hypot(o.x - p.x, o.z - p.z) < o.r);
        out.spots.push({ kind, w, x: p.x, z: p.z, hit: hit.map(o => [o.x, o.z, o.r]), inSite: siteInBox(SITE.plants, p.x, p.z, 0) }); });
    }
    return out;`);
  assert.ok(Math.abs(r.slabGap) < 0.01, `slab top to model base: ${r.slabGap.toFixed(3)} units`);
  assert.strictEqual(r.solids.batch, D.batch.solids.length);
  assert.strictEqual(r.solids.asphalt, D.asphalt.solids.length);
  r.spots.forEach(s => {
    assert.ok(Number.isFinite(s.x) && Number.isFinite(s.z), `${s.kind} ${s.w}: a spot`);
    assert.ok(s.inSite, `${s.kind} ${s.w} at ${s.x.toFixed(1)}, ${s.z.toFixed(1)} is on the plant site`);
    if (s.w !== 'bay') assert.deepStrictEqual(s.hit, [], `${s.kind} ${s.w} at ${s.x.toFixed(1)}, ${s.z.toFixed(1)} is inside a collider`);
  });
});

test('he works each plant at its operator\'s panel: within arm\'s reach, turned to it, his hands on its face (BUG-327)', async () => {
  const r = J(`const out = {};
    for (const kind of ['batch', 'asphalt']) { const c = plantSpot(kind, 'control'), p = plantSpot(kind, 'panel'); out[kind] = { d: Math.hypot(p.x - c.x, p.z - c.z) / PU, y: (p.y - aggregatePlantSite().y) / PU }; }
    return out;`);
  // (room round him: nothing solid but the panel within a planned way's half width, or he finds no way out again, BUG-341)
  const room = J(`return ['batch', 'asphalt'].map(k => { const c = plantSpot(k, 'control'), p = plantSpot(k, 'panel'); return Math.min(...aggregatePlantObstacles().filter(o => Math.hypot(o.x - p.x, o.z - p.z) > 0.7).map(o => obstacleProbe(o, c.x, c.z).d)); });`);
  room.forEach((d, i) => assert.ok(d > 0.78, `${i ? 'asphalt' : 'batch'}: only ${d.toFixed(2)} u to the next solid thing`));
  for (const kind of ['batch', 'asphalt']) {
    assert.ok(r[kind].d > 0.4 && r[kind].d < 0.55, `${kind}: ${r[kind].d.toFixed(2)} m from him to the face`);
    assert.ok(r[kind].y > 1 && r[kind].y < 1.25, `${kind}: the face ${r[kind].y.toFixed(2)} m up`);
  }
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'js', 'plants.js'), 'utf8'), n = k => src.split(`await plantAtPanel('${k}')`).length - 1;
  assert.deepStrictEqual([n('batch'), n('asphalt')], [1, 2], 'at the panel for the batch, and for the hot mix before and after he fetches the truck');
});

test('the trucks: the mixer truck fits under the mixer\'s chute and between its support legs; nothing solid is in the load lane\'s truck path', () => {
  ctx.__THREE = require('three');
  run(`THREE = __THREE; const __any = new Proxy(function () {}, { get: (o, p) => p === Symbol.toPrimitive ? () => 0 : __any, apply: () => __any });
    const __oc = document.createElement; document.createElement = function (t) { const e = __oc.call(this, t), g = e.getContext;
      e.getContext = (...a) => new Proxy(g ? g.apply(e, a) : {}, { get: (o, p) => (p in o ? o[p] : __any), set: (o, p, v) => { o[p] = v; return true; } }); return e; };`);
  const t = J(`const m = buildVehicleMesh({ id: 'pm-mixer', kind: 'mixer', name: 'Concrete mixer truck', x: 0, z: 0 }); m.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(m); return { h: b.max.y / ${U}, w: (b.max.z - b.min.z) / ${U} };`);
  const chute = D.batch.marks.chute.y;
  assert.ok(chute - t.h >= 0.3, `the mixer truck (${t.h.toFixed(2)} m tall) under the 4.3 m chute: ${(chute - t.h).toFixed(2)} m`);
  const cols = D.batch.solids.filter(s => /^portal_leg/.test(s.piece));
  const inner = Math.min(...cols.map(s => Math.abs(s.z) - s.d / 2));
  assert.ok(inner - t.w / 2 >= 0.5, `the mixer truck (${t.w.toFixed(2)} m wide) between the mixer's legs: ${(inner - t.w / 2).toFixed(2)} m each side`);
  const legs = D.asphalt.solids.filter(s => /^silo_leg/.test(s.piece));
  assert.ok(Math.min(...legs.map(s => Math.abs(s.z) - s.d / 2)) - t.w / 2 >= 0.5, 'a truck between the silo\'s legs');
  // (the lane's truck path: its middle +-1.75 m)
  const lz = J('return SITE.plants.laneZ;');
  const inPath = J('return aggregatePlantObstacles().filter(o => o.plant);').filter(o => o.x > 146 && o.x < 292 && Math.abs(o.z - lz) - o.r < 1.75 * U);
  assert.deepStrictEqual(inPath, [], 'colliders in the load lane\'s truck path');
});

test('the vehicles\' Blender models (when in): the mixer truck under the 4.3 m chute, the dump truck under the silo gate, each between the legs', async () => {
  const THREE = await import('three');
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  const size = async f => { const buf = fs.readFileSync(f); const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    const g = await new Promise((res, rej) => new GLTFLoader().parse(ab, '', res, rej)); g.scene.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(g.scene); return { h: b.max.y, w: b.max.z - b.min.z }; };
  const legGap = kind => Math.min(...D[kind].solids.filter(s => /_leg\d$/.test(s.piece)).map(s => Math.abs(s.z) - s.d / 2));
  const cases = [['mixer.glb', 'batch', D.batch.marks.chute.y], ['dumptruck.glb', 'asphalt', D.asphalt.marks.gate.y], ['excavator.glb', 'asphalt', null]];
  let n = 0;
  for (const [file, kind, out] of cases) {
    const f = path.join(ROOT, 'assets/models/vehicles', file);
    if (!fs.existsSync(f)) continue;   // (the mixer and dump truck models are on fix/std-blender-vehicles until it merges)
    n++;
    const v = await size(f);
    if (out) assert.ok(out - v.h >= 0.25, `${file} (${v.h.toFixed(2)} m tall) under ${kind}'s ${out} m outlet: ${(out - v.h).toFixed(2)} m`);
    assert.ok(legGap(kind) - v.w / 2 >= 0.5, `${file} (${v.w.toFixed(2)} m wide) between ${kind}'s legs: ${(legGap(kind) - v.w / 2).toFixed(2)} m each side`);
  }
  assert.ok(n >= 1, 'at least one vehicle model measured');
});

test('the rail bridge\'s road and ramps stay 1 m or more from both plants\' colliders', () => {
  run(`state.unlockedFeatures = Object.assign(state.unlockedFeatures || {}, { laExpansion: true }); railBridgeRampCache = null; railBridgeBot = null;`);
  const pts = J(`const out = [], hw = SITE.railBridge.w / 2, B = SITE.railBridge;
    for (let x = B.deck.x0; x <= B.deck.x1; x += 1) for (let z = B.z - hw; z <= B.z + hw + 1e-9; z += hw / 3) out.push([x, z]);
    railBridgeRamps().forEach(r => { for (let i = 1; i < r.pts.length; i++) { const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l);
      for (let k = 0; k <= n; k++) for (let o = -hw; o <= hw + 1e-9; o += hw / 3) { const t = k / n; out.push([ax + (bx - ax) * t - (bz - az) / l * o, az + (bz - az) * t + (bx - ax) / l * o]); } } });
    return out;`);
  run(`state.unlockedFeatures.laExpansion = false; railBridgeRampCache = null; railBridgeBot = null;`);
  const O = J('return aggregatePlantObstacles().filter(o => o.plant);');
  for (const kind of ['batch', 'asphalt']) {
    let worst = Infinity;
    O.filter(o => o.plant === kind).forEach(o => pts.forEach(([x, z]) => { worst = Math.min(worst, Math.hypot(x - o.x, z - o.z) - o.r); }));
    assert.ok(worst / U >= 1.0, `${kind}: ${(worst / U).toFixed(2)} m from the bridge`);
  }
});
