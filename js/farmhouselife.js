// Kelo-bot-1 — js/farmhouselife.js
// Loaded after farmhouse.js. What he does in the farmhouse on farm days: rubber boots off and on and his hands washed in the mudroom, a meal cooked at the range from what the
// farm gives and eaten at the table, the wood stove lit when it is cold, a night in the bed there after a late day. His home and his bed stay in town: one meal a day at most and
// a night there only every third. Metres in the house's own frame; every place he stands is looked for by js/farmhouse.js farmHouseWay.
const FARM_LIFE = {
  tray: { x: 1.3, z: 2.75, by: [0.72, 2.98, 1, -0.3] },                    // the boots' tray, and where he kneels to them: x, z, facing
  basin: { by: [0.75, 3.8, 1, 0], at: [1.36, 0.86, 3.8], tap: [1.42, 0.92, 3.8] }, towel: { by: [0.95, 3.08, 1, 0.35], at: [1.53, 1.12, 3.3] },
  counter: { by: [-5.22, 3.3, -1, 0], at: [-5.98, 0.9, 3.3] }, range: { by: [-5.05, 0.02, -1, 0], pan: [-5.78, 0.905, -0.1], set: [-5.98, 0.9, 0.62] },
  table: { by: [-2.92, 3.68, -1, -0.3], seat: [-3.19, 0.458, 2.87], plate: [-3.48, 0.748, 2.87], put: [-3.0, 2.45] },
  logs: { by: [5.45, 0.5, 0, -1], at: [5.5, 0.3, -0.1] }, stove: { by: [4.25, 1.0, 0, -1], at: [4.25, 0.45, 0.5] },
  bed: { by: [4.88, -3.68, -1, 0], at: [3.75, 0.72, -3.16] },
  fireH: 5, coldC: 8, hungry: 72, nights: 3
};
const farmLife = { pose: null, boots: null, bootsOf: null, fit: new WeakMap(), props: new Map(), pan: null, food: null, tap: null, water: false, fire: 0, cooking: false, fireMat: null };
function farmHouseLog() { const X = farm2State(); return X.house || (X.house = { mealDay: -9, nightDay: -9, fireTill: 0, boots: false, meals: 0, table: null }); }
function farmLifeV(p, out = new THREE.Vector3()) { const q = farmInAt('farmhouse', p[0], p[2]); return out.set(q.x, farmLifeY() + p[1] * FARM_U, q.z); }
function farmLifeY() { return farmBuildingMeshes.farmhouse.position.y + FARM_PORCH.top; }
function farmLifeYaw(dx, dz) { const f = farmInFlip('farmhouse'); return Math.atan2(f * dx, f * dz); }
async function farmLifeStand(b) { return farm2StandAt({ ...farmInAt('farmhouse', b[0], b[1]), face: farmLifeYaw(b[2], b[3]) }); }
function farmLifeHere() { return Boolean(farmSite()) && farmHouseOpen() && farmInSite(state.botPos.x, state.botPos.z, 2) && farmFastK() === 1; }
// A thing of the rooms' file (tool__...), at real size
function farmLifePiece(name) {
      const sc = farmGlbScene('farmhouseIn'), n = sc && sc.children.find(o => o.name === 'tool__' + name); if (!n) return null;
      const g = new THREE.Group(); g.name = 'farmHouse:' + name; g.userData.solidPass = 'in his hands or on the table'; g.userData.ownSize = true;
      n.traverse(o => { if (o.isMesh) { const c = new THREE.Mesh(o.geometry, farmGlbMat(o.material)); c.applyMatrix4(o.matrixWorld); g.add(c); } });
      g.scale.setScalar(FARM_U); return g;
    }
