'use strict';

// The CNC routers at real size (coordinator, 2026-12-21: "rescale to real size", 1.6 units a metre).
// js/cnc.js routerModelReal builds each router (js/machinemodels.js cncRouterModel, metres) for its real footprint
// from js/workshopnorth.js NORTH_ROWS (W x D in metres, sourced there) and draws it at 1.6 units a metre, the same
// in every direction. Measured here on the built models (real three.js):
//   - footprint = NORTH_ROWS W x D x 1.6 within 5 %, its long side along the footprint's long side, centred
//   - the scale is 1.6 on every axis (the building's fit-to-footprint, northMachineModel, then leaves it alone:
//     def.size.h is the model's drawn height), so nothing is stretched
//   - the bed (spoilboard or vacuum table top) 0.85-0.9 m up, and the gantry travels the long side
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx } = require('./harness');

const ROOT = path.join(__dirname, '..');
const KEYS = ['avid4896', 'avid60120', 'altmill', 'shopsaber', 'laguna'];

function northRows() {
  const src = fs.readFileSync(path.join(ROOT, 'js/workshopnorth.js'), 'utf8');
  const out = {};
  for (const k of KEYS) {
    const m = src.match(new RegExp(`\\['${k}', ([\\d.]+), ([\\d.]+), ([\\d.]+)\\]`));
    assert.ok(m, `${k} in NORTH_ROWS`);
    out[k] = { w: +m[1], d: +m[2], h: +m[3] };
  }
  return out;
}

async function measure() {
  const THREE = await import('three');
  const rows = northRows();
  const ctx = createGameContext(['js/signs.js', 'js/machinemodels.js'], { THREE });
  // (perfEvery: the pendants' screens tick with it; without one they would set an interval that keeps the test alive)
  runInCtx(ctx, `var WORKSHOP_MACHINES = {}, WORKSHOP_SUPPLIES = {}; function perfEvery() {}
    function registerWorkshopMachine(def) { WORKSHOP_MACHINES[def.key] = { floor: 1, ...def }; return WORKSHOP_MACHINES[def.key]; }`);
  runInCtx(ctx, fs.readFileSync(path.join(ROOT, 'js/cnc.js'), 'utf8'));
  return JSON.parse(runInCtx(ctx, `(() => {
    const rows = ${JSON.stringify(rows)}, out = {}, ray = new THREE.Raycaster();
    for (const k of ${JSON.stringify(KEYS)}) {
      const d = WORKSHOP_MACHINES[k], r = rows[k];
      // (as js/workshopnorth.js placeNorthRows sets it)
      d.size = { w: Math.round(r.w * 160) / 100, h: Math.round(r.h * 160) / 100, d: Math.round(r.d * 160) / 100 };
      const m = d.model();
      m.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(m), F = m.userData.frame, u = m.userData;
      F.updateMatrixWorld(true);
      // the bed's top under the middle of the frame, in metres
      ray.set(F.localToWorld(new THREE.Vector3(0, 5, 0)), new THREE.Vector3(0, -1, 0));
      const hits = ray.intersectObject(m, true).filter(h => !F.userData.gantry || !(function up(o) { for (; o; o = o.parent) if (o === u.gantry) return true; return false; })(h.object));
      // the gantry's travel direction in the outer frame
      const a = F.localToWorld(new THREE.Vector3(0, 0, 0)), x = F.localToWorld(new THREE.Vector3(1, 0, 0));
      out[k] = { size: d.size, min: b.min.toArray(), max: b.max.toArray(), scale: F.scale.toArray(),
        bed: hits.length ? hits[0].point.y / 1.6 : null, bit: new THREE.Box3().setFromObject(u.bit).min.y / 1.6,
        bedW: (() => { const s = new THREE.Box3().setFromObject(u.bed).getSize(new THREE.Vector3()); return [Math.max(s.x, s.z) / 1.6, Math.min(s.x, s.z) / 1.6]; })(), bedTop: u.bedTop, travelAlongZ: Math.abs(x.z - a.z) > Math.abs(x.x - a.x), travel: u.travel };
    }
    return JSON.stringify(out);
  })()`));
}

