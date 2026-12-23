// Kelo-bot-1 — js/northpallets.js
// Empty pallets in the big hangar (BUG-180): its own forklift's pallet stood in parking 4 out of nothing. Now a stack of
// empties stands against its back wall between parking 4 and 5, as the Workshop's does under the racking
// (js/emptypallets.js), and each is one thing from there and back: off the top to parking 4, loaded there by hand, to the
// build in bay 3 or 4, and empty again onto the stack. Before the big hangar has a forklift of its own, the Workshop's
// takes back what it left there, down the haul road.
// They are the forklift's own pallets (state.workshop.ownPallets); one on the stack has stack: 'north' in its record.
// Loaded after js/emptypallets.js.

const FL_NORTH_STACK = { x: 8.5, z: -13.9, first: 3, most: 8 };   // (hangar-local; first: how many come with the forklift)
const FL_PALLET_H = FL_PALLET_DECK * FORKLIFT_SCALE;

function flNorthIn(x, z) { const H = NORTH_HANGAR; return Math.abs(x - H.x) < H.w / 2 && Math.abs(z - H.z) < H.d / 2; }
function flNorthY() { return WORKSHOP_PAD_Y + 0.12; }
function flNorthPlaceAt(w) { const S = WORKSHOP_SITE, ry = -Math.PI / 2; return { ...flLoadAt(flPoseForLoad({ x: w.x - S.x, z: w.z - S.z }, ry)), ry }; }
// Where the stack stands, and where one waits for its load in parking 4 (Workshop-local, on the planner's grid)
function flNorthStackAt() { return flNorthPlaceAt(northHangarToWorld(FL_NORTH_STACK.x, FL_NORTH_STACK.z)); }
function flNorthStage() { const b = northHangarBays('parking').find(q => q.key === 'park4'); return flNorthPlaceAt({ x: b.x, z: b.z - 0.6 }); }
function flNorthOwn() { return flOwnPallets().filter(o => o.parent === scene && flNorthIn(o.position.x, o.position.z)); }
// The stack's pallets, from the bottom up
function flNorthStack() { return flOwnPallets().filter(o => o.parent === scene && o.userData.rec && o.userData.rec.stack === 'north').sort((a, b) => a.position.y - b.position.y); }
// The others that stand there, for the planner (the stack is among the world's obstacles: js/forklift.js flStoreWorldSync)
function flNorthStanding(but = null) {
      const T = flNorthStage(), S = WORKSHOP_SITE;
      return flNorthOwn().filter(o => o !== but && !(o.userData.rec && o.userData.rec.stack) && Math.hypot(o.position.x - S.x - T.x, o.position.z - S.z - T.z) > 0.8)
        .map(o => ({ x: o.position.x, z: o.position.z, r: FL_SIZE.loadHalf.x, flWhat: 'a pallet that stands there' }));
    }
// They come with the hangar's forklift, once: put there while nobody looks (at: before anything is drawn, after a load)
function flNorthStackFirst(unseen = false) {
      const v = theNorthForklift(), w = state.workshop, S = WORKSHOP_SITE;
      if (!v || !v.setUp || !w || w.northStackAt || typeof scene === 'undefined' || !scene) return false;
      const T = flNorthStackAt(), y = flNorthY(), at = { x: S.x + T.x, y: y + 0.4, z: S.z + T.z };
      if (!unseen && flSpotSeen(at)) return false;
      for (let i = 0; i < FL_NORTH_STACK.first; i++) {
        const o = flOwnMake({ what: FL_EMPTY, x: at.x, y: y + i * FL_PALLET_H, z: at.z, ry: T.ry });
        flOwnStands(o, FL_EMPTY, { stack: 'north' });
      }
      w.northStackAt = Date.now();
      flStoreWorldSync();
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      return true;
    }
if (typeof perfEvery === 'function') perfEvery(5000, () => flNorthStackFirst());

