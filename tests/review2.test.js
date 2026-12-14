'use strict';

// Re-review of fix/std-vehicles2: the blasting plan with its own road staked out, the road works that stop where
// he could not go, and a machine on a low-loader that is not a parked obstacle
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx, ROOT } = require('./harness');

describe('machine park: a machine moving with a low-loader is not a parked obstacle (#6)', () => {
  it('on the deck, on the ramps, or carried: not parked; standing in the yard: parked', () => {
    const ctx = createGameContext([]);
    const src = fs.readFileSync(path.join(ROOT, 'js/machinepark.js'), 'utf8');
    runInCtx(ctx, `var state = { riding: null, vehicles: [] }; var maintTow = null;`);
    runInCtx(ctx, src.slice(src.indexOf('function parkMoving('), src.indexOf('function parkBody(')));
    const r = runInCtx(ctx, `(() => {
      state.vehicles = [{ id: 'L', kind: 'lowloader', load: 'a' }, { id: 'a', kind: 'excavator' }, { id: 'b', kind: 'dozer', broken: { loadingOnto: 'L' } }, { id: 'c', kind: 'dozer', broken: { onLowloader: 'L' } }, { id: 'd', kind: 'dozer' }];
      return state.vehicles.slice(1).map(v => parkMoving(v));
    })()`);
    assert.deepEqual([...r], [true, true, true, false]);
  });
});

describe('blasting: a new road plans its blasts with its own line staked out (NEW-1, #8)', () => {
  it("the real blastRouteCheck, the job's own road edit in the world: the rock on the line is planned", async () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js']);
    runInCtx(ctx, `
      state.worldEdits = [{ id: 'own', type: 'road', x: 0, z: 0, toX: 40, toZ: 0, width: 4 }];
      state.speechBubble = '';
      var RW_LANE_UNITS = 4, KELO_RADIUS = 0.4;
      var RW_STEP_RUN = { clear: async () => true };
      var worldObstacles = [], valleyTrees = [];
      function offLimits() { return null; }
      function obstacleProbe() { return { d: 99 }; }
      // a rocky rise between x 18 and 22 (grade above the blasting threshold, below a cliff)
      function getAnalyticalGroundHeight(x) { const s = 1.5 * BLAST_ROCK_GRADE; return x <= 18 ? 0 : x >= 22 ? 4 * s : (x - 18) * s; }
      function segDist(px, pz, e) { const dx = e.toX - e.x, dz = e.toZ - e.z, L = dx * dx + dz * dz; let t = ((px - e.x) * dx + (pz - e.z) * dz) / L; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - e.x - dx * t, pz - e.z - dz * t); }
      function rwEdit() { return state.worldEdits[0]; }
      function rwGearOwned() { return null; }
      function rwSay() {}
      function rwStock() { return 0; }
      function savePersistentBrainState() {}
    `);
    runInCtx(ctx, fs.readFileSync(path.join(ROOT, 'js/blasting.js'), 'utf8'));
    runInCtx(ctx, `blastSafeAt = () => null; blastRetreatSpot = () => ({ x: -60, z: 0 });`);
    const r = await runInCtx(ctx, `(async () => {
      const J = { width: 4, editId: 'own' };
      await RW_STEP_RUN.clear({ title: 'Road', data: J });
      return { blasts: J.blasts.map(b => [Math.round(b.x), b.done ? 1 : 0]), rules: J.blastsRules === BLAST_RULES_V };
    })()`);
    assert.ok(r.blasts.length >= 1, JSON.stringify(r));
    assert.ok(r.blasts.every(b => b[0] >= 17 && b[0] <= 23 && b[1] === 0), JSON.stringify(r.blasts));
    assert.equal(r.rules, true);
  });
});

