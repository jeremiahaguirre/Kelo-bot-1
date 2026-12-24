'use strict';
// BUG-127 and BUG-128: the cement mixer (15.3 u long, 9.5 u of it behind its turning point) on its way to a pour. Live,
// 2 of 3 pours failed: from past the route grid (x 88) its way was made by the footpath planner, straight through the
// town; at the yard's corner its nose swung into the end of Main Street ('stuck-at-edge'); on the bypass its middle
// was in the no-vehicle town.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

// the whole game's scripts, a mixer he drives, and open ground: only what a test puts there is in the way
const SETUP = `
  const V = { id: 'mx', name: 'A concrete mixer truck', kind: 'mixer', x: 40, z: 5, rotY: Math.PI };
  state.vehicles = [V]; state.riding = 'mx'; state.ridingMode = 'land'; state.botRotY = -Math.PI / 2; state.botPos = { x: 40, z: 5 };
  vehicleMeshes.mx = { parent: {}, position: { x: 40, y: 0, z: 5 }, rotation: { y: Math.PI } };
  drvDims.mx = { v: V, kind: 'mixer', len: 15.3, wid: 4, half: 2, tracked: false, turnR: 9.49, cx: -1.88 };
  const me = drvDims.mx;
  drvTerrain = () => new Uint8Array(PATH_COLS * PATH_ROWS); drvTerrainWide = () => new Uint8Array(PATH_COLS * PATH_ROWS);
  drvBadGround = () => false; drvOffGridGrade = () => false; worldObstacles = []; drvState.edgeStart = false;
  const every = (from, pts, f) => { let a = from, n = 0; for (const q of pts) { const L = Math.hypot(q.x - a.x, q.z - a.z), k = Math.max(1, Math.ceil(L / 0.25)); for (let s = 1; s <= k; s++) if (f(a.x + (q.x - a.x) * s / k, a.z + (q.z - a.z) * s / k)) n++; a = q; } return n; };
  const walls = [[21.1, -16.5, 0.3, 8.8], [29.7, -25, 8.9, 0.3], [11.1, 1.2, 5.1, 3.9]].map(([x, z, hw, hd]) => ({ x, z, hw, hd, r: Math.hypot(hw, hd) }));   // the pit's walls and Main Street's last house
`;
const get = code => { const { run } = loadBundle(); return JSON.parse(run(`(() => { ${SETUP} ${code} })()`)); };