// Where it drives home to: its place at the charger, also when this run began where it had waited (v.waits, in the save)
function flAwayFrom(v, start) { return v.waits && Number.isFinite(v.waits.x) ? { ...v.waits } : start; }
// The two ends it can be taken from, the one nearer to where the truck comes from first (a way that is not there takes long to rule out)
function flEnds(o, from) {
      const S = WORKSHOP_SITE, at = { x: o.position.x - S.x, z: o.position.z - S.z }, d = p => Math.hypot(p.x - from.x, p.z - from.z);
      return [0, Math.PI].map(a => flPoseForLoad(at, flHeading(o.rotation.y + a) * Math.PI / 2)).sort((a, b) => d(a) - d(b));
    }
// One of them from where it stands to `to` { x, z, ry, y, stack }, with the hangar's own forklift. On and off the stack only
// the rest of the stack is no obstacle: the forks go in over it
async function flNorthMovePlan(v, o, to, words) {
      const mesh = vehicleMeshes[v.id], S = WORKSHOP_SITE, here = { x: mesh.position.x - S.x, z: mesh.position.z - S.z, ry: mesh.rotation.y };
      const start = flSnap(here, flHeading(here.ry) * Math.PI / 2), from = { x: o.position.x - S.x, z: o.position.z - S.z }, fromStack = Boolean(o.userData.rec && o.userData.rec.stack);
      const all = [...flWorldObstacles(v), ...flNorthStanding(o)], open = all.filter(q => !q.flStack), last = r => r.poses[r.poses.length - 1];
      const hit = (list, loaded) => { const w = flWorldPrep(list); return q => forkliftWorldHit(q, w, loaded, flNorthFloor); };
      const back = (p, d) => { const f = flFwd(p.ry); return { x: p.x - f.x * d, z: p.z - f.z * d, ry: p.ry }; };
      let why = '';
      for (const pick of flEnds(o, start)) {
        const near = fromStack ? open : all;
        const toPick = await flLegIn(null, start, pick, [], hit(near, false));
        if (toPick.fail) { why = why || `to the empty pallet: ${toPick.fail}`; continue; }
        const out = forkliftBackOut(pick, 2.75, [], true, hit(near, true));   // (clear of what stood round it, so it can turn)
        if (out.fail) { why = why || `backing out with it: ${out.fail}`; continue; }
        const drop = flPoseForLoad(to, to.ry), pre = back(drop, 2.75);
        const toPre = await forkliftLeg(null, last(out), pre, [], true, hit(all, true));
        if (toPre.fail) { why = why || `with it to ${words.place}: ${toPre.fail}`; continue; }
        const e = last(toPre), inn = [], there = to.stack ? open : all;
        for (let i = 1; i <= 11; i++) inn.push({ x: e.x + (drop.x - e.x) * i / 11, z: e.z + (drop.z - e.z) * i / 11, ry: e.ry });
        const at = hit(there, true), bad = inn.map(at).find(Boolean) && (typeof lsReady === 'function' && lsReady() ? inn.map(flTightly(at)).find(Boolean) : true) && inn.map(at).find(Boolean);   // (as on the way in to take it: the narrow room where the wide one is not there)
        if (bad) { why = why || `in to ${words.place}: ${bad}`; continue; }
        const away = forkliftBackOut(drop, 2.0 + FL_MARGIN + 0.25, [], false, hit(there, false));
        if (away.fail) { why = why || `backing off it: ${away.fail}`; continue; }
        const home = await forkliftLeg(null, last(away), flAwayFrom(v, start), [], false, hit(to.stack ? all : [...all, { x: S.x + to.x, z: S.z + to.z, r: FL_SIZE.loadHalf.x, flWhat: 'the pallet' }], false));
        if (home.fail) { why = why || `back to the charger: ${home.fail}`; continue; }
        // (it is loaded next, from beside it, and taken on from there: the truck waits behind it, not at its charger 20 m away)
        return { start, waits: to.stack ? null : flAwayFrom(v, start), here, stage: from, from: words.from, drop: { x: to.x, z: to.z }, pallet: o, floorY: flNorthY(), charger: forkliftNorthChargerGroup, place: 'his big hangar', about: words.about, legs: [
          { kind: 'drive', poses: [here, ...toPick.poses], loaded: false, say: `To the empty pallet ${words.from}`, outside: true },
          { kind: 'lift', say: 'Picking up the empty pallet' },
          { kind: 'back', poses: out.poses, loaded: true, say: 'Backing out with the empty pallet', outside: true },
          { kind: 'drive', poses: [...toPre.poses, ...inn], loaded: true, say: `To ${words.place} with the empty pallet`, outside: true },
          { kind: 'lower', y: to.y, what: FL_EMPTY, unrecorded: true, onDown: () => { if (to.stack) { o.userData.rec.stack = 'north'; flStoreWorldSync(); } }, say: `Setting the empty pallet down ${to.stack ? 'on the stack' : `in ${words.place}`}` },
          { kind: 'back', poses: away.poses, loaded: false, say: 'Backing away from the pallet', outside: true },
          ...(to.stack ? [{ kind: 'drive', poses: home.poses, loaded: false, say: 'Back to the charger', outside: true }] : [])
        ],
        diaryText: (pl, tv) => `Dear Diary, I drove an empty pallet to ${words.place} with the big hangar's forklift. Battery at ${Math.round(tv.charge)}%.`,
        doneSay: () => [`Forklift: the empty pallet is ${to.stack ? 'on' : 'in'} ${words.place}`.slice(0, 80), words.done] };
      }
      return { fail: why };
    }
