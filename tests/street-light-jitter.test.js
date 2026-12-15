'use strict';
// Street lamps do not flicker when Kelo walks past (Jeremiah, 2026-12-15: "lights must not jitter when
// Kelo walks past"). The valley's lamps share six real lights (js/roads.js updateValleyStreetLights).
// Before, each frame the six went to the six lamps nearest the camera, so when the order changed a lamp's
// light dropped from full to nothing in one frame and another's came on at once. Measured here with the
// camera walking along a street of lamps 20 units apart at night: the largest change of any one lamp's
// light from one frame to the next.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');
const THREE = require('../node_modules/three');

function walk(fps = 30, secs = 120) {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/roads.js'], { THREE });
  return JSON.parse(runInCtx(ctx, `(() => {
    let t = 0; performance.now = () => t;
    skyDarkness = () => 1;
    camera = { position: { x: 0, y: 6, z: 0 } };
    const spots = [];
    for (let k = 0; k < 40; k++) spots.push({ lx: k * 20, lgy: 0, lz: (k % 2) * 14 - 7 });
    const light = () => ({ intensity: 0, visible: false, position: { x: 0, y: 0, z: 0, set(a, b, c) { this.x = a; this.y = b; this.z = c; } } });
    const fake = {};
    valleyStreetLights = { spots, ranked: spots.map((_, i) => ({ i, d2: 0 })), bulbMat: fake, poolMat: fake, poolMesh: {}, coneMat: fake, coneMesh: {},
      poolLights: [0, 1, 2, 3, 4, 5].map(light), lampCfg: { intensity: 16, distance: 9.5, decay: 2 } };
    const L = valleyStreetLights, per = () => { const m = new Map(); for (const p of L.poolLights) if (p.intensity > 0) { const k = p.position.x + ',' + p.position.z; m.set(k, (m.get(k) || 0) + p.intensity); } return m; };
    let prev = null, worst = 0, frames = 0, litMax = 0, moved = 0;
    const where = L.poolLights.map(() => null);
    // the camera goes 380 units along the street and back in secs seconds at fps frames a second, wobbling sideways
    const F = ${fps} * ${secs}, H = F / 2;
    for (let f = 0; f < F; f++) {
      t += 1000 / ${fps};
      const s = f < H ? f / H : 2 - f / H;
      camera.position.x = 100 + s * 380; camera.position.z = Math.sin(f * 0.05) * 3;
      updateValleyStreetLights();
      L.poolLights.forEach((p, k) => { const w = p.position.x + ',' + p.position.z; if (p.intensity > 0 && where[k] !== null && where[k] !== w) moved++; where[k] = p.intensity > 0 ? w : null; });
      const now = per();
      litMax = Math.max(litMax, ...now.values());
      if (prev) { const keys = new Set([...prev.keys(), ...now.keys()]); for (const k of keys) worst = Math.max(worst, Math.abs((now.get(k) || 0) - (prev.get(k) || 0)) * ${fps}); }
      prev = now; frames++;
    }
    return JSON.stringify({ worst, litMax, frames, moved, lit: per().size });
  })()`));
}

describe('Street lamps while walking past at night', () => {
  it('no lamp\'s light jumps from one frame to the next, and a lit light never moves to another lamp', () => {
    const r = walk(30, 240);   // (a walk: 3.2 u/s)
    assert.ok(r.litMax > 15, `lamps are lit (${r.litMax})`);
    assert.ok(r.lit >= 4, `${r.lit} lamps lit near the camera`);
    // a full fade takes 0.5 s, eased (1.5x a straight fade at its steepest, 48 a second), plus the slow fade
    // with distance past 55 units: under 64 a second, a quarter second from off to full at the least.
    // The old code measured 394 (walking) and 172 (driving) a second: a lamp off or on in one frame.
    assert.ok(r.worst < 64, `a lamp's light changed at ${r.worst.toFixed(1)} a second (of 16)`);
    assert.equal(r.moved, 0, 'a light jumped from one lamp to another while lit');
  });

  it('driving past on a slow device (12 frames a second, 25 u/s): still no jump', () => {
    const r = walk(12, 30);
    assert.ok(r.litMax > 15, `lamps are lit (${r.litMax})`);
    assert.ok(r.worst < 64, `a lamp's light changed at ${r.worst.toFixed(1)} a second (of 16)`);
    assert.equal(r.moved, 0, 'a light jumped from one lamp to another while lit');
  });
});
