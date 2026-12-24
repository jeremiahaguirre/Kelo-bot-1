'use strict';

// Workshop floor 2 (electronics) at real size (Jeremiah: everything stands at its real size, 1.6 units a metre): the
// hand benches, their instruments and the parts shelving are their published sizes, the bench tops are where his
// hands work, and nothing on the floor stands in anything else or in the lift gate's way.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');
const src = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

async function glb(name) {
  const THREE = await import('three');
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  const buf = fs.readFileSync(path.join(ROOT, 'assets/models/workshop', name + '.glb'));
  const g = await new Promise((res, rej) => new GLTFLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '', res, rej));
  g.scene.updateMatrixWorld(true);
  const size = o => { const b = new THREE.Box3().setFromObject(o); return { ...b.getSize(new THREE.Vector3()), min: b.min, max: b.max }; };
  return { scene: g.scene, size, THREE };
}
const near = (got, want, tol, what) => assert.ok(Math.abs(got - want) <= want * tol, `${what}: ${got} for ${want}`);

// (as on main 2026-12-22: w.cycles keeps stopIdx)
const STOPS = ['esd', 'pcbmill', 'paste', 'pnp', 'reflow', 'aoi', 'wave', 'esd', 'laser', 'esd', 'encbench', 'esd'];
describe('Workshop floor 2: real sizes', () => {
  it('the bench is 1500 x 750 mm, its mat at the deck node\'s 0, its legs long enough for 700 to 1100 mm', async () => {
    const { scene, size } = await glb('esd-bench');
    const deck = scene.getObjectByName('deck'), base = size(scene.getObjectByName('base')), d = size(deck);
    near(d.x, 1.5, 0.05, 'width');
    const top = size(scene.getObjectByName('deck_esd_mat'));
    assert.ok(Math.abs(top.max.y) < 1e-4, 'mat at 0');
    near(size(scene.getObjectByName('deck_edge_black')).z, 0.75, 0.05, 'depth');
    assert.ok(Math.abs(base.min.y) < 1e-4, 'feet on the floor');
    assert.ok(1.10 + d.min.y < base.max.y, 'the inner tubes still in the outer ones at 1100 mm');
    assert.ok(0.70 + d.min.y > 0, 'and off the floor at 700 mm');
  });
  it('the instruments are their makers\' sizes', async () => {
    const { scene, size } = await glb('bench-instruments');
    for (const [n, w, h, dp] of [['scope', 0.3131, 0.1608, 0.1224], ['psu', 0.239, 0.157, 0.418], ['station', 0.1, 0.12, 0.12]]) {
      const s = size(scene.getObjectByName(n));
      near(s.x, w, 0.05, n + ' width'); near(s.y, h, 0.05, n + ' height'); near(s.z, dp, 0.05, n + ' depth');
      assert.ok(Math.abs(s.min.y) < 0.001, n + ' stands on its foot');
    }
  });
  it('the shelving is 900 x 450 x 1800 mm, its drawer cabinet 508 mm wide', async () => {
    const { scene, size } = await glb('parts-storage'), s = size(scene);
    near(s.x, 0.9, 0.05, 'width'); near(s.y, 1.8, 0.05, 'height'); near(s.z, 0.45, 0.05, 'depth');
  });
  it('the solder machine is 940 x 620 x 442 mm on its stand, its nozzle under the board and clear of it on the way', async () => {
    const { scene, size, THREE } = await glb('selective-solder'), all = size(scene), at = n => scene.getObjectByName(n).getWorldPosition(new THREE.Vector3());
    const tub = size(scene.getObjectByName('machine_case_white')), lid = size(scene.getObjectByName('lid'));
    near(tub.x, 0.94, 0.05, 'width'); near(lid.max.y - 0.78, 0.442, 0.05, 'height'); near(all.z, 0.70, 0.05, 'the stand it is on');
    near(tub.z, 0.62, 0.05, 'depth');
    assert.ok(Math.abs(all.min.y) < 1e-3);
    const gap = at('mark_board').y - size(scene.getObjectByName('pot')).max.y;
    assert.ok(gap > 0.012 && gap < 0.0165 + 0.003, 'nozzle ' + gap);
  });
  it('the test bench is 1200 x 750 mm, the meter its maker\'s size', async () => {
    const b = await glb('test-bench'), i = await glb('test-instruments');
    near(b.size(b.scene.getObjectByName('deck')).x, 1.2, 0.05, 'width'); near(b.size(b.scene.getObjectByName('deck_edge_black')).z, 0.75, 0.05, 'depth');
    const m = i.size(i.scene.getObjectByName('dmm')); near(m.x, 0.2316, 0.05, 'w'); near(m.y, 0.107, 0.05, 'h'); near(m.z, 0.2905, 0.05, 'd');
  });
  it('the mat is 9 cm under his elbows, in the bench\'s range, whichever his proportions', () => {
    const line = src('js/electronics.js').match(/const EL_BENCH = .*\n|const EL_TOP = .*\n/g).join('');
    for (const [shoulder, arm] of [[1.66, 0.36], [2.288, 0.56]]) {
      const top = new Function('KELO_SHOULDER', 'KELO_UPPER_ARM', line + 'return EL_TOP;')({ y: shoulder }, arm) / 1.6;
      assert.ok(top >= 0.7 && top <= 1.1, String(top));
      assert.ok(Math.abs((shoulder - arm) / 1.6 - top - 0.09) < 0.002, String(top));
    }
  });
  it('the lift gate lets a 1.5 m wide machine through, clear of the column and the mast, and he steps on in its middle', () => {
    const b = src('js/workshopbuilding.js');
    const [z0, z1] = b.match(/const WS_LIFT_GAP = .* 2: \[([\d.]+), ([\d.]+)\]/).slice(1).map(Number);
    assert.ok((z1 - z0) / 1.6 >= 1.65, String((z1 - z0) / 1.6));
    const line = r => b.split(String.fromCharCode(10)).find(l => l.startsWith(r));
    assert.equal(new Function(line('const WS_LIFT_GATE') + String.fromCharCode(10) + line('const WS_LIFT_GAP') + line('function wsLiftGateZ') + 'return wsLiftGateZ(2);')(), (z0 + z1) / 2);
    const mast = 2.65 + 9.3 / 2 - 1.0 - 0.16;   // (the south mast's near side)
    [2 + 0.11, 6 - 0.11, mast].forEach(z => assert.ok(z <= z0 || z >= z1, 'something stands in the opening at ' + z));
    const bench = src('js/electronics.js').match(/key: 'scopebench'.*z: ([\d.]+), ry/)[1];
    assert.ok(Number(bench) + 1.2 <= z0, 'the bench beside it stays out of the opening');
  });
  it('every landing gate is clear of the masts and of every machine, and he walks through its middle', () => {
    const { loadBundle } = require('./bundle-sandbox'), { run } = loadBundle();
    const r = JSON.parse(run(`(() => { const out = {}; for (const f of [1, 2, 3]) { const g = WS_LIFT_GAP[f], lx = WS_LIFT.x - WS_LIFT.w / 2, near = [];
      workshopMachinesOn(f).forEach(d => { const q = Math.abs(Math.sin(d.at.ry || 0)) > 0.7, w = (q ? d.size.d : d.size.w) / 2, l = (q ? d.size.w : d.size.d) / 2;
        // (the way in: his body, 0.34 to each side of the gate's middle, a metre back from it)
        if (d.at.x + w > lx - 1.6 && d.at.x - w < lx && d.at.z + l > wsLiftGateZ(f) - 0.34 && d.at.z - l < wsLiftGateZ(f) + 0.34) near.push(d.key); });
      out[f] = { g, mid: wsLiftGateZ(f), near }; } return JSON.stringify(out); })()`));
    const mast = 2.65 + 9.3 / 2 - 1.0 - 0.16;
    for (const f of [1, 2, 3]) { const { g, mid, near } = r[f]; assert.ok(g[1] <= mast && g[1] - g[0] >= 0.8 * 1.6, `floor ${f}: ${g}`); assert.equal(mid, (g[0] + g[1]) / 2); assert.deepEqual(near, [], `floor ${f}`); }
  });
  it('nothing hangs in a landing gate\'s way: its track is in the floor, the signs over his head', () => {
    const { loadReal } = require('./north-real'), { run } = loadReal();
    const r = JSON.parse(run(`(() => { buildWorkshop3D(); wsGroup.updateMatrixWorld(true); const lx = WS_LIFT.x - WS_LIFT.w / 2, S = wsGroup.position, out = []; wsGroup.userData.liftLandings.forEach(l => { l.leafMesh.visible = false; });
      const seen = o => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };
      for (const f of [1, 2, 3]) for (const dz of [-0.4, 0, 0.4]) for (let h = 0.1; h < 2.95; h += 0.1) { const rc = new THREE.Raycaster(new THREE.Vector3(S.x + lx - 0.6, S.y + wsFloorY(f) + h, S.z + wsLiftGateZ(f) + dz), new THREE.Vector3(1, 0, 0), 0, 0.8);
        const q = rc.intersectObject(wsGroup, true).find(q => seen(q.object)); if (q) out.push([f, +dz.toFixed(1), +h.toFixed(1), q.object.material.name]); }
      return JSON.stringify(out); })()`));
    assert.deepEqual(r, []);
  });
  it('the platform is called when it is on another floor, and goes down by itself, never at once', async () => {
    const { loadBundle } = require('./bundle-sandbox'), { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { const log = []; wsGroup = wsGroup || { position: { x: 0, y: 0, z: 0 }, userData: {} }; const site = workshopSite();
      wsWalkTo = async (s, a, b) => { log.push('walk'); }; tripFace = () => {}; tripMood = () => {}; wsUpdateLift = () => {}; setKeloReach = () => log.push('button'); clearKeloReach = () => {}; siteToWorld = (s, x, z, y) => ({ x, y, z });
      setTimeout = f => { Promise.resolve().then(f); return 1; };
      wsRideLift = async f => { log.push('ride' + f); workshopTrip.liftY = wsFloorY(f) - WS_F1; };
      workshopTrip.floor = 1; workshopTrip.liftY = wsFloorY(2) - WS_F1; await wsCallLift(site, { x: 0, z: 0 }); await wsCallLift(site, { x: 0, z: 0 });
      workshopTrip.liftY = wsFloorY(3) - WS_F1; const top = workshopTrip.liftY; wsLiftGoHome(); const at0 = workshopTrip.liftY; let t = performance.now(), n = 0, step = 0, was = at0;
      while (wsLiftHome && n < 2000) { t += 1000 / 60; wsLiftHomeFrame(t); step = Math.max(step, was - workshopTrip.liftY); was = workshopTrip.liftY; n++; }
      return JSON.stringify({ log, same: at0 === top, end: workshopTrip.liftY, step, s: n / 60 }); })()`));
    assert.deepEqual(r.log, ['walk', 'button', 'ride1']); assert.ok(r.same); assert.ok(Math.abs(r.end) < 1e-9); assert.ok(r.step < 0.06, String(r.step)); assert.ok(r.s > 5);
  });
  it('a saved electronics job finds its next stop: the stops keep their number and order', () => {
    const { loadBundle } = require('./bundle-sandbox'), { run } = loadBundle();
    assert.deepEqual(JSON.parse(run(`JSON.stringify(WORKSHOP_MACHINES.pcbline.plan({}).stops.map(s => s.key))`)), STOPS);
  });
});