function farmLifePut(name, p, yaw = 0) { const g = farmLifePiece(name); if (!g) return null; farmLifeV(p, g.position); g.rotation.y = farmLifeYaw(Math.sin(yaw), Math.cos(yaw)); scene.add(g); farmLife.props.set(name, g); return g; }
function farmLifeGone(name) { const g = farmLife.props.get(name); if (g) { if (g.parent) g.parent.remove(g); farmLife.props.delete(name); } }
async function farmLifeInside() { return farmUntil(() => Boolean(farmHouse.group), 12000); }
async function farmLifeTake(name) { const o = farmLifePiece(name); if (!o) return false; setCarriedObject(o); await keloHandoffSettled(); return true; }
async function farmLifeDown() { setCarriedObject(null, 0, { stow: true }); await keloHandoffSettled(); }
function farmLifeSmooth(k) { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }

// --- Sitting and lying: from where he stands onto it and back, never in one frame
function farmHousePose() {
      const P = farmLife.pose; if (!P) return null;
      const k = farmLifeSmooth(P.clock() / P.ms), a = P.from, b = P.to; P.out.x = a.x + (b.x - a.x) * k; P.out.y = a.y + (b.y - a.y) * k; P.out.z = a.z + (b.z - a.z) * k; P.out.rx = P.rx; P.out.ry = P.ry; P.out.act = P.act; return P.out;
    }
function farmLifePose(to, act, ry, rx = 0, ms = 900) { const g = keloGroup.position, was = farmLife.pose; farmLife.pose = { stand: was ? was.stand : { x: state.botPos.x, z: state.botPos.z }, from: { x: g.x, y: g.y, z: g.z }, to, act, ry, rx, ms, clock: keloClock(), out: {} }; }
async function farmLifeUp(ms = 1100) {
      const P = farmLife.pose; if (!P) return;
      if (P.rx) { farmLife.pose = null; await farmUntil(() => false, 2600); return; }   // (out of the bed the clip itself brings him to his feet beside it)
      const at = P.stand; farmLifePose({ x: at.x, y: keloFloorAt(at.x, at.z), z: at.z }, null, P.ry, 0, ms); await farmUntil(() => false, ms + 300); farmLife.pose = null;
    }

// --- His rubber boots: in the tray by the inner door, or on his feet, as big as those are with the skin he wears
function farmLifeFoot(bone) {
      let F = farmLife.fit.get(bone); if (F) return F;
      const box = new THREE.Box3(), inv = new THREE.Matrix4(), m = new THREE.Matrix4(), b = new THREE.Box3(); bone.updateWorldMatrix(true, true); inv.copy(bone.matrixWorld).invert();
      bone.traverse(o => { if (!o.isMesh || o.userData.farmBoot || !o.geometry.attributes.position) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); box.union(b.copy(o.geometry.boundingBox).applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld))); });
      F = box.isEmpty() ? null : box; if (F) farmLife.fit.set(bone, F); return F;
    }
function farmLifeBoots(H, shell) {
      const L = farmLife, on = farmHouseLog().boots;
      if (!L.boots) { const a = farmLifePiece('boot'), b = a && farmLifePiece('boot'); if (!a) return; L.boots = [a, b]; L.boots.forEach(g => g.traverse(o => { o.userData.farmBoot = true; })); }
      const feet = [keloLeftFoot, keloRightFoot];
      L.boots.forEach((g, i) => {
        const home = !on, to = home ? H.group : feet[i]; if (!to) return;
        if (g.parent !== to) { to.add(g); g.rotation.set(0, 0, 0); if (home) { g.position.set((FARM_LIFE.tray.x - 0.08 + i * 0.16) * FARM_U, 0.25 + (FARM_HOUSE.up + 0.02) * FARM_U, (FARM_LIFE.tray.z - 0.03) * FARM_U); g.scale.setScalar(FARM_U); }
          else { const F = farmLifeFoot(to); if (F) { const w = F.max.x - F.min.x, l = F.max.z - F.min.z; g.scale.set(w * 1.1 / 0.088, FARM_U, l * 1.08 / 0.25); g.position.set((F.min.x + F.max.x) / 2, F.min.y - 0.004, (F.min.z + F.max.z) / 2 - 0.05 * g.scale.z); } } }
        if (on) g.visible = farmInSite(state.botPos.x, state.botPos.z, 30) && !(typeof gearWorn === 'function' && gearWorn()); else g.visible = true;   // (off the farm they lie in the car)
      });
    }