function flNorthMove(o, stack) {
      const T = stack ? flNorthStackAt() : flNorthStage(), from = o.userData.rec && o.userData.rec.stack ? 'on the stack by the back wall' : 'beside the build';
      const to = { ...T, stack, y: flNorthY() + (stack ? flNorthStack().length * FL_PALLET_H : 0) };
      flOwnStrip(o);
      return forkliftNorthCarry(null, { name: 'empty pallet' }, (site, v) => flNorthMovePlan(v, o, to, stack
        ? { from, place: 'the stack by the back wall', about: 'The empty pallet goes back on the stack by the back wall.', done: 'The empty pallet is back on the stack.' }
        : { from, place: 'parking 4', about: 'An empty pallet to parking 4, to load it there.', done: 'An empty pallet stands in parking 4, ready to load.' }), { what: 'empty pallet', failSay: 'It has to wait.' });
    }
// The hangar's own forklift, when it can go now
function flNorthTruck() { const v = theNorthForklift(); return v && v.setUp && state.workshop && state.workshop.northStackAt && forkliftCharge(v) >= 25 ? v : null; }
// Those left beside a build there whose goods are built in
function flNorthUsed() { return flNorthOwn().filter(o => !o.userData.rec.stack && flOwnUsedUp(o)); }

// He needs an empty one in parking 4: the one standing there, else one left beside a build, else the top of the stack
async function flNorthReady() {
      const T = flNorthStage(), S = WORKSHOP_SITE, there = () => flOwnAt(S.x + T.x, S.z + T.z, flNorthY());
      if (there()) return true;
      if (flFetchWaits('north')) return false;
      const o = flNorthUsed()[0] || flNorthStack().pop();
      if (!o) { flAskPallets(); return flFetchDone('north', false, 'there is none in the big hangar'); }
      const ok = (await flNorthMove(o, false)) && Boolean(there());
      return flFetchDone('north', ok, forkliftNorthCarry.why || (workshopTrip.forkliftPlan && workshopTrip.forkliftPlan.fail) || flStopped);
    }
