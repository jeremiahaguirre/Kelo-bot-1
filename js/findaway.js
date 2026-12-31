// Kelo-bot-1 — js/findaway.js
// Loaded after solid.js. Blocked on foot he goes on to the same place for the same step of the same job (BUG-656, Jeremiah 28 December 2026:
// "if Kelo is blocked by something he doesn't change task he finds a way around or an alternate route to where he is trying to go").
// Round it is js/solid.js solidWayFrame and the planners. Here is what comes when they find none:
//   - outside, js/scene.js walkGiveUp asks wayHold: he stands beside it, and the whole way is planned anew every few seconds;
//   - in a walk of a trip (all buildings, basements, LA), js/solid.js solidTripWatch asks wayTripAnew: the same;
//   - where there is a second way of another kind (other stairs, the lift, another door) wayTry goes on to that one (window of the caller: WAY.other);
//   - only shut for WAY.LONG_MS he may do something else: the job is kept (state.wayKept) and comes first again as soon as there is a way.
//     What he takes up instead must be somewhere he can get to: one behind the same shut way he sees to be so after WAY.SAME_MS, and takes the next (waySame).
// The wheel has rules of its own (js/driving.js).
const WAY = { AGAIN_MS: 3000, SLOW_MS: 6000, LONG_MS: 5 * 60000, SAME_MS: 12000, SAME: 4, SAME_NONE: 12, NEAR: 1.2, LOOK_MS: 15000, GLANCE_MS: 2000 };
const wayOut = { on: false, x: 0, z: 0, since: 0, last: 0, until: 0, n: 0, bare: null, title: '', card: '', skip: null, look: null, looked: -1e9, near: 0, body: null };   // outside
let wayOther = 0;          // (> 0: the caller of this walk has another way and is told at once)
let wayJob = null;         // what he is at: { key, fn } (js/loopguard.js tryActivity)
let wayLookAt = 0;
// Where he is on his way to, for the card: the building he is in, what the job itself says ("Walking to ..."), or the place at the goal
function wayPlaceName(to, site) {
      const the = n => (/^(The |the |[A-Z]\S* & )/.test(n) ? n : `the ${n}`);
      if (site && site.name && !/^la-/.test(site.key)) return the(site.name.replace(/^(North|Garage) /, m => m.toLowerCase()));
      const m = (site ? /^(?:Walking to|Going to|On (?:his|my) way to|In|At) (the )?([^:]{2,40})/ : /^(?:Walking to|Going to|On (?:his|my) way to) (the )?([^:]{2,40})/).exec(String(state.moodTitle || '')); if (m && m[2] !== 'Los Angeles') return (m[1] || '') + m[2];   // (site: in LA, where the card says "In Pacific Surf Co.")
      if (!to) return '';
      let name = '', d = 9;
      const look = (n, x, z, w = 0, l = 0) => { const q = Math.hypot(Math.max(0, Math.abs(to.x - x) - w / 2), Math.max(0, Math.abs(to.z - z) - l / 2)); if (q < d) { d = q; name = n; } };
      if (typeof WORKSHOP_SITE !== 'undefined') look('Workshop', WORKSHOP_SITE.x, WORKSHOP_SITE.z, WORKSHOP_SITE.w, WORKSHOP_SITE.d);
      if (typeof HOUSE !== 'undefined') look('house', HOUSE.x, HOUSE.z, HOUSE.w, HOUSE.d);
      if (typeof TOWN_LOCATIONS !== 'undefined') for (const k in TOWN_LOCATIONS) { const L = TOWN_LOCATIONS[k]; if (!/^(bed|couch)$/.test(k)) look(L.name, L.x, L.z); }
      return name && the(name);
    }
// The card: 'wait', he stands and waits, and for what; 'other', he is walking another way. The job's own words come back after it
function wayCard(H, what, to = null, site = null) {
      if (!H.card || state.moodTitle !== H.card) H.title = String(state.moodTitle || '');
      const n = what === 'wait' ? wayPlaceName(to, site) : '', t = H.title;
      const c = (what === 'wait' ? `Waiting: the way ${!n ? '' : site && !/^la-/.test(site.key) ? `inside ${n} ` : `to ${n} `}is shut` : `${t.slice(0, 46)}${t ? ': ' : ''}taking another way`).slice(0, 80);
      if (what === 'wait') { const p = wayHere(); H.px = p.x; H.pz = p.z; }
      H.kind = what; wayCardNow = H;
      if (c === H.card && state.moodTitle === c) return;   // (said already)
      H.card = c; state.moodTitle = c; state.speechBubble = what === 'wait' ? 'Something is in the way here. I\'ll wait and go on as soon as it is clear.' : 'Something is in the way. I\'ll go round another way.';
      if (typeof renderAllUI === 'function') renderAllUI();
    }