describe('road works: what he could not do is not shown or counted (#7)', () => {
  const rw = () => createGameContext(['js/sitedata.js', 'js/agent.js', 'js/agenda.js', 'js/roadworks.js', 'js/blasting.js'], { setInterval: () => 0, clearInterval: () => {} });
  const base = `
    globalThis.HMA_TONNES = 5;
    var e = { id: 'r1', x: 0, z: 0, toX: 40, toZ: 0, prog: 0, stage: 'primed' };
    rwEdit = () => e; rwRender = () => {}; rwSay = () => {};
    rwGearOwned = k => ({ id: k, name: 'A ' + k });
    hasItem = () => true; hotMixName = () => 'Hot mix asphalt';
    var used = 0, agg = 0, base = 0;
    useUpItem = () => { used++; }; rwUse = k => { if (k === 'base') base++; else agg++; }; rwUsedFor = () => {};
    rwTipTruck = async () => {}; rwStockpileSpot = () => ({ x: 0, z: 0 }); savePersistentBrainState = () => {}; gainSkill = () => {};
  `;
  it('the mat drive that stops short: the road shows only what was laid, and nothing counts', async () => {
    const ctx = rw();
    const r = await runInCtx(ctx, `(async () => { ${base}
      let n = 0; driveVehicle = async () => (++n === 3 ? false : true);   // the third drive (the mat) stops short
      const J = { hmaDone: 0, x: 0, z: 0, toX: 40, toZ: 0, width: 4 }; const res = await RW_STEP_RUN.pave({ title: 'Road', data: J });
      return { res, prog: e.prog, used, hma: J.hmaDone };
    })()`);
    assert.equal(r.res, 'unreachable'); assert.equal(r.used, 0); assert.equal(r.hma, 0);
    assert.ok(r.prog < 1, 'the stretch is not drawn as finished: ' + r.prog);
  });
  it('a mat the roller could not get to is not counted as laid', async () => {
    const ctx = rw();
    const r = await runInCtx(ctx, `(async () => { ${base}
      driveVehicle = async v => v.id !== 'tandemroller';
      const J = { hmaDone: 0, x: 0, z: 0, toX: 40, toZ: 0, width: 4 }; const res = await RW_STEP_RUN.pave({ title: 'Road', data: J });
      return { res, hma: J.hmaDone };
    })()`);
    assert.deepEqual({ ...r }, { res: 'unreachable', hma: 0 });
  });
  it('runway base: a truck he could not get to tips nothing and uses no base', async () => {
    const ctx = rw();
    const r = await runInCtx(ctx, `(async () => { ${base}
      driveVehicle = async () => false;
      const res = await rwyBaseSection({ title: 'Runway', data: { runway: true, width: 30, x: 0, z: 0, toX: 400, toZ: 0 } });
      return { res, base, stage: e.stage };
    })()`);
    assert.deepEqual({ ...r }, { res: 'unreachable', base: 0, stage: 'primed' });
  });
  it('culvert headwalls: with no mixer truck nothing is poured', async () => {
    const ctx = rw();
    const step = 'drain';   // (the drainage step: ditches, then the culvert headwalls)
    const r = await runInCtx(ctx, `(async () => { ${base}
      findVehicle = () => null; hasItem = () => true; holdJobTool = () => {}; var poured = 0; useReadyMixFor = () => { poured++; };
      driveVehicle = async () => true; waitForArrival = async () => true;
      const J = { ditched: true, x: 0, z: 0, toX: 40, toZ: 0, width: 4 }; let res;
      try { res = await RW_STEP_RUN['${step}']({ title: 'Road', data: J }); } catch (err) { res = 'threw ' + err.message; }
      return { res, poured, headwalls: Boolean(J.headwalls) };
    })()`);
    assert.equal(r.poured, 0, JSON.stringify(r));
    assert.equal(r.res, false, JSON.stringify(r));
    assert.equal(r.headwalls, false);
  });
});

