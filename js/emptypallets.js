// Kelo-bot-1 — js/emptypallets.js
// Empty pallets (BUG-180). They stand in one stack on the floor under the wing's pallet racking (js/weldcrane.js WELD_SPARES,
// state.weldSetup.pallets of them), for the Welding Studio and for the forklift's runs alike. Before a run that needs one
// he drives the top one to parking bay 1 and loads it there; what he carried away on it is used up later, and the empty
// pallet comes back: to bay 1 when the next load needs it, or onto the stack. One always stays for the welding.
// A pallet of this kind (userData.own) is one thing from the stack and back: it stands where it was set down, in the save
// (state.workshop.ownPallets), and is never made or taken away in between.
// Loaded after js/forklift.js and js/weldcrane.js, before js/cratepad.js.

const FL_EMPTY = 'an empty pallet';
const FL_STACK_KEEP = 1;                 // (left on the stack for the welding)
// Runs for an empty one that did not come off, one after another, in his Workshop and in the big hangar. After three he
// leaves it for a while, says so on the job's card, and tries again: a pallet is never made up instead
const FL_FETCH_TRIES = 3, FL_FETCH_REST_MS = 5 * 60000;
const flFetch = { shop: { fails: 0, rests: 0, until: 0, why: '' }, north: { fails: 0, rests: 0, until: 0, why: '' } };
function flFetchWaits(k) { return Date.now() < flFetch[k].until; }
function flFetchDone(k, ok, why = '') {
      const F = flFetch[k];
      if (ok) Object.assign(F, { fails: 0, rests: 0, until: 0, why: '' });
      else { F.why = String(why || ''); if (++F.fails >= FL_FETCH_TRIES) Object.assign(F, { fails: 0, rests: F.rests + 1, until: Date.now() + FL_FETCH_REST_MS }); }
      return Boolean(ok);
    }
// A build waits for one until he has rested from it twice; then the parts go by hand, piece by piece (null: it does not wait)
function flFetchHolds(k) { return flFetch[k].rests < 2 ? flFetchText(k) : null; }
// What the card says while a job waits for one (null: none does)
function flFetchText(k = null) {
      if (!k) return flFetchText('shop') || flFetchText('north');
      const F = flFetch[k], min = Math.max(1, Math.ceil((F.until - Date.now()) / 60000));
      if (!F.fails && !flFetchWaits(k)) return null;
      return `an empty pallet for the forklift (${F.why ? `${F.why}; ` : ''}${flFetchWaits(k) ? `tried ${FL_FETCH_TRIES} times, again in about ${min} minute${min === 1 ? '' : 's'}` : 'he tries again'})`;
    }

function flStackOn() { return typeof weldRig !== 'undefined' && Boolean(weldRig.built && weldRig.group) && typeof weldSparesNow === 'function' && weldSpareRoom(); }
function flStackSpot() { const S = WORKSHOP_SITE; return { x: WELD_STUDIO.x - S.x + WELD_SPARES[0].x, z: WELD_STUDIO.z - S.z + WELD_SPARES[0].z }; }
function flStackTop() { return weldSparesNow().sort((a, b) => b.position.y - a.position.y)[0] || null; }
// (a run that starts with a crate where it stands has that place for its source instead of bay 1: flCrateRun)
let flSourceNow = null;
const flBaySpots = forkliftPartsSpots;
forkliftPartsSpots = function (p) { const r = flBaySpots(p); return flSourceNow ? { ...r, sources: [flSourceNow] } : r; };
// Where a pallet stands in parking bay 1 for the runs (local), as their first source has it
function flBayStage() {
      const src = flBaySpots({ id: 'north-delivery', site: {} }).sources[0], pick = flPoseForLoad(src, src.ry);
      return { ...flLoadAt(pick), ry: pick.ry };
    }

