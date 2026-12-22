'use strict';

// The glass studio's stations at real size (coordinator, 2026-12-21: "rescale to real size", 1.6 units a metre).
// js/glassstudio.js models each station in metres and draws it scaled 1.6 at its root. Measured here on the built
// models (js/machinemodels.js helpers, real three.js):
//   - working heights from published glassblowing studio practice: the furnace's gathering port and the glory hole's
//     bore centred about 1.0-1.1 m up, the bench seat about 0.6 m and its arms about 0.75 m, the marver about 0.9 m,
//     the pipe warmer's slots and the annealer's lid at working height (0.75-1.0 m)
//   - each footprint (size, units, which the walk colliders are made from) is its model's bounds x 1.6, within 5 %
//     (or 3 cm) on every side, and the model is centred on it
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx } = require('./harness');

const ROOT = path.join(__dirname, '..');
const KEYS = ['glassfurnace', 'gloryhole', 'annealer', 'marver', 'glassbench', 'pipewarmer', 'glasstools', 'glassbins', 'glasssafety'];

async function measure() {
  const THREE = await import('three');
  const ctx = createGameContext(['js/signs.js', 'js/machinemodels.js'], { THREE });
  runInCtx(ctx, `var WORKSHOP_MACHINES = {}, WORKSHOP_SUPPLIES = {};
    function registerWorkshopMachine(def) { WORKSHOP_MACHINES[def.key] = { floor: 1, ...def }; return WORKSHOP_MACHINES[def.key]; }`);
  runInCtx(ctx, fs.readFileSync(path.join(ROOT, 'js/glassstudio.js'), 'utf8'));
  return JSON.parse(runInCtx(ctx, `(() => {
    const out = {}, ray = new THREE.Raycaster();
    // the top surface under a point of the station's own frame (metres), in metres
    const topAt = (m, x, z) => {
      ray.set(m.localToWorld(new THREE.Vector3(x, 5, z)), new THREE.Vector3(0, -1, 0));
      const hit = ray.intersectObject(m, true)[0];
      return hit ? hit.point.y / m.scale.y : null;
    };
    const midY = o => { const b = new THREE.Box3().setFromObject(o); return (b.min.y + b.max.y) / 2; };
    for (const k of ${JSON.stringify(KEYS)}) {
      const d = WORKSHOP_MACHINES[k], m = d.model();
      m.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(m);
      out[k] = { scale: m.scale.x, scaleU: d.scaleU, size: d.size, min: b.min.toArray(), max: b.max.toArray(), u: {} };
      const u = out[k].u, S = m.scale.y;
      if (k === 'glassfurnace') u.port = midY(m.userData.inside) / S;
      if (k === 'gloryhole') u.bore = midY(m.userData.mouth) / S;
      if (k === 'glassbench') { u.seat = topAt(m, -0.2, 0); u.rail = topAt(m, 0, 0.3); }
      if (k === 'marver') u.top = topAt(m, 0, 0);
      if (k === 'annealer') u.handle = m.userData.lid.localToWorld(new THREE.Vector3(0, 0.07, 0.9)).y / S;
      if (k === 'pipewarmer') u.slots = GLASS_PARKS.blowpipe.butt[1];
    }
    return JSON.stringify(out);
  })()`));
}

describe('glass studio: the stations at real size', () => {
  it('drawn at 1.6 units a metre, at real working heights', async () => {
    const r = await measure();
    for (const k of KEYS) assert.equal(r[k].scale, 1.6, `${k} drawn at ${r[k].scale} units a metre`);
    const within = (v, lo, hi, what) => assert.ok(v >= lo && v <= hi, `${what} ${v && v.toFixed(3)} m (want ${lo}-${hi})`);
    within(r.glassfurnace.u.port, 1.0, 1.1, 'furnace gathering port centre');
    within(r.gloryhole.u.bore, 1.0, 1.1, 'glory hole bore centre');
    within(r.glassbench.u.seat, 0.55, 0.65, 'bench seat');
    within(r.glassbench.u.rail, 0.72, 0.8, 'bench arms');
    within(r.marver.u.top, 0.85, 0.95, 'marver top');
    within(r.annealer.u.handle, 0.85, 1.05, 'annealer lid handle (closed)');
    within(r.pipewarmer.u.slots, 0.75, 0.9, 'pipe warmer slots');
  });

  it('each footprint is its model bounds (within 5 % or 3 cm) and the model is centred on it', async () => {
    const r = await measure();
    for (const k of KEYS) {
      const { size, min, max } = r[k];
      // (the model's own frame, before its turn: x across, z deep)
      for (const [ax, i, want] of [['w', 0, size.w], ['h', 1, size.h], ['d', 2, size.d]]) {
        const got = max[i] - (ax === 'h' ? 0 : min[i]);
        const tol = Math.max(0.05 * got, 0.03 * 1.6);
        assert.ok(Math.abs(got - want) <= tol, `${k} ${ax}: model ${got.toFixed(2)} units, footprint ${want}`);
        if (ax !== 'h') assert.ok(Math.abs(max[i] + min[i]) / 2 <= tol, `${k} off-centre in ${ax} by ${((max[i] + min[i]) / 2).toFixed(2)} units`);
      }
    }
  });
});