function wayIn() { return typeof indoorTrip !== 'undefined' && indoorTrip.active && indoorTrip.site || null; }
function wayHere() { return typeof indoorTrip !== 'undefined' && indoorTrip.active && indoorTrip.pos ? indoorTrip.pos : state.botPos || indoorTrip.pos; }
// (he has set off again after a wait: the card has the job's own words again. Another way it says only of one that is another: wayTry, laGoTo)
function wayCardFrame(H) { if (H.card && H.kind === 'wait') { const p = wayHere(); if (Math.hypot(p.x - H.px, p.z - H.pz) > 0.6) wayCardOff(H); } }
function wayCardOff(H) { if (H.card && state.moodTitle === H.card) { state.moodTitle = H.title; if (typeof renderAllUI === 'function') renderAllUI(); } H.card = ''; }
// May what stops him go away by itself? A door, somebody, what moved a moment ago, a vehicle with its engine on. Not: a wall, a crate, a parked
// machine. That he looks at for a moment (WAY.GLANCE_MS) and goes another way; js/solid.js solidTripWatch waited nine seconds before anything
function wayMayGo(r) {
      if (!r || !r.o || solidDoor(r.o) || r.o.isSkinnedMesh || solid.frames - r.moved < 1200) return true;
      for (let o = r.o; o; o = o.parent) if (o.userData && (o.userData.solidMover || o.userData.haulRig)) return true;
      return false;
    }

// How long a way has been shut (H.since). It begins again only where he got on: nearer to the place than ever before, or a minute's walk from one shut
// spot to the next, and that three times at the most. Going to and fro between two of them set it back each time, and he would never have let go (BUG-737)
const WAY_ON = { NEARER: 2, WALK_MS: 60000, TURNS: 3 };
function wayClock(H, d, now) {
      if (d < H.best - WAY_ON.NEARER) { H.best = d; H.since = now; } else if (now - H.last > WAY_ON.WALK_MS && H.turns < WAY_ON.TURNS) { H.turns++; H.since = now; }
      H.last = now;
    }

// --- Outside -----------------------------------------------------------------------------------------
// A job is kept because its way is shut, and from the same spot (or a few steps off it, with no way at all) the next one is as shut: no other five minutes there. At the
// corner of the farm's fence he stood through six jobs, one after the other, till the evening (BUG-771)
// (to: with no way at all, a place beside the kept one is behind the same shut way from whichever side he comes: round a ring of parked machines he
// stood another five minutes on its far side)
function waySame(p, none, to = null) {
      const K = state.wayKept, F = K && typeof K === 'object' && K.from, near = (a, b, r) => Boolean(a && b) && Math.hypot(a.x - b.x, a.z - b.z) < r;
      return near(F, p, none ? WAY.SAME_NONE : WAY.SAME) || Boolean(F) && none && near(K.to, to, WAY.SAME);
    }
function wayAtWork() { return Boolean(state.isBusy || state.isPracticing || state.isBuilding || state.isCollectingMail || wayJob); }
function wayWaiting() { return wayOut.on && !state.riding; }   // (whoever waits for him to arrive waits for this too: js/holds.js keloSeeingTo)
// A walk outside that ends with no way: true, he stays with it. false: as near as that is there, or nothing he is on an errand for
function wayHold(why, now = performance.now()) {
      const H = wayOut, t = state.targetPos, p = state.botPos;
      if (why !== 'no-path' && why !== 'stuck' || state.riding || state.isSleeping || !wayAtWork() && !(H.since && H.n && Math.hypot(H.x - t.x, H.z - t.z) <= 0.3)) return false;   // (once he waits he stays with it, whatever took the busy flag away)
      const d = Math.hypot(t.x - p.x, t.z - p.z);
      if (d <= WAY.NEAR || typeof keloArrivedAt === 'function' && keloArrivedAt(t, 0.3)) { wayLetGo(); return false; }
      if (H.skip && now - H.skip.at < 60000 && Math.hypot(H.skip.x - t.x, H.skip.z - t.z) < 0.3) return false;
      if (!H.since || Math.hypot(H.x - t.x, H.z - t.z) > 0.3) Object.assign(H, { x: t.x, z: t.z, since: now, last: now, n: 0, bare: null, best: d, turns: 0 });
      wayClock(H, d, now);
      // (let go: the same walk begun again at once is told at once, not after another five minutes)
      const same = waySame(p, why === 'no-path', t);
      if (now - H.since > (same ? WAY.SAME_MS : WAY.LONG_MS)) { if (!same) wayKeep(t); H.skip = { x: t.x, z: t.z, at: now }; wayLetGo(); return false; }
      H.on = true; H.n++; if (H.bare) wayCard(H, 'wait', t); H.until = now + (why === 'stuck' && H.n < 3 ? 500 : H.n < 6 ? WAY.AGAIN_MS : WAY.SLOW_MS);
      return true;
    }