// --- The pallets that are out ------------------------------------------------------------------------------
function flOwnRecs() {
      const w = state.workshop = state.workshop || {};
      if (!Array.isArray(w.ownPallets)) w.ownPallets = [];
      return w.ownPallets;
    }
const flOwnDrawn = new Set();
function flOwnPallets() {
      for (const o of flOwnDrawn) if (!o.parent) flOwnDrawn.delete(o);
      return [...flOwnDrawn];
    }
function flOwnAt(x, z, y = null, r = 0.8) {
      return flOwnPallets().find(o => o.parent === scene && Math.hypot(o.position.x - x, o.position.z - z) < r && (y === null || Math.abs(o.position.y - y) < 1)) || null;
    }
function flOwnInBay() { const T = flBayStage(), S = WORKSHOP_SITE; return flOwnAt(S.x + T.x, S.z + T.z, wsGroup.position.y + WS_F1); }
// What stands on a pallet: its load's own meshes, after the pallet's eight
function flPalletGoods(o, what, sheet = null) {
      o.children.slice(8).forEach(c => { o.remove(c); if (c.geometry && !(c.userData && c.userData.sharedGeometry)) c.geometry.dispose(); });
      const m = palletModel(what, sheet ? { sheet } : {});
      if (!m.userData.skid) m.children.slice(8).forEach(c => o.add(c));
      return o;
    }
function flOwnMake(rec) {
      const o = palletModel(FL_EMPTY);
      o.scale.setScalar(FORKLIFT_SCALE);
      if (rec.what !== FL_EMPTY) flPalletGoods(o, rec.what, rec.sheet || null);
      Object.assign(o.userData, { isPallet: true, own: true, rec });
      o.position.set(rec.x, rec.y, rec.z);
      o.rotation.y = Number.isFinite(rec.ry) ? rec.ry : 0;
      scene.add(o);
      flOwnDrawn.add(o);
      return o;
    }
// Set down there now, with that on it: its record
function flOwnStands(o, what, more = {}) {
      const recs = flOwnRecs(), i = recs.indexOf(o.userData.rec), sh = o.children[8] && o.children[8].userData && o.children[8].userData.sheet;
      const rec = { what: o.children.length > 8 ? what : FL_EMPTY, x: o.position.x, y: o.position.y, z: o.position.z, ry: o.rotation.y, at: Date.now(), ...(sh ? { sheet: { ...sh } } : {}), ...more };
      if (i >= 0) recs.splice(i, 1, rec); else recs.push(rec);
      o.userData.rec = rec;
      return rec;
    }
// After a reload they stand where they stood. (one with a sheet may be drawn already, js/forklift.js flRestoreSheetPallets)
function flOwnRestore() {
      if (typeof scene === 'undefined' || !scene || !wsGroup) return 0;
      let n = 0;
      const w = flOwnRecs();
      w.splice(0, w.length, ...w.filter(r => r && Number.isFinite(r.x) && Number.isFinite(r.y) && Number.isFinite(r.z)));
      const T = flBayStage(), S = WORKSHOP_SITE;
      w.forEach(r => {
        if (flOwnPallets().some(o => o.userData.rec === r)) return;
        const there = scene.children.find(o => o.userData && o.userData.isPallet && !o.userData.own && Math.hypot(o.position.x - r.x, o.position.z - r.z) < 0.3 && Math.abs(o.position.y - r.y) < 0.5);
        const o = there || flOwnMake(r);
        if (there) { Object.assign(there.userData, { own: true, rec: r }); flOwnDrawn.add(there); }
        if (!r.part && Math.hypot(r.x - S.x - T.x, r.z - S.z - T.z) < 0.3) { o.userData.waitingAt = { x: T.x, z: T.z }; forkliftPartsPallet = o; }
        n++;
      });
      return n;
    }
if (typeof buildWorkshop3D === 'function') {
  const baseBuildWorkshopOwn = buildWorkshop3D;
  buildWorkshop3D = function (...a) {
    const r = baseBuildWorkshopOwn(...a);
    try { flOwnRestore(); flNorthStackFirst(true); } catch (e) { console.warn('empty pallets', e); }
    return r;
  };
}

