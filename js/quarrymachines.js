// Kelo-bot-1 — js/quarrymachines.js
// Loaded after js/lowloader.js. The quarry's mobile plant as his own machines: the tracked jaw crusher and the
// tracked screen (js/quarryplant.js, real size: 15.2 m and 18.7 m) are delivered like any machine, parked in the
// open yard north of the workshop, and at the quarry's 'setup' step (js/quarry.js) each is hauled on the low-loader
// with its telescopic well pulled out (js/lowloader.js llExtNeed: 6.5 m and 10.0 m) and tracked off the ramps into
// its working place under his control. The screen's side conveyors fold for the road and swing out to work
// (quarryScreenFold), driven by its own hydraulics while he works the controls. Once a plant is in place
// (v.qpSet) the quarry is drawn round it: its feed and stacker conveyors from where it actually stands.
// Old saves: a quarry already set up (stage 4 and over) with no plant machines keeps its fixed drawn plant; one not
// set up yet gets its delivered crusher and screen as machines.

const QM_CRUSHER_RE = /jaw crusher|rock crusher/i;
const QM_SCREEN_RE = /screen(ing)? plant|vibrating screen|scalping screen/i;
const QM_KINDS = { crusher: { len: 15.2, w: 2.8 }, screenplant: { len: 18.7, w: 3.0 } };
// Parked where delivered: the open ground north of Helipad Lane, nose to the lane, by the place where the low-loader takes them on
// (js/lowloader.js), 32 u apart, the crusher in front as it goes first: each turns on its tracks in a circle of half its length (12.2 and 15 u). Until 2026-12-23 the screen
// plant lay across Pass Road and the crusher on the LA railway's line, BUG-343
const QM_PARK = { crusher: [[135, -95, Math.PI / 2]], screenplant: [[160, -115, Math.PI / 2]] }, QM_PARK_OLD = { crusher: [105, -60], screenplant: [60, -62] };
// (with LA the railway lies between those places and the quarry, and the only road over it is the bridge, right beside them: the crusher stood in its
// railing, then south of it, and the quarry was never set up. Both stand on the quarry's side then, in the open field above Bridge Lane, nose to the
// lane, as the low-loader does: it loads them where they stand, BUG-570)
const QM_PARK_LA = { crusher: [[-80, -180, -Math.PI / 2]], screenplant: [[-95, -180, -Math.PI / 2]] };
function qmPark(kind) { return (typeof laExpansionOn === 'function' && laExpansionOn() && QM_PARK_LA[kind]) || QM_PARK[kind]; }