describe('road works + blasting, the real functions: the rock on a new road is planned and never skipped (HIGH-1)', () => {
  const world = `
    var KELO_RADIUS = 0.4, WATER_LEVEL = -0.18;
    var worldObstacles = [], valleyTrees = [], ambPeople = [];
    function offLimits() { return null; }
    function obstacleProbe() { return { d: 99 }; }
    function pointBlocked() { return false; }
    function getAnalyticalGroundHeight(x) { const s = 1.5 * BLAST_ROCK_GRADE; return x <= 418 ? 0 : x >= 422 ? 4 * s : (x - 418) * s; }
    function segDist(px, pz, e) { const dx = e.toX - e.x, dz = e.toZ - e.z, L = dx * dx + dz * dz; let t = ((px - e.x) * dx + (pz - e.z) * dz) / L; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - e.x - dx * t, pz - e.z - dz * t); }
  `;
  const load = () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/agenda.js'], { setInterval: () => 0, clearInterval: () => {} });
    runInCtx(ctx, world);
    runInCtx(ctx, fs.readFileSync(path.join(ROOT, 'js/roadworks.js'), 'utf8'));
    runInCtx(ctx, fs.readFileSync(path.join(ROOT, 'js/blasting.js'), 'utf8'));
    runInCtx(ctx, `state.worldEdits = []; state.vehicles = []; jobKnown = () => true; renderAllUI = () => {}; rwRouteOk = () => true;`);
    return ctx;
  };
  it('a new road over rock starts with its blasts planned', () => {
    const ctx = load();
    const r = runInCtx(ctx, `(() => { const t = startRoadworks({ x: 400, z: -400 }, { x: 440, z: -400 }, 'test', { force: true }); return { blasts: (t.data.blasts || []).map(b => Math.round(b.x)), checked: t.data.blastsChecked, rules: t.data.blastsRules === BLAST_RULES_V }; })()`);
    assert.ok(r.blasts.length >= 1 && r.blasts.every(x => x >= 417 && x <= 423), JSON.stringify(r));
    assert.equal(r.checked, true);
    assert.equal(r.rules, true);
  });
  it('someone nearby while the line is checked: no blasts dropped and nothing stamped; it is checked again once they have gone', async () => {
    const ctx = load();
    // a road job made with nobody in the way checked yet (an old save): someone walks by 30 u away at the clearing step
    const r = await runInCtx(ctx, `(async () => {
      const e = { id: 'own', type: 'road', x: 400, z: -400, toX: 440, toZ: -400, width: 4 }; state.worldEdits.push(e);
      rwEdit = () => e; rwGearOwned = () => null; rwSay = () => {}; rwStock = () => 0;
      const J = { x: 400, z: -400, toX: 440, toZ: -400, width: 4, editId: 'own' };
      ambPeople = [{ route: [[420, -370], [420, -370]], u: 0 }];
      const first = await RW_STEP_RUN.clear({ title: 'Road', data: J });
      const after1 = { checked: Boolean(J.blastsChecked), blasts: (J.blasts || []).length };
      ambPeople = [];
      await RW_STEP_RUN.clear({ title: 'Road', data: J });
      return { first, after1, checked: Boolean(J.blastsChecked), blasts: (J.blasts || []).filter(b => !b.done).length };
    })()`);
    assert.equal(r.first, false, 'it waits');
    assert.deepEqual({ ...r.after1 }, { checked: false, blasts: 0 });
    assert.equal(r.checked, true);
    assert.ok(r.blasts >= 1, JSON.stringify(r));
  });
});

