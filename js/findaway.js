// Kelo-bot-1 — js/findaway.js
// Loaded after solid.js. Blocked on foot he goes on to the same place for the same step of the same job (BUG-656, Jeremiah 28 December 2026:
// "if Kelo is blocked by something he doesn't change task he finds a way around or an alternate route to where he is trying to go").
// Round it is js/solid.js solidWayFrame and the planners. Here is what comes when they find none:
//   - outside, js/scene.js walkGiveUp asks wayHold: he stands beside it, and the whole way is planned anew every few seconds;
//   - in a walk of a trip (all buildings, basements, LA), js/solid.js solidTripWatch asks wayTripAnew: the same;
//   - where there is a second way of another kind (other stairs, the lift, another door) wayTry goes on to that one (window of the caller: WAY.other);
//   - only shut for WAY.LONG_MS he may do something else: the job is kept (state.wayKept) and comes first again as soon as there is a way.
// The wheel has rules of its own (js/driving.js).
const WAY = { AGAIN_MS: 3000, SLOW_MS: 6000, LONG_MS: 5 * 60000, NEAR: 1.2, LOOK_MS: 15000 };
const wayOut = { on: false, x: 0, z: 0, since: 0, last: 0, until: 0, n: 0, bare: null, title: '', card: '', skip: null, look: null, looked: -1e9, near: 0 };   // outside
let wayOther = 0;          // (> 0: the caller of this walk has another way and is told at once)
let wayJob = null;         // what he is at: { key, fn } (js/loopguard.js tryActivity)
let wayLookAt = 0;
function wayCard(H, what) {   // the card keeps the job's name and says what he does about the way
      const t = String(state.moodTitle || '');
      if (H.card && t === H.card) return;   // (said already)
      H.title = t; H.card = `${t.slice(0, 46)}${t ? ': ' : ''}${what}`.slice(0, 80);
      state.moodTitle = H.card; state.speechBubble = 'Something is in the way. I\'ll find another way round.';
      if (typeof renderAllUI === 'function') renderAllUI();
    }
function wayCardOff(H) { if (H.card && state.moodTitle === H.card) { state.moodTitle = H.title; if (typeof renderAllUI === 'function') renderAllUI(); } H.card = ''; }

// --- Outside -----------------------------------------------------------------------------------------
function wayAtWork() { return Boolean(state.isBusy || state.isPracticing || state.isBuilding || state.isCollectingMail || wayJob); }
function wayWaiting() { return wayOut.on && !state.riding; }   // (whoever waits for him to arrive waits for this too: js/holds.js keloSeeingTo)
// A walk outside that ends with no way: true, he stays with it. false: as near as that is there, or nothing he is on an errand for
function wayHold(why, now = performance.now()) {
      const H = wayOut, t = state.targetPos, p = state.botPos;
      if (why !== 'no-path' && why !== 'stuck' || state.riding || state.isSleeping || !wayAtWork() && !(H.since && H.n && Math.hypot(H.x - t.x, H.z - t.z) <= 0.3)) return false;   // (once he waits he stays with it, whatever took the busy flag away)
      const d = Math.hypot(t.x - p.x, t.z - p.z);
      if (d <= WAY.NEAR || typeof keloArrivedAt === 'function' && keloArrivedAt(t, 0.3)) { wayLetGo(); return false; }
      if (H.skip && now - H.skip.at < 60000 && Math.hypot(H.skip.x - t.x, H.skip.z - t.z) < 0.3) return false;
      if (!H.since || Math.hypot(H.x - t.x, H.z - t.z) > 0.3) Object.assign(H, { x: t.x, z: t.z, since: now, last: now, n: 0, bare: null });
      if (now - H.last > 60000) H.since = now;   // (he got on since: this is another place that is shut)
      H.last = now;
      if (now - H.since > WAY.LONG_MS) { wayKeep(t); wayLetGo(); return false; }
      H.on = true; H.n++; H.until = now + (why === 'stuck' && H.n < 3 ? 500 : H.n < 6 ? WAY.AGAIN_MS : WAY.SLOW_MS);
      return true;
    }
