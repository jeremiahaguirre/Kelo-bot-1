'use strict';

// The farm's Blender models (assets/models/farm/*.glb, tools/blender/farm/*.py): the bins, the dryer and the gate.
// Measured: the file's pieces against the drawn stand-in's, the colliders against the model's real bounds,
// everything standing on the ground inside its own lot and clear of the other buildings, the gate's named
// hinge and leaf at the fence's sizes, and the open gate leaving room for the livestock hauler.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { createGameContext, runInCtx } = require('./harness');
const ROOT = path.join(__dirname, '..');

async function glb(name) {
  const THREE = await import('three');
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  const buf = fs.readFileSync(path.join(ROOT, 'assets/models/farm', name + '.glb'));
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const g = await new Promise((res, rej) => new GLTFLoader().parse(ab, '', res, rej));
  g.scene.updateMatrixWorld(true);
  const pieces = {};
  g.scene.children.forEach(n => { const b = new THREE.Box3().setFromObject(n); pieces[n.name] = [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z]; });
  return { scene: g.scene, pieces, THREE };
}
function ctxFor(site, extra = []) {
  const THREE = require('three');
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/seasons.js', 'js/agenda.js', 'js/farmdata.js', 'js/farmland.js', 'js/farmmodels.js', 'js/farm.js', ...extra], { THREE, worldObstacles: [] });
  runInCtx(ctx, `globalThis.getAnalyticalGroundHeight = () => 0; state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES[${site}] };`);
  return ctx;
}
// the drawn stand-in's pieces (metres, the model's own frame)
function drawnPieces(ctx, key) {
  return JSON.parse(runInCtx(ctx, `(() => { const g = farmBuildingModel('${key}'), out = {}; g.updateMatrixWorld(true);
    g.traverse(o => { const p = o.isMesh && o.userData.piece; if (!p) return; const b = new THREE.Box3().setFromObject(o);
      const a = out[p] || [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; out[p] = [Math.min(a[0], b.min.x), Math.min(a[1], b.min.y), Math.min(a[2], b.min.z), Math.max(a[3], b.max.x), Math.max(a[4], b.max.y), Math.max(a[5], b.max.z)]; });
    Object.values(out).forEach(a => a.forEach((v, i) => { a[i] = v / FARM_U; })); return JSON.stringify(out); })()`));
}

describe('farm Blender models: the files match the drawn stand-ins', () => {
  for (const key of ['bins', 'dryer']) {
    it(`${key}: the same pieces, each within 5 cm of the same bounds`, async () => {
      const { pieces } = await glb(key), drawn = drawnPieces(ctxFor(0), key);
      assert.deepEqual(Object.keys(pieces).sort(), Object.keys(drawn).sort());
      for (const [p, a] of Object.entries(pieces)) {
        // (the stand-in's cylinders have fewer sides and no stiffeners or rungs: 25 cm on round and detailed pieces)
        const tol = /bin|roof|ladder|fan|wettank|leg|pit|propane/.test(p) ? 0.25 : 0.05;
        a.forEach((v, i) => assert.ok(Math.abs(v - drawn[p][i]) <= tol, `${key} ${p}[${i}]: file ${v.toFixed(3)} m, drawn ${drawn[p][i].toFixed(3)} m`));
      }
    });
  }
});