async function farmLifeBootsTo(on) {
      if (farmHouseLog().boots === on || !(await farmLifeStand(FARM_LIFE.tray.by))) return false;
      farmSay(on ? 'Pulling his rubber boots on' : 'Taking his muddy boots off', '🥾', on ? 'Back into the boots, there is mud out there.' : 'Boots off at the door. The floor stays clean.');
      state.microPose = 'strap_low';
      try { if (!(await keloStay(3200))) return false; farmHouseLog().boots = on; return await keloStay(1200); } finally { if (state.microPose === 'strap_low') state.microPose = 'normal'; }
    }
// Boots off, hands washed under the tap and dried
async function farmHouseWash() {
      if (typeof carriedObject !== 'undefined' && carriedObject) { setCarriedObject(null, 0, { stow: true }); await keloHandoffSettled(); }   // (his hands free)
      const S = FARM_LIFE; if (!(await farmGo(farmInAt('farmhouse', 0, 6.3), 240000, 0.5)) || !(await farmLifeInside())) return false;
      await farmLifeBootsTo(false);
      if (!(await farmLifeStand(S.basin.by))) return false;
      farmSay('Washing his hands in the mudroom', '🧼', 'Soap first, then all the way up to the elbows.');
      const l = new THREE.Vector3(), r = new THREE.Vector3(), c = keloClock();
      const rub = () => { const t = c() / 1000, k = 0.035 * Math.sin(t * 7), o = S.basin.at; farmLifeV([o[0] - 0.06, o[1] + 0.05 + k * 0.4, o[2] - 0.045 + k], l); farmLifeV([o[0] - 0.02, o[1] + 0.06 - k * 0.4, o[2] + 0.045 - k], r); return { l, r }; };
      farmLife.water = true; setKeloReach(rub, 60000);
      try { if (!(await keloStay(7000))) return false; } finally { farmLife.water = false; clearKeloReach(rub); }
      if (!(await farmLifeStand(S.towel.by))) return false;
      const c2 = keloClock(), dry = () => { const k = 0.05 * Math.sin(c2() / 1000 * 5), o = S.towel.at; farmLifeV([o[0], o[1] + k, o[2] - 0.06], l); farmLifeV([o[0], o[1] - k, o[2] + 0.06], r); return { l, r }; };
      setKeloReach(dry, 60000); try { return await keloStay(3000); } finally { clearKeloReach(dry); }
    }
async function farmHouseOut() { const ok = await farmLifeBootsTo(true); return (await farmGo(farmInAt('farmhouse', 0, 8.6), 60000, 0.5)) && ok; }

// --- A meal from the farm
function farmHouseMenu() {
      const F = farmState(), has = k => (typeof farm2StoreHas === 'function' ? farm2StoreHas(k) : 0), veg = ['potato', 'carrot', 'bean', 'squash'].find(k => has(k) >= 1), eggs = has('eggs') >= 0.5, loaf = (F.flour || 0) >= 1;
      if (!eggs) return null;
      const names = { potato: 'potatoes', carrot: 'carrots', bean: 'beans', squash: 'squash' };
      return { meal: 'fried eggs' + (veg ? ` with ${names[veg]}` : '') + (loaf ? ' and bread' : ''), from: [`eggs from my own hens`, veg && `${names[veg]} from the plots`, loaf && 'bread of my own flour'].filter(Boolean).join(', '),
        use: () => { farm2StoreTake('eggs', 0.25); if (veg) farm2StoreTake(veg, 0.4); if (loaf) F.flour = Math.max(0, Math.round((F.flour - 0.3) * 100) / 100); } };
    }
