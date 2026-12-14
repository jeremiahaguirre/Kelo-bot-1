'use strict';

// js/lacoast.js: LA gulls never land on, under or beside the pier, and never circle through it
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

function ctx() {
  const c = createGameContext([], { LA_BUILDERS: [], LA_U: 1.6, LA_SEA_Y: -0.7 });
  const fs = require('node:fs'), path = require('node:path');
  for (const f of ['lamap.js', 'lapier.js', 'lacoast.js']) runInCtx(c, fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'));
  // A pier like the real one: the walk from the promenade, the amusement square, the ramp, and the far end
  runInCtx(c, `var W = { pier: { Y: 1.0, walk: { a: { x: -60, z: -8 }, b: { x: 30, z: 8 } }, sq: { a: { x: -150, z: -30 }, b: { x: -60, z: 30 } },
    ramp: { a: { x: 30, z: -8 }, b: { x: 42, z: 8 } }, extZ: { z0: -19.2, z1: -12.8 } } };`);
  return c;
}

describe('LA gulls and the pier', () => {
  it('reads the whole footprint from the pier data, far end included', () => {
    const c = ctx();
    const boxes = JSON.parse(runInCtx(c, 'JSON.stringify(laPierFootprint(W))'));
    assert.ok(boxes.length >= 7, `boxes ${boxes.length}`);
    const minX = Math.min(...boxes.map(b => b.x0));
    assert.ok(minX < -150 - 60, 'the far-end deck beyond the square is in it');
  });

  it('never picks a landing spot within the margin of the footprint (5000 samples), though a plain beach pick often would', () => {
    const c = ctx();
    const r = JSON.parse(runInCtx(c, `JSON.stringify((() => {
      const boxes = laPierFootprint(W); let bad = 0, plainBad = 0;
      for (let i = 0; i < 5000; i++) {
        const s = laGullBeachSpot(boxes, -260, 40, 0, () => 0);
        if (laInBoxes(boxes, s.x, s.z, GULL_PIER_MARGIN - 1e-9)) bad++;
        const x = -260 + Math.random() * 300, z = (Math.random() - 0.5) * 120;
        if (laInBoxes(boxes, x, z, GULL_PIER_MARGIN)) plainBad++;
      }
      return { bad, plainBad };
    })())`));
    assert.equal(r.bad, 0);
    assert.ok(r.plainBad > 500, `the old pick would land on the pier ${r.plainBad} times in 5000`);
  });

  it('only accepts take-off circles that stay clear of the pier', () => {
    const c = ctx();
    assert.equal(runInCtx(c, 'laGullCircleClear(laPierFootprint(W), -20, 40, 32)'), false, 'a circle over the walk');
    assert.equal(runInCtx(c, 'laGullCircleClear(laPierFootprint(W), -20, 120, 32)'), true, 'a circle well to one side');
  });

  it('a pier turned in its own frame (L-102: 16 degrees) has every turned corner inside its footprint, and the sand spots follow a slanted shore', () => {
    const c = ctx();
    const r = JSON.parse(runInCtx(c, `JSON.stringify((() => {
      W.pier.local = true; W.pier.obs = { x0: 17, x1: 29, z0: -17, z1: -8 };
      const boxes = laPierFootprint(W); let out = 0, onPier = 0, inSea = 0;
      for (const k of ['walk', 'sq']) { const q = W.pier[k];
        for (const p of [{ x: q.a.x, z: q.a.z }, { x: q.b.x, z: q.a.z }, { x: q.b.x, z: q.b.z }, { x: q.a.x, z: q.b.z }]) {
          const t = laPierPt(p); if (!laInBoxes(boxes, t.x, t.z, 1e-6)) out++;
        } }
      const o = W.pier.obs, t = laPierPt({ x: o.x0, z: o.z0 }); if (!laInBoxes(boxes, t.x, t.z, 1e-6)) out++;
      const lo = z => laBeachEdge(z) + 2;
      for (let i = 0; i < 2000; i++) {
        const s = laGullBeachSpot(boxes, lo, 400, 0, () => 0, Math.random);
        if (laInBoxes(boxes, s.x, s.z, GULL_PIER_MARGIN - 1e-9)) onPier++;
        if (s.x < laBeachEdge(s.z) + 2 - 1e-9) inSea++;
      }
      return { out, onPier, inSea };
    })())`));
    assert.deepEqual(r, { out: 0, onPier: 0, inSea: 0 });
  });

  it('on the turned pier, a spot just off the far end deck\'s far corner is rejected, and one well clear of it is taken', () => {
    const c = ctx();
    const r = JSON.parse(runInCtx(c, `JSON.stringify((() => {
      W.pier.local = true;
      const boxes = laPierFootprint(W), E = laPierEndPlan(W.pier);
      // the deck's far (seaward, north) corner turned onto the map, then 2 units further out along the pier's axis
      const k = laPierPt({ x: E.deck.x0 - 2, z: E.deck.z0 - 2 }), far = laPierPt({ x: E.deck.x0 - 40, z: E.deck.z0 - 40 });
      return { near: laInBoxes(boxes, k.x, k.z, GULL_PIER_MARGIN), far: laInBoxes(boxes, far.x, far.z, GULL_PIER_MARGIN) };
    })())`));
    assert.deepEqual(r, { near: true, far: false });
  });

  it('on the real built pier (laPierRecord: its plan and ramp), spots on the slanted beach are never on or beside it, and its far deck is in the footprint', () => {
    const { loadScript } = require('./harness');
    const c = createGameContext([]);
    runInCtx(c, 'var LA_ACTIVITIES = [], LA_U = 1.6;');
    for (const f of ['lamap', 'lacity', 'lapier', 'lacoast']) loadScript(c, `js/${f}.js`);
    const r = JSON.parse(runInCtx(c, `JSON.stringify((() => {
      const W = { pier: laPierRecord(laPierPlan(), laPierRampPlan()) }, boxes = laPierFootprint(W), pr = laPromenadePlan();
      const E = laPierEndPlan(W.pier), d = E.deck, zc = laPierPt({ x: W.pier.walk.b.x, z: W.pier.walk.b.z - 2.6 }).z;
      let bad = 0, inSea = 0, deckOut = 0;
      for (let i = 0; i < 3000; i++) {
        const s = laGullBeachSpot(boxes, z => laBeachEdge(z) + 2, pr.x0 - 2, zc, laGroundLocal);
        if (laInBoxes(boxes, s.x, s.z, GULL_PIER_MARGIN - 1e-9)) bad++;
        if (s.x < laBeachEdge(s.z) + 2 - 1e-9) inSea++;
      }
      for (const [x, z] of [[d.x0, d.z0], [d.x1, d.z0], [d.x1, d.z1], [d.x0, d.z1]]) { const p = laPierPt({ x, z }); if (!laInBoxes(boxes, p.x, p.z, 1e-6)) deckOut++; }
      return { bad, inSea, deckOut };
    })())`));
    assert.deepEqual(r, { bad: 0, inSea: 0, deckOut: 0 });
  });
});

describe('LA gulls: turning and flying', () => {
  function run(c, steps, setup) {
    return JSON.parse(runInCtx(c, `JSON.stringify((() => {
      ${setup}
      const env = { speed: 9 * 1.6, night: false, boxes: laPierFootprint(W), structs: [], base: 4.5, ground: () => 0,
        beachSpot: () => ({ x: -200, z: 200, y: 0 }) };
      let maxStep = 0, maxSlip = 0, slipN = 0; const modes = new Set();
      for (let i = 0; i < ${steps}; i++) {
        if (u.mode === 'soar' && u.timer > 20) u.timer = 20; // (a short soar, so the run also lands)
        const x0 = u.x, z0 = u.z, y0 = u.yaw === undefined ? u.heading : u.yaw;
        laGullStep(u, 0.05, env);
        modes.add(u.mode + (u.stage === undefined ? '' : u.stage));
        let dy = u.yaw - y0; dy = Math.abs(Math.atan2(Math.sin(dy), Math.cos(dy)));
        maxStep = Math.max(maxStep, dy);
        const vx = (u.x - x0) / 0.05, vz = (u.z - z0) / 0.05;
        if (Math.hypot(vx, vz) > 1) { let a = Math.atan2(vx, vz) - u.yaw; a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); maxSlip = Math.max(maxSlip, a); slipN++; }
      }
      return { maxStep, maxSlip, slipN, modes: [...modes] };
    })())`));
  }
  it('turns at most 2 rad/s and always flies the way it faces (take-off, circling, landing)', () => {
    const c = ctx();
    // standing facing away from where it will fly, then taking off, circling and landing far away
    const r = run(c, 3000, `var u = { mode: 'stand', x: -200, y: 0, z: 120, heading: 3.0, timer: 0, phase: 0 };`);
    assert.ok(r.modes.includes('soar') && r.modes.includes('land1') && r.modes.includes('stand2'), JSON.stringify(r.modes));
    assert.ok(r.maxStep <= 2.0 * 0.05 + 1e-9, `largest turn in one step ${r.maxStep}`);
    assert.ok(r.slipN > 200, `flying samples ${r.slipN}`);
    assert.ok(r.maxSlip < 0.35, `largest angle between travel and body ${r.maxSlip}`);
  });
  it('crosses the pier above the tallest structure on its way, and nowhere clear means no spot', () => {
    const c = ctx();
    const structs = '[{ x0: -40, x1: -30, z0: -8, z1: 8, top: 6.8 }, { x0: -120, x1: -100, z0: -10, z1: 10, top: 11 }]';
    assert.equal(runInCtx(c, `laGullCrossY(${structs}, -35, -60, -35, 60, 4.5)`), 6.8 + 3.5, 'over the arch');
    assert.equal(runInCtx(c, `laGullCrossY(${structs}, -110, -60, -110, 60, 4.5)`), 11 + 3.5, 'over the carousel canopy');
    assert.equal(runInCtx(c, `laGullCrossY(${structs}, 200, -60, 200, 60, 4.5)`), 4.5, 'nothing on the way');
    assert.equal(runInCtx(c, 'laGullBeachSpot([{ x0: -1000, x1: 1000, z0: -1000, z1: 1000 }], -260, 40, 0, () => 0)'), null);
  });
});

describe('LA gulls: what stands on the pier', () => {
  it('counts each instanced post where it stands, and tall rides on the pier', () => {
    const c = createGameContext([], { LA_BUILDERS: [], LA_U: 1.6, LA_SEA_Y: -0.7, THREE: require('three') });
    const fs = require('node:fs'), path = require('node:path');
    for (const f of ['lamap.js', 'lapier.js', 'lacoast.js']) runInCtx(c, fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'));   // (lamap.js: the coast's laSheet and laBeachEdge)
    const r = JSON.parse(runInCtx(c, `JSON.stringify((() => {
      const W = { group: new THREE.Group(), pier: { Y: 1.0, walk: { a: { x: -60, z: -8 }, b: { x: 30, z: 8 } }, sq: { a: { x: -150, z: -30 }, b: { x: -60, z: 30 } },
        ramp: { a: { x: 30, z: -8 }, b: { x: 42, z: 8 } }, extZ: { z0: -19.2, z1: -12.8 } } };
      W.group.position.set(500, 0, -300); // (the coast world sits away from the origin; boxes come back in its own frame)
      // String-light posts along the walk: one instanced mesh, its geometry at the origin, 4.6 units tall from the deck
      const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.08, 4.6, 6).translate(0, 2.3, 0), new THREE.MeshBasicMaterial(), 5);
      const m = new THREE.Matrix4();
      for (let i = 0; i < 5; i++) { m.makeTranslation(-50 + i * 16, 1.0, 7.7); posts.setMatrixAt(i, m); }
      W.group.add(posts);
      // A ride tower on the amusement square (the wheel): 30 units up
      const wheel = new THREE.Mesh(new THREE.BoxGeometry(2, 30, 20).translate(0, 16, 0), new THREE.MeshBasicMaterial());
      wheel.position.set(-100, 0, 10); W.group.add(wheel);
      // Something off the pier (a beach umbrella) is not counted
      const off = new THREE.Mesh(new THREE.BoxGeometry(1, 3, 1), new THREE.MeshBasicMaterial()); off.position.set(-100, 0, 150); W.group.add(off);
      const s = laPierStructures(W, laPierFootprint(W));
      const postTops = s.filter(b => b.x1 - b.x0 < 1 && b.top > 5 && b.top < 6);
      return { n: s.length, posts: postTops.length, postX: postTops.map(b => +((b.x0 + b.x1) / 2).toFixed(1)), wheelTop: Math.max(...s.map(b => b.top)), offCounted: s.some(b => b.z0 > 100),
        crossWalk: laGullCrossY(s, -26, -60, -26, 60, 4.5), crossSq: laGullCrossY(s, -100, -60, -100, 60, 4.5) };
    })())`));
    assert.equal(r.posts, 5, JSON.stringify(r));
    assert.deepEqual(r.postX, [-50, -34, -18, -2, 14]);
    assert.equal(r.wheelTop, 31);
    assert.equal(r.offCounted, false);
    assert.ok(Math.abs(r.crossWalk - (5.6 + 3.5)) < 1e-6, `crossing the walk at ${r.crossWalk}`);
    assert.equal(r.crossSq, 31 + 3.5);
  });
});

describe('LA gulls: none is built without a clear spot', () => {
  function build(spot) {
    const T = { ...require('three') };
    let made = 0;
    const G0 = T.Group;
    T.Group = class extends G0 { constructor() { super(); made++; } };
    const c = createGameContext([], { LA_BUILDERS: [], LA_U: 1.6, LA_SEA_Y: -0.7, THREE: T });
    const fs = require('node:fs'), path = require('node:path');
    for (const f of ['lamap.js', 'lapier.js', 'lacoast.js']) runInCtx(c, fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'));   // (lamap.js: the coast's laSheet and laBeachEdge)
    runInCtx(c, `var W = { group: new THREE.Group(), ticks: [], promenade: { x0: 40, x1: 46 }, pier: { Y: 1.0, walk: { a: { x: -60, z: -8 }, b: { x: 30, z: 8 } },
      sq: { a: { x: -150, z: -30 }, b: { x: -60, z: 30 } }, ramp: { a: { x: 30, z: -8 }, b: { x: 42, z: 8 } }, extZ: { z0: -19.2, z1: -12.8 } } };`);
    if (spot === 'none') runInCtx(c, 'laGullBeachSpot = () => null;');
    const before = made;
    runInCtx(c, 'laBuildGulls(W, 0)');
    return { groupsMade: made - before, added: runInCtx(c, 'W.group.children.length') };
  }
  it('builds and adds no gull at all when the whole beach is covered', () => {
    const r = build('none');
    assert.equal(r.added, 0);
    assert.equal(r.groupsMade, 0, `gull groups made with no spot: ${r.groupsMade}`);
  });
  it('builds and adds them when there is room', () => {
    const r = build('room');
    assert.equal(r.added, 6);
    assert.ok(r.groupsMade >= 6);
  });
});
