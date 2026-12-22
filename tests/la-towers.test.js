'use strict';
// Downtown's towers (js/ladowntown.js): the curtain wall is drawn at its real size, on every tower and every side.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, loadScript, runInCtx } = require('./harness');
const U = 1.6;

describe('LA towers: real bays and storeys', () => {
  const ctx = createGameContext([]);
  ctx.T3 = require('three');
  runInCtx(ctx, `THREE = T3; var LA_BUILDERS = [], LA_ACTIVITIES = [], LA_K = 0.416, LA_LAYER = 5; function laOnReady() {}
    (() => { const x = new Proxy({}, { get: (o, k) => k in o ? o[k] : () => ({ addColorStop() {} }), set: (o, k, v) => { o[k] = v; return true; } });
      const ce = document.createElement.bind(document); document.createElement = t => (t === 'canvas' ? { width: 0, height: 0, style: {}, getContext: () => x } : ce(t)); })();`);
  for (const f of ['js/latrain.js', 'js/lahollywood.js', 'js/lafronts.js', 'js/ladowntown.js']) loadScript(ctx, f);
  // the glazed shafts of the four towers (js/ladowntown.js laBuildDowntown; A and B stand on a 7.5 u lobby) and of the
  // office tower, on lots of three widths
  const r = JSON.parse(runInCtx(ctx, `JSON.stringify([56.5, 48.5, 44, 40, 41.6].flatMap(h => [24, 33.7, 41.2].map(w => {
    const d = w * 0.83, m = laBox(new THREE.Group(), w, h, d, new THREE.MeshStandardMaterial(), 0, 0, 0), fit = laFacadeFit(m, w, h, d), uv = m.geometry.attributes.uv;
    const span = (f, get) => { const v = [0, 1, 2, 3].map(k => uv[get](f * 4 + k)); return Math.max(...v) - Math.min(...v); };
    return { w, h, d, fit, sides: [0, 1, 4, 5].map(f => ({ len: f < 2 ? d : w, bays: span(f, 'getX') * LA_FACADE.bays, storeys: span(f, 'getY') * LA_FACADE.storeys })) };
  })))`));
  it('a bay is 1.5 m within 5%, a storey 3.7 to 4.2 m (whole ones only, so 4 m gives a little to the height)', () => {
    r.forEach(t => t.sides.forEach(s => {
      const bay = s.len / U / s.bays, storey = t.h / U / s.storeys;
      assert.ok(Math.abs(bay - 1.5) <= 0.075, `a ${bay.toFixed(2)} m bay on a ${(s.len / U).toFixed(1)} m side`);
      assert.ok(storey >= 3.7 && storey <= 4.2, `a ${storey.toFixed(2)} m storey on a ${(t.h / U).toFixed(1)} m tower`);
      assert.ok(Math.abs(s.bays - Math.round(s.bays)) < 1e-6 && Math.abs(s.storeys - Math.round(s.storeys)) < 1e-6);
    }));
  });
});
