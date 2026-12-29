// Kelo-bot-1 — js/drivekeep.js
// Loaded after js/driving.js, js/rigplan.js and js/vehiclesolid.js. Held up at the wheel (BUG-657, Jeremiah 2026-12-28: "if Kelo is
// blocked by something he doesn't change task he finds a way around or an alternate route to where he is trying to go"):
//  1. where he was held is marked shut and the whole way planned anew, to the same place for the same job;
//  2. before a very long way round he waits a little: what stands there may drive off again;
//  3. no way at all, but there would be one if what stands there were gone (or there was one before): he waits beside the road, with
//     his load, looks again every few seconds and goes on by himself, however long it takes. Hungry, thirsty or worn out he gets out, sees
//     to that and comes back to the same seat. A machine of his own that nobody else would move he drives home;
//  4. no way even with nothing parked anywhere: the drive ends as before (a place in the lake, up the mountain).
// Every drive passes here (js/vehicles.js driveVehicleRun, js/rigplan.js rigTow). opts.oneOf: one of several places tried in turn,
// where the next place is the way round.
const KEEP_ROUNDS = 3;            // new ways tried without getting nearer
const KEEP_LOOK_MS = 5000;        // looks again this often while it is shut
const KEEP_AGAIN_MS = 10000;      // the whole way asked for again though nothing seems to have moved
const KEEP_ASIDE_MS = 9000;       // then he pulls in beside the road
const KEEP_OWN_MS = 45000;        // then he moves a machine of his own that shuts it
const KEEP_MAX_MS = 900000;       // his own machine shuts it and he can't drive it off (broken down, or he has a trailer on): nobody else will. After that the drive ends
const KEEP_RIG_MS = 30000;        // a trailer rig pulls in beside the road, forwards, where there is room for all of it
const KEEP_NEED = 15, KEEP_NEED_AGAIN_MS = 300000;   // so low, he gets out, sees to it and comes back; not got to, tried again after this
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
// Where it stands goes into the record, which else keeps the place the drive began at till it ends: a game saved in the wait and opened again had the
// truck back there, and its trailer on the pass
function driveStandsHere(v) { v.x = state.botPos.x; v.z = state.botPos.z; v.rotY = state.botRotY - Math.PI / 2; }
function driveKeepSleep(ms) { return new Promise(done => { const t0 = driveGameMs(); const f = () => (driveGameMs() - t0 >= ms || !vehFramesRunning() ? done() : setTimeout(f, 100)); f(); }); }
function driveKeepName(v) { return String(v.name).replace(/^(an?|the)\s+/i, '').replace(/ with .*$/, ''); }

// Too hungry, thirsty or tired to wait on: out of the seat, that seen to, and back in. The vehicle, what is hitched to it or on it and the
// job's step stay as they are: the drive under way is only waiting for him. True: he was away
let driveNeedAt = -1e9;
function driveNeed() {
      if (driveGameMs() < driveNeedAt || typeof laTrip !== 'undefined' && laTrip.inLA || typeof knows !== 'function') return null;
      if (state.hydration < KEEP_NEED && knows('water')) return () => drinkFromLake();
      if (state.fullness < KEEP_NEED && knows('food')) return () => eatSomething();
      if (state.health < KEEP_NEED && knows('sleep')) return () => goToSleep();
      return null;
    }
