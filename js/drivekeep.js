// Kelo-bot-1 — js/drivekeep.js
// Loaded after js/driving.js, js/rigplan.js and js/vehiclesolid.js. Held up at the wheel (BUG-657, Jeremiah 2026-12-28: "if Kelo is
// blocked by something he doesn't change task he finds a way around or an alternate route to where he is trying to go"):
//  1. where he was held is marked shut and the whole way planned anew, to the same place for the same job;
//  2. before a very long way round he waits a little: what stands there may drive off again;
//  3. no way at all, but there would be one if what stands there were gone (or there was one before): he waits beside the road, with
//     his load, looks again every few seconds and goes on by himself. A machine of his own that nobody else would move he drives home;
//  4. no way even with nothing parked anywhere: the drive ends as before (a place in the lake, up the mountain).
// Every drive passes here (js/vehicles.js driveVehicleRun, js/rigplan.js rigTow). opts.oneOf: one of several places tried in turn,
// where the next place is the way round.
const KEEP_ROUNDS = 3;            // new ways tried without getting nearer
const KEEP_LOOK_MS = 5000;        // looks again this often while it is shut
const KEEP_AGAIN_MS = 10000;      // the whole way asked for again though nothing seems to have moved
const KEEP_ASIDE_MS = 9000;       // then he pulls in beside the road
const KEEP_OWN_MS = 45000;        // then he moves a machine of his own that shuts it
const KEEP_MAX_MS = 900000;       // never for good: the job itself waits after that and asks again
const KEEP_LONG = { more: 120, times: 1.5, ms: 40000, look: 4000 };   // units longer and times as long: a very long way round
const KEEP_SHUT_R = [4, 7, 10];   // what is marked shut round where he was held, wider each time
const KEEP_SHUT_MS = 240000;
let driveBare = null;             // asked as if these did not stand there: true (every vehicle), or one vehicle's id
let driveKeepMove = null;         // { v }: his own machine to be driven away before the drive goes on (js/vehicles.js driveVehicle)

const driveBareOf = id => driveBare === true || (driveBare !== null && driveBare === id);
if (typeof drvOtherVehicles === 'function') {
  const keepBaseOthers = drvOtherVehicles;
  drvOtherVehicles = function (me) {
      const list = keepBaseOthers(me);
      return driveBare === null ? list : list.filter(b => !driveBareOf(b.v && b.v.id));
    };
}
// The whole way from where he sits: { way, len }, null (none), undefined (not found out)
async function driveWayNow(v, to, bare = null) {
      if (typeof drvPlanFor !== 'function') return undefined;
      const p = { x: state.botPos.x, z: state.botPos.z };
      const way = await drvPlanFor({ ...v, x: p.x, z: p.z, rotY: (state.botRotY || 0) - Math.PI / 2 }, to, { bare, grid: true });
      if (!way) return way;
      let len = 0, a = p;
      for (const q of way) { len += Math.hypot(q.x - a.x, q.z - a.z); a = q; }
      return { way, len: len };
    }
// His own machine that shuts the only way there is without it, or null: the one without which there is a way; with several, the first
// he may drive away
async function driveShutBy(v, bareWay, to) {
      const me = typeof drvSize === 'function' && vehicleMeshes[v.id] ? drvSize(v, vehicleMeshes[v.id]) : null;
      if (!me) return null;
      const pts = [{ x: state.botPos.x, z: state.botPos.z }, ...bareWay], boxes = drvOtherVehicles({ ...me, v }), met = [];
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z)));
        for (let s = 0; s <= n; s++) {
          const x = a.x + (b.x - a.x) * s / n, z = a.z + (b.z - a.z) * s / n, hit = boxes.find(q => drvInBox(q, x, z, me.half + DRV_VEH_PAD));
          const o = hit && hit.v && (state.vehicles || []).find(q => q.id === hit.v.id);
          if (o && !met.includes(o)) met.push(o);
        }
      }
      const may = met.filter(driveMayMove);
      if (met.length > 1) for (const o of may.slice(0, 4)) if (await driveWayNow(v, to, o.id)) return o;
      return may[0] || null;
    }
// May he drive that one away himself? (not one that is broken down, or has another on it)
function driveMayMove(o) {
      const type = o && vehicleTypeFor(o.name);
      return Boolean(type && type.mode === 'land' && !o.broken && !(o.llHaul && o.llHaul.onLowloader) && (typeof readyToOperate !== 'function' || readyToOperate(o.name, o, { quiet: true })));
    }
// Off the road, near enough to look on from; null: he stays where he is
function driveAsidePlace(v, p = state.botPos) {
      if (typeof drvOpenSpotNear !== 'function' || typeof drvRoads !== 'function') return null;
      const roads = drvRoads(), here = drvCell(p.x, p.z), type = vehicleTypeFor(v.name);
      if (here < 0 || !roads[here] || !type || type.articulated || (typeof rigTrailerOn === 'function' && rigTrailerOn(v))) return null;
      for (const r of [7, 10, 14]) for (let a = 0; a < 12; a++) {
        const q = { x: p.x + Math.cos(a / 6 * Math.PI) * r, z: p.z + Math.sin(a / 6 * Math.PI) * r }, i = drvCell(q.x, q.z);
        if (i < 0 || drvIsRoadNear(roads, q, 3)) continue;
        const o = drvOpenSpotNear(v, q, 0.1);
        if (o) return o;
      }
      return null;
    }