// Is it done with? Not one that waits loaded in bay 1, holds a sheet or a finished part, or whose goods the machine or the
// build it was brought to has not worked on yet
function flOwnUsedUp(o) {
      const r = o.userData.rec, w = workshopState();
      if (!r || o.parent !== scene) return false;
      if (r.stack) return false;   // (it stands on the big hangar's stack: js/northpallets.js)
      if (r.what === FL_EMPTY) return true;
      if (r.part || r.sheet || o.userData.waitingAt) return false;
      if (r.build) return !(state.buildProjects || []).some(p => p && p.id === r.build && p.bom && Array.isArray(p.bom.subs) && p.status !== 'abandoned' && p.bom.subs.some(q => q.forked && (q.stepsDone || 0) < q.steps.length));
      if (r.pd) {
        const pd = northBuildingPD().find(q => q.key === r.pd), at = k => (WORKSHOP_MACHINES[k] && WORKSHOP_MACHINES[k].pdAt) || k;
        if ((w.downWait || []).some(d => d && d.pd === r.pd)) return false;
        return Boolean(pd) && [...(w.log || []), ...(w.cycles || []).map(c => ({ key: c.key, at: c.startAt }))].some(l => l && at(l.key) === pd.machine && l.at > r.at);
      }
      return false;
    }
// (the goods off a used-up one while nobody looks)
function flOwnStrip(o) {
      if (o.children.length > 8) flPalletGoods(o, FL_EMPTY);
      if (o.userData.rec) { o.userData.rec.what = FL_EMPTY; delete o.userData.rec.build; }
    }
if (typeof perfEvery === 'function') perfEvery(4000, () => { if (!forkliftBusy) flOwnPallets().forEach(o => { if (o.children.length > 8 && !flSeen(o) && flOwnUsedUp(o)) flOwnStrip(o); }); });

// --- The runs ------------------------------------------------------------------------------------------------
// The poses' end moved by d, eased in over the last 3 units (from the planner's grid to exactly where it is to stand)
function flEaseTo(poses, d) {
      let run = 0;
      const out = poses.slice();
      for (let i = poses.length - 1; i >= 0; i--) {
        const k = Math.max(0, 1 - run / 3), e = k * k * (3 - 2 * k);
        out[i] = { ...poses[i], x: poses[i].x + d.x * e, z: poses[i].z + d.z * e };
        if (i) run += Math.hypot(poses[i].x - poses[i - 1].x, poses[i].z - poses[i - 1].z);
      }
      return out;
    }