function farmHouseMealHere() { return farmLifeHere() && !state.riding && !farmBusy && Math.floor(farmDayNow()) !== farmHouseLog().mealDay && Boolean(farmHouseLog().table || farmHouseMenu()); }
async function farmHouseMeal() {
      const S = FARM_LIFE, T = farmHouseLog(), ready = T.table, menu = ready || farmHouseMenu(), L = farmLife; if (!menu || !farmHouseOpen()) return false;   // (ready: cooked already, the page was loaded again as he ate)
      const hour = worldNow().hour, name = hour < 10 ? 'breakfast' : hour < 16 ? 'the midday meal' : 'supper';
      if (ready) farmSay(`Going back to ${name}`, '🍽️', 'It is on the table already. Cold eggs are still eggs.'); else farmSay(`Going in to cook ${name}`, '🏡', `The farm pays me in food: ${menu.from}.`);
      try {
        if (ready) { if (!farmLifeIn() && !(await farmHouseWash())) return false; if (!(await farmLifeInside()) || !(await farmLifeStand(S.table.by))) return false; } else {
        if (!(await farmHouseWash()) || !(await farmLifeStand(S.counter.by))) return false;
        farmSay(`Fetching the eggs for ${name}`, '🥚', 'Laid this week, a hundred steps from this bowl.');
        await farmLifeTake('bowl'); if (!(await farmLifeStand(S.range.by))) return false;
        await farmLifeDown(); farmLifePut('bowl', S.range.set); farmLifePut('pan', S.range.pan, -0.9); L.cooking = true;
        farmSay(`Cooking ${menu.meal}`, '🍳', 'Butter in, wait for it to stop foaming, then the eggs.'); if (!(await keloStay(2500))) return false;
        farmLifePut('eggs', S.range.pan); const spat = farmLifePut('spatula', S.range.pan), c = keloClock(), hand = new THREE.Vector3(), tip = new THREE.Vector3();
        const stir = () => { const t = c() / 1000, a = t * 1.7, x = S.range.pan[0] + Math.cos(a) * 0.05, z = S.range.pan[2] + Math.sin(a) * 0.06; farmLifeV([x, S.range.pan[1] + 0.012, z], tip); farmLifeV([x + 0.09, S.range.pan[1] + 0.22, z - 0.02], hand); if (spat) { spat.position.copy(tip); spat.quaternion.setFromUnitVectors(farmLifeUpY, hand.clone().sub(tip).normalize()); } return { r: hand }; };
        setKeloReach(stir, 10 * 60000); try { if (!(await keloStay(Math.max(9000, jobMs('home.cook.meal'))))) return false; } finally { clearKeloReach(stir); farmLifeGone('spatula'); }
        L.cooking = false; farmLifeGone('eggs'); farmLifeGone('pan'); farmLifeGone('bowl'); menu.use(); T.table = { meal: menu.meal, from: menu.from };
        const plate = farmLifePiece('plate'); for (const k of ['eggs', 'slice']) { const q = farmLifePiece(k); if (q) { q.scale.setScalar(k === 'eggs' ? 0.75 : 1); q.position.set(k === 'eggs' ? -0.02 : 0.055, 0.004, k === 'eggs' ? 0 : 0.04); plate.add(q); } }
        setCarriedObject(plate); await keloHandoffSettled(); if (!(await farmLifeStand(S.table.by))) return false;
        }
        await farmLifeDown(); const g = farmLifePut('plate', S.table.plate), food = ['eggs', 'slice'].map(k => farmLifePiece(k)); food.forEach((q, i) => { q.scale.setScalar(i ? 1 : 0.75); q.position.set(i ? 0.055 : -0.02, 0.004, i ? 0.04 : 0); g.add(q); });
        // eating: a piece goes up from the plate, and there is less on it every time
        const seat = farmLifeV(S.table.seat), yaw = farmLifeYaw(-1, 0); farmLifePose({ x: seat.x, y: seat.y - (KELO_LEG_Y - KELO_THIGH_R), z: seat.z }, 'eat', yaw);
        farmSay(`Eating ${menu.meal}`, '🍽️', `${menu.from[0].toUpperCase()}${menu.from.slice(1)}. Nothing on this plate came from a shop.`);
        const ms = Math.max(9000, jobMs('home.eat.meal')), n = 8; for (let k = 1; k <= n; k++) { if (!(await keloStay(ms / n))) return false; const s = 1 - k / n; food[0].scale.setScalar(Math.max(0.001, 0.75 * Math.min(1, s * 1.6))); food[1].scale.setScalar(Math.max(0.001, Math.min(1, s * 2.2))); }
        food.forEach(q => { q.visible = false; }); state.fullness = Math.min(100, state.fullness + 45); state.happiness = Math.min(100, state.happiness + 6);
        T.mealDay = Math.floor(farmDayNow()); T.meals++; T.table = null; if (!Array.isArray(state.mealsCooked)) state.mealsCooked = []; state.mealsCooked.unshift({ meal: menu.meal, from: menu.from, note: '', at: Date.now() }); state.mealsCooked.length = Math.min(30, state.mealsCooked.length);
        if (typeof bumpLifeStat === 'function') bumpLifeStat('mealsCooked');
        await farmLifeUp(); farmLifeGone('plate');
        farmDiary(`Cooked ${menu.meal} at the farm`, '🍳', `I took my boots off, washed my hands and cooked ${menu.meal} on the range in the farmhouse: ${menu.from}. I ate at the table by the window and went back out.`);
        await farmHouseOut(); return true;
      } finally { L.cooking = false; if (L.pose) await farmLifeUp(); for (const k of [...L.props.keys()]) farmLifeGone(k); if (typeof carriedObject !== 'undefined' && carriedObject) setCarriedObject(null, 0, { stow: true }); }
    }