if (typeof VEHICLE_TYPES !== 'undefined' && !VEHICLE_TYPES.some(t => t.kind === 'crusher')) {
  VEHICLE_TYPES.unshift(
    { kind: 'crusher', re: QM_CRUSHER_RE, mode: 'land', speed: 0.6, scale: 1, seatY: 3.4 * 1.6 },
    { kind: 'screenplant', re: QM_SCREEN_RE, mode: 'land', speed: 0.6, scale: 1, seatY: 2.4 * 1.6 }
  );
}
if (typeof DRV_TRACKED !== 'undefined') { DRV_TRACKED.add('crusher'); DRV_TRACKED.add('screenplant'); }
if (typeof DRV_WIDTH_M !== 'undefined') { DRV_WIDTH_M.crusher = QM_KINDS.crusher.w; DRV_WIDTH_M.screenplant = QM_KINDS.screenplant.w; }
if (typeof PARK_HEAVY !== 'undefined') { PARK_HEAVY.add('crusher'); PARK_HEAVY.add('screenplant'); }
if (typeof PARK_KIND_LEN !== 'undefined') { PARK_KIND_LEN.crusher = QM_KINDS.crusher.len * 1.6; PARK_KIND_LEN.screenplant = QM_KINDS.screenplant.len * 1.6; }
if (typeof FUEL_RATE_KIND !== 'undefined') { FUEL_RATE_KIND.crusher = 0.08; FUEL_RATE_KIND.screenplant = 0.06; }
if (typeof GEAR_KNOWHOW !== 'undefined' && !GEAR_KNOWHOW.some(r => r.key === 'crusher')) {
  GEAR_KNOWHOW.unshift(
    { key: 'crusher', re: QM_CRUSHER_RE, label: 'a tracked jaw crusher', wiki: 'Crusher', fuel: 'diesel',
      how: 'Tracked at walking pace from the control panel, on firm level ground, never across a slope. Set the jaw gap, feed it steadily, and stop the feed before the jaw.' },
    { key: 'screenplant', re: QM_SCREEN_RE, label: 'a tracked screen plant', wiki: 'Mechanical screening', fuel: 'diesel',
      how: 'Fold the side conveyors and let the screen box down before tracking it or loading it; set up level, then swing the conveyors out and raise the box to work.' }
  );
}
if (typeof ITEM_MODEL_RULES !== 'undefined') {
  const full = m => { m.userData.fullSize = true; return m; };
  ITEM_MODEL_RULES.unshift([QM_CRUSHER_RE, () => full(quarryCrusherModel())], [QM_SCREEN_RE, () => full(quarryScreenModel())]);
}
if (typeof parkingSlotsFor === 'function') {
  const qmBaseSlots = parkingSlotsFor;
  parkingSlotsFor = function (type, name = '') { return type && QM_PARK[type.kind] ? qmPark(type.kind) : qmBaseSlots(type, name); };
}
// Parked at the place that is not its own any more: loaded so, or LA has just come or gone (as the low-loader, js/lowloader.js llLeaveOldPark)
function qmLeaveOldPark() {
      for (const v of state.vehicles || []) {
        if (!QM_PARK_LA[v.kind] || v.llHaul || v.broken || state.riding === v.id || state.vehicles.some(r => r.kind === 'lowloader' && r.load === v.id)) continue;
        const P = qmPark(v.kind)[0], other = P === QM_PARK_LA[v.kind][0] ? QM_PARK[v.kind][0] : QM_PARK_LA[v.kind][0];
        if (Math.hypot(v.x - other[0], v.z - other[1]) < 3) Object.assign(v, { x: P[0], z: P[1], rotY: P[2] });
      }
    }
if (typeof loadPersistentBrainState === 'function') {   // (right behind the loading, before there is a picture)
  const qmBaseLoad = loadPersistentBrainState;
  loadPersistentBrainState = function (...a) { const r = qmBaseLoad.apply(this, a); try { qmLeaveOldPark(); } catch (e) { console.warn('quarrymachines:', e); } return r; };
}
window.addEventListener('kelo:la', () => { qmLeaveOldPark(); if (typeof renderVehicles3D === 'function') renderVehicles3D(); });

// The plant machine of a kind ('crusher' or 'screenplant'), or null
function qmPlant(kind) { return (state.vehicles || []).find(v => v.kind === kind) || null; }
// Its working place at the quarry, facing +x as the fixed plant is drawn (the crusher's hopper end 6.2 units past
// the tipping spot, js/quarry.js)
function qmWorkPlace(kind) {
      const S = SITE.quarry;
      if (kind === 'crusher') return { x: S.crusher.x - 6.2 - QP_CRUSHER.feedEnd * QP_U, z: S.crusher.z, rotY: 0 };
      return { x: S.screens.x, z: S.screens.z, rotY: 0 };
    }

// The screen's side conveyors folded (1) or out (0): each frame its drawn model follows v.qpFold
keloEveryFrame(() => {
      if (typeof vehicleMeshes === 'undefined') return;
      for (const v of state.vehicles || []) {
        if (v.kind !== 'screenplant') continue;
        const m = vehicleMeshes[v.id], k = v.qpFold === undefined ? 1 : v.qpFold;
        if (m && m.userData.folded !== k && typeof quarryScreenFold === 'function') quarryScreenFold(m, k);
      }
    });