async function driveSeeToHimself(v) {
      const need = driveNeed(); if (!need) return false;
      const flags = ['isBusy', 'isBuilding', 'isPracticing', 'isCollectingMail'], was = flags.map(k => state[k]), seat = [state.ridingSpeed, state.ridingMode, state.moodEmoji, state.moodTitle];
      drvNote('keep-need', { at: [+state.botPos.x.toFixed(1), +state.botPos.z.toFixed(1)] });
      state.speechBubble = `I have to see to myself first. The ${driveKeepName(v)} waits here, and I'll be back.`;
      driveStandsHere(v);
      state.riding = null; state.ridingSpeed = 1; state.ridingMode = null; renderVehicles3D();
      await vehClimbOut(v); state.targetPos = { ...state.botPos };
      flags.forEach(k => { state[k] = false; });
      let ok = false;
      try { ok = await need(); } catch (e) { console.warn('drive: seeing to himself', e); }
      flags.forEach((k, i) => { state[k] = was[i]; });
      if (!ok) driveNeedAt = driveGameMs() + KEEP_NEED_AGAIN_MS;
      // (back to the same vehicle, however often he has to try)
      state.moodTitle = `Back to the ${driveKeepName(v)}`;
      while (!v.broken && state.vehicles.includes(v) && !state.riding && !(await keloWalkUpTo(v))) { await driveKeepSleep(KEEP_LOOK_MS); if (!vehFramesRunning()) return true; }
      if (v.broken || state.riding || !state.vehicles.includes(v)) return true;
      state.riding = v.id; [state.ridingSpeed, state.ridingMode, state.moodEmoji, state.moodTitle] = seat;
      if (typeof parkReleaseOnMount === 'function') parkReleaseOnMount(v);
      state.botRotY = (v.rotY || 0) + Math.PI / 2;
      await vehClimbIn(v); driveStandStill(); renderVehicles3D();
      return true;
    }
// Poses beside the road for a rig as long as this, all of it off the road, ahead of it and facing as it does: { x, z, h }. None: it stays
function driveRigPlaces(long, half) {
      const p = state.botPos, h = state.botRotY || 0, roads = typeof drvRoads === 'function' ? drvRoads() : null, out = [], here = roads ? drvCell(p.x, p.z) : -1;
      if (here < 0 || !roads[here]) return out;
      const fx = Math.sin(h), fz = Math.cos(h), free = (x, z) => { const i = drvCell(x, z); return i >= 0 && !drvIsRoadNear(roads, { x, z }, half) && !drvBadGround(x, z) && !worldObstacles.some(o => !(o.drawn && obstacleProbe(o, p.x, p.z).d < long) && obstacleProbe(o, x, z).d < half + 0.4); };
      for (const on of [long + 6, long + 14, long + 24]) for (const by of [7, 10, 13]) for (const s of [-1, 1]) {
        const x = p.x + fx * on + fz * by * s, z = p.z + fz * on - fx * by * s;
        let ok = true; for (let d = -long; d <= 4 && ok; d += 2) ok = free(x + fx * d, z + fz * d);
        if (ok) out.push({ x, z, h });
      }
      return out;
    }
// What he can't drive off himself stands across the way he would take, and is his: nobody else moves it
function driveOnlyHeCould(v, bareWay, move) {
      const me = drvSize(v, vehicleMeshes[v.id]), boxes = drvOtherVehicles({ ...me, v }), pts = [{ x: state.botPos.x, z: state.botPos.z }, ...bareWay];
      return (state.vehicles || []).some(o => o.id !== v.id && !(move && driveMayMove(o)) && boxes.some(b => b.v && b.v.id === o.id && pts.some((q, i) => {
        if (!i) return false; const a = pts[i - 1], n = Math.max(1, Math.ceil(Math.hypot(q.x - a.x, q.z - a.z)));
        for (let s = 0; s <= n; s++) if (drvInBox(b, a.x + (q.x - a.x) * s / n, a.z + (q.z - a.z) * s / n, me.half)) return true; return false; })));
    }
// No way there at all, asked a moment ago with everything standing as it does: the same answer, without getting in again
const KEEP_NONE_MS = 60000;
let driveNone = null;
function driveNoneKey(v, to) { return [v.id, Math.round(v.x), Math.round(v.z), Math.round(to.x), Math.round(to.z), (state.vehicles || []).map(q => (q.id === v.id ? '' : `${Math.round(q.x)},${Math.round(q.z)}`)).join('|'), worldObstacles.filter(o => !o.drawn && !o.parkedMachine).length].join(); }
function driveNoneYet(v, to) { return Boolean(driveNone && driveGameMs() - driveNone.at < KEEP_NONE_MS && driveNone.key === driveNoneKey(v, to)); }