function wayLetGo() { wayCardOff(wayOut); wayOut.on = false; wayOut.since = 0; wayOut.look = null; }
// Each step of his: does he stand and wait? When the time is up the way is planned anew by js/scene.js nextPathDirection itself
function wayStands(now = performance.now()) {
      const H = wayOut, t = state.targetPos;
      if (!H.since) return false;
      if (state.riding || !t || Math.hypot(H.x - t.x, H.z - t.z) > 0.3) { wayLetGo(); return false; }   // (sent somewhere else)
      if (!H.on) return false;
      // (a place no way leads to even with nothing drawn, parked or moved about is one he gets as near to as he can, as ever: asked once, in a step of its own)
      if (H.bare === null) {
        H.bare = wayBare(t);
        if (!H.bare) { H.skip = { x: t.x, z: t.z, at: now }; wayLetGo(); walkGiveUp('no-path'); return true; }
        wayCard(H, 'taking another way');
      }
      // (shut in on every side? All the ground he can reach is gone over, a little a step; only then js/solid.js solidShutIn, which lets him out. Asked
      // at every try it took him, before a wall in the open, for shut in, and he went through that wall)
      if (H.n > 1 && !H.look && now - H.looked > 15000 && typeof solidWayOutSteps === 'function') { H.looked = now; const p = state.botPos; H.look = solidWayOutSteps({ x: p.x, z: p.z }, keloFloorAt(p.x, p.z), []); }
      if (H.look) { const t0 = performance.now(); let r; do r = H.look.next(); while (!r.done && performance.now() - t0 < 1); if (!r.done) return true; H.look = null; if (r.value && r.value.through) solidShutIn(state.botPos); }
      // (what stands near him is looked at anew a moment before the way is planned: is it gone, or somewhere else?)
      if (now > H.until - 800 && H.near !== H.until) { H.near = H.until; wayLook(state.botPos); }
      if (now < H.until) return true;
      H.on = false; currentPathKey = '';
      return false;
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
      if (!A || A.goal !== g) A = trip.anew = { goal: g, since: now, n: 0, until: 0, shut: null, look: null, title: '', card: '' };
      if (now - A.since > WAY.LONG_MS || A.shut) { if (!A.shut) wayKeep(null); wayTripDone(trip); return false; }
      A.n++; A.until = now + (A.n < 5 ? WAY.AGAIN_MS : WAY.SLOW_MS); trip.walkS = 0;
      Object.assign(W, { tries: 0, aside: null, look: null, best: Infinity, since: now, wayAt: 0 });
      if (!trip.site && A.n > 1 && typeof solidWayOutSteps === 'function') A.look = solidWayOutSteps({ x: trip.pos.x, z: trip.pos.z }, trip.pos.y, []);
      wayCard(A, 'taking another way');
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
      if (H.since && !H.on && t && p && (Math.hypot(H.x - t.x, H.z - t.z) > 0.3 || Math.hypot(t.x - p.x, t.z - p.z) <= WAY.NEAR || typeof keloArrivedAt === 'function' && keloArrivedAt(t))) wayLetGo();
      if (typeof indoorTrip !== 'undefined' && indoorTrip.anew && !indoorTrip.path) wayTripDone(indoorTrip);
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(wayFrame);
function waySolidError(what) { return Object.assign(new Error(what), { solid: true }); }
// A way inside that can't even be planned (a machine in the aisle): plan() again until there is one, or the caller has another
async function wayPlan(plan, what) {
      const H = { title: '', card: '' };
      for (const t0 = performance.now(); ;) {
        const r = await plan();
        if (r) { wayCardOff(H); return r; }
        if (wayOther || performance.now() - t0 > WAY.LONG_MS) { if (!wayOther) wayKeep(null); wayCardOff(H); throw waySolidError(what); }
        wayCard(H, 'taking another way');
        await tripPause(WAY.AGAIN_MS);
      }
    }
// The ways there are, best first: fn(way) walks one, and is told at once when it is shut. All shut: from the first again, a little later
async function wayTry(ways, fn) {
      const H = { title: '', card: '' };
      for (const t0 = performance.now(); ;) {
        for (const w of ways) {
          wayOther++;
          try { const r = await fn(w); wayCardOff(H); return r; }
          catch (e) { if (!e || !e.solid) throw e; wayCard(H, 'taking another way'); if (performance.now() - t0 > WAY.LONG_MS) { wayKeep(null); wayCardOff(H); throw e; } }
          finally { wayOther--; }
        }
        await tripPause(WAY.AGAIN_MS);
      }
    }

// --- Shut for minutes: something else meanwhile, and then this first of all -------------------------------
function wayKeep(to) {
      const k = wayJob && wayJob.key; if (!k) return;
      state.wayKept = { key: k, title: String(wayOut.title || state.moodTitle || '').slice(0, 80), to: to ? { x: +to.x.toFixed(2), z: +to.z.toFixed(2) } : null, at: Date.now() };
      wayKept.fn = wayJob.fn; wayLookAt = Date.now() + WAY.LOOK_MS * 2;
      state.speechBubble = 'It is still shut. I\'ll do something else and come back to this first.';
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
    }
const wayKept = { fn: null };
function wayIsKept(key) { return Boolean(state.wayKept && state.wayKept.key === key); }
// js/agent.js runAutonomousLifeTick, before anything else he would pick
function wayKeptGo(now = Date.now()) {
      const K = state.wayKept; if (!K || typeof K !== 'object') return false;
      // (after the game was closed the job itself is in the save, and only its turn is kept: nothing holds it back)
      if (!wayKept.fn) { if (state.activityCooldowns) delete state.activityCooldowns[K.key]; state.wayKept = null; return false; }
      if (now < wayLookAt) return false;
      wayLookAt = now + WAY.LOOK_MS;
      if (K.to && !walkReaches(K.to, { x: state.botPos.x, z: state.botPos.z })) return false;
      const fn = wayKept.fn; state.wayKept = null; wayKept.fn = null;
      if (state.activityCooldowns) delete state.activityCooldowns[K.key];
      state.speechBubble = 'The way is clear again. Back to what I was doing.';
      tryActivity(K.key, fn);
      return true;
    }