const farmLifeUpY = new THREE.Vector3(0, 1, 0);

// --- The wood stove, when it is cold: a log from the rack, three times, and a match
function farmHouseCold() { const w = farmDayInfo(farmDayNow()); return Boolean(w.frozen) || w.season === 'Winter'; }
function farmHouseBurning() { return farmHouseLog().fireTill > farmDayNow(); }
async function farmHouseStove(alone = true) {
      const S = FARM_LIFE; if (!farmHouseOpen()) return false;
      if (alone) { farmSay('Going in to light the wood stove', '🪵', 'The house should not freeze. A fire keeps the pipes and me happy.'); if (!(await farmHouseWash())) return false; }
      try {
        for (let k = 0; k < 2; k++) {
          if (!(await farmLifeStand(S.logs.by))) return false; farmSay('Taking a log from the rack', '🪵', k ? 'One more, a thick one that lasts.' : 'Dry fir. It has been in here since autumn.'); await farmLifeTake('log');
          if (!(await farmLifeStand(S.stove.by))) return false; state.microPose = 'crouch_inspect'; if (!(await keloStay(1800))) return false; await farmLifeDown(); state.microPose = 'normal';
        }
        farmSay('Lighting the wood stove', '🔥', 'Paper, kindling, one match. There it goes.'); state.microPose = 'crouch_inspect'; if (!(await keloStay(3500))) return false;
        farmHouseLog().fireTill = farmDayNow() + FARM_LIFE.fireH / 24; if (!(await keloStay(5000))) return false; state.microPose = 'normal';
        farmSay('Warming up by the wood stove', '🔥', 'You can hear the iron tick as it gets hot.'); if (!(await keloStay(9000))) return false;
        state.happiness = Math.min(100, state.happiness + 5); farmDiary('Lit the wood stove', '🔥', 'It was cold on the farm, so I carried logs in and lit the wood stove in the living room. I stood by it until my hands moved well again.');
        if (alone) await farmHouseOut(); return true;
      } finally { if (state.microPose === 'crouch_inspect') state.microPose = 'normal'; if (typeof carriedObject !== 'undefined' && carriedObject) setCarriedObject(null, 0, { stow: true }); }
    }