describe('a long truck on the way to a pour', () => {
  it('from the plants it follows East Road onto the grid, and never comes through the town', () => {
    const r = get(`state.botPos = { x: 118, z: -16 }; const from = { x: 118, z: -16 }, p = findPath(from, { x: -42, z: -6.5 });
      return JSON.stringify({ partial: currentPathPartial, town: every(from, p, (x, z) => inTownNoVehicles(x, z, 0)), off: every(from, p, (x, z) => x > 88 && !KELO_ROADS.some(r => r.id === 'east_road' && roadCentreDistance(r, x, z) < r.w / 2)), end: p[p.length - 1], n: p.length });`);
    assert.equal(r.partial, false);
    assert.equal(r.town, 0, 'points of the way inside the town');
    assert.equal(r.off, 0, 'points beyond the grid off East Road');
    assert.ok(Math.hypot(r.end.x + 42, r.end.z + 6.5) < 1);
  });
  it('from beside the plants to the loading chute it stays out there on the roads, facing either way (BUG-183: 100 u west and back)', () => {
    const r = get(`const to = { x: 178.96, z: -57.45 }, out = []; for (const h of [-1, 4.17, 1.57]) { state.botPos = { x: 118, z: -16 }; state.botRotY = h; manState.traj = null; const p = findPath({ x: 118, z: -16 }, to);
      let L = 0, a = { x: 118, z: -16 }; for (const q of p) { L += Math.hypot(q.x - a.x, q.z - a.z); a = q; } out.push({ west: Math.min(...p.map(q => q.x)), L, end: Math.hypot(a.x - to.x, a.z - to.z), partial: currentPathPartial }); }
      return JSON.stringify(out);`);
    for (const q of r) assert.ok(!q.partial && q.west > 100 && q.L < 150 && q.end < 1, JSON.stringify(q));
  });
  it('and back: over the grid by the grid planner, out by East Road', () => {
    const r = get(`state.botPos = { x: -46, z: -12 }; state.botRotY = Math.PI; const from = { x: -46, z: -12 }, p = findPath(from, { x: 128, z: -20 });
      return JSON.stringify({ partial: currentPathPartial, town: every(from, p, (x, z) => inTownNoVehicles(x, z, 0)), east: p.some(q => q.x > 88 && q.x < 128), n: p.length });`);
    assert.equal(r.partial, false);
    assert.equal(r.town, 0);
  });
  it('its middle keeps its half width out of the town all along the bypass', () => {
    const r = get(`const from = { x: 17, z: -10 }, p = drvFindPath(from, { x: -46, z: -9 }), way = drvLastRoute.pts;
      return JSON.stringify({ found: drvLastRoute.found, near: every(from, way.slice(0, -1), (x, z) => inTownNoVehicles(x, z, 1.4)) });`);
    assert.equal(r.found, true);
    assert.equal(r.near, 0, 'points nearer than 1.4 u to the town');
  });
  it('the corner from the yard into the bypass: planned from the road, driven with its whole body clear', () => {
    const r = get(`worldObstacles = walls; const s = { x: 33.9, z: 2.7, h: -1.9 }, solid = rigGround(me, s, { x: 17.6, z: -13 }, [], RIG_FINE), clear = rigClear(me, solid, []);
      const aims = []; for (const z of [-10.5, -13]) for (const x of [17, 17.6]) aims.push({ x, z, h: -3.1 });
      const j = rigCornerJob(s, aims, me, { tol: 1.2, tolH: 0.25, rig: true, solid, others: [] }), q = j.step(1e9);
      const T = q.traj || []; return JSON.stringify({ n: T.length, hits: T.slice(1).filter(p => !clear(p)).length, town: T.filter(p => inTownNoVehicles(p.x, p.z, 0)).length, end: T[T.length - 1] });`);
    assert.ok(r.n > 5, 'a way round the corner');
    assert.equal(r.hits, 0);
    assert.equal(r.town, 0);
    assert.ok(r.end.x > 15.5 && r.end.x < 19 && r.end.z < -8, JSON.stringify(r.end));
  });
  it('in the open it rounds a corner in one curve begun before it, still rolling', () => {
    const r = get(`state.botPos = { x: 40, z: -120 }; state.targetPos = { x: 60, z: -160 }; currentPath = [{ x: 52, z: -120 }, { x: 52, z: -150 }, { x: 60, z: -160 }]; manState.traj = null;
      let ok = false, x = 40; for (; x < 52 && !ok; x += 0.25) { keloSim.lastT = x; ok = manCorner({ x, z: -120 }, Math.PI / 2, 6, me); }
      const T = manState.traj || [], P = manPose(1 / 60); return JSON.stringify({ ok, x, rolling: T.rolling, back: T.some(q => q.rev), v: P && P.v, left: currentPath.length, end: T[T.length - 1] });`);
    assert.equal(r.ok, true);
    assert.equal(r.rolling, true);
    assert.equal(r.back, false);
    assert.ok(r.x < 46, 'begun well before the corner at x 52: ' + r.x);
    assert.ok(r.v > 5, 'no stop at the start of it: ' + r.v);
    assert.equal(r.left, 2, 'the corner is behind it');
  });
  it('a way round the yard\'s corner is found from all along the road to it (BUG-128: from 6 places of 15)', () => {
    const r = get(`worldObstacles = walls; const out = [];
      for (const [x, z, h] of [[36, 4.6, -1.6], [33.9, 2.7, -1.9], [30, 1.8, -1.95], [26.8, 0.1, -2.1], [24.1, -1.7, -2.19], [22.3, -3, -2.2], [20.6, -4.2, -2.21]]) {
        const s = { x, z, h }, solid = rigGround(me, s, { x: 17.2, z: -21 }, [], RIG_FINE), aims = [[17.2, -13], [17.2, -17], [17.2, -21], [16.8, -13], [17.6, -13], [17.6, -17]].map(([x, z]) => ({ x, z, h: Math.PI }));
        const q = rigCornerJob(s, aims, me, { tol: 1.2, tolH: 0.25, rig: true, solid, others: [], maxMs: 1e9 }).step(1e9), T = q.traj || [], fp = manFootprint(me), d0 = manTownDepth(x, z, h, me, fp);
        out.push([T.length > 5, T.every(p => manTownDepth(p.x, p.z, p.h, me, fp) <= d0 + 0.01)]); }
      return JSON.stringify(out);`);
    assert.deepEqual(r, r.map(() => [true, true]));
  });
  it('from within the margins round things by the corner it has a way back, in one go, and never further into the town (BUG-128: "no way back", and on it drove)', () => {
    const r = get(`worldObstacles = walls; const fp = manFootprint(me), out = [];
      for (const [x, z, h] of [[20.2, -5.3, -2.26], [20.1, -5.4, -2.26], [19.9, -6, -2.38]]) {
        const p = { x, z }, solid = rigGround(me, { x, z, h }, { x, z, h }, [], RIG_FINE), room = manBackRoom(p, h, me, 5, solid), d0 = manTownDepth(x, z, h, me, fp); let deep = 0;
        for (let k = 0; k <= room; k += 0.25) deep = Math.max(deep, manTownDepth(x - Math.sin(h) * k, z - Math.cos(h) * k, h, me, fp));
        out.push({ hits: rigFit(me, null, solid, [])({ x, z, h }), room, more: deep - d0 }); }
      return JSON.stringify(out);`);
    for (const q of r) assert.ok(q.room >= 1 && q.more < 0.02, JSON.stringify(r));
    assert.ok(r.some(q => q.hits > 0), 'one of them starts within the margins: ' + JSON.stringify(r));
  });
  it('steered into the town it stops short of it, backs up and plans again; with no plan ever found it still never enters', () => {
    const r = get(`worldObstacles = []; state.targetPos = { x: 17, z: -60 }; manStart = () => false; const plans0 = drvLog.filter(q => q.what === 'town-plan').length;
      currentPath = [{ x: 14.6, z: -8 }, { x: 14.6, z: -60 }]; manState.traj = null; let p = { x: 40, z: 9 }, h = -2, v = 6, deep = 0, back = 0, at = Infinity;
      const fp = manFootprint(me); let steps = 0;
      for (; steps < 60 * 40 && manTown.tries <= MAN_TOWN_TRIES; steps++) { keloSim.lastT = steps;
        const g = manTownGuard(p, h, v, me), want = !g ? 6 : g.hold ? 0 : 0.8, e = manWrap(Math.atan2(currentPath[0].x - p.x, currentPath[0].z - p.z) - h);
        v += Math.max(-5 / 60, Math.min(3.2 / 60, (want - v) * 5)); if (v < 0.01) v = 0;
        const d = (g && g.rev ? -1 : 1) * v / 60; if (!g) h += Math.max(-v / 60 / me.turnR, Math.min(v / 60 / me.turnR, e));
        if (d < 0) back -= d; p = { x: p.x + Math.sin(h) * d, z: p.z + Math.cos(h) * d }; deep = Math.max(deep, manTownDepth(p.x, p.z, h, me, fp)); }
      const plans = drvLog.filter(q => q.what === 'town-plan').length - plans0; return JSON.stringify({ deep, plans, back, tries: manTown.tries });`);
    assert.ok(r.deep < 0.01, 'body in the town: ' + r.deep);
    assert.ok(r.plans > 1, 'planned again: ' + r.plans);
    assert.ok(r.back > 4, 'backed up: ' + r.back);
  });
  it('with its long tail it is not sent out through the yard\'s narrow mouth, a dump truck is', () => {
    const r = get(`const out = dims => { Object.assign(me, dims); const m = drvTailMouths(me); return m ? m.length : 0; };
      return JSON.stringify({ mixer: out({}), dump: out({ len: 12.83, cx: 0.34 }) });`);
    assert.deepEqual(r, { mixer: 1, dump: 0 });
  });
});