// The top one of the stack to bay 1 (pallet: it), or one that stands empty in bay 1 back onto the stack (back: true). On the
// stack they lie with their long side to the aisle, so across the forks; the runs take one in bay 1 from its short side
async function flEmptyPlan(site, v, pallet, back = false) {
      const mesh = vehicleMeshes[v.id], S = WORKSHOP_SITE, N = Math.PI / 2, T = flBayStage(), K = flStackSpot();
      const here = { x: mesh.position.x - S.x, z: mesh.position.z - S.z, ry: mesh.rotation.y }, start = flSnap(here, flHeading(here.ry) * Math.PI / 2);
      wsContentsCache.t = -1e9;
      const base = weldForkObstacles(), half = { ...FL_SIZE.loadHalf }, last = r => r.poses[r.poses.length - 1], off = (a, b) => ({ x: a.x - b.x, z: a.z - b.z });
      if (!back && base.some(c => Math.hypot(c.x - T.x, c.z - T.z) < c.r + half.x)) return { fail: 'parking bay 1 is not clear' };
      const atStack = flPoseForLoad(K, N), stackOff = off(K, flLoadAt(atStack));
      let why = '';
      if (back && weldSparesNow().length >= WELD_SPARES.length) return { fail: 'the stack is full' };
      FL_SIZE.loadHalf = { x: half.z, z: half.x };
      try {
        const out = forkliftBackOut(atStack, 2.0, base, true);
        if (out.fail) return { fail: `at the stack: ${out.fail}` };
        for (const ry of [Math.PI, 0]) {
          const bay = flPoseForLoad(T, ry), bayOff = off(T, flLoadAt(bay)), set = [...base, { x: T.x, z: T.z, r: half.x }];
          if (!back) {
            const toPick = await forkliftLeg(site, start, atStack, base, false);
            if (toPick.fail) { why = `to the stack: ${toPick.fail}`; continue; }
            const toBay = await forkliftLeg(site, last(out), bay, base, true);
            if (toBay.fail) { why = `to parking bay 1: ${toBay.fail}`; continue; }
            const away = forkliftBackOut(bay, 2.0 + FL_MARGIN + 0.25, base, false);
            if (away.fail) { why = `backing off in parking bay 1: ${away.fail}`; continue; }
            const home = await forkliftLeg(site, last(away), start, set, false);
            if (home.fail) { why = `back to the charger: ${home.fail}`; continue; }
            return { start, here, stage: flLoadAt(atStack), from: 'the stack under the pallet racking', drop: T, place: 'his Workshop', pallet, about: 'The top pallet off the stack under the racking, and to parking bay 1 with it.', legs: [
              { kind: 'drive', poses: [here, ...flEaseTo(toPick.poses, stackOff)], loaded: false, say: 'To the stack of empty pallets' },
              { kind: 'lift', say: 'Taking the top pallet off the stack' },
              { kind: 'back', poses: out.poses, loaded: true, say: 'Backing out with the empty pallet' },
              { kind: 'drive', poses: flEaseTo(toBay.poses, bayOff), loaded: true, say: 'To parking bay 1 with the empty pallet' },
              { kind: 'lower', what: FL_EMPTY, unrecorded: true, onDown: () => flStackTaken(pallet, T), say: 'Setting the empty pallet down in parking bay 1' },
              { kind: 'back', poses: away.poses, loaded: false, say: 'Backing away from the pallet' },
              { kind: 'drive', poses: home.poses, loaded: false, say: 'Back to the charger' }
            ],
            diaryText: (pl, tv) => `Dear Diary, I took the top pallet off the stack in the wing and drove it to parking bay 1 with the forklift, to load it there. Battery at ${Math.round(tv.charge)}%.`,
            doneSay: () => ['Forklift: an empty pallet in parking bay 1', 'An empty pallet stands in parking bay 1, ready to load.'] };
          }
          const toBay = await flLegIn(site, start, bay, base);
          if (toBay.fail) { why = `to the empty pallet: ${toBay.fail}`; continue; }
          const away = forkliftBackOut(bay, 2.0, base, true);
          if (away.fail) { why = `backing out with the empty pallet: ${away.fail}`; continue; }
          const toStack = await forkliftLeg(site, last(away), last(out), base, true);
          if (toStack.fail) { why = `to the stack: ${toStack.fail}`; continue; }
          const e = last(toStack), inn = [];
          for (let i = 1; i <= 8; i++) inn.push({ x: e.x + (atStack.x - e.x) * i / 8, z: e.z + (atStack.z - e.z) * i / 8, ry: e.ry });
          const clear = forkliftBackOut(atStack, 2.0, base, false);
          if (clear.fail) { why = `backing off the stack: ${clear.fail}`; continue; }
          const home = await forkliftLeg(site, last(clear), start, base, false);
          if (home.fail) { why = `back to the charger: ${home.fail}`; continue; }
          return { start, here, stage: T, from: 'parking bay 1', drop: K, place: 'his Workshop', pallet, about: 'The empty pallet in parking bay 1 goes back on the stack under the racking.', legs: [
            { kind: 'drive', poses: [here, ...flEaseTo(toBay.poses, bayOff)], loaded: false, say: 'To the empty pallet in parking bay 1' },
            { kind: 'lift', say: 'Picking up the empty pallet' },
            { kind: 'back', poses: away.poses, loaded: true, say: 'Backing out with the empty pallet' },
            { kind: 'drive', poses: flEaseTo([...toStack.poses, ...inn], stackOff), loaded: true, say: 'To the stack under the racking with the empty pallet' },
            { kind: 'lower', y: weldLocal(0, WELD_SPARES[weldSparesNow().length].h, 0).y, what: FL_EMPTY, unrecorded: true, onDown: () => flStackPut(pallet), say: 'Setting the empty pallet on the stack' },
            { kind: 'back', poses: clear.poses, loaded: false, say: 'Backing away from the stack' },
            { kind: 'drive', poses: home.poses, loaded: false, say: 'Back to the charger' }
          ],
          diaryText: (pl, tv) => `Dear Diary, I put an empty pallet back on the stack in the wing with the forklift. Battery at ${Math.round(tv.charge)}%.`,
          doneSay: () => ['Forklift: the empty pallet is back on the stack', 'The empty pallet is back on the stack under the racking.'] };
        }
        return { fail: why };
      } finally { FL_SIZE.loadHalf = half; }
    }