// --- A night there: after a late day on the farm, or before a harvest that waits for him. At most every third night, a harvest aside. What js/needs.js goToSleep needs of another bed
function farmHouseHarvestWaits() { return typeof farm2Chores === 'function' && farm2State().startedAt > 0 && farm2Chores().some(c => /^(harvest|pick)/.test(c.key)); }
async function farmLifeLie() {
      const S = FARM_LIFE.bed; if (!(await farmLifeStand(S.by))) return false;
      const at = farmLifeV(S.at), f = farmInFlip('farmhouse'); farmLifePose({ x: at.x, y: at.y, z: at.z }, 'sleep', f > 0 ? 0 : Math.PI, f > 0 ? -Math.PI / 2 : Math.PI / 2, 1); farmHouseLog().nightDay = Math.floor(farmDayNow()); return true;
    }
function farmLifeIn() { const q = state.botPos && farmInLocal('farmhouse', state.botPos, {}); return Boolean(q) && Math.abs(q.x) < FARM_HOUSE.hw && Math.abs(q.z) < FARM_HOUSE.hd; }
// The house stands, but its files are not in yet (just after a page load): at most two minutes, then his bed in town will do
function farmHouseComing() {
      const b = farmState().buildings.farmhouse; if (!b || b.stage !== 'done' || !farmSite() || farmHouseOpen()) return false;
      const L = farmLife, now = performance.now(); if (!L.comingFrom) L.comingFrom = now; return now - L.comingFrom < 120000;
    }
function farmHouseBed(again = false) {
      if (!again) { if (!farmLifeHere() || state.riding || farmBusy) return null; const day = Math.floor(farmDayNow()), T = farmHouseLog(); if (!(worldNow().isNight && (day - T.nightDay >= FARM_LIFE.nights || farmHouseHarvestWaits()))) return null; }
      else if (!farmHouseOpen()) return null;
      const early = farmHouseHarvestWaits();
      return { farm: true, place: 'the farmhouse', asleep: 'Asleep in the farmhouse', woke: early ? 'Up early for the harvest' : 'Woke up on the farm', says: () => (early ? 'Up already. The harvest is right outside the door.' : 'I slept to the sound of the farm. The day begins at the door here.'),
        go: async () => {
          if (again && farmLifeIn()) { farmHouseLog().boots = false; if (!(await farmLifeInside())) return false; return farmLifeLie(); }   // (the page was loaded again as he slept: he stands by the bed)
          farmSay('Staying the night on the farm', '🌙', early ? 'The harvest starts early. I sleep here tonight.' : 'It got late. Tonight I sleep out here.');
          if (!(await farmHouseWash())) return false; if (farmHouseCold() && !farmHouseBurning()) await farmHouseStove(false);
          return farmLifeLie();
        },
        leave: async () => { if (farmLife.pose) { await farmLifeUp(); await farmHouseOut(); } } };
    }

// --- When: with the farm's other chores (js/farm2year.js farm2Chores)
function farmHouseChores(add) {
      if (!farmLifeHere()) return; const T = farmHouseLog(), day = Math.floor(farmDayNow());
      if (state.fullness < FARM_LIFE.hungry && T.mealDay !== day && (T.table || farmHouseMenu())) add(state.fullness < 45 ? 84 : 57, 'house:meal', 'Cook and eat in the farmhouse', farmHouseMeal);
      if (farmHouseCold() && !farmHouseBurning() && T.stoveDay !== day) add(39, 'house:stove', 'Light the wood stove in the farmhouse', async () => { const ok = await farmHouseStove(); if (ok) T.stoveDay = day; return ok; });
    }
