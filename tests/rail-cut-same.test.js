'use strict';
const { it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox.js');

// js/railway.js railCutAt looks at fewer points of the line and answers the same; the bridge comes in pieces, all of them
it('the cutting in front of the portal is the same as measured against every point', () => {
  const { run } = loadBundle();
  const r = JSON.parse(run(`(() => {
    laExpansionOn = () => true; railBuildProfile();
    const P = SITE.railCorridor.portal, bad = []; let cut = 0, n = 0;
    const plain = (x, z, h) => { if (z > P.z + 260 || Math.abs(x - P.x) > 80) return 0; let best = null, bd = Infinity;
      for (let i = railProfile.length - 1; i >= 0 && railProfile[i].z < P.z + 270; i--) { const p = railProfile[i], d = Math.hypot(x - p.x, z - p.z); if (d < bd) { bd = d; best = p; } }
      if (!best) return 0; const bed = best.y - 0.5; return Math.max(0, h - (bd <= 5 ? bed : bed + (bd - 5) / 1.5)); };
    for (let x = P.x - 90; x <= P.x + 90; x += 3.7) for (let z = P.z - 40; z <= P.z + 280; z += 4.3) { const h = siteNaturalHeightNoRail(x, z), a = railCutAt(x, z, h), b = plain(x, z, h); n++; if (b > 0) cut++; if (a !== b) bad.push([x, z, a, b]); }
    return JSON.stringify({ bad: bad.length, cut, n });
  })()`));
  assert.equal(r.bad, 0); assert.ok(r.cut > 50 && r.n > 3000, JSON.stringify(r));
});
it('over frames the bridge does the same things in the same order, one between pauses, and stops when LA is switched off', () => {
  const { run } = loadBundle();
  const r = JSON.parse(run(`(() => {
    let on = true, log = []; laExpansionOn = () => on;
    railBridgePreload = () => {}; railBridgeBuild3D = () => log.push('bridge'); railBridgeRemove3D = () => log.push('gone');
    refreshRoadSurfaces3D = () => log.push('roads'); meadowLaSync = () => log.push('meadow'); siteMeadowTreesLaSync = () => log.push('trees'); siteRefreshValley = b => log.push(JSON.stringify(b)); siteRefreshValleySteps = function* (b) { yield; log.push(JSON.stringify(b)); };
    const waits = []; setTimeout = f => { waits.push(f); return 1; };
    railBridgeSync(true); const once = log; log = [];
    railBridgeSync(true, true); const first = log.length; while (waits.length) waits.shift()(); const spread = log; log = [];
    railBridgeSync(true, true); on = false; while (waits.length) waits.shift()();
    return JSON.stringify({ once, spread, first, stopped: log.length });
  })()`));
  assert.ok(r.once.length > 4); assert.deepEqual(r.spread, r.once); assert.equal(r.first, 1); assert.equal(r.stopped, 1);
});