// He works the screen's hydraulics from its panel: the conveyors swing over ~8 s, a frame at a time
async function qmFold(v, to) {
      const from = v.qpFold === undefined ? 1 : v.qpFold;
      if (Math.abs(to - from) < 1e-3) return true;
      const near = { x: v.x - Math.cos(v.rotY || 0) * 4 + Math.sin(v.rotY || 0) * 3.4, z: v.z + Math.sin(v.rotY || 0) * 4 + Math.cos(v.rotY || 0) * 3.4 };
      // (the low-loader's walk, js/lowloader.js llGo: taken up again when something else stops him on the way, as the
      // quarry's snow did here, live, and the unfold gave up)
      if (!state.riding && typeof llGo === 'function') await llGo(near);
      else if (!state.riding && typeof waitForArrival === 'function') { state.targetPos = near; await waitForArrival(60000); }
      if (!state.riding && Math.hypot(state.botPos.x - near.x, state.botPos.z - near.z) > 3) {
        if (typeof maintNote === 'function') maintNote('quarry-fold-walk', { id: v.id, to: [+near.x.toFixed(1), +near.z.toFixed(1)], at: [+state.botPos.x.toFixed(1), +state.botPos.z.toFixed(1)], why: state.walkBlocked ? state.walkBlocked.why : null });
        return false;
      }
      // (he stands at its panel facing the machine; there is no pose for it: state.botAction, set here before, was
      // read by nothing, BUG-41)
      state.botRotY = Math.atan2(v.x - state.botPos.x, v.z - state.botPos.z);
      state.moodTitle = to > 0.5 ? 'Folding the screen plant for the road' : 'Swinging the screen plant\'s conveyors out';
      if (typeof renderAllUI === 'function') renderAllUI();
      const t0 = typeof driveGameMs === 'function' ? driveGameMs() : performance.now(), T = 8000 * Math.abs(to - from);
      for (;;) {
        const now = typeof driveGameMs === 'function' ? driveGameMs() : performance.now(), f = Math.min(1, (now - t0) / T);
        v.qpFold = from + (to - from) * f;
        if (f >= 1) break;
        if (typeof keloNextFrame === 'function') await keloNextFrame(); else await new Promise(r => setTimeout(r, 16));
      }
      v.qpFold = to;
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      return true;
    }
// One plant into its working place: folded for the road, hauled on the low-loader (driveVehicle hands a tracked
// machine over a long way to js/lowloader.js) and tracked off into its place, then set to work. true when it is
// there (within 1.5 units), false when it couldn't be moved
async function qmSetUp(kind) {
      const v = qmPlant(kind);
      if (!v) return null;
      const at = qmWorkPlace(kind);
      if (v.qpSet && Math.hypot(v.x - at.x, v.z - at.z) < 1.5) return true;
      if (kind === 'screenplant' && !(await qmFold(v, 1))) return false;
      const name = kind === 'crusher' ? 'jaw crusher' : 'screen plant';
      // (the rig waits at the quarry until the plant is set up, then he drives it home: sent home first, he walked
      // 200 u back from its bay to unfold the screen, live, and the set-up gave up)
      const rigHome = () => typeof llRigHome === 'function' && typeof llLastRig !== 'undefined' && llLastRig ? llRigHome(state.vehicles.find(x => x.id === llLastRig)) : null;
      if ((await driveVehicle(v, { x: at.x, z: at.z }, `Moving the ${name} to the quarry`, { rotY: at.rotY, keepRig: true })) === false) { await rigHome(); return false; }
      if (Math.hypot(v.x - at.x, v.z - at.z) > 1.5) { await rigHome(); return false; }
      if (kind === 'screenplant' && !(await qmFold(v, 0))) { await rigHome(); return false; }
      v.qpSet = true;
      await rigHome();
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      return true;
    }
// Old saves: a crusher or screen already delivered (in his things) but no machine for it, at a quarry not yet set
// up, becomes his machine in the yard; a quarry already set up keeps its fixed plant
function qmFromOldSave() {
      if (!Array.isArray(state.vehicles) || typeof registerVehicle !== 'function' || typeof ownedItemNames !== 'function') return;
      const Q = typeof quarryState === 'function' ? quarryState() : { stage: 0 };
      if (Q.stage >= 4) return;
      for (const n of ownedItemNames()) {
        const t = typeof vehicleTypeFor === 'function' ? vehicleTypeFor(n) : null;
        if (t && QM_PARK[t.kind] && !qmPlant(t.kind)) registerVehicle(n);
      }
    }
window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => { try { qmFromOldSave(); } catch (e) { console.warn('quarrymachines:', e); } }, 60);
});