// Off the stack and standing in bay 1: from now on it is one of those that are out, in the same place to the millimetre
function flStackTaken(p, T) {
      const s = weldSetupState();
      weldRig.spares = weldSparesNow().filter(o => o !== p);
      s.pallets = Math.max(0, s.pallets - 1);
      const o = flOwnMake({ what: FL_EMPTY, x: p.position.x, y: p.position.y, z: p.position.z, ry: T.ry });
      if (p.parent) p.parent.remove(p);
      flOwnStands(o, FL_EMPTY);
      o.userData.waitingAt = { x: T.x, z: T.z };
      forkliftPartsPallet = o;
    }
// On the stack again: one of the welding's own there
function flStackPut(o) {
      const s = weldSetupState(), recs = flOwnRecs(), i = recs.indexOf(o.userData.rec);
      if (i >= 0) recs.splice(i, 1);
      if (o.parent) o.parent.remove(o);
      flOwnDrawn.delete(o);
      if (forkliftPartsPallet === o) forkliftPartsPallet = null;
      s.pallets = Math.min(WELD_SPARES.length, weldSparesNow().length + 1);
      weldPalletsDraw();
    }
function flEmptyRun(plan, title) { return forkliftCarryBuildParts(null, { name: 'empty pallet' }, plan, { what: 'empty pallet', title, failSay: 'It has to wait.' }); }

// A pallet that is out, brought to bay 1 empty: from a P/D in the north building, or from beside a build in the hangar
// (one in the big hangar is its own forklift's to take away, once there is one)
function flOwnReach(o) { return Boolean(o.userData.rec.pd) || workshopAreaAt(o.position.x, o.position.z) === 'hangar' || (flNorthIn(o.position.x, o.position.z) && !flNorthTruck()); }
async function flOwnToBay(o) {
      const r = o.userData.rec, S = WORKSHOP_SITE, T = flBayStage();
      flOwnStrip(o);
      if (r.pd) return forkliftNorthPartDown(r.pd, 'empty pallet');
      if (flNorthIn(o.position.x, o.position.z)) return flEmptyRun((site, v) => flNorthBackPlan(site, v, o), 'Fetching an empty pallet from the big hangar');
      if (workshopAreaAt(o.position.x, o.position.z) !== 'hangar') return false;
      for (const a of [0, Math.PI]) {
        const ry = flHeading(o.rotation.y + a) * Math.PI / 2, to = { x: T.x, z: T.z, ry: T.ry, dy: 0, y: wsGroup.position.y + WS_F1 };
        let failed = false;
        const ok = await flEmptyRun(async (site, v) => {
          const plan = await flStorePlan(site, v, { x: o.position.x - S.x, z: o.position.z - S.z, ry, dy: 0 }, to, o, 'empties');
          if (plan.fail) { failed = true; return plan; }
          const low = plan.legs.find(l => l.kind === 'lower');
          Object.assign(low, { unrecorded: true, what: FL_EMPTY });
          return plan;
        }, 'Fetching an empty pallet with the forklift');
        if (ok || !failed) return ok;
      }
      return false;
    }