describe('road works: a drive that "succeeds" but stops short counts as not done (HIGH-2)', () => {
  // driveVehicle returns true once he is in the cab, even when the drive then gave up part way: here the
  // machine stops at 12.5 of 40 units, as in the review's real run
  const short = `driveVehicle = async (v, to) => { if (to.x > 12.5) { v.x = 12.5; v.z = to.z; } else { v.x = to.x; v.z = to.z; } return true; };`;
  const rw = () => createGameContext(['js/sitedata.js', 'js/agent.js', 'js/agenda.js', 'js/roadworks.js', 'js/blasting.js'], { setInterval: () => 0, clearInterval: () => {} });
  it('a grader pass that stalls part way: false, drawn only as far as it went', async () => {
    const ctx = rw();
    const r = await runInCtx(ctx, `(async () => {
      const e = { id: 'r1', x: 0, z: 0, toX: 40, toZ: 0, prog: 0, stage: 'staked' };
      rwEdit = () => e; rwRender = () => {}; rwGearOwned = () => ({ id: 'g', name: 'A motor grader', x: 0, z: 0 });
      let skills = 0; gainSkill = () => { skills++; }; ${short}
      const res = await rwPass({ data: {} }, 'grader', 'graded', 'Grading.');
      return { res, skills, prog: e.prog };
    })()`);
    assert.equal(r.res, 'unreachable');
    assert.equal(r.skills, 0);
    assert.ok(r.prog < 1, String(r.prog));
  });
  it('a paver that stalls at 12.5 of 40: no hot mix used, nothing counted, the mat not drawn finished', async () => {
    const ctx = rw();
    const r = await runInCtx(ctx, `(async () => {
      globalThis.HMA_TONNES = 5;
      const e = { id: 'r1', x: 0, z: 0, toX: 40, toZ: 0, prog: 0, stage: 'primed' };
      rwEdit = () => e; rwRender = () => {}; rwSay = () => {};
      rwGearOwned = k => ({ id: k, name: 'A ' + k, x: 0, z: 0 });
      hasItem = () => true; hotMixName = () => 'Hot mix asphalt';
      let used = 0; useUpItem = () => { used++; }; rwTipTruck = async () => {}; savePersistentBrainState = () => {}; gainSkill = () => {};
      ${short}
      const J = { hmaDone: 300, x: 0, z: 0, toX: 40, toZ: 0, width: 4 };
      const need = rwNeeds(J); J.hmaDone = need.hma * 0.2;   // the next mat runs from about 8 to 14 units: past the stall
      const before = J.hmaDone;
      const res = await RW_STEP_RUN.pave({ title: 'Road', data: J });
      return { res, used, added: J.hmaDone - before, prog: e.prog, f1: Math.min(1, (before + 5) / need.hma) };
    })()`);
    assert.equal(r.res, 'unreachable');
    assert.equal(r.used, 0);
    assert.equal(r.added, 0);
    assert.ok(r.prog < r.f1, JSON.stringify(r));
  });
});

describe('road works: the runway base and the roller wait for a drive that really arrived (#2 b, c)', () => {
  const short = `driveVehicle = async (v, to) => { if (to.x > 12.5) { v.x = 12.5; v.z = to.z; } else { v.x = to.x; v.z = to.z; } return true; };`;
  const rw = () => createGameContext(['js/sitedata.js', 'js/agent.js', 'js/agenda.js', 'js/roadworks.js', 'js/blasting.js'], { setInterval: () => 0, clearInterval: () => {} });
  it('runway base: a truck that stops short of the strip tips nothing, uses no base and leaves the stage alone', async () => {
    const ctx = rw();
    const r = await runInCtx(ctx, `(async () => {
      const e = { id: 'w1', x: 0, z: 0, toX: 40, toZ: 0, prog: 0, stage: 'graded' };
      rwEdit = () => e; rwRender = () => {}; rwSay = () => {}; savePersistentBrainState = () => {}; gainSkill = () => {};
      rwGearOwned = k => ({ id: k, name: 'A ' + k, x: 0, z: 0 });
      rwStockpileSpot = () => ({ x: 5, z: 0 });
      let tipped = 0, used = 0; rwTipTruck = async () => { tipped++; }; rwUse = () => { used++; };
      ${short}
      const J = { runway: true, x: 0, z: 0, toX: 40, toZ: 0, width: 4, sec: 0 };
      J.sec = Math.floor(RWY_SECTIONS / 2);   // a section past the stall point
      const res = await rwyBaseSection({ title: 'Runway', data: J });
      return { res, tipped, used, stage: e.stage };
    })()`);
    assert.equal(r.res, 'unreachable');
    assert.equal(r.tipped, 0);
    assert.equal(r.used, 0);
    assert.equal(r.stage, 'graded');
  });
  it('road paving: a roller that cannot get up behind the paver: no mix tipped, nothing laid or counted (LOW-4)', async () => {
    const ctx = rw();
    const r = await runInCtx(ctx, `(async () => {
      globalThis.HMA_TONNES = 5;
      const e = { id: 'r1', x: 0, z: 0, toX: 40, toZ: 0, prog: 0, stage: 'primed' };
      rwEdit = () => e; rwRender = () => {}; rwSay = () => {};
      rwGearOwned = k => ({ id: k, name: 'A ' + k, x: 0, z: 0 });
      hasItem = () => true; hotMixName = () => 'Hot mix asphalt';
      let used = 0, tipped = 0; useUpItem = () => { used++; }; rwTipTruck = async () => { tipped++; }; savePersistentBrainState = () => {}; gainSkill = () => {};
      // everything gets where it is sent except the roller, which stalls 10 units short
      driveVehicle = async (v, to) => { v.x = to.x - (v.id === 'tandemroller' ? 10 : 0); v.z = to.z; return true; };
      const J = { x: 0, z: 0, toX: 40, toZ: 0, width: 4 };
      const need = rwNeeds(J); J.hmaDone = need.hma * 0.5;
      const before = J.hmaDone;
      const res = await RW_STEP_RUN.pave({ title: 'Road', data: J });
      return { res, used, tipped, added: J.hmaDone - before, prog: e.prog };
    })()`);
    assert.equal(r.res, 'unreachable');
    assert.equal(r.tipped, 0);
    assert.equal(r.used, 0);
    assert.equal(r.added, 0);
    assert.equal(r.prog, 0);
  });
});

