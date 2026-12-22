// Kelo-bot-1 — js/heavygoods.js
// Loaded after pushroute.js. What weighs over 25 kg and has no wheels of its own is never in his arms (BUG-125,
// BUG-126): it stands on the ground, and he moves it on his hand truck (js/pushtools.js). He runs the plate under it,
// tips it back against the frame, wheels it off, stands it up again and draws the plate out from under it.
//
// A new one waits on the promenade by the Post Office until he has wheeled it to the yard beside his Storehouse.
//
// Weights (search summaries of the makers' and shops' pages, 2026-12-22; the pages themselves were not opened):
//   fire hydrant 143 to 209 kg whole (american-usa.com, Mark 73-5 and B-62-B); 53 gal oak barrel, empty, about 50 kg
//   (whiskyadvocate.com, 110 lb); bale net wrap, 48 in x 9,840 ft, 32 to 33 kg (tractorsupply.com, messicks.com).
//
// state.heavyGoods: [{ name, home (its place in the yard), at: 'home' | 'post' | 'yard' | 'truck', x, z, ry }]

const HEAVY_GOODS = {
  hydrant: { re: /\b(fire )?hydrants?\b/i, not: /frost|yard|wrench|key|hose|sign/i, kg: 170 },
  barrel: { re: /\b(barrels?|casks?|kegs?)\b/i, not: /\bgun\b|rain ?barrel|\boil\b|fuel|drum|pump|washer|tap\b|stave|lure|racing/i, kg: 50 },
  netwrap: { re: /\b(bale )?net ?wrap\b/i, not: /baler/i, kg: 33 }
};
const HEAVY_NOT = /\b(toy|mini|miniature|model|parts|kit|plush|poster|picture|painting|photo|book|sticker|sculpture|statue|costume|lamp|mug|blueprint|plans?)\b/i;
const HEAVY_BACK = 0.195, HEAVY_PLATE = 0.006;      // metres: the front of the truck's frame, how thick its plate is
const HEAVY_GAP = 1.0;                              // units: he stands the truck up this far short of it
// (in a row beside the lane behind the Storehouse: he comes up to them from the lane, facing south)
const HEAVY_HOME = [9.4, 7.8, 6.2, 4.6, 3.0, 1.4].map(x => ({ x, z: -24.2, ry: 0 }));
// (on the pavement east of the Post Office)
const HEAVY_POST = [18.4, 20.0, 21.6, 23.2].map(x => ({ x, z: 1.5, ry: 0 }));
const heavyThings = [];                             // { rec, key, group, w, d (metres), obstacles }

function heavyKey(name) {
      const n = String(name || '');
      if (!n || HEAVY_NOT.test(n) || (typeof vehicleTypeFor === 'function' && vehicleTypeFor(n))) return null;
      return Object.keys(HEAVY_GOODS).find(k => HEAVY_GOODS[k].re.test(n) && !HEAVY_GOODS[k].not.test(n)) || null;
    }
function heavyState() { return Array.isArray(state.heavyGoods) ? state.heavyGoods : (state.heavyGoods = []); }
function heavyOwned() {
      return [...state.toolInventory, ...state.toys.map(t => t && t.name), ...state.belongings.map(b => b && b.name)].filter(n => typeof n === 'string' && heavyKey(n));
    }