// He needs an empty pallet in bay 1 for `what` (to P/D pdKey, if it goes there): true when one stands there, or this load
// comes on something of its own. The one still standing at that P/D first, then the top of the stack; when only the
// welding's is left there, another that is out. He asks for more when there is none anywhere.
async function forkliftEmptyReady(what, pdKey = null) {
      if (flSkidLoad(what) || !theForklift() || !flStackOn()) return true;
      const crate = flCrateOf(what);
      if (crate) {   // (its goods go in the crate they came in: off the racking first, if it is up there)
        if (crate.i < 0) return true;
        const was = state.isPracticing;
        state.isPracticing = false;
        try { return (await forkliftMovePallet(what)) === true; } finally { state.isPracticing = was; }
      }
      const wy = wsGroup.position.y + WS_F1, inBay = flOwnInBay();
      const ready = () => { const o = flOwnInBay(); if (!o) return false; const T = flBayStage(); o.userData.waitingAt = { x: T.x, z: T.z }; forkliftPartsPallet = o; return true; };
      if (inBay && !inBay.userData.rec.part) { const was = inBay.userData.rec.what; if (was !== FL_EMPTY && was !== what) flOwnStrip(inBay); return ready(); }
      if (flFetchWaits('shop')) return false;
      const done = (ok, why = workshopTrip.forkliftPlan && workshopTrip.forkliftPlan.fail) => flFetchDone('shop', ok, why);
      if (inBay && !(await flPartAway(inBay))) return done(false);
      const pd = pdKey && northBuildingPD().find(q => q.key === pdKey), w = pd && northBuildingToWorld(pd.x, pd.z);
      const there = pd && flOwnAt(w.x, w.z, WORKSHOP_PAD_Y + NORTH_BUILDING.floors[(pd.floor || 1) - 1], 1.5);
      if (there && flOwnUsedUp(there)) return done((await flOwnToBay(there)) && ready());
      if (weldSparesNow().length > FL_STACK_KEEP) {
        const top = flStackTop();
        return done((await flEmptyRun((site, v) => flEmptyPlan(site, v, top), 'Fetching an empty pallet with the forklift')) && ready());
      }
      const out = flOwnPallets().filter(o => flOwnUsedUp(o) && flOwnReach(o));
      if (out.length) return done((await flOwnToBay(out.sort((a, b) => Math.abs(a.position.y - wy) - Math.abs(b.position.y - wy))[0])) && ready());
      flAskPallets();
      return done(false, 'they are all in use');
    }
function flAskPallets() {
      if (typeof addItemRequest !== 'function' || (typeof hasItem === 'function' && hasItem(WELD_PALLET_ITEM.re)) || (state.requestsToUser || []).some(r => !r.fulfilled && !r.declined && WELD_PALLET_ITEM.re.test(r.requestedGear || '')) || (state.mailbox || []).some(p => WELD_PALLET_ITEM.re.test(p.name || ''))) return;
      addItemRequest(WELD_PALLET_ITEM.ask, 'material', `My pallets are all in use: I need ${WELD_PALLET_ITEM.ask.replace(/^T/, 't')} to carry goods with the forklift.`, 'Workshop');
    }
