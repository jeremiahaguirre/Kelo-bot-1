// Kelo never walks through the train platforms (Jeremiah, 2026-12-15: "Kelo sometimes walks through the
// train platform"). Valley Station and North Yard Station stand east of the tracks at x about 122, past the
// main walk grid (x up to 88), and legs off the grid used to be straight lines that ignored every collider
// (js/scene.js pathOffGridLeg). Measured on the old code: 480 of 1,080 planned walks crossed a platform, and
// the walker stopped stuck against its edge (then a caller could snap him across).
'use strict';
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const SETUP = `
  state.unlockedFeatures = state.unlockedFeatures || {}; state.unlockedFeatures.laExpansion = true;
  if (typeof scene === 'undefined' || !scene) scene = new THREE.Group();
  renderAllUI = () => {};
  railBuildProfile(); railBuild3D();
  const boxes = railPlatformObstacles.slice();
  // (the body overlaps a platform when his centre is closer than his radius to its edge)
  const overlap = (x, z) => boxes.some(o => obstacleProbe(o, x, z).d < KELO_RADIUS);
`;

describe('Train platforms: Kelo walks round them, never through', () => {
  it('both stations and the ramp have colliders the size of what is drawn', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => { ${SETUP}
      const PU = SITE.unitsPerMetre, R = SITE.railCorridor, I = railHomeStationInfo(true);
      return JSON.stringify({ boxes: boxes.map(o => ({ x: o.x, z: o.z, hw: o.hw, hd: o.hd })), PU, north: R.platform, home: R.laStop, px: I.platformX, run: I.stairs.run, n: I.stairs.n });
    })()`));
    assert.equal(r.boxes.length, 3);
    const [north, home, ramp] = r.boxes;
    // 4 m wide platforms (the drawn box is 4 * PU across), full length, and Valley Station's stairs from
    // the platform's south end to the bottom step (b5c9826 replaced the 12-unit ramp with real stairs)
    for (const b of [north, home, ramp]) { assert.ok(Math.abs(b.hw - 2 * r.PU) < 1e-9); assert.ok(Math.abs(b.x - r.px) < 1e-9); }
    assert.ok(Math.abs(north.hd - r.north.len / 2) < 1e-9 && Math.abs(north.z - r.north.z) < 1e-9);
    assert.ok(Math.abs(home.hd - r.home.len / 2) < 1e-9 && Math.abs(home.z - r.home.z) < 1e-9);
    const z0 = r.home.z + r.home.len / 2, rl = Math.max(r.run, 0.5);
    assert.ok(r.n >= 2 && r.run > 1, `stairs: ${r.n} steps, ${r.run} units`);
    assert.ok(Math.abs(ramp.hd - rl / 2) < 1e-9 && Math.abs(ramp.z - (z0 + rl / 2)) < 1e-9, JSON.stringify(ramp));
    // they really are off the main walk grid (what made this bug possible)
    assert.ok(r.px - 2 * r.PU > 88, 'platform west edge past the grid');
  });

  it('planned walks between the valley and both sides of the stations: none crosses a platform, all reach the goal', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => { ${SETUP}
      let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const I = railHomeStationInfo(true);
      const targets = [I.entrance, { x: 140, z: -55 }, { x: 140, z: -128 }, { x: 100, z: -55 }, { x: 100, z: -128 },
        { x: 205, z: -182 }, { x: 130, z: -100 }, { x: 110, z: -30 }, { x: 135, z: -10 }, { x: 126.5, z: -50 }];
      const out = { n: 0, crossing: [], partial: [] };
      for (let k = 0; k < 24; k++) {
        const from = { x: -50 + rnd() * 130, z: -160 + rnd() * 165 };
        if (pointBlocked(from.x, from.z, from)) continue;
        for (const to of targets) for (const [a, b] of [[from, to], [to, from]]) {
          const p = findPath(a, b); out.n++;
          const tag = [a.x, a.z, b.x, b.z].map(v => v.toFixed(1)).join(',');
          if (currentPathPartial) out.partial.push(tag);
          const pts = [a, ...p];
          let hit = false;
          for (let s = 0; s < pts.length - 1 && !hit; s++) {
            const P = pts[s], Q = pts[s + 1], m = Math.ceil(Math.hypot(Q.x - P.x, Q.z - P.z) / 0.2);
            for (let i = 0; i <= m && !hit; i++) hit = overlap(P.x + (Q.x - P.x) * i / m, P.z + (Q.z - P.z) * i / m);
          }
          if (hit) out.crossing.push(tag);
          const last = p[p.length - 1];
          if (Math.hypot(last.x - b.x, last.z - b.z) > 0.01) out.partial.push(tag + ' ends short');
        }
      }
      return JSON.stringify(out);
    })()`));
    assert.ok(r.n > 300, 'walks planned: ' + r.n);
    assert.deepEqual(r.crossing, [], 'walks crossing a platform');
    assert.deepEqual(r.partial, [], 'walks that stop short');
  });

  it('his real walk, frame by frame, across and around both stations: arrives every time, 0 poses inside a platform', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => { ${SETUP}
      const pairs = [[{ x: 116.5, z: -60 }, { x: 126.5, z: -50 }], [{ x: 126.5, z: -130 }, { x: 116.6, z: -120 }],
        [{ x: 110, z: -14 }, { x: 126.5, z: -12 }], [{ x: 60, z: -55 }, { x: 140, z: -55 }], [{ x: 140, z: -128 }, { x: 40, z: -100 }],
        [{ x: -20, z: -10 }, { x: 135, z: -40 }], [{ x: 140, z: -20 }, { x: 100, z: -140 }]];
      const out = [];
      for (const [a, b] of pairs) {
        state.botPos = { x: a.x, z: a.z }; state.targetPos = { x: b.x, z: b.z }; state.riding = null; state.walkBlocked = null;
        currentPath = []; currentPathKey = '';
        let t = 0, frames = 0, inside = 0, minD = Infinity; const dt = 1 / 30;
        for (; frames < 30 * 240; frames++) {
          const d = Math.hypot(state.targetPos.x - state.botPos.x, state.targetPos.z - state.botPos.z);
          if (d < 0.3) break;
          t += dt; keloSim.step = (keloSim.step || 0) + 1;
          keloLocomote(d, dt, t);
          for (const o of boxes) { const q = obstacleProbe(o, state.botPos.x, state.botPos.z).d; if (q < minD) minD = q; }
          if (overlap(state.botPos.x, state.botPos.z)) inside++;
        }
        out.push({ a, b, blocked: state.walkBlocked ? state.walkBlocked.why : null, left: Math.hypot(b.x - state.botPos.x, b.z - state.botPos.z), inside, minD });
      }
      return JSON.stringify({ out, radius: KELO_RADIUS });
    })()`));
    for (const w of r.out) {
      const tag = JSON.stringify([w.a, w.b]);
      assert.equal(w.blocked, null, 'gave up on ' + tag);
      assert.ok(w.left < 0.3, 'arrived ' + tag + ' (left ' + w.left.toFixed(2) + ')');
      assert.equal(w.inside, 0, 'poses overlapping a platform on ' + tag);
      assert.ok(w.minD >= r.radius, 'body clear of every platform on ' + tag + ' (closest ' + w.minD.toFixed(2) + ')');
    }
  });
});