// K: { there(): arrived; go(): on to the place from where it stands, false if it has no way there; once: it has tried its own ways already; had: there was a way on this drive; began: Date.now() at its start; move: his own machines may be moved; aside(places): a rig driven to one of these poses, js/vehicles.js, js/rigplan.js }
async function driveKeepOn(v, to, K) {
      const was = state.walkBlocked, title = state.moodTitle, card = `Waiting for a clear way with the ${driveKeepName(v)}`.slice(0, 80);
      const cardOff = () => { if (state.moodTitle === card) state.moodTitle = title; };
      try {
      let best = Infinity, rounds = 0, shutAt = null, looked = '', lookedAt = 0, aside = false, had = K.had, bare = null, waited0 = false, rigAside = false;
      while (state.riding === v.id && !K.there()) {
        const b = state.walkBlocked;
        // (his bike and e-scooter he turns by hand where they have no room, js/vehicles.js driveVehicle)
        if ((v.kind === 'bike' || v.kind === 'scooter') && b && b.at >= K.began && b.why === 'no-room-to-turn') return;
        if (v.broken || (b && b.at >= K.began && b.why === 'out-of-fuel')) return;
        driveStandStill();
        drvState.blockedFor = null;
        const look = await driveWayNow(v, to);
        if (state.riding !== v.id) return;
        if (look !== null) {
          const len = look ? look.len : Math.hypot(to.x - state.botPos.x, to.z - state.botPos.z);
          if (shutAt !== null) { waited0 = true; drvNote('keep-open', { after: Math.round((driveGameMs() - shutAt) / 1000) }); shutAt = null; rounds = 0; best = Infinity; aside = false; cardOff(); state.speechBubble = 'The way is clear again. On we go.'; }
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
          if (!bare && !had) { drvNote('keep-none', { to: [Math.round(to.x), Math.round(to.z)] }); driveNone = { v: v.id, to: { x: to.x, z: to.z }, at: driveGameMs(), key: '' }; state.speechBubble = `There is no way there for the ${driveKeepName(v)}, not even with the roads empty.`; state.moodTitle = `No way there with the ${driveKeepName(v)}`.slice(0, 80); return; }
          shutAt = driveGameMs(); lookedAt = shutAt;
          driveStandsHere(v);
          drvNote('keep-wait', { at: [+state.botPos.x.toFixed(1), +state.botPos.z.toFixed(1)] });
          state.speechBubble = `There's no way through with the ${driveKeepName(v)} just now. I'll wait here and go on as soon as it's clear.`;
          state.moodTitle = card;
          if (typeof renderAllUI === 'function') renderAllUI();
        }
        if (Math.hypot(v.x - state.botPos.x, v.z - state.botPos.z) > 1) driveStandsHere(v);   // (beside the road now)
        const waited = driveGameMs() - shutAt;
        if (!aside && waited > KEEP_ASIDE_MS) {
          aside = true;
          const q = driveAsidePlace(v);
          if (q) { drvNote('keep-aside', { at: [+q.x.toFixed(1), +q.z.toFixed(1)] }); state.targetPos = q; await waitForDriveArrival(40000, 10000); continue; }
        }
        // (a rig that has to wait longer: off the road, forwards)
        if (K.aside && !rigAside && waited > KEEP_RIG_MS) {
          rigAside = true;
          const L = K.long || 12, P = driveRigPlaces(L, K.half || 1.7);
          if (P.length) { drvNote('keep-aside', { rig: true, n: P.length }); await K.aside(P); continue; }
        }
        if (waited > KEEP_MAX_MS) {
          bare = await driveWayNow(v, to, true);
          if (bare && driveOnlyHeCould(v, bare.way, K.move)) { drvNote('keep-own', { after: Math.round(waited / 1000) }); state.speechBubble = 'One of my own machines shuts the only way, and I can\'t drive it off from here.'; return; }
        }
        if (await driveSeeToHimself(v)) { if (state.riding !== v.id) return; state.moodTitle = card; continue; }
        if (K.move && waited > KEEP_OWN_MS) {
          bare = await driveWayNow(v, to, true);
          const o = bare && await driveShutBy(v, bare.way, to);
          if (o) { drvNote('keep-move', { v: o.name }); driveKeepMove = { v: o, way: [{ x: state.botPos.x, z: state.botPos.z }, ...bare.way], room: (vehicleMeshes[v.id] && typeof drvSize === 'function' ? drvSize(v, vehicleMeshes[v.id]).half : 1.6) + 1 }; return; }
        }
        // (looked at again when something has moved, or every 10 s)
        for (;;) {
          await driveKeepSleep(KEEP_LOOK_MS);
          if (state.riding !== v.id || !vehFramesRunning()) return;
          const sign = (typeof obstacleSignature === 'function' ? obstacleSignature() : '') + (state.vehicles || []).map(q => (q.id === v.id ? '' : `${Math.round(q.x)},${Math.round(q.z)}`)).join('|');
          if (sign !== looked || driveGameMs() - lookedAt > KEEP_AGAIN_MS) { looked = sign; lookedAt = driveGameMs(); break; }
        }
      }
      } finally { cardOff(); }
    }