// (NEW-3) the machine's measured body follows its pose: real llHaulPose and real parkBody, real three.js meshes
describe('machine park: the haul pose is measured again, not the work-pose body (NEW-3)', () => {
  it('setting and clearing the haul pose remeasures the body', () => {
    const THREE = require('three');
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { THREE });
    const src = fs.readFileSync(path.join(ROOT, 'js/machinepark.js'), 'utf8');
    runInCtx(ctx, src.slice(src.indexOf('const parkBodies'), src.indexOf('function parkMoving(')));
    runInCtx(ctx, src.slice(src.indexOf('function parkBody('), src.indexOf('let parkObs')));
    const ll = fs.readFileSync(path.join(ROOT, 'js/lowloader.js'), 'utf8');
    runInCtx(ctx, ll.match(/^const LL_HAUL_POSE.*$/m)[0].replace(/^const/, 'var'));
    runInCtx(ctx, ll.match(/^const llHaulSaved.*$/m)[0].replace(/^const/, 'var'));
    runInCtx(ctx, ll.match(/function llHaulPose[\s\S]*?\n    }\n/)[0]);
    const r = runInCtx(ctx, `(() => {
      // a body 3 long, and a boom (pivot at the front) carrying a stick and bucket out ahead, low
      const m = new THREE.Group(), box = (w, h, d) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d));
      const body = box(3, 1.5, 2); body.position.y = 0.75; m.add(body);
      const boom = new THREE.Group(); boom.position.set(1.5, 1.5, 0); m.add(boom);
      const arm = box(3, 0.3, 0.3); arm.position.x = 1.5; boom.add(arm);
      const stick = new THREE.Group(); stick.position.x = 3; boom.add(stick);
      const s = box(0.3, 2, 0.3); s.position.y = -1; stick.add(s);
      const bucket = new THREE.Group(); bucket.position.y = -2; stick.add(bucket); bucket.add(box(0.8, 0.6, 0.8));
      boom.rotation.z = -0.2;
      m.userData = { boom, stick, bucket };
      const v = { id: 'x', kind: 'excavator' };
      const work = { ...parkBody(v, m) };
      llHaulPose(v, m, true);
      const cleared = !parkBodies.x;
      const haul = { ...parkBody(v, m) };
      llHaulPose(v, m, false);
      const back = { ...parkBody(v, m) };
      return { cleared, work: [work.cx, work.len], haul: [haul.cx, haul.len], back: [back.cx, back.len] };
    })()`);
    assert.equal(r.cleared, true, 'the work-pose body is dropped when the haul pose is set');
    assert.notDeepEqual([...r.haul], [...r.work], 'the haul pose is measured again');
    assert.deepEqual([...r.back].map(n => +n.toFixed(3)), [...r.work].map(n => +n.toFixed(3)), 'and the work pose again after');
  });
});