function heavyFree(list, field) { const taken = heavyState().map(r => r[field]); return list.findIndex((p, i) => !taken.includes(i)); }
// One record for each he owns. New ones: at home when an older save is read, else by the Post Office. (With every
// place there taken the next one waits inside, not drawn, until there is room.)
function heavyMatch(fresh) {
      const S = heavyState(), left = heavyOwned();
      for (let i = S.length - 1; i >= 0; i--) {
        const k = S[i] ? left.indexOf(S[i].name) : -1;
        if (k < 0) S.splice(i, 1); else left.splice(k, 1);
      }
      for (const name of left) S.push({ name, at: fresh ? 'post' : 'home' });
      for (const r of S) {
        if (!Number.isInteger(r.home) || !HEAVY_HOME[r.home]) { r.home = heavyFree(HEAVY_HOME, 'home'); if (r.home < 0) { delete r.home; continue; } }
        if (r.at === 'post' && !HEAVY_POST[r.post]) { r.post = heavyFree(HEAVY_POST, 'post'); if (r.post < 0) delete r.post; }
        else if (r.at !== 'post') delete r.post;
        const P = r.at === 'home' ? HEAVY_HOME[r.home] : r.at === 'post' ? HEAVY_POST[r.post] : [r.x, r.z, r.ry].every(Number.isFinite) ? r : Object.assign(r, { at: 'home' }, HEAVY_HOME[r.home]);
        if (P) Object.assign(r, { x: P.x, z: P.z, ry: P.ry });
      }
    }
function heavyShown(r) { return Number.isInteger(r.home) && (r.at !== 'post' || Number.isInteger(r.post)); }
function heavyObstacle(H, on) {
      if (H.obstacles.length) {
        worldObstacles = worldObstacles.filter(o => !H.obstacles.includes(o));
        obstacleVersion++;
        H.obstacles = [];
      }
      if (!on) return;
      const p = H.group.position;
      H.obstacles = [obstacleBox(p.x, p.z, H.w / 2 * PUSH_U, H.d / 2 * PUSH_U, { rot: H.rec.ry, heavy: H.key })];
      addObstacle(H.obstacles);
    }
function heavyStand(H) { const r = H.rec; H.group.position.set(r.x, pushGround(r.x, r.z), r.z); H.group.rotation.set(0, r.ry, 0); }
async function heavyBuild(rec) {
      const H = { rec, key: heavyKey(rec.name), group: new THREE.Group(), w: 0.4, d: 0.4, obstacles: [] };
      heavyThings.push(H);
      H.group.name = 'heavy:' + H.key;
      if (typeof preloadRealModel === 'function') await preloadRealModel(rec.name).catch(() => null);
      if (!heavyThings.includes(H)) return;
      const item = lifeSize(buildItemModel3D(rec.name, { label: false }));
      for (let i = 0; i < 100 && item.userData.realModelPending; i++) await sleep(50);
      if (!heavyThings.includes(H)) return;
      let box = new THREE.Box3().setFromObject(item, true), s = box.getSize(new THREE.Vector3());
      if (s.x > s.y * 1.3) item.rotation.z = Math.PI / 2; else if (s.z > s.y * 1.3) item.rotation.x = Math.PI / 2;    // (a roll stands on its end)
      box = new THREE.Box3().setFromObject(item, true);
      s = box.getSize(s);
      item.position.x -= (box.min.x + box.max.x) / 2; item.position.z -= (box.min.z + box.max.z) / 2; item.position.y -= box.min.y;
      H.w = s.x / PUSH_U; H.d = s.z / PUSH_U;
      H.group.add(item);
      if (typeof chunkDynamic !== 'undefined' && chunkDynamic.add) chunkDynamic.add(H.group);
      const M = pushTools.handtruck;
      if (rec.at === 'truck' && M && !M.goods && !M.held) { heavyLoad(M, H, false); return; }
      if (rec.at === 'truck') rec.at = 'yard';
      scene.add(H.group);
      heavyStand(H);
      heavyObstacle(H, true);
    }
function heavySync(fresh = true) {
      if (typeof pushTools === 'undefined' || !pushTools.handtruck) return;
      if (state.unstoredItems.some(heavyKey)) state.unstoredItems = state.unstoredItems.filter(n => !heavyKey(n));
      heavyMatch(fresh);
      const S = heavyState();
      for (let i = heavyThings.length - 1; i >= 0; i--) {
        const H = heavyThings[i];
        if (S.includes(H.rec)) continue;
        // (used up or given away; or the save was read again: its new record takes the thing over)
        const twin = S.find(r => r.name === H.rec.name && r.at === H.rec.at && !heavyThings.some(q => q.rec === r));
        if (twin) { H.rec = twin; continue; }
        heavyObstacle(H, false);
        if (pushTools.handtruck.goods === H) heavyUnload(pushTools.handtruck);
        if (H.group.parent) H.group.parent.remove(H.group);
        heavyThings.splice(i, 1);
      }
      for (const r of S) if (heavyShown(r) && !heavyThings.some(H => H.rec === r)) heavyBuild(r).catch(e => console.warn('heavy goods', e));
      if (S.some(r => r.at !== 'home' && heavyShown(r))) heavySoon();
    }