// Something solid shuts the very spot he was sent to, and he stands a step from it: for a job that only looks at it that is there (js/readydeeds.js)
function wayBeside(to) {
      const B = state.walkBlocked, p = state.botPos;
      return Boolean(B && B.why === 'no-path' && Date.now() - B.at < 5000 && Math.hypot(B.x - to.x, B.z - to.z) < 0.15 && Math.hypot(to.x - p.x, to.z - p.z) <= WAY.NEAR);
    }
function wayLetGo() { wayCardOff(wayOut); wayOut.on = false; wayOut.since = 0; wayOut.look = null; wayOut.body = null; wayOut.seek = null; wayOut.ask = null; }
// Each step of his: does he stand and wait? When the time is up the way is planned anew by js/scene.js nextPathDirection itself
function wayStands(now = performance.now()) {
      const H = wayOut, t = state.targetPos;
      if (!H.since) return false;
      if (state.riding || !t || Math.hypot(H.x - t.x, H.z - t.z) > 0.3) { wayLetGo(); return false; }   // (sent somewhere else)
      if (!H.on) return false;
      // (a place no way leads to even with nothing drawn, parked or moved about is one he gets as near to as he can, as ever: asked once, in a step of its own)
      if (H.bare === null) {
        // (none by the planner: then his own body is asked, a little a step. Among a plant's circles he said there was no way and dropped the job, two steps from the open)
        if (!H.ask) H.bare = wayBare(t) || wayPocket() || null;
        if (H.bare === null) {
          if (!H.ask) { const p = { x: state.botPos.x, z: state.botPos.z }; H.ask = wayBodyKnows() ? solidWayOutSteps(p, keloFloorAt(p.x, p.z), [], wayBodyStop(p, t, true)) : [][Symbol.iterator](); }
          const t0 = performance.now(); let r; do r = H.ask.next(); while (!r.done && performance.now() - t0 < 1); if (!r.done) return true;
          H.ask = null; wayBody(r.value);
          if (!H.body) { H.skip = { x: t.x, z: t.z, at: now }; wayLetGo(); walkGiveUp('no-path'); return true; }
          H.bare = true; H.on = false; wayBodyTake(H.body, t); return false;
        }
        wayCard(H, 'wait', t);
      }
      // (shut in on every side? All the ground he can reach is gone over, a little a step; only then js/solid.js solidShutIn, which lets him out. Asked
      // at every try it took him, before a wall in the open, for shut in, and he went through that wall)
      if (H.n > 1 && !H.look && now - H.looked > 15000 && typeof solidWayOutSteps === 'function') { H.looked = now; const p = state.botPos; H.look = solidWayOutSteps({ x: p.x, z: p.z }, keloFloorAt(p.x, p.z), [], wayBodyStop({ x: p.x, z: p.z }, t, false)); }
      if (H.look) { const t0 = performance.now(); let r; do r = H.look.next(); while (!r.done && performance.now() - t0 < 1); if (!r.done) return true; H.look = null; if (r.value && r.value.through) { if (!(typeof wayMoveOut === 'function' && wayMoveOut(t))) solidShutIn(state.botPos); } else wayBody(r.value); }
      if (H.body && !H.body.end) { H.on = false; wayBodyTake(H.body, t); return false; }
      // (what stands near him is looked at anew a moment before the way is planned: is it gone, or somewhere else?)
      if (now > H.until - 800 && H.near !== H.until) { H.near = H.until; wayLook(state.botPos); }
      if (now < H.until) return true;
      H.on = false; currentPathKey = '';
      return false;
    }