// After a reload, the workshop unstick never jumps a loaded rig or its load to a bay (real parkUnstickFromWorkshop)
describe('machine park: a loaded low-loader in the workshop yard after a reload stays put', () => {
  it('the rig and the machine on it are left; an empty truck there is moved to its bay', () => {
    const ctx = createGameContext([]);
    const src = fs.readFileSync(path.join(ROOT, 'js/machinepark.js'), 'utf8');
    runInCtx(ctx, `var state = { riding: null, vehicles: [] }; var WORKSHOP_SITE = { x: 0, z: 0, w: 20, d: 20 }; var workshopTrip = null;
      function homeBayFor() { return { x: 100, z: 100, rotY: 0 }; }`);
    runInCtx(ctx, src.match(/function parkUnstickFromWorkshop[\s\S]*?\n    }\n/)[0]);
    const r = runInCtx(ctx, `(() => {
      state.vehicles = [{ id: 'L', kind: 'lowloader', x: 1, z: 1, load: 'x' }, { id: 'x', kind: 'excavator', x: 1, z: 1, broken: { onLowloader: 'L' } },
        { id: 'y', kind: 'dozer', x: -2, z: 0, broken: { loadingOnto: 'L' } }, { id: 't', kind: 'truck', x: 2, z: 2 }];
      parkUnstickFromWorkshop();
      return state.vehicles.map(v => v.x);
    })()`);
    assert.deepEqual([...r], [1, 1, -2, 100]);
  });
});

// (merge with fix/std-no-snap) the runway base is hauled once per section: a grader pass cut short is only redone
describe('road works: a runway section whose base is tipped is not hauled again on the retry', () => {
  it('first try: tipped, used, the spread stalls; the retry spreads only', async () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/agenda.js', 'js/roadworks.js', 'js/blasting.js'], { setInterval: () => 0, clearInterval: () => {} });
    const r = await runInCtx(ctx, `(async () => {
      const e = { id: 'w1', x: 0, z: 0, toX: 40, toZ: 0, prog: 0, stage: 'graded' };
      rwEdit = () => e; rwRender = () => {}; rwSay = () => {}; savePersistentBrainState = () => {}; gainSkill = () => {};
      rwGearOwned = k => ({ id: k, name: 'A ' + k, x: 0, z: 0 });
      rwStockpileSpot = () => ({ x: 5, z: 0 });
      let tipped = 0, used = 0, gradeOk = false; rwTipTruck = async () => { tipped++; }; rwUse = () => { used++; };
      driveVehicle = async (v, to) => { if (v.id === 'grader' && !gradeOk && to.x > 1) { v.x = to.x - 10; v.z = to.z; } else { v.x = to.x; v.z = to.z; } return true; };
      const J = { runway: true, x: 0, z: 0, toX: 40, toZ: 0, width: 4, sec: 0 };
      const first = await rwyBaseSection({ title: 'Runway', data: J });
      const after1 = { tipped, used };
      gradeOk = true;
      const second = await rwyBaseSection({ title: 'Runway', data: J });
      return { first, after1, second, tipped, used, left: Object.keys(J.baseTipped || {}).length };
    })()`);
    assert.equal(r.first, 'unreachable');
    assert.deepEqual({ ...r.after1 }, { tipped: 1, used: 1 });
    assert.equal(r.second, true);
    assert.equal(r.tipped, 1, 'not tipped again');
    assert.equal(r.used, 1, 'no base used twice');
    assert.equal(r.left, 0);
  });
});