function drvIsRoadNear(roads, q, r) {
      for (let x = -r; x <= r; x += PATH_CELL) for (let z = -r; z <= r; z += PATH_CELL) { const i = drvCell(q.x + x, q.z + z); if (i >= 0 && roads[i]) return true; }
      return false;
    }
// Where he was held is shut for the next ways (drvStuckSpots, js/driving.js), not the ground he stands on nor the place itself
function driveMarkShut(to, n, way) {
      // (where it was stopped before on this drive stays shut as long, for every way: js/driving.js drvShutRounds)
      const me = drvRiding(), r = KEEP_SHUT_R[Math.min(Math.max(n - 1, 1), KEEP_SHUT_R.length) - 1];
      drvStuckSpots().forEach(q => { if (!q.r) { q.r = Math.min(2 + n, 4); q.ms = KEEP_SHUT_MS; q.gaveUp = true; } });
      if (typeof drvWideOn !== 'undefined') drvWideOn = null;
      const p = state.botPos, L = n > 1 && way;   // (the first time only that)
      const q = L && L.length && typeof manAlong === 'function' ? manAlong(p, L, r + (me ? me.len / 2 : 2)) : null;
      if (!q || Math.hypot(q.x - to.x, q.z - to.z) < r + 6) return;
      if (!drvState.stuck || drvState.stuckRide !== state.riding) { drvState.stuck = []; drvState.stuckRide = state.riding; }
      drvState.stuck.push({ x: q.x, z: q.z, n: 1, at: performance.now(), backoffs: drvState.backoffs, r, ms: KEEP_SHUT_MS, gaveUp: true });
      drvNote('keep-shut', { at: [+q.x.toFixed(1), +q.z.toFixed(1)], r });
    }
function driveStandStill() {
      state.targetPos = { x: state.botPos.x, z: state.botPos.z };
      if (typeof currentPathKey !== 'undefined') currentPathKey = '';
    }
function driveKeepSleep(ms) { return new Promise(done => { const t0 = driveGameMs(); const f = () => (driveGameMs() - t0 >= ms || !vehFramesRunning() ? done() : setTimeout(f, 100)); f(); }); }
function driveKeepName(v) { return String(v.name).replace(/^(an?|the)\s+/i, '').replace(/ with .*$/, ''); }

// K: { there(): arrived; go(): on to the place from where it stands, false if it has no way there; once: it has tried its own ways already; had: there was a way on this drive; began: Date.now() at its start; move: his own machines may be moved }
async function driveKeepOn(v, to, K) {
      const start = driveGameMs(), was = state.walkBlocked;
      let best = Infinity, rounds = 0, shutAt = null, looked = '', lookedAt = 0, aside = false, had = K.had, bare = null, waited0 = false;
      while (state.riding === v.id && !K.there()) {
        const b = state.walkBlocked;
        // (his bike and e-scooter he turns by hand where they have no room, js/vehicles.js driveVehicle)
        if ((v.kind === 'bike' || v.kind === 'scooter') && b && b.at >= K.began && b.why === 'no-room-to-turn') return;
        if (v.broken || (b && b.at >= K.began && b.why === 'out-of-fuel') || driveGameMs() - start > KEEP_MAX_MS) return;
        driveStandStill();
        drvState.blockedFor = null;
        const look = await driveWayNow(v, to);
        if (state.riding !== v.id) return;
        if (look !== null) {
          const len = look ? look.len : Math.hypot(to.x - state.botPos.x, to.z - state.botPos.z);
          if (shutAt !== null) { waited0 = true; drvNote('keep-open', { after: Math.round((driveGameMs() - shutAt) / 1000) }); shutAt = null; rounds = 0; best = Infinity; aside = false; state.speechBubble = 'The way is clear again. On we go.'; }
          if (len < best - 5) { best = len; rounds = 0; }
          // (K.once: the low-loader has backed out and looked for its own ways already; the road is open and it finds none to turn on. Its load goes on
          // from there by itself, js/lowloader.js. Kept at it, the paver's haul stood for minutes)
          if (++rounds > (K.once && !waited0 ? 0 : KEEP_ROUNDS)) { drvNote('keep-end', { left: Math.round(len) }); return; }
          if (b && b.at >= K.began || rounds > 1) driveMarkShut(to, rounds, look && look.way);
          drvNote('keep-on', { n: rounds, why: b && b.at >= K.began ? b.why : 'no nearer', left: Math.round(len) });
          had = had || Boolean(look);
          state.walkBlocked = was && was.at < K.began ? was : null;   // (what comes now counts, not what held him before)
          drvState.saidBlocked = false; drvState.blockedFor = null; if (typeof manState !== 'undefined') manState.tried = '';
          if (typeof currentPathKey !== 'undefined') currentPathKey = '';
          const t1 = driveGameMs(), x1 = state.botPos.x, z1 = state.botPos.z;
          await K.go();
          // (given up on the spot, before it moved: a moment for what is there to change, not three times in one second)
          if (state.riding === v.id && !K.there() && driveGameMs() - t1 < 3000 && Math.hypot(state.botPos.x - x1, state.botPos.z - z1) < 1) await driveKeepSleep(KEEP_LOOK_MS);
          continue;
        }
        // No way as things stand
        if (shutAt === null) {
          bare = await driveWayNow(v, to, true);
          if (!bare && !had) { drvNote('keep-none', { to: [Math.round(to.x), Math.round(to.z)] }); return; }
          shutAt = driveGameMs(); lookedAt = shutAt;
          drvNote('keep-wait', { at: [+state.botPos.x.toFixed(1), +state.botPos.z.toFixed(1)] });
          state.speechBubble = `There's no way through with the ${driveKeepName(v)} just now. I'll wait here and go on as soon as it's clear.`;
          if (typeof renderAllUI === 'function') renderAllUI();
        }
        const waited = driveGameMs() - shutAt;
        if (!aside && waited > KEEP_ASIDE_MS) {
          aside = true;
          const q = driveAsidePlace(v);
          if (q) { drvNote('keep-aside', { at: [+q.x.toFixed(1), +q.z.toFixed(1)] }); state.targetPos = q; await waitForDriveArrival(40000, 10000); continue; }
        }
        if (K.move && waited > KEEP_OWN_MS) {
          bare = await driveWayNow(v, to, true);
          const o = bare && await driveShutBy(v, bare.way, to);
          if (o) { drvNote('keep-move', { v: o.name }); driveKeepMove = { v: o }; return; }
        }
        // (looked at again when something has moved, or every 10 s)
        for (;;) {
          await driveKeepSleep(KEEP_LOOK_MS);
          if (state.riding !== v.id || !vehFramesRunning()) return;
          const sign = (typeof obstacleSignature === 'function' ? obstacleSignature() : '') + (state.vehicles || []).map(q => (q.id === v.id ? '' : `${Math.round(q.x)},${Math.round(q.z)}`)).join('|');
          if (sign !== looked || driveGameMs() - lookedAt > KEEP_AGAIN_MS) { looked = sign; lookedAt = driveGameMs(); break; }
        }
      }
    }