// He stands nearer to something than his body is thick (out of a cab, close by the door; astride a helicopter's skid): the planner's squares round it leave him no
// first step, and he waited there for good, forty minutes beside the helicopter (BUG-684). Then he walks out of it first: to the nearest spot with room for him from
// which a way is found, every step one his body may really make (js/solid.js solidMove: along the thing or away from it, never deeper, never through). null: none
const WAY_OUT = { CELL: 0.15, REACH: 3.2, MOST: 900, TRY: 6, ROOM: 0.06 };
function wayStepOut(from, to) {
      if (state.riding || typeof solidMove !== 'function' || solid.pass < 2 || solid.loose || (typeof indoorTrip !== 'undefined' && indoorTrip.active)) return null;
      const y = keloFloorAt(from.x, from.z), W = WAY_OUT, list = solidAround(from.x, from.z, y, W.REACH + 0.6), room = p => solidRoom(list, p.x, p.z, y, SOLID.R + W.ROOM).d;
      if (room(from) >= SOLID.R - 0.005) return null;
      const can = (a, b) => { const m = solidMove(a, b, y); return Math.hypot(m.x - b.x, m.z - b.z) < 0.02 && Math.abs(keloFloorAt(b.x, b.z) - y) < 0.35; };
      const seen = new Map([['0,0', null]]), q = [[0, 0]], at = ([i, j]) => ({ x: from.x + i * W.CELL, z: from.z + j * W.CELL }), tried = [];
      for (let n = 0; n < q.length && n < W.MOST && tried.length < W.TRY; n++) {
        const c = q[n], p = at(c);
        if (n && room(p) >= SOLID.R + W.ROOM - 1e-3 && !solidWithin(list, p.x, p.z, y) && !tried.some(t => Math.hypot(t.x - p.x, t.z - p.z) < 0.5)) {
          tried.push(p); const on = findPath(p, to);
          if (!currentPathPartial) {
            const steps = []; for (let k = c; k; k = seen.get(k.join())) steps.unshift(at(k));
            const way = []; for (let k = 0; k < steps.length - 1;) { let e = steps.length - 1; while (e > k + 1 && !can(steps[k], steps[e])) e--; way.push(steps[e]); k = e; }
            p.body = true; walkSqueezeTo = p; wayOut.outs = (wayOut.outs || 0) + 1; return [...way, ...on];
          }
        }
        for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const d = [c[0] + i, c[1] + j], k = d.join(); if (seen.has(k) || Math.hypot(d[0], d[1]) * W.CELL > W.REACH || !can(p, at(d))) continue; seen.set(k, c); q.push(d); }
      }
      currentPathPartial = true; return null;
    }
if (typeof pathSqueezeOut === 'function') { const squeeze = pathSqueezeOut; pathSqueezeOut = function (from, to) { return wayBodyGo(from, to) || squeeze(from, to) || wayStepOut(from, to); }; }
// The planner wants more room than his body has: between a machine and a wall, 0.8 u, or in among a plant's circles it finds no way, and he waited there for as long
// as they stood. The look over the ground (solidWayOutSteps) goes by his real body: every spot he can get to, nearest first, and the first that is free itself and from
// which the planner does find a way is the one he goes to, by the way the look found, never nearer to anything than his body is thick (the last check stays on)
const WAY_BODY = { APART: 1.2, MOST: 14, NEAR: 13, FAR: 20, ASK: 8 };   // (FAR: come so far he is shut in by nothing, and the look is over)
function wayBodyKnows() { return typeof solidWayOutSteps === 'function' && solid.pass > 1 && !window.KELO_SOLID_OFF; }   // (before all that is drawn was looked at once there is no wall to him)
function wayBodyStop(from, to, ask) {   // (ask: only whether there is one near by at all, before he says that there is no way)
      const tried = [], seen = [], W = WAY_BODY, wet = footWetLimit(from, to), B = { to: { x: to.x, z: to.z }, at: { x: from.x, z: from.z }, from: null };
      wayOut.body = null; wayOut.seek = B;
      if (!wayBodyKnows()) return null;
      const near = obstacleSquares(worldObstacles, KELO_RADIUS); let at = '';
      const stop = p => {
        if (p.z > FOOT_LAKE_Z && footLakeDepth(p.x, p.z) >= wet) return null;   // (not through the lake, js/scene.js footWetLimit)
        if (Math.hypot(p.x - from.x, p.z - from.z) > (ask ? W.NEAR : W.FAR)) return -1;
        // (each of these is asked of every square he can get to: the cheap ones first, and in plain view of an earlier spot only once in every W.APART.
        // Asked of all the obstacles for each square it was up to 450 ms in one frame)
        if (tried.length >= W.MOST || seen.some(q => Math.hypot(q.x - p.x, q.z - p.z) < W.APART)) return 0;
        if (near(p.x, p.z).some(o => obstacleProbe(o, p.x, p.z).d < KELO_RADIUS)) return 0;
        if (at !== p.x + ',' + p.z) { if (tried.some(q => segmentClear(q.x, q.z, p.x, p.z, { x: 999, z: 999 }))) { seen.push(p); return 3; } at = p.x + ',' + p.z; }   // (in plain view of one from which there is none: none from here either)
        // (over frames, as his own way is: js/scene.js pathSoon. In one it took up to 420 ms where there is none)
        const got = pathSoon(`body ${p.x},${p.z},${to.x},${to.z}`, () => findPath({ x: p.x, z: p.z }, to), PATH_STAND_MS); if (!got) return 2;
        tried.push(p); seen.push(p); if (!got.partial) { B.from = p; B.on = got.r; return 1; } return ask && tried.length >= W.ASK ? -1 : 0;
      };
      stop.floor = keloFloorAt; return stop;
    }