describe('farm buildings stand on the ground inside their lots, clear of each other (both sites)', () => {
  for (const site of [0, 1]) {
    it(`site ${site}: every bin and dryer piece on the ground is inside its lot, on the slab, and no two buildings' ground pieces overlap`, () => {
      const ctx = ctxFor(site);
      const r = JSON.parse(runInCtx(ctx, `(() => {
        farmGroup = new THREE.Group(); const out = { outside: [], overlap: [], gaps: [] }, ground = [];
        Object.keys(FARM_BUILDINGS).forEach(key => {
          if (FARM_BUILDINGS[key].inside) return;
          const g = farmBuildingModel(key), r = farmBuildingRect(key);
          if (farmSite().id === 'west' && key !== 'dryer') g.rotation.y = Math.PI;
          g.position.set(r.x, getAnalyticalGroundHeight(r.x, r.z), r.z); g.updateMatrixWorld(true);
          let low = Infinity;
          g.traverse(o => {
            if (!o.isMesh || (o.userData.piece || '').endsWith('__pit') || (o.userData.piece || '').endsWith('__leg')) return;
            const b = new THREE.Box3().setFromObject(o);
            if (b.min.y > 0.5 * FARM_U) return;
            low = Math.min(low, b.min.y);
            ground.push({ key, b });
            if (key === 'bins' || key === 'dryer') { const pad = (o.userData.piece || '').includes('jacks') ? 0.45 * FARM_U : 0.01; if (b.min.x < r.x - r.hw - pad || b.max.x > r.x + r.hw + pad || b.min.z < r.z - r.hd - pad || b.max.z > r.z + r.hd + pad) out.outside.push(key + ':' + (o.userData.piece || o.geometry.type)); }
          });
          if (key === 'bins' || key === 'dryer') out.gaps.push(+(low / FARM_U).toFixed(3));
        });
        for (let i = 0; i < ground.length; i++) for (let j = i + 1; j < ground.length; j++) {
          const a = ground[i], b = ground[j];
          if (a.key !== b.key && a.b.intersectsBox(b.b) && (a.key === 'bins' || a.key === 'dryer' || b.key === 'bins' || b.key === 'dryer')) out.overlap.push(a.key + '/' + b.key);
        }
        out.overlap = [...new Set(out.overlap)]; out.outside = [...new Set(out.outside)];
        return JSON.stringify(out); })()`));
      assert.deepEqual(r.outside, [], 'standing outside its lot');
      assert.deepEqual(r.overlap, [], 'overlapping another building');
      // (on the slab: its top is 0.25 units, 0.156 m, over the ground)
      r.gaps.forEach(g => assert.ok(Math.abs(g - 0.156) < 0.01, `base ${g} m over the ground`));
    });
  }
});

describe('farm colliders come from the models (both sites)', () => {
  for (const site of [0, 1]) {
    it(`site ${site}: the bins' and dryer's obstacles are their files' solid pieces, where they are drawn`, async () => {
      const ctx = ctxFor(site);
      const obs = JSON.parse(runInCtx(ctx, `(() => { ['bins', 'dryer'].forEach(k => { state.farm.buildings[k] = { stage: 'done', prog: 1 }; }); farmBuildingObstacles();
        const r = {}; ['bins', 'dryer'].forEach(k => { r[k] = { rect: farmBuildingRect(k), flip: farmSite().id === 'west' && k !== 'dryer' ? -1 : 1 }; });
        return JSON.stringify({ list: worldObstacles.filter(o => o.farm && o.piece), r, U: FARM_U }); })()`));
      for (const key of ['bins', 'dryer']) {
        const { pieces } = await glb(key), { rect, flip } = obs.r[key], U = obs.U;
        const solid = Object.entries(pieces).filter(([p]) => /_(solid|round)$/.test(p));
        assert.ok(solid.length >= 3, `${key}: solid pieces in the file`);
        for (const [p, a] of solid) {
          const o = obs.list.find(x => x.piece === key + ':' + p);
          assert.ok(o, `${key}: a collider for ${p}`);
          const cx = rect.x + flip * (a[0] + a[3]) / 2 * U, cz = rect.z + flip * (a[2] + a[5]) / 2 * U, hw = (a[3] - a[0]) / 2 * U, hd = (a[5] - a[2]) / 2 * U;
          assert.ok(Math.hypot(o.x - cx, o.z - cz) < 0.25 * U, `${key} ${p}: collider centre within 25 cm of the file's`);
          if (/_round$/.test(p)) assert.ok(Math.abs(o.r - Math.max(hw, hd)) < 0.25 * U, `${key} ${p}: radius ${o.r / U} m vs ${Math.max(hw, hd) / U} m`);
          else { assert.ok(Math.abs(o.hw - hw) < 0.25 * U && Math.abs(o.hd - hd) < 0.25 * U, `${key} ${p}: box ${o.hw / U}x${o.hd / U} vs ${hw / U}x${hd / U} m`); }
        }
      }
    });
  }
});