// A leg that is not driven by driveVehicle (js/trips.js tripDrive): is the way shut by what may drive off again? Then he waits as above. True: it was
// shut and is open now, on with the leg; false: not that, or he is not in it any more
async function driveWaitOpen(v, to) {
      const type = v && vehicleTypeFor(v.name);
      if (!type || !/^(land|snow)$/.test(type.mode) || state.riding !== v.id || (await driveWayNow(v, to)) !== null || !(await driveWayNow(v, to, true))) return false;
      let open = false;
      await driveKeepOn(v, to, { there: () => open, began: Date.now(), move: false, had: true, go: async () => { open = true; } });
      return open && state.riding === v.id;
    }
// His own machine out of the way: home to its place, or beside the road. Called with nobody at a wheel
// way: [{ x, z }], what he takes it out of the way of, with so much room to either side
function driveClearPlace(o, way, room) {
      if (typeof drvOpenSpotNear !== 'function' || typeof drvRoads !== 'function') return null;
      const roads = drvRoads(), m = vehicleMeshes[o.id], me = m && drvSize(o, m), off = room + (me ? me.len / 2 : 2);
      const near = q => way.some((b, i) => { if (!i) return false; const a = way[i - 1], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(q.x - a.x - dx * t, q.z - a.z - dz * t) < off; });
      for (const r of [9, 12, 16, 22]) for (let a = 0; a < 16; a++) {
        const q = { x: o.x + Math.cos(a / 8 * Math.PI) * r, z: o.z + Math.sin(a / 8 * Math.PI) * r };
        if (drvCell(q.x, q.z) < 0 || near(q) || drvIsRoadNear(roads, q, 3)) continue;
        const s = drvOpenSpotNear(o, q, 0.1);
        if (s) return s;
      }
      return null;
    }
async function driveOutOfWay(o, way = null, room = 2.6) {
      const bay = typeof homeBayFor === 'function' ? homeBayFor(o) : null, name0 = `Taking the ${driveKeepName(o)} out of the way`, from = { x: o.x, z: o.z }, name = driveKeepName(o);
      state.speechBubble = `The ${name} shuts the only way there. I'll drive it out of the way.`;
      if (typeof renderAllUI === 'function') renderAllUI();
      const gone = () => Math.hypot(o.x - from.x, o.z - from.z) > 6;
      if (bay && Math.hypot(bay.x - o.x, bay.z - o.z) > 6) await driveVehicleRun(o, { x: bay.x, z: bay.z }, name0, { rotY: bay.rotY, ownPower: true, oneOf: true });
      // (no way home for it, or it stands there: clear of the way then. His bike in its own place shut the lane to the meadow for the dump truck, and the
      // trip was given up)
      const by = !gone() && !state.riding ? (way && driveClearPlace(o, way, room)) || driveAsidePlace(o, o) : null;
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