// A finished part on its pallet in bay 1 makes room: to the hangar's place or the racking, where it stays his stock
async function flPartAway(o) {
      const T = flBayStage(), r = o.userData.rec, rack = flRackState(), i = rack.indexOf(null);
      const to = flHangarFree() ? flHangarPlace() : i >= 0 ? flRackPlace(i) : null;
      if (!to) return false;
      return forkliftCarryBuildParts(null, { name: r.what }, async (site, v) => {
        const plan = await flStorePlan(site, v, { x: T.x, z: T.z, ry: T.ry, dy: 0 }, to, o, r.what);
        if (plan.fail) return plan;
        const low = plan.legs.find(l => l.kind === 'lower');
        low.unrecorded = Boolean(to.dy);
        low.onDown = rec => {
          const recs = flOwnRecs(), k = recs.indexOf(r);
          if (k >= 0) recs.splice(k, 1);
          delete o.userData.own; delete o.userData.rec; delete o.userData.waitingAt; flOwnDrawn.delete(o);
          if (forkliftPartsPallet === o) forkliftPartsPallet = null;
          if (to.dy) { rack[i] = { what: r.what, at: Date.now(), name: r.what }; flRackPallets[i] = o; } else { Object.assign(rec, { store: true, name: r.what }); forkliftPlacedPallets.unshift(o); }
        };
        return plan;
      }, { what: r.what, title: `Making room in parking bay 1`, failSay: 'It stays where it is.' });
    }

// With the stack low and nothing else to do he brings one back that is done with: to bay 1, and from there onto the stack
const FL_STACK_LOW = 3;
function flBackNext() {
      if (!theForklift() || forkliftCharge(theForklift()) < 25 || !flStackOn() || weldSparesNow().length >= FL_STACK_LOW) return null;
      const bay = flOwnInBay();
      // (one he had brought there for a load that did not come: after ten minutes)
      if (bay) return bay.userData.rec.what === FL_EMPTY && Date.now() - bay.userData.rec.at > 600000 ? { o: bay, bay: true } : null;
      const o = flOwnPallets().find(q => flOwnUsedUp(q) && flOwnReach(q));
      return o ? { o, bay: false } : null;
    }