describe('beside the grid, and inside something', () => {
  it('to the garage hall\'s yard, 17 u past the grid, it goes straight over the edge in line with the stop, not round by the road', () => {
    const r = get(`state.botPos = { x: 62, z: -106 }; state.botRotY = Math.PI / 2; const p = findPath({ x: 62, z: -106 }, { x: 104.7, z: -110.2 }), e = drvLog.filter(q => q.what === 'edge-route').pop();
      return JSON.stringify({ road: e && e.road, gate: e && e.gate, end: p[p.length - 1], partial: currentPathPartial });`);
    assert.equal(r.partial, false);
    assert.equal(r.road, false);
    assert.ok(Math.abs(r.gate[1] + 110.2) < 0.1, JSON.stringify(r));
  });
  it('a vehicle standing in something set down on it comes out a little each step, never in one jump (BUG-138: 2.4 u)', () => {
    const r = get(`worldObstacles = [{ x: 40, z: 2.6, hw: 8, hd: 5.4, r: 9.8 }]; state.targetPos = { x: 80, z: 40 }; keloCabBoarding = () => false; currentPath = [{ x: 80, z: 40 }]; currentPathKey = '';
      let most = 0, out = 0; for (let i = 0; i < 240; i++) { keloSim.step++; keloSim.lastT = i / 60; const a = { ...state.botPos }; keloWalkStep(1 / 60, i / 60); for (const hk of keloStepHooks) hk.fn(1 / 60, i / 60); most = Math.max(most, Math.hypot(state.botPos.x - a.x, state.botPos.z - a.z)); }
      return JSON.stringify({ most, moved: Math.hypot(state.botPos.x - 40, state.botPos.z - 5) });`);
    assert.ok(r.most < 0.5, 'most in one step: ' + r.most);
    assert.ok(r.moved > 1, 'it does get out: ' + r.moved);
  });
  it('a crawler on its spot turns there to the way it was to face, at a crawler\'s pace, or not at all where it has no room', () => {
    const r = get(`const ex = { ...me, tracked: true, len: 6, half: 2, cx: 0, kind: 'excavator' }, p = { x: 104.5, z: -110.2 }; drvRiding = () => ex; drvOtherVehicles = () => []; state.targetPos = { ...p };
      const go = obs => { worldObstacles = obs; manState.traj = null; const on = manSpinTo(p, 0.03, 0.04 + Math.PI / 2, ex); manState.rider = state.riding; let h = 0.03, n = 0, most = 0, q = null;
        for (; on && manState.traj && n < 2000; n++) { q = manPose(1 / 60); most = Math.max(most, Math.abs(q.h - h) * 60); h = q.h; } return { on, h, s: n / 60, most, x: q && q.x }; };
      return JSON.stringify([go([]), go([{ x: 108, z: -108, hw: 0.4, hd: 0.4 }])]);`);
    assert.ok(r[0].on && Math.abs(r[0].h - 0.04 - Math.PI / 2) < 1e-6 && r[0].x === 104.5, JSON.stringify(r[0]));
    assert.ok(r[0].most <= 0.51 && r[0].s > 3 && r[0].s < 8, JSON.stringify(r[0]));
    assert.equal(r[1].on, false);
  });
  it('a turn planned while it still rolls: it brakes to a stand first and turns from there, it never stops dead (BUG-212)', () => {
    const r = get(`worldObstacles = []; drvRiding = () => me; drvOtherVehicles = () => []; manState.traj = null; manState.failed = []; keloMotion.speed = 6; drvState.rev = false; state.targetPos = { x: 60, z: 40 };
      const from = { x: 45, z: 5, h: 0 }; manStart(from, { x: 60, z: 40, h: 1.2 }, me, { tol: 1.5, tolH: 0.45 }, { x: 60, z: 40 });
      let v = 6, z = 5, most = 0, on = 0, back = 0; for (let i = 0; i < 400 && manState.traj && manState.traj.pending; i++) { keloSim.lastT = i; const q = manPose(1 / 60); if (!q) break; most = Math.max(most, Math.abs(q.v - v)); v = q.v; on = Math.max(on, q.z - z); back = Math.min(back, q.z - z); z = q.z; }
      return JSON.stringify({ most, on, back, stood: z, v, path: !!manState.traj });`);
    assert.ok(r.most <= 0.3, 'speed changed in one step by ' + r.most);
    assert.ok(Math.abs(r.stood - 8.6) < 0.01 && r.on < 0.11 && r.back === 0 && r.path, JSON.stringify(r));
  });
  it('a loop found at once: it rolls out to where that begins, it is not put there (2.3 u in a frame)', () => {
    const r = get(`worldObstacles = []; drvRiding = () => me; drvOtherVehicles = () => []; manState.traj = null; manState.failed = []; keloMotion.speed = 4.8; drvState.rev = false; state.targetPos = { x: 60, z: 40 };
      let from = null; const keep = manLoop; manLoop = s => { from = s; const L = [0, 1, 2, 3].map(k => ({ x: s.x, z: s.z + k, h: 0, rev: false })); L.loop = true; return L; };
      manStart({ x: 45, z: 5, h: 0 }, { x: 60, z: 40, h: 1.2 }, me, { tol: 1.5, tolH: 0.45 }, { x: 60, z: 40 });   // (looked for in the frame after)
      let z = 5, most = 0, n = 0; for (; n < 900 && manState.traj; n++) { keloSim.lastT = n; const q = manPose(1 / 60); most = Math.max(most, Math.abs(q.z - z)); z = q.z; }
      manLoop = keep; return JSON.stringify({ most, z, from: from.z, n });`);
    assert.ok(Math.abs(r.from - 7.304) < 0.01 && r.most < 0.1 && Math.abs(r.z - r.from - 3) < 0.01, JSON.stringify(r));
  });
  it('no turn found while it still rolls: on from where it is, never set back to where it began to brake; a scooter stops as before', () => {
    const r = get(`worldObstacles = []; drvRiding = () => me; drvOtherVehicles = () => []; manState.traj = null; manState.failed = []; keloMotion.speed = 6; drvState.rev = false; state.targetPos = { x: 60, z: 40 };
      const job = manPlanJob; manPlanJob = () => { let n = 0; return { step: () => (++n < 5 ? { done: false } : { done: true, traj: null, failed: true, quick: true }) }; }; let asked = 0;
      const opts = { tol: 1.5, tolH: 0.45 }, from = { x: 45, z: 5, h: 0 }, to = { x: 60, z: 40 }; manStart(from, { x: 60, z: 40, h: 1.2 }, me, opts, to, () => { asked++; return manStart(from, { x: 61, z: 42, h: 1.2 }, me, opts, to); });
      let z = 5, back = 0; for (let i = 0; i < 60; i++) { keloSim.lastT = i; const q = manState.traj && manPose(1 / 60); if (!q) break; back = Math.min(back, q.z - z); z = q.z; }
      const over = manState.traj; manState.traj = null; manPlanJob = job;
      return JSON.stringify({ asked, back, z, over: !over, small: manRollOut(from, { ...me, len: 1.9, half: 0.4, kind: 'scooter' }, {}) });`);
    assert.ok(r.asked === 0 && r.back === 0 && r.z > 5.2 && r.over, JSON.stringify(r));
    assert.equal(r.small, null);
  });
  it('and it slows down on the way to a sharp corner, not to a gentle bend or on a straight', () => {
    const r = get(`worldObstacles = []; drvRiding = () => me; manState.traj = null; const v = (x, path) => { currentPath = path; manApproachLast.frame = -1; return manApproach({ x, z: 0 }); }, turn = [{ x: 0, z: 0 }, { x: 0, z: -40 }];
      return JSON.stringify([v(60, turn), v(30, turn), v(18, turn), v(60, [{ x: 0, z: 0 }, { x: -40, z: -8 }]) === Infinity, v(60, [{ x: 0, z: 0 }]) === Infinity]);`);
    assert.ok(r[0] > r[1] && r[1] > r[2] && r[2] < 4.6 && r[0] > 12, JSON.stringify(r));
    assert.ok(r[3] && r[4]);
  });
  it('with no room to turn on its spot it turns a few units out and backs straight in (BUG-213, the garage hall\'s posts)', () => {
    const r = get(`const ex = { ...me, tracked: true, len: 11.3, half: 2, cx: 3.2, kind: 'excavator' }, to = { x: 104.7, z: -110.2 }, h = 0.04; drvRiding = () => ex; drvOtherVehicles = () => []; state.targetPos = { ...to };
      worldObstacles = [{ x: 98, z: -114, hw: 1.1, hd: 0.3 }, { x: 105.6, z: -114, hw: 0.7, hd: 0.3 }];
      const at = manSpinPlace({ x: 63.5, z: -44 }, to, h, ex); worldObstacles = []; const free = manSpinPlace({ x: 63.5, z: -44 }, to, h, ex);
      manState.traj = null; manState.rider = state.riding; const T = at && (manSpinRun(at, to, at.d), manState.traj), e = T && T[T.length - 1];
      return JSON.stringify({ at, free, rev: T && T.every(q => q.rev === at.d > 0), end: e && [e.x, e.z], off: e && Math.abs(manWrap(e.h - h)) });`);
    assert.ok(r.at && Math.hypot(r.at.x - 104.7, r.at.z + 110.2) > 2.9, JSON.stringify(r));
    assert.equal(r.free, null);
    assert.ok(r.rev && r.end[0] === 104.7 && r.end[1] === -110.2 && r.off < 0.01, JSON.stringify(r));
  });
});