describe('the farm gate model: named hinge and leaf, at the fence sizes, wide enough for the hauler', () => {
  it('the file has posts, a "hinge" with the "leaf" on it, the posts 5 m apart and the top bar level with the top wire', async () => {
    const { scene, pieces, THREE } = await glb('gate'), ctx = ctxFor(0);
    const k = JSON.parse(runInCtx(ctx, `JSON.stringify({ half: FARM_GATE_HALF_W / FARM_U, top: FARM_GATE_TOP / FARM_U, wire: Math.max(...FARM_FENCE_WIRE_H) / FARM_U })`));
    const hinge = scene.getObjectByName('hinge'), leaf = scene.getObjectByName('leaf');
    assert.ok(hinge && leaf && leaf.parent === hinge, 'leaf hangs on hinge');
    const hp = new THREE.Vector3().setFromMatrixPosition(hinge.matrixWorld);
    assert.ok(Math.abs(hp.z + k.half) < 0.005 && Math.abs(hp.x) < 0.005, `hinge at the north post (z ${hp.z.toFixed(3)} m)`);
    const lb = new THREE.Box3().setFromObject(leaf);
    assert.ok(Math.abs(lb.max.y - (k.top + 0.035 / 1.6)) < 0.03, `leaf top ${lb.max.y.toFixed(3)} m vs top bar ${k.top.toFixed(3)} m`);
    assert.ok(Math.abs(k.top - k.wire) < 1e-9);
    const ph = pieces.post_hinge_round, pl = pieces.post_latch_round;
    assert.ok(Math.abs((pl[2] + pl[5]) / 2 - (ph[2] + ph[5]) / 2 - 2 * k.half) < 0.005, 'posts 5 m apart');
    assert.ok(ph[4] > lb.max.y && Math.abs(ph[1] + 0.125) < 0.01, 'posts stand above the gate, set 12.5 cm in the ground');
  });
  for (const site of [0, 1]) {
    it(`site ${site}: the open leaf's collider leaves the hauler (its model's width) clear all the way through the gateway`, () => {
      const ctx = ctxFor(site, ['js/farmlife.js', 'js/farm2models.js', 'js/farm2.js', 'js/farm2year.js', 'js/farm2view.js', 'js/farmhaul.js']);
      const r = JSON.parse(runInCtx(ctx, `(() => {
        Object.keys(state.farm.land).forEach(k => state.farm.land[k] = 1); farmMakeFields();
        farmGroup = new THREE.Group(); farmBuildFence(); farmGateSetK(1);
        const leafO = worldObstacles.find(o => o.farmGateLeaf);
        const half = Math.min(...['farmHaulTruckModel', 'farmHaulTrailerModel'].map(fn => { const b = new THREE.Box3().setFromObject(globalThis[fn]()); return Math.min(b.max.x - b.min.x, b.max.z - b.min.z) / 2; }));
        const wide = Math.max(...['farmHaulTruckModel', 'farmHaulTrailerModel'].map(fn => { const b = new THREE.Box3().setFromObject(globalThis[fn]()); return Math.min(b.max.x - b.min.x, b.max.z - b.min.z) / 2; }));
        const L = farmHaulLegs(), g = farmGatePoint(); let worst = Infinity, n = 0; const p = { x: 0, z: 0 };
        [L.into, L.out].forEach(P => { const len = farmHaulLen(P); for (let s = 0; s <= len; s += 0.25) { farmHaulAt(P, s, p); if (Math.hypot(p.x - g.x, p.z - g.z) > 12 * FARM_U) continue; n++;
          const dx = Math.max(0, Math.abs(p.x - leafO.x) - leafO.hw), dz = Math.max(0, Math.abs(p.z - leafO.z) - leafO.hd); worst = Math.min(worst, Math.hypot(dx, dz)); } });
        farmGateSetK(0); const gone = !worldObstacles.some(o => o.farmGateLeaf);
        return JSON.stringify({ has: Boolean(leafO), wide: wide / FARM_U, worst: worst / FARM_U, n, gone }); })()`));
      assert.ok(r.has, 'a collider for the open leaf');
      assert.ok(r.gone, 'none once it is shut');
      assert.ok(r.n > 20, 'samples by the gate');
      assert.ok(r.worst > r.wide + 0.1, `the rig's centre line comes within ${r.worst.toFixed(2)} m of the open leaf; it is ${(2 * r.wide).toFixed(2)} m wide`);
    });
  }
});