async function flEmptyBack() {
      if (forkliftBusy || state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      const n = flBackNext(), north = flNorthTruck() && flNorthStack().length < FL_NORTH_STACK.most ? flNorthUsed()[0] : null;
      if (!n && !north) return false;
      state.isPracticing = true;
      try {
        if (!n) return await flNorthMove(north, true);
        if (!n.bay && !(await flOwnToBay(n.o))) return false;
        const o = flOwnInBay();
        return Boolean(o) && await flEmptyRun((site, v) => flEmptyPlan(site, v, o, true), 'Bringing an empty pallet back to the stack');
      } finally { state.isPracticing = false; }
    }
if (typeof perfEvery === 'function') perfEvery(60000, () => { if (!forkliftBusy && (flBackNext() || (flNorthTruck() && flNorthUsed().length)) && typeof doWhenFree === 'function') doWhenFree(() => flEmptyBack(), { key: 'empty-pallet', maxWaitMs: 10 * 60000 }); });

// --- The goods stand in their crate already ----------------------------------------------------------------
// The crate of `what` with goods of his in it, in the hangar's place, or on the racking when that place is free: { rec, obj, i }
function flCrateOf(what) {
      const full = q => q && q.crate && q.what === what && flGoodsLeft(q), rec = flHangarRecord();
      if (full(rec)) { const obj = forkliftPlacedPallets.find(o => o && o.parent === scene && Math.hypot(o.position.x - rec.x, o.position.z - rec.z) < 0.5); return obj ? { rec, obj, i: -1 } : null; }
      const i = rec ? -1 : flRackState().findIndex(full);
      return i >= 0 && flRackPallets[i] && flHangarFree() ? { rec: flRackState()[i], obj: flRackPallets[i], i } : null;
    }
// To the machine's P/D with the crate itself, from the hangar's place
async function flCrateRun(pdKey, what, c) {
      const { rec, obj } = c, P = flHangarPlace(), stored = flStoredObstacles;
      const src = { x: rec.x - WORKSHOP_SITE.x, z: rec.z - WORKSHOP_SITE.z, ry: P.ry, where: 'the hangar' };
      try {
        return await forkliftCarryBuildParts({ id: 'north-delivery:' + pdKey, bom: { name: 'north building' }, site: {} }, { name: what }, async (site, v) => {
          flSourceNow = src; flStoredObstacles = () => [];   // (it is what the forks go under, not in their way)
          let plan;
          try { plan = await forkliftNorthBuildingPlan(site, v, pdKey, what); } finally { flSourceNow = null; flStoredObstacles = stored; }
          if (plan.fail) return plan;
          plan.pallet = obj;
          plan.from = 'its place in the hangar';
          plan.about = `The crate of ${what} stands in the hangar. Beacon on, forks low.`;
          plan.legs.find(l => l.kind === 'lift').take = { floor: 1 };
          Object.assign(plan.legs.find(l => l.kind === 'lower'), { rec: flCrateMark(rec), onDown: () => { const k = forkliftPlacedPallets.indexOf(obj); if (k >= 0) forkliftPlacedPallets.splice(k, 1); flRetire(forkliftPartsPallet === obj ? null : forkliftPartsPallet); forkliftPartsPallet = obj; } });
          return plan;
        }, { what, failSay: 'It stays in the hangar.' });
      } finally { flSourceNow = null; flStoredObstacles = stored; }
    }
if (typeof flSupplyDeliveryRun === 'function') {
  const emptyBaseSupply = flSupplyDeliveryRun;
  flSupplyDeliveryRun = async function (pdKey, what, setDown, sheet = null) {
      const c = !setDown && !sheet ? flCrateOf(what) : null;
      if (c && c.i < 0) return flCrateRun(pdKey, what, c);
      return emptyBaseSupply(pdKey, what, setDown, sheet);
    };
}

// --- Where they are used -----------------------------------------------------------------------------------
// The heavy stock of a machine in the north building: the empty pallet first, then his things off the shelves
if (typeof wsFetchSupplies === 'function') {
  const emptyBaseFetch = wsFetchSupplies;
  wsFetchSupplies = async function (def, job = {}) {
      const key = def && Object.keys(WORKSHOP_MACHINES).find(k => WORKSHOP_MACHINES[k] === def), pd = key && wsHeavyPD(key);
      wsKeptSync();
      const heavy = pd ? wsHeavyForJob(def, job) : [];
      if (heavy.length && !(typeof wsSkidRecFor === 'function' && wsSkidRecFor(heavy.map(h => h.name)))) {
        const what = heavy.length === 1 ? String(WORKSHOP_SUPPLIES[heavy[0].key].label || heavy[0].name).replace(/^an? /i, '') : 'heavy stock';
        if (!(await forkliftEmptyReady(what, pd.key))) return { ok: false, fetched: [] };
      }
      return emptyBaseFetch(def, job);
    };
}
// The parts for a heavy piece of a build: an empty pallet to bay 1, the parts onto it by hand, then the run
if (typeof forkliftCarryBuildParts === 'function') {
  const emptyBaseCarry = forkliftCarryBuildParts;
  forkliftCarryBuildParts = async function (p, sub, planFn = forkliftPartsPlan, opts = {}) {
      if ((planFn !== forkliftPartsPlan && planFn !== forkliftHaulPlan) || !flStackOn() || forkliftBusy) return emptyBaseCarry(p, sub, planFn, opts);
      const v = theForklift(), what = opts.what || `${String(sub.name || 'build').toLowerCase()} parts`;
      if (!v || forkliftCharge(v) < 15 || (typeof readyToOperate === 'function' && !readyToOperate(v.name, v))) return emptyBaseCarry(p, sub, planFn, opts);
      if (!(await forkliftEmptyReady(what))) return false;
      return emptyBaseCarry(p, sub, planFn, { ...opts, before: [flLoadStop(what), ...(opts.before || [])] });
    };
}