function wayBody(r) {   // (the look is over: the way to that spot, if it found one)
      const B = wayOut.seek; wayOut.seek = null; if (!B || !B.from || !r || !r.way) return;
      const w = r.way.length ? r.way : [B.from], end = w[w.length - 1]; B.from = { x: end.x, z: end.z, via: w.slice(0, -1) }; wayOut.body = B;
    }
function wayBodyGo(from, to) {
      const B = wayOut.body; if (!B || !B.from || Math.hypot(B.to.x - to.x, B.to.z - to.z) > 0.3 || Math.hypot(B.at.x - from.x, B.at.z - from.z) > 0.6) return null;
      wayOut.body = null; const on = B.end ? [] : B.on || findPath(B.from, to); if (B.end || B.on) currentPathPartial = false; if (currentPathPartial) return null;
      const p = { x: B.from.x, z: B.from.z, body: true }; walkSqueezeTo = p; wayOut.outs = (wayOut.outs || 0) + 1; return [...B.from.via.map(q => ({ x: q.x, z: q.z })), p, ...on];
    }
// He takes it there and then. Only asked for when the planner found no way at all, it was never taken where the planner did see one that he can't walk, between a street
// lamp and the scooter's dock: the same one planned again every few seconds, he stood there 222 s, a few steps from the Post Office (BUG-736)
function wayBodyTake(B, t) {
      const p = state.botPos, goal = walkGoalFor(t, { x: p.x, z: p.z }), way = wayBodyGo({ x: p.x, z: p.z }, goal);
      currentPathKey = ''; if (!way) return;
      currentPath = way; currentPathPartial = false; currentPathKey = `${goal.x.toFixed(2)},${goal.z.toFixed(2)},body`; Object.assign(walkStuck, { key: '', wp: null, fails: 0, secs: 0 });
    }
// On that way still, to the same place: the drawn squares round him come and go as he walks, and the way planned anew each time took him back to where he had stood, again
// and again, for the planner sees none here. What really comes in his way stops him (js/scene.js walkWatch), and then it is planned anew
function wayBodyKeeps(key) {
      const S = walkSqueezeTo, two = k => k.split(',').slice(0, 2).join(); return Boolean(S && S.body && currentPathKey && currentPath.includes(S) && two(key) === two(currentPathKey));
    }
// Is he in a pocket: no way, by the planner, to any place 12 u round him that is free itself?
function wayPocket() {
      const p = state.botPos, part = currentPathPartial, from = { x: p.x, z: p.z }; let asked = 0;
      try { for (let i = 0; i < 8 && asked < 4; i++) { const a = i * 3 * Math.PI / 4, q = { x: p.x + Math.cos(a) * 12, z: p.z + Math.sin(a) * 12 }; if (pointBlocked(q.x, q.z, { x: 999, z: 999 })) continue; asked++; findPath(from, q); if (!currentPathPartial) return false; } return asked > 0; }
      finally { currentPathPartial = part; }
    }
function wayLook(p) { if (typeof solidLookAnew !== 'function') return; solidLookAnew(p.x, p.z); if (typeof solidYard !== 'undefined') { solidYard.from = null; solidYard.job = null; } }
function wayBare(to) {
      const keep = worldObstacles, part = currentPathPartial;
      try { worldObstacles = keep.filter(o => !o.drawn && !o.parkedMachine); findPath({ x: state.botPos.x, z: state.botPos.z }, to); return !currentPathPartial; }
      finally { worldObstacles = keep; currentPathPartial = part; }
    }