// Behind the stove's glass: logs in their embers and flames over them
function farmLifeFlames() {
      const c = document.createElement('canvas'), W = c.width = 128, H = c.height = 96, g = c.getContext('2d'); g.fillStyle = '#120503'; g.fillRect(0, 0, W, H); let s = 5; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      const bed = g.createLinearGradient(0, H, 0, H * 0.45); bed.addColorStop(0, '#ff6a18'); bed.addColorStop(1, 'rgba(120,20,4,0)'); g.fillStyle = bed; g.fillRect(0, H * 0.45, W, H);
      for (const [n, col, w, h] of [[13, 'rgba(226,72,14,0.75)', 15, 62], [11, 'rgba(255,146,36,0.8)', 9, 44], [8, 'rgba(255,226,130,0.9)', 5, 26]]) for (let i = 0; i < n; i++) { const x = 12 + rnd() * (W - 24), t = h * (0.55 + rnd() * 0.45), b = H - 14; g.fillStyle = col; g.beginPath(); g.moveTo(x - w / 2, b); g.quadraticCurveTo(x - w * 0.7, b - t * 0.5, x + (rnd() - 0.5) * w * 1.6, b - t); g.quadraticCurveTo(x + w * 0.7, b - t * 0.45, x + w / 2, b); g.fill(); }
      for (const [x, y, w] of [[14, H - 17, 98], [30, H - 27, 74]]) { g.fillStyle = '#1c0b06'; g.beginPath(); g.ellipse(x + w / 2, y, w / 2, 6, 0.04, 0, 7); g.fill(); g.strokeStyle = '#ff7a20'; g.lineWidth = 1.5; g.stroke(); }
      const t = keloPictureTexture(new THREE.CanvasTexture(c)); t.flipY = false; return t;
    }
// Every frame the house is there (js/farmhouse.js farmHouseFrame): the boots, the water, the fire behind the stove's glass
function farmHouseLifeFrame(now, dt, H, shell) {
      if (!H.group) return; const L = farmLife; farmLifeBoots(H, shell);
      if (!L.fireMat) H.group.traverse(o => { if (o.isMesh && /^own\.fire/.test(o.material.name)) { const m = L.fireMat = o.material; m.emissiveMap = farmLifeFlames(); m.emissive.setHex(0xffffff); m.emissiveIntensity = 0; m.needsUpdate = true; } });   // (its picture there before it is first seen)
      L.fire = Math.max(0, Math.min(1, L.fire + (farmHouseBurning() ? dt : -dt) / 4)); if (L.fireMat && H.drawn) { L.fireMat.emissiveIntensity = L.fire * (1.1 + 0.25 * Math.sin(now * 0.011) + 0.25 * Math.sin(now * 0.027 + 1)); }
      if (L.water && !L.tap) { L.tap = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.014, 0.21 * FARM_U, 8), new THREE.MeshStandardMaterial({ color: 0xcfe4ec, roughness: 0.05, transparent: true, opacity: 0.55 })); L.tap.name = 'farmHouse:water'; L.tap.userData.solidPass = 'water'; scene.add(L.tap); }
      if (L.tap) { L.tap.visible = L.water; if (L.water) { const t = FARM_LIFE.basin.tap; farmLifeV([t[0], t[1] - 0.115, t[2]], L.tap.position); L.tap.scale.x = 1 + 0.12 * Math.sin(now * 0.05); } }
    }
function farmHouseSounds() {
      const L = farmLife; if (!farmHouse.group) return; const at = (k, s, p) => { const v = farmLifeV(p); keloSoundLoop(k, s, v.x, v.y, v.z); };
      if (L.water) at('farmtap', 'water', FARM_LIFE.basin.at); if (L.cooking) at('farmrange', 'sizzle', FARM_LIFE.range.pan); if (L.fire > 0.5) at('farmstove', 'fire', FARM_LIFE.stove.at);
    }