describe('CNC routers: real size', () => {
  it('each router is its real footprint at 1.6 units a metre, not stretched, centred', async () => {
    const r = await measure(), rows = northRows();
    for (const k of KEYS) {
      const { size, min, max, scale } = r[k];
      for (const s of scale) assert.ok(Math.abs(s - 1.6) < 1e-6, `${k} frame scale ${scale}`);
      const gw = max[0] - min[0], gd = max[2] - min[2], gh = max[1] - min[1];
      const tol = v => 0.05 * v;
      assert.ok(Math.abs(gw - rows[k].w * 1.6) <= tol(rows[k].w * 1.6), `${k} w: model ${gw.toFixed(2)} u, real ${rows[k].w} m`);
      assert.ok(Math.abs(gd - rows[k].d * 1.6) <= tol(rows[k].d * 1.6), `${k} d: model ${gd.toFixed(2)} u, real ${rows[k].d} m`);
      // (and the footprint the building fits it to is what it is drawn at: fit scale 1 every way)
      for (const [g, s, ax] of [[gw, size.w, 'w'], [gh, size.h, 'h'], [gd, size.d, 'd']]) assert.ok(Math.abs(g / s - 1) < 0.01, `${k} ${ax}: drawn ${g.toFixed(3)}, footprint ${s}`);
      assert.ok(Math.abs(max[0] + min[0]) / 2 < 0.03 && Math.abs(max[2] + min[2]) / 2 < 0.03, `${k} off-centre`);
      assert.ok(gh / 1.6 > 1.2 && gh / 1.6 < 2.3, `${k} height ${(gh / 1.6).toFixed(2)} m`);
    }
  });

  it('the bed is 0.85-0.9 m up and the gantry travels the long side', async () => {
    const r = await measure();
    for (const k of KEYS) {
      const { bed, bedTop, travelAlongZ, size, travel, bit, bedW } = r[k];
      // the bit at rest at its safe height, 1-15 cm over the bed (not hanging in the air on a taller gantry)
      assert.ok(bit - bed > 0.01 && bit - bed < 0.15, `${k} bit ${(bit - bed).toFixed(3)} m over the bed`);
      // and the bed itself holds a full sheet
      assert.ok(bedW[0] >= 2.44 && bedW[1] >= 1.22, `${k} bed ${bedW[0].toFixed(2)} x ${bedW[1].toFixed(2)} m`);
      // (the Avid PRO4896's published work area, 48 x 96 in = 1.219 x 2.438 m (avidcnc.com): its travels within 5 %)
      if (k === 'avid4896') assert.ok(Math.abs(travel.x * 2 / 2.438 - 1) <= 0.05 && Math.abs(travel.z * 2 / 1.219 - 1) <= 0.05, `avid4896 travels ${(travel.x * 2).toFixed(3)} x ${(travel.z * 2).toFixed(3)} m vs 2.438 x 1.219`);
      assert.ok(bed !== null && bed >= 0.85 && bed <= 0.9, `${k} bed ${bed} m`);
      assert.ok(Math.abs(bedTop - bed) < 0.02, `${k} bedTop ${bedTop} vs ${bed}`);
      assert.equal(travelAlongZ, size.d > size.w, `${k}: gantry along the long side`);
      // a full 4 x 8 ft sheet (96 x 48 in, 2.438 x 1.219 m; sold as 2440 x 1220 mm) fits inside the travels (half-travels in metres)
      assert.ok(travel.x * 2 >= 2.438 - 1e-9 && travel.z * 2 >= 1.219 - 1e-9, `${k} travels ${travel.x * 2} x ${travel.z * 2} m`);
    }
  });
});