// --- In a trip ---------------------------------------------------------------------------------------
// The walk found no way round and waited its nine seconds: true, it goes on looking. false: its caller is told (e.solid)
function wayTripAnew(trip, W, now = performance.now()) {
      if (wayOther) return false;
      const g = trip.path[trip.path.length - 1];
      let A = trip.anew;
      if (!A || A.goal !== g) A = trip.anew = { goal: g, since: now, last: now, best: Infinity, turns: 0, n: 0, until: 0, shut: null, look: null, title: '', card: '' };
      // (the spot itself lies in something that stays: no waiting helps, its caller is told as ever, js/solid.js solidCovered)
      if (A.n > 1 && typeof solidCovered === 'function' && solidCovered(g, g.y)) { wayTripDone(trip); return false; }
      wayClock(A, Math.hypot(g.x - trip.pos.x, g.z - trip.pos.z), Math.max(now, A.last));
      const same = waySame(trip.pos, false);
      if (now - A.since > (same ? WAY.SAME_MS : WAY.LONG_MS) || A.shut) { if (!A.shut && !same) wayKeep(null); wayTripDone(trip); return false; }
      A.n++; A.last = A.until = now + (A.n < 5 ? WAY.AGAIN_MS : WAY.SLOW_MS); trip.walkS = 0;
      Object.assign(W, { tries: 0, aside: null, look: null, best: Infinity, since: now, wayAt: 0 });
      if (!trip.site && A.n > 1 && now - A.since > 12000 && typeof solidWayOutSteps === 'function') A.look = solidWayOutSteps({ x: trip.pos.x, z: trip.pos.z }, trip.pos.y, []);
      wayCard(A, 'wait', g, trip.site);
      return true;
    }
function wayTripDone(trip) { if (trip.anew) wayCardOff(trip.anew); trip.anew = null; }
// Every frame of a held walk: he stands beside it, and goes the moment the next step is free
function wayTripStands(trip, now = performance.now()) {
      const A = trip.anew; if (!A || !trip.path || !trip.path.length) return false;
      if (trip.path[trip.path.length - 1] !== A.goal) { wayTripDone(trip); return false; }
      // (shut in on every side in LA, looked at twice: js/lalife.js laTurnBack lets him out, as before)
      if (A.look) { const t0 = performance.now(); let r; do r = A.look.next(); while (!r.done && performance.now() - t0 < SOLID.PLAN_MS); if (r.done) { A.look = null; A.shut = Boolean(r.value && r.value.through); } }
      if (now >= A.until) return false;
      if (now - (A.near || 0) > 1000) { A.near = now; wayLook(trip.pos); }
      if (now - (A.step || 0) < 250) return true;
      A.step = now;
      const q = trip.path[0], d = Math.hypot(q.x - trip.pos.x, q.z - trip.pos.z) || 1, k = Math.min(1, 0.6 / d), to = { x: trip.pos.x + (q.x - trip.pos.x) * k, z: trip.pos.z + (q.z - trip.pos.z) * k }, m = solidMove(trip.pos, to, trip.pos.y);
      if (Math.hypot(m.x - to.x, m.z - to.z) < 0.05) { A.until = 0; return false; }
      return true;
    }