// --- On the truck ---------------------------------------------------------------------------------------------
// Where it stands on the plate, leaning on the frame, in the truck's own tilting frame (metres)
function heavySeat(M, H) { const T = PUSH_TOOLS.handtruck; return new THREE.Vector3(0, HEAVY_PLATE - T.axle[0], HEAVY_BACK + H.d / 2 - T.axle[1]); }
function heavyLoad(M, H, ease = true) {
      M.tilt.updateWorldMatrix(true, false);
      heavyObstacle(H, false);
      M.goods = H; H.rec.at = 'truck';
      const seat = heavySeat(M, H), T = PUSH_TOOLS.handtruck, load = HEAVY_BACK + H.d - T.axle[1], s = Math.sin(-T.tilt), c = Math.cos(T.tilt);
      M.tool = { ...T, wide: Math.max(T.wide, H.w), long: (T.grip[1] - T.axle[0]) * s + T.axle[1] * c + load * c + T.axle[0] * s, turn: 1.4, pace: 0.5 };
      if (ease && H.group.parent) M.tilt.attach(H.group);
      else { M.tilt.add(H.group); H.group.scale.setScalar(1 / PUSH_U); H.group.position.copy(seat); H.group.quaternion.identity(); pushObstacle(M, true); }
      return seat;
    }
function heavyUnload(M) { M.goods = null; M.tool = PUSH_TOOLS.handtruck; }
async function heavyEase(group, p1, q1, ms = 450) {
      const p0 = group.position.clone(), q0 = group.quaternion.clone(), t0 = performance.now();
      for (let k = 0; k < 1;) {
        k = Math.min(1, (performance.now() - t0) / ms);
        group.position.lerpVectors(p0, p1, smoothstep(k)); group.quaternion.slerpQuaternions(q0, q1, smoothstep(k));
        await sleep(16);
      }
    }
// The spot under the truck's grips when it stands with its plate under a thing that stands at P
function heavyDock(H, P) { const d = (HEAVY_BACK + H.d / 2) * PUSH_U; return { x: P.x - Math.sin(P.ry) * d, z: P.z - Math.cos(P.ry) * d, ry: P.ry }; }
function heavyBehind(P, d) { return { x: P.x - Math.sin(P.ry) * d, z: P.z - Math.cos(P.ry) * d, ry: P.ry }; }
async function heavyPick(H) {
      const M = pushHeld, D = heavyDock(H, H.rec);
      if (!(await pushParkAt(heavyBehind(D, HEAVY_GAP))) || pushHeld !== M) return false;
      heavyObstacle(H, false);
      // (measured from where the truck really stands: the last bit up to it is exactly as long as it takes)
      const at = pushSpotOf(M), go = (D.x - at.x) * Math.sin(M.ry) + (D.z - at.z) * Math.cos(M.ry), side = Math.abs((D.x - at.x) * Math.cos(M.ry) - (D.z - at.z) * Math.sin(M.ry));
      if (side > 0.25 || go < 0.2 || go > 2 || !(await pushStraight(go)) || pushHeld !== M) { heavyObstacle(H, true); return false; }
      await sleep(250);
      if (pushHeld !== M) { heavyObstacle(H, true); return false; }
      const seat = heavyLoad(M, H);
      await heavyEase(H.group, seat, new THREE.Quaternion(), 350);
      return pushLean(false);
    }