// The goods onto it by hand, from its side
async function flNorthLoad(what) {
      const T = flNorthStage(), S = WORKSHOP_SITE, o = flOwnAt(S.x + T.x, S.z + T.z, flNorthY());
      if (!o) return false;
      let at = false;
      for (const s of [1, -1]) {
        const p = { x: S.x + T.x + s * (FL_SIZE.loadHalf.z + 0.7), z: S.z + T.z };
        state.moodTitle = `To the pallet with the ${what}`.slice(0, 80);
        state.targetPos = { ...p };
        await waitForArrival(60000);
        if ((at = Math.hypot(state.botPos.x - p.x, state.botPos.z - p.z) < 1)) break;
      }
      if (!at) return false;
      state.botRotY = Math.atan2(o.position.x - state.botPos.x, o.position.z - state.botPos.z);
      state.moodTitle = `Loading the ${what} onto the pallet`.slice(0, 80);
      state.speechBubble = `Putting the ${what} on the pallet in parking 4 for the forklift.`;
      if (typeof renderAllUI === 'function') renderAllUI();
      if (o.userData.rec.what !== what) { flPalletGoods(o, what); flOwnStands(o, what); }
      await new Promise(r => setTimeout(r, 1500));
      return true;
    }
if (typeof forkliftNorthCarry === 'function') {
  const northBaseCarry = forkliftNorthCarry;
  forkliftNorthCarry = Object.assign(async function (p, sub, planFn = forkliftNorthPlan, opts = {}) {
      const v = theNorthForklift(), run = () => northBaseCarry(p, sub, planFn, opts);
      const can = v && v.setUp && !forkliftBusy && vehicleMeshes[v.id] && forkliftCharge(v) >= 15 && !(typeof readyToOperate === 'function' && !readyToOperate(v.name, v));
      if (planFn !== forkliftNorthPlan || !can || !state.workshop.northStackAt) return run();
      const what = opts.what || `${String(sub.name || 'build').toLowerCase()} parts`;
      if (!(await flNorthReady()) || !(await flNorthLoad(what))) return false;
      return run();
    }, { why: null });
}