// (there, or on another errand: the card says the job's own words again)
function wayFrame() {
      const H = wayOut, t = state.targetPos, p = state.botPos;
      // (standing still the look round everything goes at a thirtieth of its pace, js/solid.js solidFrame: a wall long gone was one to him for 40 s and more)
      if ((H.on || typeof indoorTrip !== 'undefined' && indoorTrip.anew) && typeof solidScanFrame === 'function') solidScanFrame(0.4);
      // (the wait itself is looked at here, not only in his steps: once he counts as there, beside a spot that something covers, js/solid.js solidArrival, no step
      // is taken any more, js/scene.js keloWalkStep. He stood 1.3 u from the garden for hours, and whoever waited for him to arrive waited too, BUG-737)
      if (H.on) {
        const now = performance.now(); H.last = now;
        if (typeof indoorTrip !== 'undefined' && indoorTrip.active && indoorTrip.pos) { H.on = false; wayCardOff(H); }   // (a walk of another kind has him)
        else if (now - H.since > WAY.LONG_MS + WAY.SLOW_MS * 2) walkGiveUp('no-path');
      }
      if (H.since && t && p && (Math.hypot(H.x - t.x, H.z - t.z) > 0.3 || Math.hypot(t.x - p.x, t.z - p.z) <= WAY.NEAR || typeof keloArrivedAt === 'function' && keloArrivedAt(t))) wayLetGo();
      if (typeof walkSqueezeTo !== 'undefined' && walkSqueezeTo && walkSqueezeTo.body && !currentPath.includes(walkSqueezeTo)) walkSqueezeTo = null;   // (planned anew on the way: all his room again)
      wayCardFrame(H); if (typeof indoorTrip !== 'undefined' && indoorTrip.anew) wayCardFrame(indoorTrip.anew);
      if (typeof indoorTrip !== 'undefined' && indoorTrip.anew && !indoorTrip.path) wayTripDone(indoorTrip);
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(wayFrame);
function wayToPlace(pts) { if (pts.length) pts[pts.length - 1].place = true; return pts; }   // (the end is a place at work on this floor: beside a thing that covers it he is there, js/solid.js solidTripWatch)
function waySolidError(what) { return Object.assign(new Error(what), { solid: true }); }
// A way inside that can't even be planned (a machine in the aisle): plan() again until there is one, or the caller has another
async function wayPlan(plan, what) {
      const H = { title: '', card: '' };
      for (const t0 = performance.now(); ;) {
        const r = await plan();
        if (r) { wayCardOff(H); return r; }
        if (wayOther || performance.now() - t0 > WAY.LONG_MS) { if (!wayOther) wayKeep(null); wayCardOff(H); throw waySolidError(what); }
        wayCard(H, 'wait', null, wayIn());
        await tripPause(WAY.AGAIN_MS);
      }
    }
// Is this place on the floor he is on at all? Within the box round the spots of its room (the shop, the wing, the hangar, the bay), which end just before
// the walls. A walk inside that is sent anywhere else is told at once, and he stays where he is: sent to 0,0 of the map he set off from the Workshop's
// floor through the hangar's door and across the valley (BUG-734)
const WAY_FLOOR = 1;
function wayOnFloor(site, to) {
      if (!site || !site.nodes || !site.nodes.length || !site.group) return true;
      // (the spot inside its own door is on it: in the garage hall the last row of spots ends 1.9 before the front wall, and his walk out to the door was refused each time)
      const door = site.walkIn && site.walkIn[site.walkIn.length - 1]; if (door && Math.hypot(door.x - to.x, door.z - to.z) < 0.05) return true;
      const rooms = {}, m = WAY_FLOOR / (siteScale(site) || 1);
      for (const n of site.nodes) { const k = n.hangar ? 'hangar' : n.bay ? 'bay' : n.wing ? 'wing' : 'room', b = rooms[k] || (rooms[k] = [n.x, n.x, n.z, n.z]); if (n.x < b[0]) b[0] = n.x; if (n.x > b[1]) b[1] = n.x; if (n.z < b[2]) b[2] = n.z; if (n.z > b[3]) b[3] = n.z; }
      return Object.values(rooms).some(b => to.x >= b[0] - m && to.x <= b[1] + m && to.z >= b[2] - m && to.z <= b[3] + m);
    }
function wayFloorAsk(site, to) { if (wayOnFloor(site, to)) return; console.warn(`${site.name || site.key}: ${(+to.x).toFixed(1)}, ${(+to.z).toFixed(1)} is not on this floor, he does not walk there`); throw waySolidError('not a place on this floor'); }
// The ways there are, best first: fn(way) walks one, and is told at once when it is shut. All shut: from the first again, a little later
async function wayTry(ways, fn) {
      const H = { title: '', card: '' };
      for (const t0 = performance.now(); ;) {
        for (const w of ways) {
          wayOther++;
          try { const r = await fn(w); wayCardOff(H); return r; }
          catch (e) { if (!e || !e.solid) throw e; wayCard(H, 'other'); if (performance.now() - t0 > WAY.LONG_MS) { wayKeep(null); wayCardOff(H); throw e; } }
          finally { wayOther--; }
        }
        wayCard(H, 'wait', null, wayIn());
        await tripPause(WAY.AGAIN_MS);
      }
    }

// --- Shut for minutes: something else meanwhile, and then this first of all -------------------------------
// Which job it is: begun through js/loopguard.js tryActivity (wayJob), a task of his agenda (the farm, the quarry, the roads: it keeps its step itself),
// or any other activity on the list of js/holds.js, by its name and what it was given. state.wayKept is saved, so it comes first after the game was closed, too
function wayKeep(to) {
      const held = typeof keloHolds !== 'undefined' ? [...keloHolds] : [], h = held.find(q => q.fn && (!wayJob || q.at >= wayJob.at)) || null;
      const task = typeof agendaWorking !== 'undefined' && agendaWorking || null, goal = typeof goalRunning !== 'undefined' && goalRunning || null;
      if (!wayJob && !h && !task) return false;
      const key = wayJob ? wayJob.key : h ? 'job:' + h.name : 'task';
      // (three times back and still shut: it ends as any job that could not be done, or he would do nothing else)
      const id = key + (task || goal || ''), n = wayKept.times.get(id) || 0; if (n >= 3) { wayKept.times.delete(id); return false; } wayKept.times.set(id, n + 1);
      state.wayKept = { key, title: String(wayTitle() || '').slice(0, 80), to: to ? { x: +to.x.toFixed(2), z: +to.z.toFixed(2) } : null, from: (p => ({ x: +p.x.toFixed(2), z: +p.z.toFixed(2) }))(wayHere()), at: Date.now(), task, goal, run: h && wayArgs(h) };
      wayKept.fn = wayJob ? wayJob.fn : h ? () => h.fn(...h.args) : null; wayLookAt = Date.now() + WAY.LOOK_MS * 2;
      state.speechBubble = 'It is still shut. I\'ll do something else and come back to this first.';
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      return true;
    }
let wayCardNow = null;
function wayTitle() { return wayCardNow && wayCardNow.card && state.moodTitle === wayCardNow.card ? wayCardNow.title : state.moodTitle; }   // (the job's own words, not the ones about the way)
// What an activity was given, so that it can go in the save: words and numbers, and a thing of his own by where it is in his state (no copy of it). Null: not to be saved
function wayArgs(h) {
      const list = [];
      for (const a of h.args) {
        if (a === undefined || a === null || /^(string|number|boolean)$/.test(typeof a)) { list.push({ v: a === undefined ? null : a }); continue; }
        if (typeof a !== 'object') return null;
        let own = null;
        for (const k in state) { const L = state[k]; if (Array.isArray(L) && L.includes(a)) { const by = a.id !== undefined ? 'id' : a.name !== undefined ? 'name' : ''; if (by) own = { in: k, by, is: a[by] }; break; } }
        if (own) { list.push(own); continue; }
        if (Object.getPrototypeOf(a) === Object.prototype && Object.values(a).every(v => v === null || /^(string|number|boolean)$/.test(typeof v))) { list.push({ v: { ...a } }); continue; }
        return null;
      }
      while (list.length && list[list.length - 1].v === null) list.pop();
      return JSON.stringify(list).length > 2000 ? null : { name: h.name, args: list };
    }
const wayKept = { fn: null, times: new Map() };
function wayIsKept(key) { return Boolean(state.wayKept && state.wayKept.key === key); }
// How the kept job is begun again; null: nobody knows how any more (it is on no list, or the thing it was for is gone)
function wayKeptRun(K) {
      const task = K.task && typeof agendaOpenTasks === 'function' && agendaOpenTasks().find(t => t.id === K.task);
      if (task) return () => { if (task.status !== 'active') task.waitingFor = null; return agendaWorkOn(task); };
      if (wayKept.fn) return () => tryActivity(K.key, wayKept.fn);
      const goal = K.goal && typeof goalStep === 'function' && state.goals && Array.isArray(state.goals.list) && state.goals.list.find(g => g.id === K.goal);
      if (goal) return () => { goal.blocker = null; return goalStep(goal); };
      const R = K.run, fn = R && Array.isArray(R.args) && typeof KELO_ACTIVITIES !== 'undefined' && Object.values(KELO_ACTIVITIES).join(' ').split(' ').includes(R.name) && globalThis[R.name];
      if (typeof fn === 'function') {
        const args = R.args.map(a => (a.in ? (state[a.in] || []).find(q => q && q[a.by] === a.is) : a.v === null ? undefined : a.v));
        if (R.args.every((a, i) => !a.in || args[i])) return () => tryActivity(K.key, () => fn(...args));
      }
      const own = WAY_BEGIN[K.key];
      return own ? () => tryActivity(K.key, own) : null;
    }
// (what js/agent.js runAutonomousLifeTick begins by its key alone, and is on no list)
const WAY_BEGIN = {
  mail: () => pickUpMail('Checking the Mail'), dispose: () => disposeUnwanted(), plant: () => plantActivity(), shop: () => tendShop(), print: () => printOnMyOwn(), workshop: () => workshopOnMyOwn(), shopmaker: () => shopMakerOnMyOwn(), gadget: () => useGadgetOnMyOwn(), paint: () => paintOnMyOwn(),
  codewish: () => wishForCode(), chore: () => choreOnMyOwn(), trade: () => tradeCounterOnMyOwn(), landscape: () => shapeTheValleyOnMyOwn(), ice: () => iceOuting(), snowman: () => buildSnowmanActivity(), campfirestory: () => summerCampfireStory(), repair: () => repairBalloon(), garden: () => { const job = plantCareJobNow(); return job ? job() : false; }
};
// js/agent.js runAutonomousLifeTick, before anything else he would pick
function wayKeptGo(now = Date.now()) {
      const K = state.wayKept; if (!K || typeof K !== 'object') return false;
      if (now < wayLookAt) return false;
      wayLookAt = now + WAY.LOOK_MS;
      const go = wayKeptRun(K);
      if (state.activityCooldowns) delete state.activityCooldowns[K.key];   // (nothing holds it back)
      if (!go) { state.wayKept = null; return false; }
      if (K.to && !walkReaches(K.to, { x: state.botPos.x, z: state.botPos.z })) return false;
      state.wayKept = null;
      state.speechBubble = 'The way is clear again. Back to what I was doing.';
      try { go(); } finally { wayKept.fn = null; }
      return true;
    }