// His own machine out of the way: home to its place, or beside the road. Called with nobody at a wheel
async function driveOutOfWay(o) {
      const bay = typeof homeBayFor === 'function' ? homeBayFor(o) : null, name0 = `Taking the ${driveKeepName(o)} out of the way`, from = { x: o.x, z: o.z }, name = driveKeepName(o);
      state.speechBubble = `The ${name} shuts the only way there. I'll drive it out of the way.`;
      if (typeof renderAllUI === 'function') renderAllUI();
      const gone = () => Math.hypot(o.x - from.x, o.z - from.z) > 6;
      if (bay && Math.hypot(bay.x - o.x, bay.z - o.z) > 6) await driveVehicleRun(o, { x: bay.x, z: bay.z }, name0, { rotY: bay.rotY, ownPower: true, oneOf: true });
      // (no way home for it: beside the road then)
      const by = !gone() && !state.riding ? driveAsidePlace(o, o) : null;
      if (by) { await vehWaitClimbedOut(); await driveVehicleRun(o, by, name0, { ownPower: true, oneOf: true }); }
      return gone();
    }
// The way he follows has just become very much longer (something stands across it and the new way goes far round): he waits a little
// first. left, was: units still to go now and a moment ago. True: he waited
async function driveLongWay(v, to, left, was) {
      if (!v) return false;
      const S = drvState, t0 = driveGameMs();
      if (S.keepLong && S.keepLong.ride === v.id && Math.hypot(S.keepLong.x - to.x, S.keepLong.z - to.z) < 1) return false;   // (once a drive)
      S.keepLong = { ride: v.id, x: to.x, z: to.z };
      const bare = await driveWayNow(v, to, true);
      if (!bare || bare.len > left - KEEP_LONG.more || left < bare.len * KEEP_LONG.times) return false;   // (as long with nothing standing there: not that)
      if (typeof manState !== 'undefined' && manState.traj && !manState.traj.exact) { manState.traj = null; manState.tried = ''; }   // (it had begun to turn round for the long way)
      drvNote('keep-long', { left: Math.round(left), was: Number.isFinite(was) ? Math.round(was) : undefined, bare: Math.round(bare.len) });
      state.speechBubble = 'Something is in the way, and it\'s a long way round. I\'ll give it a moment.';
      while (state.riding === v.id && vehFramesRunning() && driveGameMs() - t0 < KEEP_LONG.ms) {
        driveStandStill();
        await driveKeepSleep(KEEP_LONG.look);
        const q = await driveWayNow(v, to);
        if (q && q.len < left - KEEP_LONG.more) break;
      }
      drvNote('keep-long-end', { after: Math.round((driveGameMs() - t0) / 1000) });
      return true;
    }