async function heavySetDown(P) {
      const M = pushHeld, H = M.goods;
      if (!(await pushParkAt(heavyDock(H, P))) || pushHeld !== M) return false;
      await sleep(250);
      H.group.updateWorldMatrix(true, false);
      scene.attach(H.group);
      const p = H.group.position, yaw = M.ry;
      Object.assign(H.rec, { at: Math.hypot(p.x - P.x, p.z - P.z) < 0.4 ? 'home' : 'yard', x: p.x, z: p.z, ry: yaw });
      heavyUnload(M);
      await heavyEase(H.group, new THREE.Vector3(p.x, pushGround(p.x, p.z), p.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), 350);
      // the plate drawn out from under it, then back on its wheels
      const out = await pushStraight(-HEAVY_GAP);
      heavyObstacle(H, true);
      return out && pushHeld === M && pushLean(false);
    }

function heavySoon(delayMs = 6000) { if (typeof doWhenFree === 'function') doWhenFree(heavyHome, { key: 'heavy-home', delayMs }); }
// Wheel one that waits somewhere to its place in the yard; the next one after that
async function heavyHome() {
      if (!keloIsFree() || state.isBusy || state.isPracticing || state.isSleeping || state.riding) return false;
      const M = pushTools.handtruck, H = M && (M.goods || heavyThings.find(q => q.rec.at !== 'home' && q.group.parent));
      if (!H) return true;
      const plain = H.rec.name.replace(/^(an?|the|some)\s+/i, '').toLowerCase(), fromPost = H.rec.at === 'post', kg = HEAVY_GOODS[H.key].kg;
      let done = false;
      state.isBusy = true;
      try {
        state.currentLocKey = 'custom';
        state.customPlaceName = 'beside his Storehouse';
        state.microPose = 'normal';
        state.moodEmoji = '🛒';
        state.moodTitle = `Fetching the ${plain} with the hand truck`.slice(0, 80);
        state.speechBubble = `The ${plain} weighs about ${kg} kg. That goes on the hand truck.`;
        renderAllUI();
        if (!(await pushToolTake('handtruck'))) return false;
        if (!M.goods) {
          if (fromPost && !(await choreGo(23.4, -4.8, 0.35, 240000))) return false;
          if (!(await heavyPick(H))) return false;
          if (fromPost) { delete H.rec.post; if (!(await choreGo(23.4, -4.8, 0.35, 240000))) return false; }
        }
        state.moodTitle = `Wheeling the ${plain} home`.slice(0, 80);
        renderAllUI();
        if (!(await heavySetDown(HEAVY_HOME[H.rec.home]))) return false;
        savePersistentBrainState();
        if (!(await pushParkAt(PUSH_HOME.handtruck)) || pushHeld !== M) return false;
        await sleep(300);
        pushToolLetGo('home');
        pushState().handtruck = { at: 'home', ...pushSpotOf(M) };
        savePersistentBrainState();
        return (done = true);
      } finally {
        pushToolLetGo();
        state.isBusy = false;
        renderAllUI();
        heavyFails = done ? 0 : heavyFails + 1;
        if (heavyThings.some(q => q.rec.at !== 'home')) heavySoon(done ? 8000 : 60000 * Math.min(5, heavyFails));
      }
    }
let heavyFails = 0;
// js/agent.js receiveItem
function receiveHeavyGoods(name) { if (heavyKey(name)) heavySync(true); }
function heavyFrame() {
      const M = pushTools.handtruck;
      if (!M || !M.goods || !M.held) return;
      const m = M.goods.group.matrixWorld.elements;
      Object.assign(M.goods.rec, { x: m[12], z: m[14], ry: M.ry });
    }
if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
    try {
      if (typeof scene === 'undefined' || !scene || !pushTools.handtruck) return;
      heavySync(false);
      keloEveryFrame(heavyFrame);
      perfEvery(3000, () => heavySync(true));
    } catch (e) { console.warn('heavy goods init', e); }
  }, 1200));
}