// One left in the big hangar, with the Workshop's forklift: up the haul road, down again with it and in at the rear door to
// parking bay 1 (js/emptypallets.js takes it on from there). Legs as js/forklift.js forkliftHaulPlan's, the other way round
async function flNorthBackPlan(site, v, o) {
      const mesh = vehicleMeshes[v.id], S = WORKSHOP_SITE, here = { x: mesh.position.x - S.x, z: mesh.position.z - S.z, ry: mesh.rotation.y };
      const start = flSnap(here, flHeading(here.ry) * Math.PI / 2), T = flBayStage(), last = r => r.poses[r.poses.length - 1];
      wsContentsCache.t = -1e9;
      const base = weldForkObstacles().filter(c => !(c.lift && !(workshopTrip.liftY > 0.05))), world = flWorldPrep([...flWorldObstacles(v), ...flNorthStanding(o)]);
      const inside = flPrep(base), both = loaded => q => forkliftPoseHit(q, inside, loaded) || (workshopAreaAt(S.x + q.x, S.z + q.z) ? null : forkliftWorldHit(q, world, loaded));
      const north = loaded => q => forkliftWorldHit(q, world, loaded, flNorthFloor);
      if (base.some(c => Math.hypot(c.x - T.x, c.z - T.z) < c.r + FL_SIZE.loadHalf.x)) return { fail: 'parking bay 1 is not clear' };
      const road = flHaulRoadPose(0), out = await forkliftLeg(site, start, road, [], false, both(false));
      if (out.fail) return { fail: `out of the rear door: ${out.fail}` };
      const up = flHaulRoad(v, road, false, world);
      if (up.fail) return up;
      const atDoor = flSnap(last(up), last(up).ry), from = { x: o.position.x - S.x, z: o.position.z - S.z }, H = NORTH_HANGAR;
      let toPick = null, off = null, why = 'no way in the big hangar to it';
      for (const pick of flEnds(o, atDoor)) {
        const t = await flLegIn(site, atDoor, pick, [], north(false));
        if (t.fail) { why = `to the empty pallet: ${t.fail}`; continue; }
        const b = forkliftBackOut(pick, 2.0, [], true, north(true));
        if (b.fail) { why = `backing out with it: ${b.fail}`; continue; }
        toPick = t; off = b; break;
      }
      if (!toPick) return { fail: why };
      const doorOut = flSnap({ x: up.doorOut.x - S.x, z: up.doorOut.z - S.z + FL_SIZE.axle }, -Math.PI / 2);
      const toDoor = await forkliftLeg(site, last(off), doorOut, [], true, north(true));
      if (toDoor.fail) return { fail: `out of the big hangar with it: ${toDoor.fail}` };
      const down = flPosesAlong(doorOut, [...up.pts.slice(0, -1).reverse(), flAxle(road)], Math.PI, q => forkliftWorldHit(q, world, true));
      if (down.fail) return { fail: `down the haul road: ${down.fail}` };
      for (const ry of [flHeading(T.ry) * Math.PI / 2, flHeading(T.ry + Math.PI) * Math.PI / 2]) {
        const bay = flPoseForLoad(T, ry), at = flLoadAt(bay), d = { x: T.x - at.x, z: T.z - at.z };
        const toBay = await forkliftLeg(site, flSnap(last(down), Math.PI), bay, [], true, both(true));
        if (toBay.fail) { why = `in to parking bay 1: ${toBay.fail}`; continue; }
        const away = forkliftBackOut(bay, 2.0 + FL_MARGIN + 0.25, base, false);
        if (away.fail) { why = `backing off in parking bay 1: ${away.fail}`; continue; }
        const home = await forkliftLeg(site, last(away), start, [...base, { x: T.x, z: T.z, r: FL_SIZE.loadHalf.x }], false);
        if (home.fail) { why = `back to the charger: ${home.fail}`; continue; }
        return { start, here, stage: from, from: 'the big hangar', drop: T, place: 'his Workshop', pallet: o, about: 'The empty pallet in the big hangar comes back to the Workshop.', legs: [
          { kind: 'drive', poses: [here, ...out.poses], loaded: false, say: 'Out of the rear door onto the forklift road', outside: true },
          { kind: 'drive', poses: up.poses, loaded: false, say: 'Up the haul road to the big hangar', outside: true },
          { kind: 'drive', poses: toPick.poses, loaded: false, say: 'In at the back door to the empty pallet', outside: true },
          { kind: 'lift', say: 'Picking up the empty pallet' },
          { kind: 'back', poses: off.poses, loaded: true, say: 'Backing out with the empty pallet', outside: true },
          { kind: 'drive', poses: toDoor.poses, loaded: true, say: 'Out of the big hangar with the empty pallet', outside: true },
          { kind: 'drive', poses: down.poses, loaded: true, say: 'Down the haul road with the empty pallet', outside: true },
          { kind: 'drive', poses: flEaseTo(toBay.poses, d), loaded: true, say: 'In at the rear door to parking bay 1', outside: true },
          { kind: 'lower', what: FL_EMPTY, unrecorded: true, say: 'Setting the empty pallet down in parking bay 1' },
          { kind: 'back', poses: away.poses, loaded: false, say: 'Backing away from the pallet' },
          { kind: 'drive', poses: home.poses, loaded: false, say: 'Back to the charger' }
        ],
        diaryText: (pl, tv) => `Dear Diary, I fetched an empty pallet back from the big hangar with the forklift. Battery at ${Math.round(tv.charge)}%.`,
        doneSay: () => ['Forklift: an empty pallet in parking bay 1', 'The empty pallet from the big hangar stands in parking bay 1.'] };
      }
      return { fail: why };
    }
