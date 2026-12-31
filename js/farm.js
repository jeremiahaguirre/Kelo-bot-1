// Kelo-bot-1 — js/farm.js
// Loaded after farmmodels.js. Kelo-1's mechanized grain farm (stage 1): he plans it as one long
// project on his agenda ("Build the farm": research, survey, the land, eight buildings, the machines,
// the inputs, the first season), works on it over many world days, and writes about it in his diary.
// Then every year a season task: plough -> disc -> fertilize -> seed -> spray -> grow -> harvest ->
// dry and store -> sell and mill. Everything he uses comes through the Post Office on real parts
// lists (the roadworks list card, js/roadworks.js), machines run on diesel from the farm's own tank,
// grain sells at the farm stand and on his website (js/shopkeeping.js) and wheat mills into flour he
// cooks with (js/pastimes.js).
// The data model and the crop simulation are in js/farmdata.js, the land in js/farmland.js, the
// models in js/farmmodels.js. Tests: window.farmFastFactor > 1 drives only every Nth pass and
// shortens his pauses; farmFastForward(days) moves the calendar (and the concrete) forward.

// --- What he learns, drives and asks for -------------------------------------------------------------
if (typeof GROUND_JOBS !== 'undefined') {
  GROUND_JOBS.farming = {
    title: 'running a mechanized grain farm', wiki: ['Agriculture', 'Crop rotation', 'Combine harvester', 'Grain drying'],
    learned: 'A grain farm turns on the seasons: plough and work the ground in spring, seed in the planting window, keep weeds and insects down, then combine when the grain is dry enough, dry it to a safe moisture and store it in aerated bins. Rotating wheat, canola and corn keeps the soil and the yields up.',
    tools: [], materials: []
  };
}
if (typeof GEAR_KNOWHOW !== 'undefined') {
  [['farmtractor', FARM_MACHINES.tractor, 'a tractor', 'Tractor', 'Start it in neutral, lower the hitch to the implement, raise it at each headland and turn wide; let the PTO spool up before engaging.'],
   ['farmbigtractor', FARM_MACHINES.bigtractor, 'a 4WD tractor', 'Tractor', 'It steers by bending in the middle: wide turns, the duals spread the weight so it does not pack the soil.'],
   ['combine', FARM_MACHINES.combine, 'a combine harvester', 'Combine harvester', 'Header just above the ground, reel a little faster than the ground speed, watch the grain loss monitor and unload before the tank is full.'],
   ['graintruck', FARM_MACHINES.truck, 'a grain truck', 'Truck', 'Roll the tarp back, back up to the auger hopper, open the gate and lift the box slowly.']]
    .forEach(([key, m, label, wiki, how]) => { if (!GEAR_KNOWHOW.some(r => r.key === key)) GEAR_KNOWHOW.unshift({ key, re: m.re, label, wiki, how, fuel: 'diesel' }); });
}
if (typeof VEHICLE_TYPES !== 'undefined') {
  VEHICLE_TYPES.unshift(
    { kind: 'farmbigtractor', re: FARM_MACHINES.bigtractor.re, mode: 'land', speed: FARM_MACHINES.bigtractor.speed, scale: 1, seatY: 2.5 },
    { kind: 'farmtractor', re: FARM_MACHINES.tractor.re, mode: 'land', speed: FARM_MACHINES.tractor.speed, scale: 1, seatY: 2.2 },
    { kind: 'combine', re: FARM_MACHINES.combine.re, mode: 'land', speed: FARM_MACHINES.combine.speed, scale: 1, seatY: 4 },
    { kind: 'graintruck', re: FARM_MACHINES.truck.re, mode: 'land', speed: FARM_MACHINES.truck.speed, scale: 1, seatY: 1.8 }
  );
}
if (typeof VEHICLE_KIND_WORDS !== 'undefined') Object.assign(VEHICLE_KIND_WORDS, { farmtractor: 'tractor', farmbigtractor: '4WD tractor', combine: 'combine harvester', graintruck: 'grain truck' });
if (typeof VEHICLE_TERRAIN !== 'undefined') Object.assign(VEHICLE_TERRAIN, {
  farmtractor: { max: 0.55, road: 0.6, text: 'fields, farm roads and the lane; slow on the road' },
  farmbigtractor: { max: 0.55, road: 0.6, text: 'fields and the lane; too wide for town' },
  combine: { max: 0.4, road: 0.5, text: 'fields and the farm roads; header off on the lane' },
  graintruck: { max: 0.45, road: 0.6, text: 'roads, the lane and the farm yard' }
});
const FARM_VEHICLE_KINDS = new Set(['farmtractor', 'farmbigtractor', 'combine', 'graintruck']);
function farmMachineOf(key) { const M = FARM_MACHINES[key]; return M ? state.vehicles.find(v => M.re.test(v.name)) || null : null; }
function farmMachineSpec(v) { return Object.values(FARM_MACHINES).find(M => M.re.test(v.name)) || null; }
// Where each farm machine stands, in farm metres and its rotY. The tractors and the grain truck on the apron in front of the shed; the
// combine by the field road in front of its header, nose to it. (It stood nose to tail between the big tractor and the truck and could
// not swing out, and its header lay in the gap between the packing shed and the hay shed, where no combine gets to, 2026-12-23.) Road
// machines working on the farm keep their own slots by the plant
const FARM_BAYS = { farmtractor: [8, 51.4, 0], farmbigtractor: [17.8, 51.4, 0], graintruck: [34, 51.4, 0], combine: [67.125, 106.2, Math.PI] };
function farmBay(kind) { const b = FARM_BAYS[kind], p = b && farmWorld(b[0], b[1]); return p ? [p.x, p.z, b[2] && farmSite().id === 'west' ? 0 : b[2]] : null; }
function farmParkingSlots() { return farmSite() ? Object.keys(FARM_BAYS).map(farmBay) : null; }
// (the four bays of before, whichever came first in the first: a machine saved in one stands in its own now, js/sitemigrate.js)
function farmInOldBay(v) {
      const r = farmBuildingRect('shed'), m = farmSite().id === 'west' ? -1 : 1;
      return Boolean(FARM_BAYS[v.kind]) && [-16, -6, 4, 14].some(x => Math.hypot(v.x - r.x - x * FARM_U * m, v.z - r.z - r.hd - 6 * FARM_U) < 4);
    }
if (typeof parkingSlotsFor === 'function') {
  const farmOrigSlots = parkingSlotsFor;
  parkingSlotsFor = function (type, name = '') {
      const own = type && farmSite() && farmBay(type.kind);
      // (no farm yet: a bay of the Machine Park long enough for the grain truck, 14.5 u. In the yard's its tail stuck at the crate pad, driven as wide as it is)
      if (!own && type && type.kind === 'graintruck' && typeof parkBaysFor === 'function') return parkBaysFor(type.kind);
      return own ? [own] : farmOrigSlots(type, name);
    };
}
// Fuel: farm machines are measured in litres an hour, not percent per unit (js/knowhow.js burnFuel)
function farmBurnLitres(v, litres) {
      const M = farmMachineSpec(v), tank = M ? M.tankL : 400;
      v.fuel = Math.max(0, Math.round((fuelLeft(v) - litres / tank * 100) * 10) / 10);
    }
if (typeof burnFuel === 'function') {
  const farmOrigBurn = burnFuel;
  burnFuel = function (v, distance) {
      // on the farm (and its lane) every machine burns by the hour: about 0.8 L a kilometre at road speed
      if (v && (farmMachineSpec(v) || (farmJobActive && farmInArea(v.x, v.z, 40)))) { farmBurnLitres(v, Math.max(0, distance) / FARM_U / 1000 * 0.8); return; }
      return farmOrigBurn(v, distance);
    };
}

// --- Saying and writing ----------------------------------------------------------------------------
function farmFastK() { return Math.max(1, Number(window.farmFastFactor) || 1); }
// How many times longer a farm job's fixed steps run so the job takes its game time (js/jobtimes.js); baseMs is
// what the steps add up to as written (never shorter than written)
function farmPause(ms) { return new Promise(r => setTimeout(r, Math.max(60, ms / farmFastK()))); }
// Only count completed work intervals. A closed game or a blocked return trip
// cannot finish a batch. Save on the same farm object as its inputs.
// Earlier saves shared one checkpoint between milling and unloading.
function farmRestoreCartWork(F) {
      if (F.work?.key !== 'unload') return;
      F.cartTransfer = { work: F.work };
      delete F.work;
    }
async function farmTimedWork(owner, key, ms) {
      if (owner === state.farm) {
        farmRestoreCartWork(owner);
        if (key === 'unload') owner = owner.cartTransfer || (owner.cartTransfer = {});
      }
      if (!owner.work || owner.work.key !== key || owner.work.ms !== ms) owner.work = { key, ms, done: 0 };
      await jobPhase(owner.work, 'done', ms, farmPause);
      delete owner.work;
    }
// What the card says now; the function it returns puts that back (without saying it out loud a second time)
function farmCard() {
      const was = {};
      for (const k of ['currentLocKey', 'customPlaceName', 'moodEmoji', 'moodTitle', 'speechBubble']) was[k] = state[k];
      const since = keloAsideMark(), back = () => {
        Object.assign(state, keloAsideUnder(was, since));
        if (typeof keloVoice !== 'undefined' && keloVoice) keloVoice.lastBubbleRaw = String(state.speechBubble ?? '');
        if (typeof renderAllUI === 'function') renderAllUI();
      };
      back.was = was;
      return back;
    }
// Says what he does now. The function it returns gives the card back what it said before, for a short act in the middle of
// something longer (a gate, fuel, a hitch); once something else is on the card it leaves that alone.
function farmSay(title, emoji, speech) {
      const before = farmCard();
      state.currentLocKey = 'custom';
      state.customPlaceName = 'his farm';
      state.moodEmoji = emoji || '🌾';
      state.moodTitle = String(title).slice(0, 80);
      if (speech) state.speechBubble = clipSaid(String(speech), 400);
      if (typeof renderAllUI === 'function') renderAllUI();
      const mine = farmSay.mine = state.moodTitle;
      return () => { if (state.moodTitle === mine) before(); else keloAsideOver(mine, before.was); };
    }
// On his way in a farm job with the card of what he did before it still up: the way's own card. "Stored framing kit" stayed while he fetched the tractor
// and drove out with it (BUG-566)
function farmWayCard(title, emoji, speech) { if (farmBusy && !state.riding && state.moodTitle !== farmSay.mine) farmSay(title, emoji, speech); }
function farmDiary(title, emoji, text) {
      state.diaryEntries.unshift({ time: 'On His Farm', location: 'his farm', mood: `${emoji || '🌾'} ${title}`.slice(0, 80),
        vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '', text: `Dear Diary, ${text}`.slice(0, 600) });
      farmLog(title);
      savePersistentBrainState();
    }
function farmPlain(s) { return String(s || '').replace(/^(an?|the)\s+/i, ''); }

// --- Moving about ------------------------------------------------------------------------------------
// He walks (or rides) to a spot and waits until he is there (long trips: up to `ms`)
// (measured to where he was sent, not to state.targetPos: a walk that gives up resets that to where he stands,
// and he is sent again a couple of times before the step gives up)
const FARM_NOSE_NEAR = 3;
async function farmGo(target, ms = 240000, within = 0) {   // (within: only a place on the way, so near is there)
      const goal = { x: target.x, z: target.z };
      farmWayCard('Off to work on the farm', '🌾', 'There is work waiting on the farm.');
      state.targetPos = { ...goal };
      const t0 = Date.now();
      let last = { ...state.botPos }, still = Date.now(), resent = 0;
      let paused = 0, gates = 0, atGate = false, spot = { ...state.botPos, at: Date.now() };
      const near = Math.max(0.7, within, typeof arrivalRadius === 'function' ? arrivalRadius(goal) + 0.2 : 0.7);
      while (Date.now() - t0 - paused < ms) {
        // (at the gate: he is opening or shutting it on his way; this trip goes on once he is through. And while he straps on or takes off his snowshoes: given
        // up at once then, setting up the quarry's crusher ended "stuck" in the snow, three times in 10 s)
        // (four times at the gate on one trip: it will not go that way. The clock stands while he is there, so without a count he was at it for ever, and no other farm job began)
        const g = typeof farmGateRt !== 'undefined' && farmGateRt.busy; if (g && !atGate && ++gates > 3) return false; atGate = g;
        if (typeof keloSeeingTo === 'function' ? keloSeeingTo() : typeof farmGateRt !== 'undefined' && farmGateRt.busy) { await new Promise(r => setTimeout(r, 250)); paused += 250; last = { ...state.botPos }; still = spot.at = Date.now(); continue; }
        const strip = farmImplState.strip;
        if (strip && (state.riding !== strip.vehicle || Math.abs(state.botPos.z - strip.end.z) > 1)) return false;
        if (Math.hypot(goal.x - state.botPos.x, goal.z - state.botPos.z) < near) return true;
        // (its nose at the place, and something stands on that: there, as any drive has it, js/vehicles.js driveVehicleRun. Sent off again and again the grain
        // truck stood a unit off the buyer's place by the road, and the haul came to nothing, BUG-553)
        const nose = state.riding && !(farmToolOn(state.riding) || strip) && typeof drvState !== 'undefined' && drvState.nearEnough;
        if (nose && nose.id === state.riding && nose.at >= t0 && Math.hypot(goal.x - state.botPos.x, goal.z - state.botPos.z) < FARM_NOSE_NEAR) return true;
        if (Math.hypot(state.targetPos.x - goal.x, state.targetPos.z - goal.z) > 0.05) {
          if (++resent > 2) return false;
          state.targetPos = { ...goal };
        }
        if (Math.hypot(state.botPos.x - last.x, state.botPos.z - last.z) > 0.5) { last = { ...state.botPos }; still = Date.now(); }
        else if (Date.now() - still > 25000) return false;   // stuck: the step tries again later
        // (to and fro on one spot before something is no getting on either: he was at that for ten minutes at a time)
        if (Math.hypot(state.botPos.x - spot.x, state.botPos.z - spot.z) > 8) spot = { ...state.botPos, at: Date.now() };
        else if (state.riding && Date.now() - spot.at > 90000) return false;
        await new Promise(r => setTimeout(r, 250));
      }
      return false;
    }
// Into the seat of a machine (walking to it first) and out again
async function farmBoard(v) {
      if (state.riding === v.id) return true;
      if (state.riding) await farmUnboard(state.vehicles.find(x => x.id === state.riding));
      farmWayCard(`Fetching the ${farmPlain(v.name).replace(/ with .*$/, '')}`, '🚜', 'Out to the farm. There is work waiting.');
      // (he climbs in only once he is beside it: no jumping into a seat from wherever he got stuck)
      if (!(await farmGo(boardingSpot(v), 300000))) return false;
      if (typeof keloAtVehicle === 'function' && !keloAtVehicle(v)) return false;
      const type = vehicleTypeFor(v.name);
      state.riding = v.id; state.ridingSpeed = type.speed; state.ridingMode = type.mode;
      state.botRotY = (v.rotY || 0) + Math.PI / 2;
      // (climbs in from beside the door, js/vehicles.js vehClimbIn: not set into the seat at once)
      if (typeof vehClimbIn === 'function') await vehClimbIn(v); else state.botPos = { x: v.x, z: v.z };
      state.targetPos = { ...state.botPos };
      if (typeof manState !== 'undefined') manState.traj = null;   // (a turn begun while he climbed in, to where he had stood: with it under way no way through the yard was planned, js/farmshunt.js, and he came to the hay wagon through it)
      if (typeof keloMotion !== 'undefined' && keloMotion) keloMotion.heading = state.botRotY;
      return true;
    }
async function farmUnboard(v) {
      if (!v || state.riding !== v.id) return;
      v.x = Math.round(state.botPos.x * 100) / 100; v.z = Math.round(state.botPos.z * 100) / 100; v.rotY = state.botRotY - Math.PI / 2;   // (to the centimetre: to 10 it moved by itself as he got out)
      state.riding = null; state.ridingSpeed = 1; state.ridingMode = null;
      if (typeof renderVehicles3D === 'function') renderVehicles3D();
      // (climbs out beside the door along the climb, js/vehicles.js vehClimbOut: not set there at once)
      if (typeof vehClimbOut === 'function') await vehClimbOut(v); else state.botPos = boardingSpot(v);
      state.targetPos = { ...state.botPos };
    }
// From the yard north of the town out to the east farm: down to Farm Road first and out along it. Straight there the bulldozer ran into the corner of
// Workshop north, then into the plants, and no new farm got past its first day (2026-12-23). The places on the way, or none
function farmRoadWay(from, to, home = false) {
      const S = farmSite(), L = S && S.id !== 'west' && farmLanePoints()[0];
      // (and home again: lined up with the gate first. The grader came at it from beside, against its post)
      if (L && home && farmInSite(from.x, from.z) && to.x < L[0] - 1) return [farmWorld(from.x < farmWorld(14, 0).x ? 22 : 14, FARM_GATE_DM), { x: L[0] - 12, z: L[1] }];
      if (!L || typeof pathOffGrid !== 'function' || to.x < L[0] - 1) return [];
      // (to where he stops to open the gate, not nearer: at the lane's own end the dump truck stood too close to back away from it, the gate stayed
      // shut and the lane was never finished. Then straight through before he turns off to where he is going; from beside the gate, on to the lane first)
      const stop = farmGateStop('out', true, false), inside = farmGateStop('in', true, true), through = to.x > inside.x ? [inside] : [];
      if (from.x > PATH_MAX_X + 20) return !farmInSite(from.x, from.z) && farmInSite(to.x, to.z) && from.x > stop.x + 3 ? [stop, ...through] : [];
      if (!(from.z < L[1] - 60 || pathOffGrid(from))) return [];
      return [{ x: PATH_MAX_X - 8, z: L[1], near: 7 }, stop, ...through];
    }
async function farmDrive(v, target, speedK = 1, ms = 300000, straight = 0) {   // (straight: a place on such a way itself, and how near will do)
      if (typeof farmShedHeld === 'function' && !manState.traj && !farmShed.moving && farmShedHeld() === v && !(await farmShedDriveOut(v))) return false;   // (out of the shed's bay first)
      if (!(await farmBoard(v))) return false;
      // (nearer than that the grader shunted to and fro at the corner of the yard road for a spot it only had to pass)
      if (!straight && typeof farmGateBack === 'function') await farmGateBack(v, target);
      if (!straight) for (const q of farmRoadWay(state.botPos, target, !FARM_BAYS[v.kind])) if (!(await farmDrive(v, q, speedK, ms, q.near || 3)) || state.riding !== v.id) return false;
      if (typeof farmToolDrive === 'function' && (await farmToolDrive(v, target, straight)) === 'there') return true;   // (among the buildings with a tool on: js/farmshunt.js)
      if (!straight && !farmToolOn(v.id) && !(typeof manState !== 'undefined' && manState.traj)) await farmShedLane(v, target);   // (not in the middle of a planned way: it was thrown away there)
      const type = vehicleTypeFor(v.name);
      state.ridingSpeed = type.speed * speedK;   // (not faster in the tests' fast mode: at three times the speed the tractor overshot its bends and went through the fence, which no player can see)
      const from = { ...state.botPos };
      const began = Date.now(), outside = !(farmSite() && farmInSite(from.x, from.z) && farmInSite(target.x, target.z));
      let ok = await farmGo(target, ms, straight);
      // (held up on the road: another way, or he waits and goes on to the same place, js/drivekeep.js. Between the farm's buildings its own ways see to that)
      if (!ok && outside && state.riding === v.id && typeof driveKeepOn === 'function') await driveKeepOn(v, target, { there: () => ok, began, move: false, had: Math.hypot(state.botPos.x - from.x, state.botPos.z - from.z) > 10, go: async () => { ok = await farmGo(target, ms, straight); } });
      if (state.riding !== v.id) return false;
      const dist = Math.hypot(state.botPos.x - from.x, state.botPos.z - from.z);
      v.x = state.botPos.x; v.z = state.botPos.z; v.rotY = state.botRotY - Math.PI / 2;
      if (typeof burnFuel === 'function') burnFuel(v, dist);
      return ok;
    }
const FARM_SHED_BEND = [17, 80.8];   // (m: on the row's lane, past the shed's corner)
// Between the yard and the row of tools behind the machine shed there is only the lane along its west wall, 6 m to the ditch and the wire: lined up with it
// first (js/farmshunt.js). As it came out of its bay the tractor had its nose in the wire there, and the cows got no feed
async function farmShedLane(v, target) {
      const me = typeof drvRiding === 'function' && drvRiding();
      if (!me || !me.v || !farmSite() || !farmInSite(state.botPos.x, state.botPos.z) || !farmInSite(target.x, target.z) || typeof farmShuntPath !== 'function') return;
      const a = farmLocalOf(state.botPos.x, state.botPos.z), b = farmLocalOf(target.x, target.z);
      const north = a.dm < 57 && b.dm > 72 && b.dm < 100 && a.xm < 20, out = a.dm > 73 && a.dm < 104 && b.dm < 55 && a.xm < 32;
      if ((!north && !out) || (typeof farmImplState !== 'undefined' && farmImplState.strip)) return;
      // (from the mill's side with the feed mixer on: to before the bend first)
      if (out && (a.xm > 15 || a.dm > 82) && (!(await farmDrive(v, farmWorld(14, 80.8), 1, 90000, 3)) || state.riding !== v.id)) return;
      const at = farmWorld(6.6, north ? 61 : 67), way = await farmShuntPath(me, at, north ? Math.PI : 0, 'nose');
      if (!way || !(await farmFollow(v, at, way)) || !north) return;
      // (and on through it and along the row, a place at a time: for the feed mixer at the row's far end the way there flipped from round the one side of the
      // shed to round the other, and he turned in the lane for good)
      // (round the shed's corner in one curve planned here, heading along the row at its end: sent to the place alone he cut the corner, was held by it,
      // looked for a way for seconds and gave one turn up, in every job with a tool from this row, BUG-490)
      if (b.xm > 20) {
        const e = farmWorld(FARM_SHED_BEND[0], FARM_SHED_BEND[1]), w = farmWorld(FARM_SHED_BEND[0] + 1, FARM_SHED_BEND[1]), now = drvRiding(), bend = now && (await farmShuntPath(now, e, Math.atan2(w.x - e.x, w.z - e.z), 'nose'));
        if (bend && (await farmFollow(v, e, bend)) && state.riding === v.id) { if (b.xm > 38) await farmDrive(v, farmWorld(30, FARM_SHED_BEND[1]), 1, 90000, 3); return; }
        if (state.riding !== v.id) return;
      }
      for (const [xm, dm] of [[6.8, 73], [12, 80.8], [30, 80.8]]) if (xm < 10 || b.xm > xm + 8) if (!(await farmDrive(v, farmWorld(xm, dm), 1, 90000, 3)) || state.riding !== v.id) return;
    }
// Park a farm machine on the shed apron and climb out
async function farmPark(v) {
      if (!v) return;
      const s = parkingSlotsFor(vehicleTypeFor(v.name), v.name)[0];
      farmSay(`Putting the ${farmPlain(v.name).replace(/ with .*$/, '')} away`, '🚜');
      // (held by the implement he has just set down, he gave up and left the machine where it stood: once more, from where he has got to)
      let parked = typeof farmBayIn === 'function' && (await farmBayIn(v, s));
      for (let i = 0; i < 3 && !parked && (!i || state.riding === v.id); i++) parked = await farmDrive(v, { x: s[0], z: s[1] });
      await farmUnboard(v);
      return parked;
    }
// The pump at the farm's tank with its nozzle and hose (js/fuelhose.js), on the cabinet's side to the yard. The tank built anew (another site): a new one
function farmTankRig() {
      const g = farmBuildingMeshes.fueltank, U = FARM_U; if (!g || typeof fuelRig !== 'function') return null;
      if (fuelRigs.farm && fuelRigs.farm.home !== g) { if (fuelRigs.farm.busy) return fuelRigs.farm; delete fuelRigs.farm; }
      return fuelRig('farm', g, new THREE.Vector3(2.85 * U, 0.25 + 0.55 * U, 0.87 * U), new THREE.Vector3(3.14 * U, 0.25 + 0.98 * U, 0.6 * U), new THREE.Vector3(1, 0, 0), 0x15803d);
    }
// Ready to go: know-how, and diesel (filled at the farm's own tank when it is there)
async function farmFuelUp(v) {
      if (!v) return false;
      const rule = knowHowRule(v.name);
      if (rule && !state.knowHow[rule.key]) { readyToOperate(v.name, v); farmFuelUp.why = { type: 'skill', label: `learning to drive the ${farmPlain(v.name).replace(/ with .*$/, '')}` }; return false; }
      farmFuelUp.why = null;
      if (fuelLeft(v) > 35) return true;
      const tank = farmState().buildings.fueltank;
      const M = farmMachineSpec(v), tankL = M ? M.tankL : 400, needL = Math.round((100 - fuelLeft(v)) / 100 * tankL);
      if (tank && tank.stage === 'done' && farmStock('diesel') >= Math.min(needL, 40)) {
        const r = farmBuildingRect('fueltank'), west = farmSite().id === 'west' ? -1 : 1, m = typeof vehicleMeshes !== 'undefined' && vehicleMeshes[v.id], S = m && typeof drvSize === 'function' ? drvSize(v, m) : null, spot = { x: r.x + west * (r.hw + Math.max(5.5, S ? 2.6 + S.len / 2 + Math.abs(S.cx || 0) : 0)), z: r.z + west };   // (the row-crop tractor is 3.6 to its side: at 3.5 it circled the tank and gave up)
        // (too empty to get there: a can from the tank by hand first, js/fueldepot.js, BUG-297)
        let canSrc = null, ride = null;
        if (state.riding !== v.id && typeof fuelReaches === 'function' && !fuelReaches(v, spot)) {
          canSrc = fuelCanSource('diesel', true);
          if (!(await fuelCanFirst(v, 'diesel', spot, canSrc))) { farmFuelUp.why = farmRouteWait('carrying a can of diesel over'); return false; }
          ride = fuelCanRide(v);
        }
        const back = farmSay(`Driving the ${farmPlain(v.name).replace(/ with .*$/, '')} to the diesel tank`, '🚜');
        const there = await farmDrive(v, spot);
        if (ride) { ride(); if (canSrc.can) canSrc.can.visible = true; }
        if (!there) { back(); farmFuelUp.why = farmRouteWait('reaching the diesel tank'); return false; }
        // (by hand, js/fuelhose.js: he gets out, takes the nozzle over to its filler and hangs it back. It filled by itself while he sat in it, BUG-466)
        await farmUnboard(v);
        const name = farmPlain(v.name).replace(/ with .*$/, '');
        const pour = async () => {
          const fuelled = farmSay(`Fuelling the ${name}`, '⛽', `Nozzle in, ${needL} L of diesel from the farm tank.`);
          await farmPause(jobMinutesMs(1 + Math.min(needL, farmStock('diesel')) / 60));
          const got = farmUse('diesel', needL);
          v.fuel = Math.min(100, Math.round((fuelLeft(v) + got / tankL * 100) * 10) / 10);
          farmLog(`Fuelled ${farmPlain(v.name)}: ${Math.round(got)} L`);
          fuelled();
        };
        const rig = farmTankRig();
        // (no way to its filler where it stands: by the can, never by itself)
        if (!rig || typeof fuelByNozzle !== 'function') await pour();
        else if (!(await fuelByNozzle(rig, v, pour)) && typeof fuelByCans === 'function') await fuelByCans(v, 'diesel', { src: fuelCanSource('diesel', true), until: () => fuelLeft(v) > 35 });
        back();
        return fuelLeft(v) > 5;
      }
      if (fuelLeft(v) > 5) return true;
      if (typeof requestFuel === 'function') requestFuel('diesel', `The ${farmPlain(v.name)} is out of diesel and the farm tank is ${tank && tank.stage === 'done' ? 'empty' : 'not set up yet'}.`, v);
      return false;
    }

// --- The implements: parked in a row by the shed, or on the hitch -----------------------------------
const farmImplMeshes = {};
// The heading of the machine when it is at the implement in its place: north, but the plough's (east), the header's and the sprayer's (west)
function farmImplFacing(key) { const e = key === 'plough' ? 1 : key === 'header' || key === 'sprayer' ? -1 : 0; return e ? e * (farmSite() && farmSite().id === 'west' ? -1 : 1) * Math.PI / 2 : Math.PI; }
const FARM_SPRAYER = { at: [30, 14], from: [62, 13.5] };   // (m: its place, and where he has it straight in the lane before it)
function farmImplParkSpot(key) {
      // Park clear of both doors and keep each coupling point on the apron. (The spreader and the cart by the farmhouse: west of the
      // shed they shut the only way to the row behind it.)
      // (the big tractor's two in the middle: beside the west fence it had no room to turn. An open way of 8 m before the row)
      // (the plough reaches 2.7 m to its right only: to the bins, on the west site, the mirror, the other way)
      // The sprayer, 16 m long, lies along the lane, its tongue to the west, east of the farmhouse's front door: he draws it in forwards from the field road and
      // leaves forwards. (Its tongue to the east it had to be turned round before the house first, 21 m with the tractor: from the middle field there was no way
      // to, he stood there for good, 2026-12-24.) The header lies by the field road, and the combine comes nose on to it from the east.
      // The drill, 9 m wide, and the big tractor's disc in the open front yard by the field road, with the rake and the tedder (js/farm2.js), its plough behind the
      // grain bins, nose to the field road (13 m with the tractor, it turns in 10):
      // from the row before the shed the only way out led through the fuel tank and the farmhouse, up to 3 m deep (2026-12-24, ways looked for with routes.play.js).
      // (the cart, 10 m with its tongue, 4 m farther in than the spreader: beside it, by the west fence, there was no curve in from the lane at all, he
      // hauled the empty cart about till the next job, live too, 2026-12-25)
      // (the disc by the south fence, over the lane from where it stood, 13 m farther in: there the livestock hauler backs up to the pen, 3 m deep through it, BUG-621)
      const spots = { drill: [58,22], plough: [68.8,farmSite() && farmSite().id === 'west' ? 94.8 : 97], disc: [65.6,7.5],
        cart: [7.2,30], spreader: [12.2,26], sprayer: FARM_SPRAYER.at, header: [61.5,106.2] };
      return farmWorld(...(spots[key] || spots.plough));
    }
// (with the machine that fetches it: the very spot where its hitch, or the combine's front, is at the implement as it stands there)
// Where on its machine a tool hangs: the header before the combine, a tool with a frame of its own (js/farmhitch.js) on the ends of the three-point links, any other at the
// drawbar's pin, which is nearer the wheels on the row-crop tractor (with all of them 0.42 m further back the tedder and the baler took 30 to 100 s longer, turning out of their bays)
function farmHook(vm, key) { const U = vm && vm.userData; return U ? (key === 'header' ? U.front : U.drawbar && !(typeof FARM_RAISE !== 'undefined' && FARM_RAISE[key]) ? U.drawbar : U.hitch) || null : null; }
function farmCouplingPoint(key, v = null) {
      const p = farmImplParkSpot(key), vm = v && typeof vehicleMeshes !== 'undefined' && vehicleMeshes[v.id], hook = farmHook(vm, key), h = farmImplFacing(key);
      const off = d => ({ x: p.x + Math.sin(h) * d, z: p.z + Math.cos(h) * d });
      if (hook && hook.getWorldPosition) { vm.updateMatrixWorld(true); const q = hook.getWorldPosition(new THREE.Vector3()), d = Math.hypot(q.x - vm.position.x, q.z - vm.position.z); return off(key === 'header' ? -d : d); }
      if (key === 'header') return off(-9);   // (the combine's own bay)
      if (key === 'cart' || key === 'spreader' || key === 'sprayer') return off(2.9 * FARM_U);
      // (the row's tongues point north, onto the open way before it: he comes along that. It was 6.5 u beside each, where the next
      // implement stands, and since vehicles are solid he stopped 2 u short and hitched nothing, 2026-12-23)
      return off((FARM_IMPLEMENTS[key].stage2 ? 1.8 : /^(drill|disc|plough)$/.test(key) ? 3.1 : 1.8) * FARM_U);
    }
function farmRenderImplements() {
      const F = farmState();
      Object.keys(FARM_IMPLEMENTS).forEach(key => {
        const owned = Boolean(F.owned[key]);
        let m = farmImplMeshes[key];
        if (!owned) { if (m) { farmGroup.remove(m); delete farmImplMeshes[key]; } return; }
        if (!m) {
          m = farmImplementModel(key);
          m.name = 'farmImpl:' + key;
          (m.userData.booms || []).forEach(b => { b.rotation.y = -b.userData.fold.side * Math.PI / 2 * 0.98; });   // (parked with its booms folded: open they lay through the drill and the barn)
          farmGroup.add(m);
          farmImplMeshes[key] = m;
        }
        if (typeof farmShedMill === 'function' && (key === 'mill' || key === 'rollermill')) m.visible = !farmShedMill(key);
        if (key === 'mill') {
          const w = farmBuildingRect('workshop');
          m.position.set(w.x + 2.2 * FARM_U, getAnalyticalGroundHeight(w.x, w.z) + 0.25, w.z - 2 * FARM_U);
          return;
        }
        if (F.hitch && F.hitch.impl === key) return;   // the frame hook places it
        if (key === 'header' && farmMachineOf('combine') && F.headerOn) return;
        const p = farmImplParkSpot(key);
        m.position.set(p.x, getAnalyticalGroundHeight(p.x, p.z), p.z);
        m.rotation.set(0, farmImplFacing(key) - Math.PI / 2, 0);
        // (standing it is drawn with the yard's other still things, js/chunks.js, and it lets go of them by itself as it is drawn away. As things that move for good
        // the row's drill and sprayer alone were 37 draws more in the sun's shadow, 4 % of a frame, 2026-12-24)
        if (typeof chunkSettle === 'function' && !(farmImplState.coupling && farmImplState.coupling.key === key)) chunkSettle(m);
      });
    }
// The box round what is drawn of a thing. (Not round what is hidden: the spray's mist and the spreader's fan, 24 m wide, are hidden till
// they work, and with them he had no room to turn anywhere, 2026-12-23)
function farmSeenBox(m) {
      const B = new THREE.Box3(), one = new THREE.Box3(), see = o => { if (o.visible === false || (m.userData && o === m.userData.mist)) return;   /* (nor the spray in the air while it blows) */ if (o.isMesh) B.union(one.setFromBufferAttribute(o.geometry.attributes.position).applyMatrix4(o.matrixWorld)); o.children.forEach(see); };
      m.updateMatrixWorld(true); see(m);
      return B;
    }
// Where the implements in the rows stand: the ground each really takes, from its model's drawn parts (for the ways round them)
function farmImplParked() {
      const F = state.farm, out = [];
      for (const key in farmImplMeshes) {
        const m = farmImplMeshes[key];
        if (/mill/.test(key) || !F.owned[key]) continue;
        const on = F.hitch && F.hitch.impl === key ? F.hitch.vid : key === 'header' && F.headerOn ? (farmMachineOf('combine') || {}).id : null;
        if (on) {   // (on a machine that stands there without him: where it is)
          const B = state.riding && state.riding !== on ? farmSeenBox(m) : null;
          if (B && !B.isEmpty()) out.push({ key, x: (B.min.x + B.max.x) / 2, z: (B.min.z + B.max.z) / 2, ux: 1, uz: 0, a: 0, hl: (B.max.x - B.min.x) / 2, hw: (B.max.z - B.min.z) / 2 });
          continue;
        }
        let b = m.userData.parkBox;
        if (!b || b.n !== m.children.length) {
          const B = farmSeenBox(m);
          if (B.isEmpty()) continue;
          b = m.userData.parkBox = { n: m.children.length, dx: (B.min.x + B.max.x) / 2 - m.position.x, dz: (B.min.z + B.max.z) / 2 - m.position.z, hl: (B.max.x - B.min.x) / 2, hw: (B.max.z - B.min.z) / 2 };
        }
        const p = farmImplParkSpot(key);
        out.push({ key, x: p.x + b.dx, z: p.z + b.dz, ux: 1, uz: 0, a: 0, hl: b.hl, hw: b.hw });
      }
      return out;
    }
// The same for him on foot (js/machinepark.js), but not one that hangs on a machine: the same list until a tool is taken, put back, bought or its model has come
const farmToolsKept = { sig: '', site: null, list: null };
function farmToolsStanding() {
      const F = typeof state !== 'undefined' && state.farm, K = farmToolsKept, S = F && F.site; if (!S || !F.owned) { K.list = null; K.sig = ''; return null; }
      const hand = typeof farmHand !== 'undefined' && farmHand; let sig = (hand ? 'hand' : '') + (F.hitch && F.hitch.impl || '') + '|' + Boolean(F.headerOn) + '|' + S.id; for (const key in farmImplMeshes) if (F.owned[key]) sig += '|' + key + farmImplMeshes[key].children.length;
      // (and the hay wagon on its tractor, while he unloads it behind the barn: he stepped over its tongue and brushed the deck, 10 cm. Turned as it stands)
      const w = F.hitch && F.hitch.impl === 'balewagon' && farmImplMeshes.balewagon; if (w) sig += '|' + [w.position.x, w.position.z, w.rotation.y].map(q => q.toFixed(1));
      if (sig !== K.sig || S !== K.site) { K.sig = sig; K.site = S; K.list = farmImplParked().filter(q => !(F.hitch && F.hitch.impl === q.key) && !(q.key === 'header' && F.headerOn)).flatMap(q => (hand && hand.key === q.key ? farmHandBoxes(q) : [q])); if (w) { const y = w.rotation.y; let B; try { w.rotation.y = 0; w.updateMatrixWorld(true); B = farmSeenBox(w); } finally { w.rotation.y = y; w.updateMatrixWorld(true); }
        if (!B.isEmpty()) { const u = (B.min.x + B.max.x) / 2 - w.position.x, v = (B.min.z + B.max.z) / 2 - w.position.z, c = Math.cos(y), n = Math.sin(y); K.list.push({ key: 'balewagon', x: w.position.x + u * c + v * n, z: w.position.z - u * n + v * c, a: y, hl: (B.max.x - B.min.x) / 2, hw: (B.max.z - B.min.z) / 2 }); } }
        if (!K.list.length) K.list = null; }
      return K.list;
    }
// Each frame: the hitched implement follows the tractor (the header rides on the combine), and its
// parts move while it works
const farmImplState = { coupling: null, working: null, strip: null, lastPos: null, yaw: 0, rode: null, trail: false, spraying: false, round: false, side: 1 };   // (side: which way the reversible plough's soil falls, 1 to the right)
// The orchard sprayer runs behind the tractor on its drawbar while he sprays: its wheels follow its hitch (js/rigplan.js rigLoadTurn). As one rigid piece with
// the tractor, 7 m from its middle to its tail, there was no turning in the 5 m before the trees and he never got into an alley. Away from there it comes back
// into line as he drives, and he backs it into its place as before. Its heading, as the tractor's (state.botRotY)
const FARM_TRAIL = { impl: 'airblast', axle: 2 * FARM_U, swing: 1.25, ease: 1.5, pad: 0.2 };
// On a way of his that was looked at with the sprayer behind (farmFollow, farmPathClear's .l) it goes as it was looked at: backing, a hair's difference grows,
// it folded the other way than planned and went 1 m into the pasture's corner post (BUG-582). Its heading there, or null
function farmTrailPlanned(l0) {
      const M = typeof manState !== 'undefined' ? manState : null, T = M && M.traj, a = T && T.trail && state.farm.hitch && M.rider === state.farm.hitch.vid && T[M.i], b = a && T[M.i + 1];
      if (!a || !b || b.l === undefined) return a && !b && a.l !== undefined ? a.l : null;
      const from = a.l === undefined ? l0 : a.l, L = Math.hypot(b.x - a.x, b.z - a.z) || 1e-6;
      return from + manWrap(b.l - from) * Math.min(1, M.s / L);
    }
function farmTrailYaw(m, h, p) {
      const U = m.userData, at = U.trailAt, l0 = m.rotation.y + Math.PI / 2, d = at ? Math.hypot(p.x - at.x, p.z - at.z) : 0;
      U.trailAt = { x: p.x, z: p.z };
      if (!farmImplState.trail && Math.abs(manWrap(l0 - h)) < 0.002) return h;
      if (!at || d > 4) return h;
      const l = farmTrailPlanned(l0); if (l !== null) return h + Math.max(-FARM_TRAIL.swing, Math.min(FARM_TRAIL.swing, manWrap(l - h)));
      let off = manWrap(Math.atan2(p.x - at.x + Math.sin(l0) * FARM_TRAIL.axle, p.z - at.z + Math.cos(l0) * FARM_TRAIL.axle) - h);
      if (!farmImplState.trail) off *= Math.exp(-d / FARM_TRAIL.ease);
      return h + Math.max(-FARM_TRAIL.swing, Math.min(FARM_TRAIL.swing, off));
    }
// Has a boom room to swing out to angle r? (The sprayer's fold back along its tank, 12 m long: opened as he set off they went through the milk house. They
// wait till he is past it)
function farmBoomFree(b, r) {
      if (typeof vsInDrawn !== 'function' || !b.parent) return true;
      const len = 11 * FARM_U, h = b.parent.rotation.y + r, s = b.userData.fold.side, c = b.parent.localToWorld(b.position.clone()), ux = Math.sin(h) * s, uz = Math.cos(h) * s;
      return vsInDrawn([{ x: c.x + ux * len / 2, z: c.z + uz * len / 2, ux, uz, hl: len / 2, hw: 0.3, y0: c.y - 0.4, y1: c.y + 0.6 }]).max <= 0;
    }
// What hangs behind goes up and down with the ground under its own wheels, turned about the hitch: held level it stood 0.86 u in the ground on the
// farm lane's ramp. `back`: how far behind the hitch it stands on the ground, its wheels, or without any four fifths of its length
const FARM_PITCH = { MOST: 0.25, PER_U: 0.12 };
function farmPitchBack(m) {
      const U = m.userData; if (U.pitchBack && U.pitchOf === m.children.length) return U.pitchBack;
      const at = new THREE.Vector3(), inv = new THREE.Matrix4(), xs = []; m.updateMatrixWorld(true); inv.copy(m.matrixWorld).invert();
      const wheels = new Set(U.wheels || []); m.traverse(o => { if (o.userData.wheelRadius) wheels.add(o); });
      for (const w of wheels) xs.push(at.setFromMatrixPosition(w.matrixWorld).applyMatrix4(inv).x);
      let x = xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
      if (x > -1) { const lo = vsMeasure(m).flatMap(q => q.boxes.map(b => vsRel(q.node, m, inv).elements[12] + b[0])); x = lo.length ? 0.8 * Math.min(...lo) : 0; }
      U.pitchOf = m.children.length; return (U.pitchBack = Math.max(1, -x));
    }
function farmToolPitch(m, p) {
      const L = farmPitchBack(m), a = m.rotation.y, was = m.userData.pitchAt, d = was ? Math.hypot(p.x - was.x, p.z - was.z) : 9;
      const want = Math.max(-FARM_PITCH.MOST, Math.min(FARM_PITCH.MOST, Math.asin(Math.max(-1, Math.min(1, (getAnalyticalGroundHeight(p.x, p.z) - getAnalyticalGroundHeight(p.x - Math.cos(a) * L, p.z + Math.sin(a) * L)) / L)))));
      const now = m.userData.pitch || 0, step = d > 4 ? 9 : d * FARM_PITCH.PER_U + 1e-3;   // (no jerk at a crease in the ground)
      m.userData.pitchAt = { x: p.x, z: p.z }; m.rotation.order = 'YXZ'; m.rotation.z = m.userData.pitch = now + Math.max(-step, Math.min(step, want - now));
    }
function farmImplFrame(now) {
      const F = state.farm;
      if (!F || !farmGroup) return;
      // (what hangs on a machine is part of it for the last check before a vehicle moves, js/vehiclesolid.js: its own plough behind it
      // counted as something in its way, and a tractor with an implement on stood still for good, 2026-12-23. Only while he drives it: for
      // the tractor with the grain cart the combine's header is a thing like any other, it drove through it)
      const C = farmImplState.coupling;
      if (C && C.left) {
        const q = farmImplMeshes[C.key], car = state.vehicles.find(o => o.id === C.vid), vm = car && vehicleMeshes[car.id], b = q && vm && parkRoomBox(parkRoomOf(car.kind, car), vm.position.x, vm.position.z, vm.rotation.y), t = b && farmImplParked().find(o => o.key === C.key);
        if (!t || vsInto(b, t, 0.3) <= 0) farmImplState.coupling = null;
      }
      // (and for the moment after he has got out: in that one frame its own drill counted as 95 cm in the tractor)
      if (F.hitch && state.riding === F.hitch.vid) farmImplState.rode = { vid: F.hitch.vid, at: Date.now() };
      const rode = farmImplState.rode, drives = vid => state.riding === vid || Boolean(rode && rode.vid === vid && Date.now() - rode.at < 500);
      for (const key in farmImplMeshes) farmImplMeshes[key].userData.vsVehicle = Boolean((F.hitch && F.hitch.impl === key && drives(F.hitch.vid)) || (key === 'header' && F.headerOn && state.riding === (farmMachineOf('combine') || {}).id) || (farmImplState.coupling && farmImplState.coupling.key === key && (farmImplState.coupling.near || farmImplState.coupling.left)));   // (.coupling: the one he is backing up to, on the last lined-up way, or has just set down, till he is clear of it)
      const place = (key, vid, anchorKey) => {
        const m = farmImplMeshes[key], vm = typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[vid] : null;
        if (!m || !vm) return;
        const anchor = farmHook(vm, key);
        if (!anchor) return;
        vm.updateMatrixWorld(true);
        const p = anchor.getWorldPosition(new THREE.Vector3());
        const yaw = vm.rotation.y;
        m.position.set(p.x, getAnalyticalGroundHeight(p.x, p.z), p.z);
        m.rotation.set(0, key === FARM_TRAIL.impl ? farmTrailYaw(m, yaw + Math.PI / 2, p) - Math.PI / 2 : yaw, 0);
        if (anchorKey === 'hitch') { if (m.userData.park) farmParkEase(m, key); else farmToolPitch(m, p); farmHitchFrame(key, vid, m, vm, p, farmImplState.working === key); }
        const last = farmImplState.lastPos, d = last ? Math.hypot(p.x - last.x, p.z - last.z) : 0;
        farmImplState.lastPos = { x: p.x, z: p.z };
        // (the sprayer blows while it is between the trees itself, not as he turns before them)
        const row = key === FARM_TRAIL.impl && farmImplState.spraying ? farmLocalOf(p.x - Math.sin(m.rotation.y + Math.PI / 2) * 5, p.z - Math.cos(m.rotation.y + Math.PI / 2) * 5) : null, O = row && FARM2_LAYOUT.orchard;
        const work = row ? row.xm > O.x0 && row.xm < O.x1 && row.dm > O.d0 && row.dm < O.d1 : farmImplState.working === key;
        const U = m.userData;
        (U.discs || []).forEach(g => { g.rotation.z -= d / (0.3 * FARM_U); });
        farmCoulters(U, d); if (key === 'plough') { farmSoilFrame(m, vm, d, Math.min(100, Date.now() - (U.soilAt || 0))); U.soilAt = Date.now(); farmTailFrame(m, p); }
        (U.wheels || []).forEach(w => { w.rotation.z -= d / 0.56; });
        m.traverse(o => { if (o.userData.wheelRadius) o.rotation.z -= d / o.userData.wheelRadius; });
        (U.spinners || []).forEach(s => { s.rotation.y += (work ? 0.6 : 0) * s.userData.spinY; });
        if (U.reel && (work || state.riding === vid)) U.reel.rotation.z -= work ? 0.08 : 0.01;   // (not with nobody in the cab)
        if (U.fan) U.fan.rotation.y += work ? 0.5 : 0;
        if (U.booms) U.booms.forEach(b => { const want = work ? 0 : -b.userData.fold.side * Math.PI / 2 * 0.98; const r = b.rotation.y + (want - b.rotation.y) * 0.04; if (!work || Math.abs(want - b.rotation.y) < 0.01 || farmBoomFree(b, r)) b.rotation.y = r; });
        if (U.mist) U.mist.visible = work;
      };
      if (F.hitch) place(F.hitch.impl, F.hitch.vid, 'hitch');
      const hand = farmHandFrame(); farmLinksRest(F.hitch && F.hitch.vid);
      if (!hand && farmImplMeshes.plough && !(F.hitch && F.hitch.impl === 'plough') && farmImplMeshes.plough.userData.shut !== 0) farmToolStands(farmImplMeshes.plough, 'plough');
      if (F.headerOn) { const c = farmMachineOf('combine'); if (c) place('header', c.id, 'front'); }
      // the combine's unloading auger swings out while it unloads
      const c = farmMachineOf('combine'), cm = c && typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[c.id] : null;
      if (cm && cm.userData.auger) { const want = F.unloading ? cm.userData.auger.userData.swing.out : 0; cm.userData.auger.rotation.y += (want - cm.userData.auger.rotation.y) * 0.05; }
      if (cm && cm.userData.grainMesh) { const t = Math.min(1, (F.combineT || 0) / 8); cm.userData.grainMesh.visible = t > 0.02; cm.userData.grainMesh.scale.y = Math.max(0.01, t); }
      const cart = farmImplMeshes.cart;
      const tr = farmMachineOf('truck'), tm = tr && typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[tr.id] : null;
      const onTruck = tr && F.cartCarrier === tr.id;
      if (cart) {
        cart.userData.grainMesh.visible = !onTruck && F.cartT > 0.1;
        cart.userData.auger.rotation.z += ((!onTruck && F.cartUnloading ? -0.6 : 0.25) - cart.userData.auger.rotation.z) * 0.05;
      }
      if (tm && tm.userData.grainMesh) {
        const tonnes = (onTruck ? F.cartT : F.truckT) || 0;
        tm.userData.grainMesh.visible = tonnes > 0.1;
        tm.userData.grainMesh.scale.y = Math.max(0.01, Math.min(1, tonnes / 14));
      }
      // the dryer's burner glows while it runs
      const dry = farmBuildingMeshes.dryer;
      if (dry && dry.userData.flame) dry.userData.flame.visible = Boolean(F.drying);
    }
// How near a spot beside the implement, whence he backs onto it, will do: the way back is planned from where he stands. (For the last metre to it he turned a hand's
// breadth every ten seconds, for up to 100 s, and with the tractor's nose at the hay shed's wall he never got there and mowed nothing)
const FARM_LAND_NEAR = 1.6;
// Up to an implement: there first, then lined up with it, a tractor backing, the combine
// nose on to its header. A long tractor that has turned in as near as it can is there too (the pin reaches 2.2 u)
// Spots before the place p (facing h) where tractor and tool have room to stand, and back in from: straight ahead of it, or to one side, turned; three at most
function farmAhead(me, p, h) {
      const out = [];
      for (const k of [1.5, 1.1]) for (const side of [0, 0.7, -0.7, 1.4, -1.4]) for (const turn of side ? [Math.sign(side) * 0.8, Math.sign(side) * 1.5, -Math.sign(side) * 0.8] : [0]) {
        const q = { x: p.x + (Math.sin(h) * k + Math.cos(h) * side) * me.turnR, z: p.z + (Math.cos(h) * k - Math.sin(h) * side) * me.turnR, h: manWrap(h + turn) };
        if (farmInSite(q.x, q.z, -2) && farmPathClear(me, [q, { ...q }]) && out.push(q) === 3) return out;
        if (out.length && out[out.length - 1].x === q.x && out[out.length - 1].z === q.z) break;   // (one heading a spot is enough: he comes to it as he can)
      }
      return out;
    }
async function farmAtCoupling(v, key) {
      const nose = key === 'header', p = farmCouplingPoint(key, v), short = farmCouplingPoint(key), here = () => state.riding === v.id && Math.hypot(state.botPos.x - p.x, state.botPos.z - p.z) < (nose ? 4.5 : 2.2);
      if (!(await farmBoard(v))) return false;
      farmImplState.coupling = { key, vid: v.id };
      // (it is on him and he stands where it goes: set down as it is. The combine drove a round to its own spot and put the header down facing the other way)
      if (farmState().hitch && farmState().hitch.vid === v.id && farmState().hitch.impl === key && Math.hypot(state.botPos.x - p.x, state.botPos.z - p.z) < 0.8 && Math.abs(manWrap(state.botRotY - farmImplFacing(key))) < 0.12) return true;
      // (the grain cart and the spreader are drawn into their place from the lane, nose north, and he drives on out by the shed: with one
      // behind him there is no turning between the farmhouse and the ditch)
      if ((key === 'cart' || key === 'spreader') && farmState().hitch) {
        const at = farmLocalOf(p.x, p.z);
        const from = [9, 14].map(x => [at.xm + x, FARM_GATE_DM + 1]);
        for (const [x, d] of from) {
          if (!(await farmDrive(v, farmWorld(x, d))) || state.riding !== v.id) continue;
          if (typeof farmStandStill === 'function' && !(await farmStandStill())) return false;
          const pull = farmRoundPath(drvRiding(), p, farmImplFacing(key), 'nose');
          if (pull && (await farmFollow(v, p, pull)) !== false && here()) return true;
        }
      }
      if (key === 'sprayer' && farmToolOn(v.id)) {
        const h = farmImplFacing(key), q = farmWorld(...FARM_SPRAYER.from), square = () => state.riding === v.id && Math.hypot(state.botPos.x - p.x, state.botPos.z - p.z) < 0.8 && Math.abs(manWrap(state.botRotY - h)) < 0.12;
        for (let i = 0; i < 2; i++) { await farmToolDrive(v, q, 1.5, h); if (state.riding !== v.id) return false; farmImplState.coupling.near = true; await farmToolDrive(v, p, 1, h); if (square()) return true; if (state.riding !== v.id) return false; }
      }
      // (with the tool on: to where he has it straight ahead of its place, and back from there)
      const h0 = farmImplFacing(key), leads = !nose && (farmToolOn(v.id) || (typeof FARM_BARE !== 'undefined' && FARM_BARE.test(v.kind) && Math.hypot(state.botPos.x - p.x, state.botPos.z - p.z) > 14)) && drvRiding() ? farmAhead(drvRiding(), p, h0) : []; let lead = short;
      for (const q of farmToolOn(v.id) ? leads : leads.slice(0, 1)) { if (state.riding !== v.id) return false; if ((await farmToolDrive(v, q, 2)) === 'there') { lead = q; break; } }
      // (no way planned to there: he drives there as he drives anywhere, and not to the tool's own place, where he came to stand crosswise before it with no room to
      // turn but through it: the small tractor went 1.4 m deep through the hay wagon, 2026-12-25)
      if (lead === short && leads.length && !farmToolOn(v.id)) { await farmDrive(v, leads[0]); if (state.riding !== v.id) return false; if (Math.hypot(state.botPos.x - leads[0].x, state.botPos.z - leads[0].z) < 2.2) lead = leads[0]; }
      if (lead === short && !(await farmDrive(v, lead)) && !here() && !(state.riding === v.id && Math.hypot(state.botPos.x - lead.x, state.botPos.z - lead.z) < 2.2)) { farmImplState.coupling = null; return false; }
      const h = farmImplFacing(key), way = () => { const me = typeof drvRiding === 'function' && drvRiding(); return me && farmRoundPath(me, p, h, nose ? 'nose' : 'back'); };
      // (the tool he comes for is a thing like any other but on the last straight bit up to it: his curve went 70 cm through the orchard sprayer. Only where
      // there is no other way, as before)
      const look = async (rounds = [true, false]) => { if (typeof farmStandStill === 'function' && !(await farmStandStill())) return false; for (const round of rounds) { farmImplState.round = round; try { const q = way(); if (q !== false) return q; const t = drvRiding() && (await farmShuntPath(drvRiding(), p, h, nose ? 'nose' : 'back')); if (t || state.riding !== v.id) return t; } finally { farmImplState.round = false; } } return false; };
      const paced = T => (typeof farmPaced === 'function' ? farmPaced(T) : T); let path = await look([true]);
      // (no way to line up from there: from a spot ahead and to one side, whence it backs round in one curve)
      // (a three-point turn where one curve does not fit, js/farmshunt.js)
      const R = path === false && drvRiding().turnR, land = [...new Array(R ? 2 : 0)].map((_, i) => { const k = i ? 1 : -1, d = nose ? -R * 1.4 : R * 1.2; return { x: p.x + Math.sin(h) * d + Math.cos(h) * R * 1.2 * k, z: p.z + Math.cos(h) * d - Math.sin(h) * R * 1.2 * k }; });
      // (none round the tool from where he stands: from up to three other spots before it, the tool a thing like any other there too, and only then through where
      // it stands. The small tractor went 2.1 m deep through the tedder and 1.1 m through the square baler, live too)
      const roomAt = q => { const was = farmImplState.round; farmImplState.round = true; try { return farmPathClear(drvRiding(), [{ ...q }, { ...q }]); } finally { farmImplState.round = was; } };
      if (path === false && !nose && drvRiding() && !farmToolOn(v.id)) { let n = 0; for (const q of leads.filter(q => q !== lead).concat(land.map(q => ({ ...q, h: h + Math.PI / 2 })))) {
        if (path || n === 3 || state.riding !== v.id) break; if (Math.hypot(state.botPos.x - q.x, state.botPos.z - q.z) < 1.5 || !roomAt(q)) continue; n++; if (await farmDrive(v, q, 1, 60000, FARM_LAND_NEAR)) path = await look([true]);
      } }
      if (path === false && state.riding === v.id) path = await look([false]);
      for (const q of land) { if (path || state.riding !== v.id) break; if (farmPathClear(drvRiding(), [{ ...q, h: h + Math.PI / 2 }, { ...q, h: h + Math.PI / 2 }]) && (await farmDrive(v, q, 1, 60000, FARM_LAND_NEAR)) && (typeof farmStandStill !== 'function' || (await farmStandStill()))) path = way(); }
      // (come to its place with the tool on, but crosswise, and no way to turn there: out to a spot before it and in again from there. The hay wagon stayed on
      // the tractor and went into its bay with it, live too, 2026-12-25)
      if (!path && !nose && farmToolOn(v.id)) for (const q of leads.concat(land)) {
        if (state.riding !== v.id) return false; if (here() && Math.abs(manWrap(state.botRotY - h)) < 0.35) break;
        if (Math.hypot(state.botPos.x - q.x, state.botPos.z - q.z) > 2 && !(await farmDrive(v, q, 1, 90000, 3))) continue; path = await look(); if (path) break;
      }
      if (path) {
        // (from here on it is his own, and he waits till the map of what is drawn there says so: on his way to it he went through the drill)
        farmImplState.coupling.near = true;
        const me = drvRiding(); for (let i = 0; i < 25 && typeof vsPoseHits === 'function' && vsPoseHits(v, p.x, p.z, h, me) > 0; i++) { await new Promise(r => setTimeout(r, 200)); if (typeof vsLandAgain === 'function') await vsLandAgain(p.x - 10, p.z - 10, p.x + 10, p.z + 10); }   // (looked over at once: he sat 5 s before the plough till its squares had their turn)
        await farmFollow(v, p, paced(path));
        // (there is there only when it stands square: held up on its curve it drove to the spot as it came, a quarter turn off, and the tool jumped round to
        // it, 6 u. From where it stands now the way is looked for again)
        const square = () => state.riding === v.id && Math.hypot(state.botPos.x - p.x, state.botPos.z - p.z) < 0.8 && Math.abs(manWrap(state.botRotY - h)) < 0.12;
        for (let i = 0; i < 4 && !square() && state.riding === v.id; i++) {
          const again = i < 3 ? (await look([true])) || ((await farmDrive(v, land.length ? land[i % land.length] : short)) && (await look([true]))) : await look();
          if (again) await farmFollow(v, p, paced(again));
        }
      } else if (R && !here() && !(await farmDrive(v, short)) && !here()) return false;
      // (there, but crosswise, is not there: the mixer jumped 6 u round into its place)
      return here() && (nose || Math.abs(manWrap(state.botRotY - h)) < 0.35);
    }
// Before the tool he set down, where ten units straight ahead leave no room to turn: ahead only as far as a bend away from there is free, the tool as solid as
// the rest, and round it. (Before the seed drill he pulled up to the rails of the cattle pen, 1.4 u free before him and behind: no way was found from there in
// any run, the valley's driver worked him out in a minute or more, now and then not at all, BUG-579.) Null: ten ahead do, or there is no such bend
function farmClearBend(me, from, h) {
      const R = me.turnR, bends = p => [1.5, 1.1, 0.8].flatMap(k => [1, -1].map(lock => farmShuntMove(p, 1, lock, R, R * k))), was = farmImplState.round; farmImplState.round = true;
      try {
        for (const d of [10, 8.5, 7, 6, 5, 4.2, 3.5, 2.8, 2]) {
          const n = Math.ceil(d / 0.35), path = [{ ...from, h, rev: false }]; for (let i = 1; i <= n; i++) path.push({ x: from.x + Math.sin(h) * d * i / n, z: from.z + Math.cos(h) * d * i / n, h, rev: false });
          if (!farmPathClear(me, path)) continue; const end = path[n], arc = bends(end).find(a => farmPathClear(me, [{ ...end }, ...a])); if (arc) return d === 10 ? null : path.concat(arc);
        }
      } finally { farmImplState.round = was; }
      return null;
    }
// Away from the implement he set down, straight, till he is clear of it: a tractor forward, the combine back into its bay
async function farmClearOf(v, key) {
      const bay = farmCouplingPoint(key), h = state.botRotY, rev = key === 'header', k = rev ? -1 : 1, from = { ...state.botPos };
      const me = typeof drvRiding === 'function' && drvRiding();
      const bend = !rev && me && farmClearBend(me, from, h); if (bend) await farmFollow(v, bend[bend.length - 1], farmPaced(bend));
      // (else well away where there is room: turning round 2.5 m before a tool he caught its corner by 2 cm and was held there for good)
      for (const d of bend ? [] : rev ? [Math.hypot(bay.x - from.x, bay.z - from.z)] : [10, 7, 4, 3, 2, 1.2]) {
        const n = Math.ceil(d / 0.35), path = [{ ...from, h, rev }];
        for (let i = 1; i <= n; i++) path.push({ x: from.x + Math.sin(h) * d * k * i / n, z: from.z + Math.cos(h) * d * k * i / n, h, rev });
        if (me && n && farmPathClear(me, path)) { await farmFollow(v, path[n], path); break; }
      }
      if (farmImplState.coupling) farmImplState.coupling.left = true;   // (farmImplFrame lets go of it once he is clear: set down at a slant he may stand over it still, and was held there for good)
      // (and he waits till the map of what is drawn there knows it: his next way was planned back through the baler he had just set down, and it held him for good)
      const q = farmImplParked().find(o => o.key === key), D = me && q && typeof vsKnown === 'function' ? () => ({ boxes: null, D: vsKnown(v).D }) : null;
      for (let i = 0; D && i < 40 && (farmImplState.coupling || vsPoseHits(v, q.x, q.z, 0, { len: q.hw * 1.6, half: q.hl * 0.8, cx: 0 }, 0, D()) === 0); i++) await new Promise(r => setTimeout(r, 200));
    }
// The yard on the map of what is drawn, gone over again: a tool came off its place or went on to it (js/vehiclesolid.js)
function farmLookOver() { const a = farmWorld(0, 0), b = farmWorld(82, 114); if (typeof vsAskLand === 'function') vsAskLand(Math.min(a.x, b.x), Math.min(a.z, b.z), Math.max(a.x, b.x), Math.max(a.z, b.z)); }
// Has this tool a frame of its own, with pins he can set (js/farmhitch.js)?
function farmFramed(key) { const m = farmImplMeshes[key]; return Boolean(typeof FARM_RAISE !== 'undefined' && FARM_RAISE[key] && m && m.userData.nodes); }
async function farmHitch(v, key) {
      const F = farmState();
      if (F.hitch && F.hitch.impl === key && F.hitch.vid === v.id) return true;
      if (F.hitch && (await farmUnhitch()) === false) return false;
      try {
        // back up to it
        if (!(await farmAtCoupling(v, key))) return false;
        farmLookOver();
        const back = farmSay(`Hitching the ${FARM_IMPLEMENTS[key].label.toLowerCase()}`, '🔗', 'Lower the arms, pin the hitch, lock the top link, hoses and the PTO shaft on.');
        const done = farmFramed(key) && (await farmByHand(v, key, true)); if (done === 'shut') { back(); return false; } if (!done) await farmPause(jobMinutesMs(2));   // (js/farmhitch.js; the tools without a frame of their own yet: as before)
        F.hitch = { vid: v.id, impl: key };
        if (farmFramed(key)) await farmToolUpDown(farmImplMeshes[key], key, true);
        back();
      } finally { farmImplState.coupling = null; }
      return true;
    }
async function farmUnhitch() {
      const F = farmState();
      if (!F.hitch) return;
      const v = state.vehicles.find(x => x.id === F.hitch.vid), key = F.hitch.impl;
      if (!v) return false;
      const back = farmSay(`Putting the ${FARM_IMPLEMENTS[key].label.toLowerCase()} back`, '🔗');
      try {
        if (!(await farmAtCoupling(v, key))) return false;
        const tool = farmImplMeshes[key];
        if (farmFramed(key)) { farmImplState.side = 1; if (farmImplState.coupling) farmImplState.coupling.near = true; for (let i = 0; i < 80 && (tool.userData.roll || tool.userData.swing); i++) await farmPause(100); await farmToolUpDown(tool, key, false); }
        F.hitch = null; farmImplState.down = false; if (tool) tool.userData.park = null;
        if (farmFramed(key)) { farmRenderImplements(); if ((await farmByHand(v, key, false)) === 'shut') { F.hitch = { vid: v.id, impl: key }; await farmToolUpDown(tool, key, true); return false; } }
        farmImplState.working = null;
        if (farmImplState.coupling) farmImplState.coupling.near = true;
        farmRenderImplements();
        farmLookOver();
        await farmClearOf(v, key);
      } finally { back(); farmImplState.down = false; if (farmImplState.coupling && !farmImplState.coupling.left) farmImplState.coupling = null; }
    }

// --- Parts lists through the Post Office (the roadworks list card) ----------------------------------
// A farm list is a 'joblist' request with farm: true. Its lines: { id, fk: 'supply'|'machine'|'impl'|
// 'part'|'rw'|'tool', key, b (building), name, qty, unit, kind, why }
function farmLineGot(l) {
      const F = farmState();
      if (l.fk === 'supply' || l.fk === 'part') return Math.min(l.qty, l.got || 0);
      if (l.fk === 'machine') return farmMachineOf(l.key) ? 1 : 0;
      if (l.fk === 'impl') return F.owned[l.key] ? 1 : 0;
      if (l.fk === 'rw') return typeof rwGearOwned === 'function' && rwGearOwned(l.key) ? 1 : 0;
      if (l.fk === 'tool') return hasItem(new RegExp(l.re || escapeRegExp(l.name), 'i')) ? 1 : 0;
      return l.got || 0;
    }
if (typeof rwLineGot === 'function') {
  const farmOrigLineGot = rwLineGot;
  rwLineGot = function (l) { return l && l.fk ? farmLineGot(l) : farmOrigLineGot(l); };
}
function farmListRequest(listKey) { return (state.requestsToUser || []).find(r => r.category === 'joblist' && r.farm && r.farmList === listKey && !r.declined) || null; }
function farmSendList(listKey, title, icon, question, lines) {
      let req = farmListRequest(listKey);
      // (one that came in full is over: what is short now goes on a new list)
      if (req && !req.lines.every(l => farmLineGot(l) >= l.qty)) return req;
      const need = lines.map(l => ({ ...l, sent: 0, got: 0 })).filter(l => farmLineGot(l) < l.qty);
      if (!need.length) return req || null;
      req = { id: 'req-farm-' + listKey + '-' + Date.now().toString(36), category: 'joblist', farm: true, farmList: listKey, icon, urgency: 'Parts list',
        title: String(title).slice(0, 80), question, jobTask: (agendaGet('farm:main') || {}).id || null, lines: need, listRev: Date.now(), fulfilled: false, declined: false, userAnswer: '' };
      state.requestsToUser.unshift(req);
      [agendaGet('farm:main'), agendaOpenTasks().find(x => x.kind === 'farmseason')].filter(Boolean).forEach(t => { t.data.reqIds = [...new Set([...(t.data.reqIds || []), req.id])]; });
      showToast(`${icon} Kelo-1 sent you his farm list: ${title}`);
      savePersistentBrainState();
      return req;
    }
function farmListDone(listKey, filter = null) {
      const req = (state.requestsToUser || []).filter(r => r.category === 'joblist' && r.farm && r.farmList === listKey).sort((a, b) => b.listRev - a.listRev)[0];
      if (!req) return false;
      return req.lines.filter(l => !filter || filter(l)).every(l => farmLineGot(l) >= l.qty);
    }
if (typeof sendRoadworkList === 'function') {
  const farmOrigSendList = sendRoadworkList;
  sendRoadworkList = function (reqId, lineIds = null, visitor = 'curiousWanderer') {
      const req = state.requestsToUser.find(r => r.id === reqId);
      const entry = farmOrigSendList(reqId, lineIds, visitor);
      if (entry && req && req.farm) { entry.name = `Farm kit: ${req.title.replace(/^Farm list: /, '')}`.slice(0, 80); entry.emoji = req.icon; }
      return entry;
    };
}
if (typeof openRoadworkKit === 'function') {
  const farmOrigOpenKit = openRoadworkKit;
  openRoadworkKit = async function (parcel) {
      const req = state.requestsToUser.find(r => r.id === parcel.jobKit.reqId);
      if (!req || !req.farm) return farmOrigOpenKit(parcel);
      return farmOpenKit(parcel, req);
    };
}
async function farmOpenKit(parcel, req) {
      const F = farmState(), got = [];
      (parcel.jobKit.lines || []).forEach(([id, qty]) => {
        const l = req.lines.find(x => x.id === id);
        if (!l) return;
        if (l.fk === 'supply') {
          // bulk loads go straight to the farm with whoever sells them; the rest waits at the Post Office until he
          // hauls it out (js/farmhaul.js), and only then is it on the farm's books
          const s = FARM_SUPPLIES[l.key], amt = qty * s.per;
          if (typeof farmToHaul === 'function' && !farmHaulDirect(l.key)) { const H = farmToHaul(); H[l.key] = Math.round(((H[l.key] || 0) + amt) * 100) / 100; }
          else farmAdd(l.key, amt);
          l.got = Math.min(l.qty, (l.got || 0) + qty); got.push(`${farmFmt(l.key, amt)} of ${s.label}`); return;
        }
        if (l.fk === 'part') { l.got = Math.min(l.qty, (l.got || 0) + qty); got.push(`${qty} × ${l.name.replace(/\s*\(.*\)$/, '')}`); return; }
        if (l.fk === 'impl') { F.owned[l.key] = { at: Date.now() }; state.belongings.unshift({ name: l.name, category: 'tool', emoji: '🚜', from: parcel.from }); got.push(farmPlain(l.name)); return; }
        if (l.fk === 'machine' || l.fk === 'rw') {
          const ask = l.name;
          state.belongings.unshift({ name: ask, category: 'vehicle', emoji: '🚜', from: parcel.from });
          if (typeof registerVehicle === 'function') (typeof vehicleArrives === 'function' ? vehicleArrives : registerVehicle)(ask);
          got.push(farmPlain(ask));
          return;
        }
        if (l.fk === 'tool') { state.toolInventory.unshift(l.name); state.unstoredItems.push(l.name); got.push(farmPlain(l.name)); }
      });
      if (typeof finishMailDelivery === 'function') finishMailDelivery(parcel);   // (counted: out of the mailbox at once, or a reload while he reads it counts it twice)
      req.listRev = Date.now();
      state.giftLog.unshift({ type: 'request', name: parcel.name, category: 'material', emoji: parcel.emoji, from: parcel.from, note: String(parcel.note || '').slice(0, 200), time: parcel.time, reaction: '' });
      if (state.giftLog.length > 30) state.giftLog.length = 30;
      state.moodEmoji = parcel.emoji || '🌾';
      state.moodTitle = `Unpacked ${parcel.name.toLowerCase()}`.slice(0, 80);
      state.speechBubble = clipSaid(`For the farm: ${got.slice(0, 5).join(', ')}${got.length > 5 ? ` and ${got.length - 5} more` : ''}. Thank you, ${parcel.from}! ${typeof farmToHaulKeys === 'function' && farmToHaulKeys().length ? 'I will haul it out to the farm.' : 'It is delivered out to the farm.'}`, 400);
      state.giftLog[0].reaction = state.speechBubble;
      state.chatLog.push({ sender: 'Kelo-1', text: state.speechBubble, time: 'Just now', isBot: true });
      farmLog(`Kit arrived: ${got.slice(0, 3).join(', ')}`);
      farmRenderImplements();
      savePersistentBrainState();
      renderAllUI();
      if (typeof sleepPace === 'function') await sleepPace(1200);
      return true;
    }

// What each list holds (sized to the real job)
function farmPerimeterM() { const S = farmSite(); return 2 * ((S.maxX - S.minX) + (S.maxZ - S.minZ)) / FARM_U; }
function farmLandListLines() {
      const per = farmPerimeterM(), laneM = farmLaneLength() / FARM_U;
      const s = (key, qty, why) => ({ id: 's-' + key, fk: 'supply', key, name: FARM_SUPPLIES[key].ask, qty: Math.max(1, qty), unit: '×', kind: 'c', why });
      const lines = [
        s('stakes', 1, 'corners, building sites and field edges'),
        s('posts', Math.ceil(per / 5 / 50), `${Math.round(per)} m of fence, a post every 5 m`),
        s('wire', Math.ceil(per / 330), 'woven wire all the way round'),
        s('gates', 1, 'the gate on the lane'),
        s('culvert', 1, 'under the lane where it crosses the ditch'),
        s('tile', Math.ceil(600 / 75), 'drain tile from the low corner to the ditch'),
        s('gravel', Math.ceil(laneM * 4.8 * 0.2 * 2.0 / 20 + 6), `${Math.round(laneM)} m of lane and the yard, 20 cm of gravel`)
      ];
      [['dozer', 'clears the brush and pushes the cut and fill'], ['grader', 'trims the ground and the lane to grade'], ['excavator', 'digs the ditches and sets the culvert'], ['truck', 'hauls the gravel for the lane']]
        .forEach(([k, why]) => { if (typeof RW_GEAR !== 'undefined' && RW_GEAR[k]) lines.push({ id: 'g-' + k, fk: 'rw', key: k, name: RW_GEAR[k].ask, qty: 1, unit: '', kind: 'vehicle', why }); });
      lines.push({ id: 't-saw', fk: 'tool', name: 'A chainsaw with a 20 in bar', re: 'chainsaw', qty: 1, unit: '', kind: 'tool', why: 'to buck up the trees the dozer pushes over' });
      lines.push({ id: 't-pd', fk: 'tool', name: 'A gas-powered fence post driver', re: 'post driver', qty: 1, unit: '', kind: 'tool', why: 'drives the fence posts' });
      return lines;
    }
function farmBuildListLines() {
      const lines = [];
      FARM_BUILD_ORDER.forEach(k => FARM_BUILDINGS[k].parts.forEach(([name, qty, kind], i) => lines.push({ id: `p-${k}-${i}`, fk: 'part', b: k, key: k, name, qty, unit: '×', kind: kind === 'c' ? 'c' : 'tool', why: FARM_BUILDINGS[k].label })));
      lines.push({ id: 't-tools', fk: 'tool', name: 'A framing kit: nail gun, compressor hose, chalk line, laser level', re: 'framing kit|nail gun', qty: 1, unit: '', kind: 'tool', why: 'framing and siding' });
      return lines;
    }
function farmMachineListLines() {
      const lines = [];
      ['tractor', 'combine', 'truck'].forEach(k => lines.push({ id: 'm-' + k, fk: 'machine', key: k, name: FARM_MACHINES[k].ask, qty: 1, unit: '', kind: 'vehicle', why: { tractor: 'pulls every implement', combine: 'cuts, threshes and cleans the grain', truck: 'hauls grain to buyers' }[k] }));
      Object.entries(FARM_IMPLEMENTS).forEach(([k, I]) => lines.push({ id: 'i-' + k, fk: 'impl', key: k, name: I.ask, qty: 1, unit: '', kind: 'tool', why: I.op === 'mill' ? 'mills wheat into flour in the workshop corner' : `${FARM_OPS[I.op] ? FARM_OPS[I.op].label.toLowerCase() : I.op === 'cart' ? 'carts grain from the combine to the dryer' : I.op}` }));
      return lines;
    }
// Seed, fertilizer, chemicals and fuel for the coming season, from the fields' plan
function farmInputLines() {
      const F = farmState(), need = {};
      const add = (k, a) => { need[k] = (need[k] || 0) + a; };
      F.fields.forEach(f => {
        const crop = farmNextCropFor(f), C = FARM_CROPS[crop], ha = farmFieldHa(f);
        add('seed_' + crop, C.seed * ha);
        // nitrogen to the crop's need less what the soil gives, half as urea; phosphate as MAP
        add('urea', Math.max(0, C.n - 45) / 0.46 * ha);
        add('map', 60 * ha);
        add('herbicide', 2.5 * ha);
        add('insecticide', 0.1 * ha);
      });
      const ha = F.fields.reduce((s, f) => s + farmFieldHa(f), 0);
      add('diesel', ha * (22 + 9 + 3 + 7 + 2 + 18) * 1.2 + 400);
      add('propane', ha * 6 * 8 * 1.6);
      add('sacks', 50);
      return Object.entries(need).map(([k, amt]) => {
        const s = FARM_SUPPLIES[k], short = Math.max(0, amt - farmStock(k));
        return { id: 's-' + k, fk: 'supply', key: k, name: s.ask, qty: Math.max(1, Math.ceil(short / s.per)), unit: '×', kind: 'c', why: `${farmFmt(k, amt)} ${s.label} for the season`, short };
      }).filter(l => l.short > 0.01);
    }
function farmNextCropFor(f) { return f.planned || (f.planned = farmNextCrop(f)); }

// --- Buildings: staked, foundation poured, cured, framed, walled, roofed ----------------------------
const farmBuildingMeshes = {};
function farmBuildingState(key) { const F = farmState(); return F.buildings[key] || (F.buildings[key] = { stage: 'planned', prog: 0 }); }
function farmRenderBuildings() {
      if (!farmGroup) return;
      const F = farmState();
      Object.keys(FARM_BUILDINGS).forEach(key => {
        const b = F.buildings[key];
        let g = farmBuildingMeshes[key];
        const show = b && ['frame', 'walls', 'roof', 'done'].includes(b.stage);
        if (!show) { if (g) { farmGroup.remove(g); delete farmBuildingMeshes[key]; } return; }
        if (!g || (g.userData.joined && b.stage !== 'done')) {
          if (g) farmGroup.remove(g);
          // (its Blender model once that is in: then this one is built again from it)
          g = farmBuildingModelFor(key, () => { const old = farmBuildingMeshes[key]; if (old && !old.userData.glb && farmGroup) { farmGroup.remove(old); delete farmBuildingMeshes[key]; farmRenderBuildings(); } });
          const r = farmBuildingRect(key === 'workshop' && g.userData.glb ? 'shed' : key);   // (the corner's file is made in the shed's own frame)
          g.position.set(r.x, getAnalyticalGroundHeight(r.x, r.z) + (FARM_BUILDINGS[key].inside && !g.userData.glb ? 0.15 : 0), r.z);   // (a model from Blender has the slab's height in it)
          // (the west site is a mirror, so its buildings face the other way; not the dryer, whose cart hopper must face
          // the yard, away from the bins, on both sites, as its unload spot does: farmCartToDryer)
          if (farmTurned(key) && !(key === 'workshop' && g.userData.glb)) g.rotation.y = Math.PI;
          if (key === 'dryer') { const fl = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), new THREE.MeshStandardMaterial({ color: 0xff8a2a, emissive: 0xff6a00, emissiveIntensity: 1.2 })); fl.position.set(3.15 * FARM_U, 1.6 * FARM_U, 2.6 * FARM_U); /* at the burner's fan (farmBuildingModel) */ fl.visible = false; g.add(fl); g.userData.flame = fl; }
          g.name = 'farmBuilding:' + key;
          farmGroup.add(g);
          farmBuildingMeshes[key] = g;
        }
        farmApplyBuildingLook(g, b);
        if (b.stage === 'done' && !g.userData.joined) { g.userData.joined = true; if (key === 'barn') farmInSplit(g); if (key === 'farmhouse') farmHouseDress(g); if (key === 'coop' && g.userData.glb) farmCoopDress(g); if (key === 'well' && g.userData.glb) farmPumpDress(g); if (key === 'shed' && g.userData.glb) farmShedDress(g); if (key === 'milkhouse' && g.userData.glb) farmMilkDress(g); if (key === 'packshed' && g.userData.glb) farmPackDress(g); if (key === 'hayshed' && g.userData.glb) farmHayDress(g); const keepFlame = g.userData.flame; const st = g.userData.stages; delete g.userData.stages; g.traverse(o => { if (o.isMesh && o !== keepFlame) { delete o.userData.piece; delete o.userData.glb; } }); farmJoin(g); if (key === 'barn' || ((key === 'shed' || key === 'milkhouse' || key === 'packshed') && g.userData.glb)) farmInShadows(g); g.userData.stages = st; if (keepFlame) g.userData.flame = keepFlame; if (key === 'fueltank') farmTankRig(); }
      });
      farmBuildingObstacles();
    }
// Solid: box obstacles for the buildings (the shed's south side is open at its two doors)
let farmObstacleList = [];
// A building's colliders from its model's solid pieces, in the world (the model as shown, or a drawn one measured
// once if it isn't built in the scene); null for a building whose model has no solid pieces
const farmColliderCache = {};
// Turned round on the west site, which mirrors left and right only: not those whose way in is on the south side there too
// (the barn's herd came in at its north door and walked down the feed alley, through its hay and each other)
function farmTurned(key) { const S = farmSite(); return Boolean(S) && S.id === 'west' && !['dryer', 'shed', 'barn', 'stalls'].includes(key); }
function farmBuildingColliders(key) {
      if (typeof FARM_GLB_FILES === 'undefined' || !FARM_GLB_FILES[key]) return null;
      const shown = farmBuildingMeshes[key];
      let local = shown && shown.userData.colliders;
      if (!local) {
        if (!farmColliderCache[key] && typeof THREE !== 'undefined' && THREE.Box3 && THREE.Matrix4) { try { farmColliderCache[key] = farmPieceColliders(farmBuildingModel(key)); } catch (e) { farmColliderCache[key] = []; } }
        local = farmColliderCache[key];
      }
      if (!local || !local.length) return null;
      const r = farmBuildingRect(key), flip = farmTurned(key) ? -1 : 1;
      return local.map(c => c.r != null ? { x: r.x + flip * c.x, z: r.z + flip * c.z, r: c.r, farm: true, piece: key + ':' + c.piece }
        : { x: r.x + flip * c.x, z: r.z + flip * c.z, hw: c.hw, hd: c.hd, farm: true, piece: key + ':' + c.piece });
    }
function farmBuildingObstacles() {
      const F = farmState();
      const list = [];
      Object.keys(FARM_BUILDINGS).forEach(key => {
        const b = F.buildings[key], B = FARM_BUILDINGS[key];
        if (!b || !['frame', 'walls', 'roof', 'done'].includes(b.stage) || B.inside || key === 'stand') return;
        const r = farmBuildingRect(key);
        const hall = key === 'shed' && b.stage === 'done' && typeof farmShedSolids === 'function' ? farmShedSolids() : null; if (hall) { list.push(...hall); return; }
        if (key === 'shed') {
          list.push({ x: r.x, z: r.z - r.hd + 0.3, hw: r.hw, hd: 0.3, farm: true });
          list.push({ x: r.x - r.hw + 0.3, z: r.z, hw: 0.3, hd: r.hd, farm: true }, { x: r.x + r.hw - 0.3, z: r.z, hw: 0.3, hd: r.hd, farm: true });
          [[-15, -10.5], [-4.5, 4.5], [10.5, 15]].forEach(([a, c]) => list.push({ x: r.x + (a + c) / 2 * FARM_U, z: r.z + r.hd - 0.3, hw: (c - a) / 2 * FARM_U, hd: 0.3, farm: true }));
          return;
        }
        // the bins and the dryer: each solid piece of the model, from its real bounds (farmPieceColliders)
        const cs = farmBuildingColliders(key);
        if (cs) { cs.forEach(c => list.push(c)); return; }
        // (the finished barn he goes into: whole for the machines, for him its walls, posts and stalls)
        const inner = b.stage !== 'done' ? null : key === 'barn' ? farmBarnSolids() : key === 'farmhouse' && typeof farmHouseSolids === 'function' ? farmHouseSolids() : key === 'coop' && typeof farmCoopSolids === 'function' ? farmCoopSolids() : key === 'well' && typeof farmPumpSolids === 'function' ? farmPumpSolids() : key === 'milkhouse' && typeof farmMilkSolids === 'function' ? farmMilkSolids() : key === 'packshed' && typeof farmPackSolids === 'function' ? farmPackSolids() : key === 'hayshed' && typeof farmHaySolids === 'function' ? farmHaySolids() : null;
        if (inner) list.push(...inner);
        // (the barn as wide as it is drawn: its battens stand 0.22 off the long walls, and in the gap by the pen his legs went into them)
        list.push({ x: r.x, z: r.z, hw: r.hw + (key === 'barn' ? 0.225 : 0), hd: r.hd, farm: true, building: key === 'farmhouse' ? 'his farmhouse' : undefined, machines: Boolean(inner) || (key === 'farmhouse' && typeof farmLifeIn === 'function' && farmLifeIn()) });   // (a page loaded with him in the house: until its files are in it is no box round him, he was put out through the wall)
      });
      const sig = JSON.stringify(list.map(o => [o.x, o.z, o.hw, o.r, o.machines]));
      if (sig === farmObstacleList.sig) return;
      worldObstacles = worldObstacles.filter(o => !o.farm);
      list.forEach(o => worldObstacles.push(o));
      if (typeof obstacleVersion !== 'undefined') obstacleVersion++;
      farmObstacleList = list; farmObstacleList.sig = sig;
    }
// The concrete pour for a building (the plant's pour model and cure, js/plants.js / plantmodels.js)
function farmPourOf(key) { const b = farmBuildingState(key); return b.pourId ? (state.concretePours || []).find(p => p.id === b.pourId) || null : null; }
function farmPourRects(key) {
      const r = farmBuildingRect(key), B = FARM_BUILDINGS[key];
      if (key === 'bins') {
        const R = B.diaM / 2 * FARM_U, n = B.count, gap = (r.w - n * 2 * R) / Math.max(1, n - 1);
        return [...Array(n)].map((_, i) => ({ x: r.x - r.hw + R + i * (2 * R + gap), z: r.z, w: 2 * R + 0.6, d: 2 * R + 0.6 }));
      }
      return [{ x: r.x, z: r.z, w: r.w + 0.4, d: r.d + 0.4 }];
    }
async function farmPourFoundation(key) {
      const B = FARM_BUILDINGS[key], b = farmBuildingState(key), rects = farmPourRects(key);
      if (!Array.isArray(state.concretePours)) state.concretePours = [];
      const pours = rects.map((R, i) => {
        const existing = state.concretePours.find(q => q.id === (b.formIds || [])[i]);
        if (existing) return existing;
        const long = R.w >= R.d;
        const p = { id: (typeof newEditId === 'function' ? newEditId('pour') : 'pour-' + Date.now().toString(36)) + '-' + i, type: 'concrete', kind: 'pad',
          x: long ? R.x - R.w / 2 : R.x, z: long ? R.z : R.z - R.d / 2, toX: long ? R.x + R.w / 2 : R.x, toZ: long ? R.z : R.z + R.d / 2,
          w: long ? R.d : R.w, at: Date.now(), stage: 'forms', why: `${B.foundation} for the farm's ${B.label.toLowerCase()}`, forBuild: 'farm:' + key, mix: 'Ready-mix concrete 30 MPa', wc: 0.45 };
        state.concretePours.push(p);
        return p;
      });
      b.formIds = pours.map(q => q.id);
      const stages = [['forms', 'Setting the forms and rebar', `Forms staked to the string lines, ${B.concrete} m³ of footing and slab to fill. Rebar chaired up 75 mm.`],
        ['pouring', 'Pouring the concrete', 'The ready-mix comes down the chute; I rake it into the corners and vibrate it.'],
        ['screeded', 'Screeding and floating', 'Struck off to the forms, bull-floated, edged and jointed. Now it has to cure.']];
      // (the screed and the shovel come along in one go, laid ready beside the forms before the concrete goes in, BUG-134)
      if (typeof jobToolBring === 'function' && (b.pourStep || 0) < 12) await jobToolBring(/screed|float|level/i, rects[0].x - rects[0].w / 2 - 2, rects[0].z + rects[0].d / 2 + 2, (b.pourStep || 0) < 8 ? /shovel|spade|rake/i : null);
      for (const [index, [stage, title, say]] of stages.entries()) {
        const card = () => farmSay(`${B.label}: ${title.toLowerCase()}`, '🧱', say); card();
        if (typeof holdJobTool === 'function') await holdJobTool(stage === 'screeded' ? /screed|float|level/i : /shovel|spade|rake/i, 'digging');
        for (let k = 1; k <= 4; k++) {
          const step = index * 4 + k;
          if (step <= (b.pourStep || 0)) continue;
          const R = rects[(k - 1) % rects.length];
          const minutes = [10 + 2 * B.concrete, 5 + 1.5 * B.concrete, 5 + B.concrete][index], pieces = farmFastK() > 1 ? 1 : Math.max(1, Math.ceil(minutes / 4 / 2.5));
          // (up and down along its edge, at most two and a half game minutes on one spot: the barn's he poured from four spots, a quarter of an hour of play on each, BUG-696)
          for (let n = b.pourPiece || 0; n < pieces; n++) {
            const half = Math.max(1, Math.round(Math.min(pieces, 8) / 2)), at = pieces > 1 ? Math.abs((n / half) % 2 - 1) : k / 4;   // (never two on the same spot, at the ends neither)
            if (!(await farmGo({ x: R.x - R.w / 2 - 1.2 + (R.w + 2.4) * at, z: R.z + R.d / 2 + 1.3 }, 240000))) return farmRouteWait('reaching the foundation');
            card();   // (after each walk: another card stood there while he worked)
            await farmTimedWork(b, 'foundation-' + step + ':' + n, jobMinutesMs(minutes / 4 / pieces));
            b.pourPiece = n + 1;
          }
          b.pourPiece = 0;
          b.pourStep = step;
          pours.forEach(p => { p.stage = stage; if (typeof renderConcretePour === 'function') renderConcretePour(stage === 'forms' ? { ...p } : p, stage === 'pouring' ? k / 4 : 1); });
        }
      }
      b.pourStep = 0;
      if (typeof setCarriedObject === 'function') setCarriedObject(null);
      state.microPose = 'normal';
      pours.forEach(p => { p.stage = 'curing'; p.pouredAt = Date.now(); if (typeof renderConcretePour === 'function') renderConcretePour(p, 1); });
      delete b.formIds; delete b.pourStep; delete b.pourPiece;
      b.pourId = pours[0].id; b.pourIds = pours.map(p => p.id); b.stage = 'curing'; b.prog = 0; b.pouredAt = Date.now();
      if (typeof gainSkill === 'function') gainSkill('pouring concrete', 'pouring concrete', 4);
      farmDiary(`Poured the ${B.label.toLowerCase()} foundation`, '🧱', `I poured the ${B.foundation.toLowerCase()} for the ${B.label.toLowerCase()}: ${B.concrete} m³ of 30 MPa ready-mix, forms, rebar, screed. Nothing goes on top until it reaches about 70% strength, a week of curing.`);
      return true;
    }
function farmFoundationCured(key) {
      const p = farmPourOf(key);
      if (!p) return !FARM_BUILDINGS[key].concrete;
      return p.stage === 'cured' || (typeof concreteStrengthPct === 'function' ? concreteStrengthPct(p) >= 70 : true);
    }
// Building parts here? (every part line of this building on the building list)
function farmPartsHere(key, concreteOnly = false) {
      const req = (state.requestsToUser || []).filter(r => r.farm && r.farmList === 'buildings').sort((a, b) => b.listRev - a.listRev)[0];
      if (!req) return false;
      const own = req.lines.filter(l => l.b === key && (!concreteOnly || l.kind === 'c'));
      return own.every(l => farmLineGot(l) >= l.qty);
    }
const FARM_STAGE_SAY = {
  frame: { title: 'framing', tool: /nail gun|hammer|drill|framing kit/i, say: (B) => `Standing the ${B.label.toLowerCase()}'s frame: posts plumb, braced, the trusses up one by one.` },
  walls: { title: 'walls and doors', tool: /drill|nail gun|hammer|framing kit/i, say: (B) => `Sheathing and siding the ${B.label.toLowerCase()}, then the doors and windows.` },
  roof: { title: 'the roof', tool: /drill|nail gun|hammer|framing kit/i, say: (B) => `Roofing the ${B.label.toLowerCase()}: purlins, the sheets screwed down on their ribs, the ridge cap last.` }
};
// One piece of work on a building; returns true when the building is finished, a wait, or false
async function farmBuildStep(key) {
      const B = FARM_BUILDINGS[key], b = farmBuildingState(key);
      if (b.stage === 'done') return true;
      if (B.inside && (farmBuildingState(B.inside).stage !== 'done')) return { type: 'machine', label: `the ${FARM_BUILDINGS[B.inside].label.toLowerCase()} to be finished first` };
      if (b.stage === 'planned') { b.stage = 'staked'; b.prog = 0; farmBuildStakes(); }
      if (b.stage === 'staked') {
        if (!B.concrete) { b.stage = 'frame'; b.prog = 0; }
        else {
          if (!farmPartsHere(key, true)) return { type: 'delivery', label: `the ready-mix and rebar for the ${B.label.toLowerCase()}` };
          b.stage = 'foundation';
        }
      }
      if (b.stage === 'foundation') { const r = await farmPourFoundation(key); farmBuildStakes(); return r === true ? false : r; }
      if (b.stage === 'curing') {
        if (!farmFoundationCured(key)) return { type: 'time', label: `the ${B.label.toLowerCase()} foundation to cure` };
        b.stage = 'frame'; b.prog = 0;
        const p = farmPourOf(key);
        (b.pourIds || []).forEach(id => { const q = (state.concretePours || []).find(c => c.id === id); if (q) q.stage = 'cured'; });
        if (p && typeof refreshConcretePours === 'function') refreshConcretePours();
      }
      if (!farmPartsHere(key)) return { type: 'delivery', label: `the parts for the ${B.label.toLowerCase()}` };
      const S = FARM_STAGE_SAY[b.stage];
      if (S) {
        // (fitting out inside a closed building: he works from round the building it is in)
        const r = farmBuildingRect(B.inside && B.inside !== 'shed' ? B.inside : key);
        farmSay(`${B.label}: ${S.title}`, '🔨', S.say(B));
        // (steel sheets on its walls or roof: his cut-resistant gloves as he comes for the tool, js/leathergloves.js)
        if (typeof gloveJob === 'function' && (b.stage === 'roof' || b.stage === 'walls') && gloveJob((B.parts || []).map(q => q[0]).filter(n => (b.stage === 'roof' ? /roof|corrugated/i : /wall|corrugated|glazing/i).test(n)))) await gloveJobOn();
        try {
        if (typeof holdJobTool === 'function') await holdJobTool(S.tool, 'normal');
        const corners = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
        // (the workshop's corner is inside the machine shed, whose walls and doors are real: from the floor before the bench. Round the outside of its square he
        // was sent into the shed's walls, and a new farm was never finished)
        const within = B.inside === 'shed' && typeof farmShedOpen === 'function' && farmShedOpen() ? FARM_SHED.sweep.map(([x, z]) => farmShedSpot(x, z, 0, -1)) : null;
        // Each stage (frame, walls, roof) is a stage's game time (js/jobtimes.js farm.*.stage: a barn stage two days,
        // a farmhouse stage three, a shed six hours, a small building four). He works his way round the building in
        // sessions of up to two game hours; b.prog (saved) grows only with the time he spends working, so a reload
        // or a night off carries on where he stopped.
        const stageKey = key === 'farmhouse' ? 'farm.house.stage' : (key === 'barn' || key === 'workshop' || B.w * B.d >= 300) ? 'farm.barn.stage' : B.w * B.d >= 60 ? 'farm.shed.stage' : 'farm.small.stage';
        const stageMs = typeof jobMs === 'function' ? jobMs(stageKey) : 3 * 2200;
        const stepMs = Math.max(2200, Math.min(30000, stageMs / 12));
        const sessionMs = Math.min(stageMs, typeof worldHoursMs === 'function' ? worldHoursMs(2) : stageMs);
        for (let i = 0, worked = 0; worked < sessionMs && (b.prog || 0) < 0.999 && i < 5000; i++) {
          const [a, c] = corners[i % 4];
          if (within) { if (!(await farmShedStand(within[i % within.length]))) return farmRouteWait('reaching the building'); }
          else {
            if (!(await farmGo({ x: r.x + a * (r.hw + 1.4), z: r.z + c * (r.hd + 1.4) }, 240000))) return farmRouteWait('reaching the building');
            state.botRotY = Math.atan2(r.x - state.botPos.x, r.z - state.botPos.z);
          }
          const ms = Math.min(stepMs, Math.max(60, (1 - (b.prog || 0)) * stageMs));
          await farmPause(ms);
          worked += ms;
          b.prog = Math.min(1, (b.prog || 0) + ms / stageMs);
          state.moodTitle = `${B.label}: ${S.title} (${Math.round(b.prog * 100)}%)`.slice(0, 80);
          farmRenderBuildings();
        }
        if (typeof setCarriedObject === 'function') setCarriedObject(null);
        } finally { if (typeof gloveJobDone === 'function') gloveJobDone(); }
        if ((b.prog || 0) >= 0.999) {
          const next = { frame: 'walls', walls: 'roof', roof: 'done' }[b.stage];
          b.stage = next; b.prog = 0;
          if (typeof gainSkill === 'function') gainSkill('carpentry', 'carpentry', 3);
          farmRenderBuildings();
          if (next === 'done') { farmBuildingDone(key); return true; }
        }
      }
      return false;
    }
function farmBuildingDone(key) {
      const B = FARM_BUILDINGS[key];
      farmDiary(`Finished the ${B.label.toLowerCase()}`, B.emoji, {
        shed: 'The machine shed is up: 30 by 16 m of steel on a shop slab, two big doors. The machines have room to turn on the apron outside.',
        fueltank: 'The double-walled diesel tank stands on its containment pad with the pump and the meter. Every litre the machines burn will come from here.',
        bins: 'Three 470 t corrugated bins, jacked up ring by ring, with aeration floors and fans. Dry grain keeps in there all winter.',
        dryer: 'The continuous-flow dryer, the wet tank and the auger leg up to the bins. Propane fired; it takes corn from 25% down to 15.5%.',
        barn: 'The big red barn is raised: glulam posts, gambrel trusses, a hay loft for later. It looks like a farm now.',
        farmhouse: 'The farmhouse is finished: two storeys, a porch facing the lane, the woodstove chimney. A good place to have on the farm.',
        workshop: 'The corner of the shed is a workshop now: bench and vise, the welder, the compressor, the grease gun on its reel.',
        stand: 'A little cedar farm stand by the gate, with a sign. When there is grain and flour, people can stop and buy some.'
      }[key] || `The ${B.label.toLowerCase()} is finished.`);
      if (key === 'farmhouse') farmChooseHome();
      if (typeof renderVehicles3D === 'function') renderVehicles3D();
    }
// He sleeps in his own bed in town, always: the farmhouse had no rooms and no bed, and he stood asleep before its door (BUG-305); it has them now
// (js/farmhouse.js), and a night there now and then is one of his activities (js/farmhouselife.js), his home stays in town. An old save where he had moved in ('farm') sleeps in town as well.
function farmChooseHome() {
      const F = farmState();
      if (F.home === 'town') return;
      F.home = 'town';
      farmDiary('Keeping my house in town', '🏡', 'I thought about it all evening. The farmhouse is lovely, but my bed is in town, and so are my friends and the Post Office. I will keep sleeping in my town house and drive out to the farm to work.');
    }

// --- Field work ---------------------------------------------------------------------------------------
// Strips run east-west across a field, one implement width each; he drives them in alternate
// directions, turning on the headlands. Each strip done changes the soil (and the crop) behind him.
// (in the orchard he drives the alleys, js/farm2view.js draws the rows 3.5 m apart: as strips of a field the lanes lay on the trees themselves, BUG-405)
function farmStrips(f, opKey) {
      if (f.use === 'orchard') return FARM2_LAYOUT.orchard.rows.apple + FARM2_LAYOUT.orchard.rows.cherry;
      const I = FARM_IMPLEMENTS[FARM_OPS[opKey].impl], w = I.widthM * FARM_U;
      return Math.max(1, Math.ceil((f.z1 - f.z0) / w));
    }
function farmStripZ(f, n, i) { return f.use === 'orchard' ? f.z1 - (i + 1) * FARM2_LAYOUT.orchard.rowM * FARM_U : f.z1 - (i + 0.5) * (f.z1 - f.z0) / n; }
function farmOpUses(f, opKey) {
      if (!f) return [];
      const ha = farmFieldHa(f);
      if (opKey === 'plant') return [['seed_' + f.crop, FARM_CROPS[f.crop].seed * ha],
        ['driptape', ha * 10000 / 0.9 * 0.5], ['compost', ha * 30]];
      if (opKey === 'seed') return [['seed_' + f.crop, FARM_CROPS[f.crop] ? FARM_CROPS[f.crop].seed * ha : 0]];
      if (opKey === 'fertilize') return [['urea', Math.max(0, (FARM_CROPS[f.planned] || FARM_CROPS.wheat).n - 45) / 0.46 * ha], ['map', 60 * ha]];
      if (opKey === 'spray') return [[f.pest ? 'insecticide' : 'herbicide', f.pest ? 0.1 * ha : 2.5 * ha]];
      return [];
    }
// Calibrate working speed to 30 game minutes of passes on the 118 x 66 m
// grain plots. The plough takes 25 strips. Other implements use their own
// speed and width. Headland turns, hitching, refuelling and travel are extra.
function farmPassMs(f, key) {
      const plough = FARM_IMPLEMENTS.plough, tool = FARM_IMPLEMENTS[FARM_OPS[key].impl];
      const passes = Math.ceil(66 / plough.widthM);
      return jobMinutesMs(30) / passes * ((f.x1 - f.x0 + 6) / (118 * FARM_U + 6)) * plough.kmh / tool.kmh;
    }
// motion.js slows over the last 16 units. A flat 60 Hz run from rest
// loses about 0.9 s starting and the equivalent of 7 units braking.
// Limit both allowances on short vegetable beds. Turns are separate.
function farmPassSpeed(f, passMs, vehicleSpeed) {
      const length = f.x1 - f.x0;
      const pacedLength = length + Math.min(7, length * 0.1);
      const cruiseMs = passMs - Math.min(900, passMs * 0.1);
      return pacedLength * 1000 / (8.4 * vehicleSpeed * cruiseMs);
    }
function farmProcessMs(machine, tonnes) {
      // Farm equipment ratings in farmdata.js, 13 t/h dryer and 40 kg/h mill.
      return jobMinutesMs(60 * tonnes / (machine === 'dryer' ? 13 : 0.04));
    }
function farmRouteWait(label) {
      return { type: 'time', label, retry: true, until: Date.now() + 5 * 60000 / farmFastK() };
    }
// The raised tool follows the hitch rigidly during a turn. Measure it in its
// current fold configuration, relative to the same anchor used by farmImplFrame.
function farmTurnTool(me) {
      const F = state.farm, v = me.v;
      if (!F || !v) return null;
      const rear = F.hitch && F.hitch.vid === v.id;
      const key = rear ? F.hitch.impl : F.headerOn && farmMachineOf('combine') === v ? 'header' : null;
      if (!key) return null;
      const vm = vehicleMeshes[v.id], tool = farmImplMeshes[key];
      const anchor = farmHook(vm, key);
      if (!tool || !anchor) return false;
      const offset = anchor.getWorldPosition(new THREE.Vector3()).sub(vm.position);
      const c = Math.cos(vm.rotation.y), s = Math.sin(vm.rotation.y);
      const yaw = tool.rotation.y, lean = tool.rotation.z, back = typeof farmRollHeld === 'function' ? farmRollHeld(tool) : () => {};   // (measured level: the room he plans with is the same on a slope)
      try {
        tool.rotation.y = 0; tool.rotation.z = 0;
        tool.updateMatrixWorld(true);
        const { min, max } = tool.children && tool.isObject3D ? farmSeenBox(tool) : new THREE.Box3().setFromObject(tool);
        if (!(max.x > min.x && max.z > min.z)) return false;
        const trail = farmImplState.trail && key === FARM_TRAIL.impl ? { hinge: s * offset.z - c * offset.x, trail: FARM_TRAIL.axle, swing: FARM_TRAIL.swing, now: yaw + Math.PI / 2,
          body: { len: max.x - min.x, half: (max.z - min.z) / 2, cx: (min.x + max.x) / 2 - tool.position.x, side: (min.z + max.z) / 2 - tool.position.z } } : null;
        return { trail, len: max.x - min.x, half: (max.z - min.z) / 2,
          cx: c * offset.x - s * offset.z + (min.x + max.x) / 2 - tool.position.x,
          side: s * offset.x + c * offset.z + (min.z + max.z) / 2 - tool.position.z };
      } finally {
        tool.rotation.y = yaw; tool.rotation.z = lean; back();
        tool.updateMatrixWorld(true);
      }
    }
// The tool on the hitch of vehicle `id` for what looks where a vehicle has room (js/vehiclesolid.js vsWithTool): { boxes: as drawn, its booms folded, in
// the vehicle's own frame from (x, z), where it hangs }, or null. Not the orchard sprayer on its drawbar: that one is looked at by farmPathClear
const farmToolShapes = {};
function farmToolOn(id) {
      const F = state.farm; if (!F || !farmGroup) return null;
      const rear = F.hitch && F.hitch.vid === id, key = rear ? F.hitch.impl : F.headerOn && (farmMachineOf('combine') || {}).id === id ? 'header' : null; if (!key || (rear && (farmImplState.trail || (typeof farmAmongTrees === 'function' && farmAmongTrees(id))))) return null;
      const vm = vehicleMeshes[id], m = farmImplMeshes[key], hook = farmHook(vm, key); if (!m || !hook || !m.isObject3D) return null;
      let S = farmToolShapes[key];
      if (!S || (S.n !== m.children.length || S.m !== m) && farmImplState.working !== key) { if (farmImplState.working === key) return null; const back = typeof farmRollHeld === 'function' ? farmRollHeld(m) : () => {}; S = farmToolShapes[key] = { m, n: m.children.length, boxes: vsBoxes('tool:' + key, m).out }; back(); }
      if (!S.boxes.length) { delete farmToolShapes[key]; return null; }
      let x = 0, z = 0; for (let o = hook; o && o !== vm; o = o.parent) { const c = Math.cos(o.rotation.y), s = Math.sin(o.rotation.y), X = x, k = o.scale.x || 1; x = o.position.x + (X * c + z * s) * k; z = o.position.z + (-X * s + z * c) * k; }
      const k = vm.scale.x || 1; return { boxes: S.boxes, x: x * k, z: z * k };
    }
// Bound every intermediate pose of the linear position and heading interpolation
// in manPose. At the midpoint a corner can move at most half the segment length
// plus its radius times half the heading change. Use that margin on both axes.
function farmTurnBlocked(a, b, body, nearby, others) {
      const dh = manWrap(b.h - a.h), h = a.h + dh / 2, c = Math.cos(h), s = Math.sin(h);
      const cx = body.cx || 0, side = body.side || 0;
      const x = (a.x + b.x) / 2 + s * cx - c * side;
      const z = (a.z + b.z) / 2 + c * cx + s * side;
      const radius = Math.hypot(Math.abs(cx) + body.len / 2, Math.abs(side) + body.half);
      const motion = (Math.hypot(b.x - a.x, b.z - a.z) + radius * Math.abs(dh)) / 2;
      const L = body.len / 2 + motion, W = body.half + motion;
      const ex = Math.abs(s) * L + Math.abs(c) * W, ez = Math.abs(c) * L + Math.abs(s) * W;
      if (!farmInSite(x - ex, z - ez) || !farmInSite(x + ex, z + ez)) return true;
      // Separating axes of the two rectangles. Obstacle yaw is measured from +X.
      function overlaps(o, yaw, length, width) {
        const dx = o.x - x, dz = o.z - z, u = Math.cos(yaw), v = Math.sin(yaw);
        const along = Math.abs(s * u - c * v), across = Math.abs(c * u + s * v);
        return Math.abs(dx*s + dz*c) <= L + length*along + width*across + 0.25 &&
          Math.abs(dx*c - dz*s) <= W + length*across + width*along + 0.25 &&
          Math.abs(dx*u - dz*v) <= length + L*along + W*across + 0.25 &&
          Math.abs(dx*v + dz*u) <= width + L*across + W*along + 0.25;
      }
      if (others.some(o => overlaps(o, o.a, o.hl, o.hw))) return true;
      return nearby.some(o => {
        if ((o.overhead || o.under) && obstacleProbe(o, x, z).d === Infinity) return false;
        if (o.hw !== undefined) return overlaps(o, o.rot || 0, o.hw, o.hd);
        const dx = o.x - x, dz = o.z - z;
        return Math.hypot(Math.max(0, Math.abs(dx*s + dz*c) - L),
          Math.max(0, Math.abs(dx*c - dz*s) - W)) <= o.r + 0.25;
      });
    }
// The valley manoeuvre grid ends before the farm. Back round two quarter
// circles, shunting along the headland between them to match the row spacing.
function farmTurnPath(me, goal, dir) {
      const p = state.botPos, R = me.turnR;
      const h = manWrap(state.botRotY);
      if (Math.abs(h + dir * Math.PI / 2) > 0.35 || Math.abs(p.x - goal.x) > 2 || goal.z >= p.z) return null;
      const path = [{ ...p, h, rev: true }];
      const arc = (end) => {
        const a = path[path.length - 1], n = Math.ceil(Math.abs(end - a.h) * R / 0.35);
        for (let i = 1; i <= n; i++) {
          const angle = a.h + (end - a.h) * i / n;
          path.push({ x: a.x + dir * R * (Math.cos(angle) - Math.cos(a.h)),
            z: a.z - dir * R * (Math.sin(angle) - Math.sin(a.h)), h: angle, rev: true });
        }
      };
      const line = (x, z, rev) => {
        const a = path[path.length - 1], n = Math.ceil(Math.hypot(x - a.x, z - a.z) / 0.35);
        for (let i = 1; i <= n; i++) path.push({ x: a.x + (x - a.x) * i / n, z: a.z + (z - a.z) * i / n, h: a.h, rev });
      };
      arc(0);
      const mid = path[path.length - 1];
      line(mid.x, goal.z + R, goal.z + R < mid.z);
      arc(dir * Math.PI / 2);
      line(goal.x, goal.z, dir * (goal.x - path[path.length - 1].x) < 0);
      return farmPathClear(me, path) && path;
    }
// The animals' fenced ground and the orchard, those he is not in
function farmPens(from) {
      const X = state.farm && state.farm.mixed; if (!X || !X.laidOut || typeof farm2RectWorld !== 'function') return [];
      const L = [FARM2_LAYOUT.pen, FARM2_LAYOUT.run]; if (!(state.farm.hitch && state.farm.hitch.impl === 'airblast')) L.push(FARM2_LAYOUT.orchard);   /* (with its own sprayer on it is where he works) */ if (X.pasture && X.pasture.fenced > 0) L.push(FARM2_LAYOUT.pasture);
      return L.map(R => ({ ...farm2RectWorld(R), air: R === FARM2_LAYOUT.pen && state.farm.hitch && state.farm.hitch.impl === 'sprayer' ? 0.4 * FARM_U : 0 })).filter(q => !(from.x > q.x0 && from.x < q.x1 && from.z > q.z0 && from.z < q.z1)).map(q => ({ x: (q.x0 + q.x1) / 2, z: (q.z0 + q.z1) / 2, a: 0, hl: (q.x1 - q.x0) / 2 + q.air, hw: (q.z1 - q.z0) / 2 + q.air }));   // (0.4 m clear of the cows' pen: the sprayer's folded booms reached over its rails)
    }
// Of what stands round him (C.near), all that can be nearer than `reach` to p: gathered once for a square of 8 u, not for every short piece of a way anew. A search for the way with the
// mower on asked some 200 things 30,000 times and more, and he stood waiting for it. Never one too few: from the middle of a square to its corner it is 5.7 u
const FARM_NEAR_CELL = 8;
function farmClearNear(C, p, reach) {
      const S = FARM_NEAR_CELL, i = Math.floor(p.x / S), j = Math.floor(p.z / S), r = Math.ceil(reach / S), k = (i * 100003 + j) * 64 + Math.min(r, 63);
      if (r > 62) return C.near;
      let L = (C.cells = C.cells || new Map()).get(k);
      if (!L) C.cells.set(k, L = C.near.filter(o => { const d = obstacleProbe(o, (i + 0.5) * S, (j + 0.5) * S).d; return d === Infinity || d < r * S + S * 0.7072; }));
      return L;
    }
// Is a path of poses clear for the machine and the raised tool behind it, all the way?
// (what stands round him is gathered once for all the paths looked at in one go; then every 16th pose of a path first, then those between:
// a way that is shut is nearly always shut at one of those. A search that found nothing held the page for up to 10 s, 2026-12-23)
const FARM_CLEAR_FAR = 160, FARM_CLEAR_STEPS = [[0, 16], [8, 16], [4, 8], [2, 4], [1, 2]];
const FARM_AIR = 0.08;   // (as js/rigplan.js RIG_AIR)
let farmClearCtx = null;
// Too steep there? The ground of the farm stays as it is while its land is not worked on: each half unit of it is looked at once a
// quarter of an hour (this was 96 of 100 ms of a search)
const farmSteep = { at: 0, m: new Map() };
function farmTooSteep(x, z) {
      const S = farmSite(), L = state.farm.land;
      if (!S || x < S.minX || x > S.maxX || z < S.minZ || z > S.maxZ) return drvOffGridGrade(x, z);
      const i = Math.floor((x - S.minX) * 2), j = Math.floor((z - S.minZ) * 2), k = i * 4096 + j, G = farmSteep;
      if (G.graded !== L.graded || G.drained !== L.drained || G.lane !== L.lane || G.id !== S.id || G.y !== S.y || Date.now() - G.at > 900000) { G.m.clear(); Object.assign(G, { graded: L.graded, drained: L.drained, lane: L.lane, id: S.id, y: S.y, at: Date.now() }); }
      let q = G.m.get(k);
      if (q === undefined) G.m.set(k, q = Boolean(drvOffGridGrade(S.minX + (i + 0.5) / 2, S.minZ + (j + 0.5) / 2)));
      return q;
    }
function farmClearAround(me) {
      const tied = farmImplState.coupling, F = state.farm, key = [me.v && me.v.id, state.botPos.x, state.botPos.z, state.botRotY, F && F.hitch && F.hitch.impl, F && F.headerOn, farmImplState.trail, farmImplState.round, tied && tied.key, me.len, worldObstacles.length].join(), t = Date.now(), C = farmClearCtx;
      if (C && C.key === key && C.me === me && C.list === worldObstacles && t - C.at < 100) return C;
      const tool = farmTurnTool(me), footprint = manFootprint(me);
      if (tool && !tool.trail) for (const [a, b] of manFootprint(tool)) footprint.push([a, b - tool.side]);
      const T = tool && tool.trail; if (T) { T.foot = manFootprint(T.body); T.far = T.hinge + T.foot.reduce((r, [a, b]) => Math.max(r, Math.hypot(a, b)), 0); }
      const drawn = typeof vsPoseHits === 'function' && me.v && typeof THREE !== 'undefined' && vehicleMeshes[me.v.id], known = drawn ? vsKnown(me.v) : null;
      return (farmClearCtx = { cells: new Map(), key, me, list: worldObstacles, at: t, tool, footprint, extent: footprint.reduce((r, [a, b]) => Math.max(r, Math.hypot(a, b)), T ? T.far : 0),
        others: drvOtherVehicles(me).concat(typeof THREE !== 'undefined' && THREE.Box3 ? farmImplParked().filter(o => !tied || o.key !== tied.key) : []), known, tiedAt: tied && farmImplParkSpot(tied.key),
        x: state.botPos.x, z: state.botPos.z, near: worldObstacles.filter(o => obstacleProbe(o, state.botPos.x, state.botPos.z).d < FARM_CLEAR_FAR),
        tiedBox: tied && farmImplState.round && !(F.hitch && F.hitch.impl === tied.key) && !(tied.key === 'header' && F.headerOn) ? farmImplParked().find(o => o.key === tied.key) || null : null, tiedH: tied && farmImplFacing(tied.key), pin: tied && farmCouplingPoint(tied.key, me.v),
        now: drawn ? vsPoseHits(me.v, state.botPos.x, state.botPos.z, state.botRotY || 0, me, FARM_AIR, known) : 0 });
    }
function farmPathClear(me, path, air = FARM_TRAIL.pad) {   // (air: units beside the tractor with the sprayer behind)
      const C = farmClearAround(me), { tool, footprint, extent, known, now, tiedAt: at } = C, others = C.others.concat(farmPens(path[0]));
      if (tool === false) return false;
      // (what follows on its drawbar: its own heading at each pose, worked out along the way, .l; folded against the tractor is no way either)
      const T = tool && tool.trail; let tail = null, tknown = null, tnow = 0, pnow = 0;
      if (T) {
        if (path[0].l === undefined) path[0].l = Math.hypot(path[0].x - state.botPos.x, path[0].z - state.botPos.z) < 0.3 ? T.now : path[0].h;
        for (let i = 1; i < path.length; i++) { path[i].l = rigLoadTurn(path[i - 1], path[i], T); if (Math.abs(manWrap(path[i].l - path[i].h)) > T.swing - 0.02) return false; }
        tail = path.map(q => ({ x: q.x - Math.sin(q.h) * T.hinge, z: q.z - Math.cos(q.h) * T.hinge, h: q.l }));
        if (known) { const v = state.botPos, h = state.botRotY || 0; tknown = vsKnown(null); pnow = vsPoseHits(me.v, v.x, v.z, h, me, air, known); tnow = vsPoseHits(null, v.x - Math.sin(h) * T.hinge, v.z - Math.cos(h) * T.hinge, T.now, T.body, 0, tknown); }
      }
      const leaving = q => Math.hypot(q.x - state.botPos.x, q.z - state.botPos.z) < 4;   // (as near something as where he stands only as he leaves it: by the pump house he planned on into the first post of a row)
      const p = path[0], reach = path.reduce((r, q) => Math.max(r, Math.hypot(q.x - p.x, q.z - p.z)), 0) + extent + 0.25;
      const nearby = (Math.hypot(p.x - C.x, p.z - C.z) + reach < FARM_CLEAR_FAR ? farmClearNear(C, p, reach) : worldObstacles).filter(o => !(o.seen && known) && obstacleProbe(o, p.x, p.z).d < reach).map(o => (known && o.flush) || o);   // (o.seen: a thin thing by a wall, looked at below as it is drawn. With a wall's margin the foot of the shed's spout
      // shut the lane between it and the hens' run, and the small tractor came to the hay wagon through the wagon, 1.4 m deep, 2026-12-25)
      // (tied: in line with it, and no further back than where he hitches it, pin: a way that lined up behind that went 1.1 m into the square baler and out again)
      const shut = i => {
        const pose = path[i], next = path[i + 1];
        if (next && C.tiedBox && !(Math.abs(manWrap(pose.h - C.tiedH)) < 0.1 && Math.abs((pose.x - at.x) * Math.cos(C.tiedH) - (pose.z - at.z) * Math.sin(C.tiedH)) < 0.3 && (C.tiedBox.key === 'header' || (pose.x - C.pin.x) * Math.sin(C.tiedH) + (pose.z - C.pin.z) * Math.cos(C.tiedH) > -0.15)) && farmTurnBlocked(pose, next, me, [], [C.tiedBox])) return true;
        if (next && (farmTurnBlocked(pose, next, me, nearby, others) ||
            (T ? farmTurnBlocked(tail[i], tail[i + 1], T.body, nearby, others) : tool && farmTurnBlocked(pose, next, tool, nearby, others)))) return true;
        if (T) {
          const t = tail[i], c = Math.cos(t.h), s = Math.sin(t.h);
          for (const [a, b] of T.foot) if (farmTooSteep(t.x + s * a + c * b, t.z + c * a - s * b)) return true;
          if (known && vsPoseHits(null, t.x, t.z, t.h, T.body, 0, tknown) > (leaving(pose) ? tnow : 0)) return true;
        }
        const c = Math.cos(pose.h), s = Math.sin(pose.h);
        for (const [a, b] of footprint) {
          const x = pose.x + s * a + c * b, z = pose.z + c * a - s * b;
          if (farmTooSteep(x, z)) return true;
        }
        // (and clear of what is drawn, as the last check before a move sees it, but by the implement he is coupling: the farmhouse's porch
        // stands out of its box. No worse than where he stands now)
        if (T && known) return vsPoseHits(me.v, pose.x, pose.z, pose.h, me, air, known) > (leaving(pose) ? pnow : 0);   // (among the trees a hand's breadth clear of them: planned to a hair he was held by the first post of a row)
        return Boolean(known) && i % 2 === 0 && !(at && Math.hypot(pose.x - at.x, pose.z - at.z) < me.len / 2 + 4) && vsPoseHits(me.v, pose.x, pose.z, pose.h, me, FARM_AIR, known) > now;
      };
      for (const [from, by] of FARM_CLEAR_STEPS) for (let i = from; i < path.length; i += by) if (shut(i)) return false;
      return true;
    }
// Lining up with a strip: the curve (js/manoeuvre.js drvLineUpPath) from where it stands to `goal`, facing along the
// strip (dir). Null when it faces that way
// already, false when nothing is clear. (He came to the first strip at a slant, swung a metre off its line getting
// round, and the job gave up on 'a clear run across the field': BUG-99.)
function farmLineUpPath(me, goal, dir) {
      const p = state.botPos, R = me.turnR, h0 = manWrap(state.botRotY), h1 = dir * Math.PI / 2;
      const err = manWrap(h1 - h0), ahead = (goal.x - p.x) * dir;
      if (Math.abs(err) < 0.06 && Math.abs(goal.z - p.z) < 0.3 && ahead > -1) return null;
      return drvLineUpPath(p, h0, goal, h1, R, path => farmPathClear(me, path)) || false;
    }
// Drives a path of poses to its end, which is at a
async function farmFollow(v, a, traj) {
      traj.trail = Boolean(farmImplState.trail);
      Object.assign(manState, { traj, i: 0, s: 0, v: 0, pause: 0, goal: a, rider: v.id });
      try {
        if (!(await farmDrive(v, a, 1))) return false;
        // (it stood at the strip's start already, only facing wrong: that is no arrival, the curve is driven to its end)
        let at = { ...state.botPos, h: state.botRotY }, still = Date.now();
        while (manState.traj === traj && state.riding === v.id && Date.now() - still < 25000) {
          if (Math.hypot(state.botPos.x - at.x, state.botPos.z - at.z) > 0.3 || Math.abs(manWrap(state.botRotY - at.h)) > 0.1) { at = { ...state.botPos, h: state.botRotY }; still = Date.now(); }
          await new Promise(r => setTimeout(r, 100));
        }
        return manState.traj !== traj && farmDrive(v, a, 1);
      } finally { if (manState.traj === traj) manState.traj = null; }
    }
// Into an alley of the orchard with the sprayer behind: round the row ends in one curve or a turn to and fro, from where he is; from elsewhere up the
// headland on that side, from its south end or, that way shut, its north end
const FARM_ORCHARD = { west: 8.9, east: 35.2, head: [6.2, 37.6], from: [100, 97, 157], byPump: 36 };   // (byPump: m, on the east side south of the rows, clear of the pump house's wall at 38.2)
async function farmOrchardIn(v, a, dir, riding) {
      const turn = async () => { const me = riding(); if (!me) return false; if (typeof vsLookAt === 'function') vsLookAt([state.botPos, a], 16); const way = farmLineUpPath(me, a, dir) || await farmRollTurn(me, a, dir * Math.PI / 2) || await farmShuntPath(me, a, dir * Math.PI / 2); return Boolean(way) && farmFollow(v, a, way); };
      const O = FARM2_LAYOUT.orchard, here = farmLocalOf(state.botPos.x, state.botPos.z), end = Math.abs(farmLocalOf(a.x, a.z).xm - FARM_ORCHARD.west) < 1 ? 0 : 1;
      if (Math.abs(here.xm - (end ? O.x1 : O.x0)) < 6 && here.dm > O.d0 - 8 && here.dm < O.d1 + 8 && (await turn())) return true;
      for (const dm of FARM_ORCHARD.from) {
        if (state.riding !== v.id) return false;
        if ((await farmDrive(v, farmWorld(end && dm < O.d0 ? FARM_ORCHARD.byPump : FARM_ORCHARD.head[end], dm), 1, 90000)) && (await turn())) return true;
      }
      return false;
    }
async function farmApproachStrip(v, a, dir) {
      // (there, but not along the strip, is not there: held on his curve he came to its start the wrong way round and set off across the field. With the sprayer
      // behind, held by a post of the row, he stopped 1.3 u short and crooked, and the orchard was given up: BUG-582)
      const there = () => Math.abs(manWrap(state.botRotY - dir * Math.PI / 2)) < 0.35 && (!farmImplState.trail || Math.hypot(state.botPos.x - a.x, state.botPos.z - a.z) <= 1);
      for (let i = 0; i < 3; i++) { if (!(await farmApproachOnce(v, a, dir))) return false; if (state.riding !== v.id || !(typeof drvRiding === 'function' && drvRiding()) || there()) return true; }
      return false;
    }
async function farmApproachOnce(v, a, dir) {
      const riding = () => (state.riding === v.id && typeof drvRiding === 'function' && drvRiding()) || null;
      if (farmImplState.trail) return farmOrchardIn(v, a, dir, riding);
      const follow = traj => farmFollow(v, a, traj);
      const me = riding(), traj = me && farmTurnPath(me, a, dir);
      if (traj) return follow(traj);
      // (no room to back round at this end: over the field and back)
      let round = me && (traj === false || Math.hypot(a.x - state.botPos.x, a.z - state.botPos.z) < 60) && farmRoundPath(me, a, dir);
      // (none, or a very long way round: a three-point turn, where that is much shorter. By the pasture the plough, 0.4 m longer than the old one, drove 106 u round where 68 did before)
      if ((round === false || round && round.length > 240) && farmFramed(farmImplState.working || (state.farm.hitch || {}).impl)) { const q = await farmShuntPath(me, a, dir * Math.PI / 2); if (!riding()) return false; if (q && q.length < (round ? round.length * 0.75 : 200)) round = farmPaced(q); }
      if (round && (await follow(round))) return true;
      // From elsewhere: to a point short of the strip, where there is one with a clear way on to it, then lined up
      // (with room to turn there: 2.6 u from the dryer's propane tank the tractor with the plough stood nose to it and got away no more,
      // 'a clear approach to the field' at every first try on the middle field, 2026-12-23)
      const leads = !me ? [] : [16, 11].map(d => ({ x: a.x - dir * d, z: a.z })).filter(q => farmInSite(q.x - dir * me.len, q.z) && !farmFenced(q) && segmentClear(q.x, q.z, a.x, a.z, a));   // (nor in the pasture: the north field's strips begin 5 m from its fence)
      const lead = leads.find(q => farmTurnRoom(q, me.turnR)) || null, tight = leads.length > 0 && !lead;
      const lineUp = async () => {
        if (typeof farmStandStill === 'function' && !(await farmStandStill())) return false;   // (planned while he still rolled, he was set back 0.37 u as he drove off)
        const now = riding(); let line = now && farmLineUpPath(now, a, dir);
        // (it stood across the end of the strip, 4 m from the fence, and set off on it like that: 'a clear run across the field', over and
        // over, on main too, 2026-12-23)
        if (line === false) line = farmRoundPath(now, a, dir);
        // (where the strip starts was worked out from far off, before he knew what is drawn there: beside the pasture the sprayer's tail stood in its fence, no way
        // led there, and the middle field was never sprayed. Looked at again from here, further in if need be)
        if (line === false && typeof vsReady === 'function' && vsReady()) {
          const x0 = a.x; vsLookAt([a], 20); await new Promise(r => setTimeout(r, 1200)); if (!riding()) return false;
          farmStripRoom(v, a, dir); if (Math.abs(a.x - x0) > 0.5) line = farmLineUpPath(riding(), a, dir) || farmRoundPath(riding(), a, dir);
        }
        if (line === false) line = await farmShuntPath(now, a, dir * Math.PI / 2);   // (nor one curve: a three-point turn, js/farmshunt.js)
        return line === false ? false : line ? follow(line) : farmDrive(v, a, 1);
      };
      const near = () => riding() && Math.hypot(state.botPos.x - a.x, state.botPos.z - a.z) < 40;
      const outside = async () => (((await farmDrive(v, lead || a, 1)) || near()) && (await lineUp())) || (state.riding === v.id && lead && (await farmDrive(v, a, 1)) && (await lineUp()));
      if (!me) return outside();
      // (from the field's other end, or with no room to turn at this one: to open ground in the field first, turned round there and backed on to
      // the strip's start. Between the field and the pens the tractor with the drill got wedged 0.9 u short of its point, and the orchard
      // sprayer gave up at the fence without a try: seeding and spraying stopped after one strip, 2026-12-23. One way shut, the next is tried)
      const inside = async () => {
        const S = farmSite(), up = a.z < (S.minZ + S.maxZ) / 2 ? 1 : -1;
        for (const [on, aside] of FARM_APPROACH_FROM) {
          const q = { x: a.x + dir * on, z: a.z + up * aside };
          if (state.riding !== v.id) return false;
          if (farmInSite(q.x, q.z) && ((await farmDrive(v, q, 1, 60000)) || near()) && (await lineUp())) return true;
        }
        return false;
      };
      const across = tight || traj === false || Boolean(round) || (state.botPos.x - a.x) * dir > 40;
      return across ? (await inside()) || outside() : (await outside()) || inside();
    }
function farmFenced(q) { const l = farmLocalOf(q.x, q.z), P = typeof FARM2_LAYOUT !== 'undefined' && state.farm.mixed && state.farm.mixed.pasture && state.farm.mixed.pasture.fenced > 0 && FARM2_LAYOUT.pasture; return Boolean(P) && l.xm > P.x0 - 1 && l.xm < P.x1 + 1 && l.dm > P.d0 - 1 && l.dm < P.d1 + 1; }
function farmTurnRoom(q, R) { return !worldObstacles.some(o => obstacleProbe(o, q.x, q.z).d < R); }
const FARM_APPROACH_FROM = [[30, 0], [30, 14], [24, -14], [40, 22], [40, -22]];   // (units: on along the strip, and beside it)
// Where a strip starts: so far in that what hangs behind the machine has room between the crop and the pens, the milk house or the fence.
// (At the field's very edge the plough and the drill stood in the milk house, and no way there was clear.) At most 24 u: the sprayer is 16 m long
function farmStripRoom(v, a, dir) {
      if (typeof drvSize !== 'function' || !vehicleMeshes[v.id]) return a;
      const me = drvSize(v, vehicleMeshes[v.id]), h = dir * Math.PI / 2;
      for (let d = 0; me && d <= 24; d++) if (farmPathClear(me, [{ x: a.x + dir * d, z: a.z, h }, { x: a.x + dir * (d + 0.3), z: a.z, h }])) { a.x += dir * d; break; }
      return a;
    }
// The end of the field is too narrow to turn on: back along the way it came if need be, round over the field in one curve till it faces
// along the strip, then straight back to the strip's start. The shortest that is clear, or false
// (how 'strip': dir is the way it faces, 1 or -1 along x, and it backs to the start; 'back': dir is the heading, and it backs up to goal,
// the curve backing too where that is shorter; 'nose': on to goal forwards)
const FARM_ROUND = [0, 3, 6, 12, 18, 26, 36];
function farmRoundPath(me, goal, dir, how = 'strip') {
      if (typeof vsLookAt === 'function') vsLookAt([state.botPos, goal], 14);
      const p = state.botPos, h0 = manWrap(state.botRotY), h1 = how === 'strip' ? dir * Math.PI / 2 : dir, ahead = how === 'nose' ? -1 : 1, tries = [];
      for (const back of FARM_ROUND) for (const on of FARM_ROUND) tries.push([back, on]);
      tries.sort((a, b) => Math.abs(a[0]) + a[1] - Math.abs(b[0]) - b[1]);
      const leg = (from, h, L, rev) => Array.from({ length: Math.ceil(L / 0.35) }, (_, i, n = Math.ceil(L / 0.35)) => ({ x: from.x + (rev ? -1 : 1) * Math.sin(h) * L * (i + 1) / n, z: from.z + (rev ? -1 : 1) * Math.cos(h) * L * (i + 1) / n, h, rev }));
      const shut = new Set();   // (a straight that is not clear is not for the longer ones either)
      const free = (key, path) => { if (shut.has(key)) return false; if (path.length < 2 || farmPathClear(me, path)) return true; shut.add(key); return false; };
      for (const fwd of how === 'strip' ? [false] : [false, true]) for (const [back, on] of tries) {
        const b = 'b' + fwd;
        if (FARM_ROUND.some(q => (q <= back && shut.has(b + q)) || (q <= on && shut.has('o' + q)))) continue;
        const start = { x: p.x, z: p.z, h: h0, rev: !fwd }, first = back ? [start, ...leg(p, h0, back, !fwd)] : [], from = first.length ? first[first.length - 1] : p;
        const q = { x: goal.x + Math.sin(h1) * on * ahead, z: goal.z + Math.cos(h1) * on * ahead }, last = on ? leg(q, h1, on, ahead > 0) : [];
        if (!free(b + back, first) || !free('o' + on, [{ ...q, h: h1, rev: ahead > 0 }, ...last])) continue;
        const curve = drvLineUpPath(from, h0, q, h1, me.turnR, path => (how !== 'strip' || !path[0].rev) && farmPathClear(me, path));
        if (!curve) continue;
        const path = [...first, ...curve, ...last]; path.loop = true;
        if (farmImplState.trail && !farmPathClear(me, path)) continue;   // (the pieces were looked at with it straight behind)
        return path;
      }
      return false;
    }
// Short of something in the middle of the season: he asks for it (the year's list goes out once, when he plans it: out of corn seed in the spring he
// waited for good for seed nobody knew of). Not while some of it waits at the Post Office; a list for it that is still open is not sent twice
function farmAskFor(k, amount) {
      const s = FARM_SUPPLIES[k]; if (!s || !(amount > farmStock(k))) return;
      if (typeof farmToHaul === 'function' && farmToHaul()[k] > 0) return;
      if ((state.requestsToUser || []).some(q => q.category === 'joblist' && q.farm && !q.declined && (q.lines || []).some(l => l.fk === 'supply' && l.key === k && farmLineGot(l) < l.qty))) return;
      farmSendList('short-' + k, `Farm list: ${s.label}`, '🌱', `I have run short of ${s.label} for the fields.`, [{ id: 's-' + k, fk: 'supply', key: k, name: s.ask, qty: Math.max(1, Math.ceil((amount - farmStock(k)) / s.per)), unit: '×', kind: 'c', why: `${farmFmt(k, amount)} ${s.label} for the field` }]);
    }
function farmMissingInput(uses) {
      for (const [k, a] of uses) if (farmStock(k) < a && (farmAskFor(k, a), true))
        return { type: 'supply', label: `${farmFmt(k, a)} of ${FARM_SUPPLIES[k].label}`, needs: [{ stock: k, n: a }] };
      return null;
    }
// Keep completed strips until the original machine is parked. A retry must
// not fetch the implement again or consume the inputs a second time.
async function farmFinishField(f, opKey, v, uses) {
      if (!f.op.parked) {
        if (!(await farmPark(v))) return farmRouteWait('parking the field machine');
        f.op.parked = true;
      }
      const missing = farmMissingInput(uses);
      if (missing) return missing;
      uses.forEach(([k, a]) => farmUse(k, a));
      farmFieldOpDone(f, opKey);
      return true;
    }
function farmWeatherWait(opKey) {
      const work = farmFieldWorkable(opKey);
      return work.ok ? null : { type: 'weather', label: 'field work (' + work.why + ')', until: Date.now() + 20 * 60000 / farmFastK() };
    }
// The next field that is due for the same work and can be done now, or null: he drives straight on to it. He put the tractor away in the shed, and a minute
// later he fetched it again and hitched the same plough (BUG-563). uses: what the field he is just finishing still takes from the store
function farmNextSame(opKey, f, uses = []) {
      const did = farmImplState.did;   // (each field once in one go: one that still wants the work after it is not begun over and over, the game stood still)
      if (farmFastK() > 1 || !farmFieldWorkable(opKey).ok || (typeof worldNow === 'function' && worldNow().isNight)) return null;
      return state.farm.fields.find(q => q !== f && !(did && did.has(q)) && farmOpWanted(q, opKey) && (opKey !== 'seed' || farmInWindow(q.planned)) &&
        farmOpUses(opKey === 'seed' ? { ...q, crop: q.planned } : q, opKey).every(([k, a]) => farmStock(k) >= a + uses.reduce((n, u) => n + (u[0] === k ? u[1] : 0), 0))) || null;
    }
// One job over the fields one after another; pass(f): the work on one and what comes after it. Then, or when the weather turned meanwhile, all is put away
async function farmFieldsInTurn(opKey, f, pass) {
      let r; farmImplState.goOn = true; const did = farmImplState.did = new Set();
      try { do { did.add(f); r = await pass(f); } while (r === true && (f = farmNextSame(opKey, f))); } finally { farmImplState.goOn = false; farmImplState.did = null; }
      const F = farmState(), v = F.hitch ? state.vehicles.find(q => q.id === F.hitch.vid) : F.headerOn ? farmMachineOf('combine') : null;
      if (r === true && v && state.riding === v.id) {
        if (F.headerOn && !F.hitch) { if (await farmAtCoupling(v, 'header')) { F.headerOn = false; farmRenderImplements(); await farmClearOf(v, 'header'); } farmImplState.coupling = null; } else await farmUnhitch();
        await farmPark(v);
      }
      return r;
    }
async function farmWorkField(f, opKey) {
      const O = FARM_OPS[opKey], I = FARM_IMPLEMENTS[O.impl], F = farmState();
      if (F.cartReturn && !(await farmFinishCartReturn())) return farmRouteWait('returning the grain carrier');
      if (f.op && f.op.key === opKey && f.op.returnId) {
        const returning = state.vehicles.find(x => x.id === f.op.returnId);
        if (!returning) return farmRouteWait('finding the field machine');
        return farmFinishField(f, opKey, returning, f.op.inputs);
      }
      const big = farmMachineOf('bigtractor');
      const v = O.machine === 'combine' ? farmMachineOf('combine') : O.machine === 'compact' ? (farmMachineOf('compact') || farmMachineOf('tractor')) : ((opKey === 'plough' || opKey === 'disc') && big) ? big : farmMachineOf('tractor');
      if (!v) return { type: 'delivery', label: `the ${O.machine === 'combine' ? 'combine' : O.machine === 'compact' ? 'compact tractor' : 'tractor'}` };
      if (!F.owned[O.impl]) return { type: 'delivery', label: `the ${I.label.toLowerCase()}` };
      if (!(await farmFuelUp(v))) return farmFuelUp.why || { type: 'supply', label: `diesel for the ${farmPlain(v.name).replace(/ with .*$/, '')}`, needs: [{ fuel: v.id }] };
      const ha = farmFieldHa(f);
      // what it uses
      const uses = farmOpUses(f, opKey);
      const missing = farmMissingInput(uses);
      if (missing) return missing;
      // hitch (or put the header on), drive to the field's first strip
      if (O.machine === 'combine') {
        if (!F.headerOn) {
          if (!(await farmAtCoupling(v, 'header'))) { farmImplState.coupling = null; return farmRouteWait('reaching the header'); }
          farmSay('Putting the header on', '🔗', 'Feeder house into the header, latch it, hook up the drive and the hydraulics.');
          await farmPause(jobMinutesMs(3));
          F.headerOn = true; farmImplState.coupling = null;
        }
      } else if (!(await farmHitch(v, O.impl))) return farmRouteWait('reaching the implement');
      if (!f.op || f.op.key !== opKey) { f.op = { key: opKey, done: [], at: Date.now(), n: farmStrips(f, opKey) }; if (typeof farmBuildStakes === 'function') farmBuildStakes(); }   // (its corner stakes come out)
      const n = f.op.n;
      farmSay(`${O.label} the ${f.name.toLowerCase()}`, O.emoji, {
        plough: 'Six bottoms turning the sod over, every furrow laid against the last.',
        disc: 'Two gangs of discs breaking the furrows down into a seedbed.',
        fertilize: `Urea and MAP spun out 24 m wide: ${Math.round(Math.max(0, (FARM_CROPS[f.planned] || FARM_CROPS.wheat).n - 45))} kg of nitrogen a hectare.`,
        seed: `${FARM_CROPS[f.crop] ? FARM_CROPS[f.crop].variety : 'Seed'} at ${FARM_CROPS[f.crop] ? FARM_CROPS[f.crop].seed : ''} kg a hectare, 2.5 cm deep, packed in.`,
        spray: f.pest ? `${f.pest} in the ${f.name.toLowerCase()}: insecticide at label rate, booms low, no wind.` : 'Booms out, 24 m wide, nozzles low: the weeds before they shade the crop.',
        harvest: `Combining the ${FARM_CROPS[f.crop] ? FARM_CROPS[f.crop].label.toLowerCase() : 'grain'}: reel turning, header just off the ground.`
      }[opKey] || (O.say ? O.say(f) : ''));
      const was = farmCard(), title = state.moodTitle, card = () => { if (state.moodTitle !== title) was(); };   // (back on the card after a trip to the tank or the bins)
      // motion.js cruises at 8.4 units/sec times ridingSpeed. Braking,
      // poor ground and detours can add time to the nominal working pace.
      const passMs = farmPassMs(f, opKey);
      // Leave room for the nose and the lifted tool beside the drainage ditch.
      // The work budget and crop area still use the full plot.
      const west = F.site?.id === 'west';
      const raised = F.site && farmTurnTool({ v });
      // Keep the outermost tool corner inside the level ground beyond the ditch
      // (3 m to centre, 1.2 m half width, plus one terrain sample).
      if (F.site && raised === false && typeof farmGroup !== 'undefined' && farmGroup) return farmRouteWait('locating the attached implement');
      const margin = raised ? Math.max(12.4, 4.2 * FARM_U + PATH_CELL + Math.hypot(
        Math.abs(raised.cx) + raised.len / 2, Math.abs(raised.side) + raised.half)) : 12.4;
      const inset = F.site ? Math.max(0, margin - (west ? f.x0 - F.site.minX : F.site.maxX - f.x1)) : 0;
      const orchard = f.use === 'orchard' && O.impl === FARM_TRAIL.impl, ends = orchard && [FARM_ORCHARD.west, FARM_ORCHARD.east].map(xm => farmWorld(xm, 0).x);
      const x0 = orchard ? Math.min(...ends) : west ? f.x0 + inset : f.x0, x1 = orchard ? Math.max(...ends) : west ? f.x1 : f.x1 - inset;
      // (one alley left out each time, they are 3.5 m apart and the tractor turns in 5: every second one going up, the others coming back)
      const order = Array.from({ length: n }, (_, i) => i); if (orchard) order.sort((p, q) => (p % 2) - (q % 2) || (p % 2 ? q - p : p - q));
      if (x1 <= x0) return farmRouteWait('room to turn at the field edge');
      const workK = farmPassSpeed({ x0, x1 }, passMs, vehicleTypeFor(v.name).speed);
      farmJobActive = true;
      try {
        const k = farmFastK();
        if (opKey === 'harvest' && F.combineT >= 7.5 && !(await farmUnloadCombine(v, f))) return farmRouteWait('unloading the combine');
        card();
        if (orchard) farmImplState.trail = farmImplState.spraying = true;
        for (const i of order) {
          if (f.op.done[i]) continue;
          // Finish the current strip safely, then wait before starting another.
          const weather = farmWeatherWait(opKey);
          if (weather) return weather;
          const z = Math.max(f.z0 + 2, Math.min(f.z1 - 2, farmStripZ(f, n, i)));
          const east = (order.indexOf(i) % 2 === 0) !== west;
          const a = { x: east ? x0 : x1, z }, b = { x: east ? x1 : x0, z };
          farmImplState.side = east ? 1 : -1;   // (the soil always into the last furrow, to +z: the plough rolls over as he turns)
          if (!orchard) farmStripRoom(v, a, east ? 1 : -1);
          // fast mode: drive every k-th strip and the last; the ones between are done as he goes
          const drive = k <= 1 || i % k === 0 || i === n - 1;
          if (drive) {
            if (!(await farmApproachStrip(v, a, east ? 1 : -1)) || state.riding !== v.id || Math.hypot(state.botPos.x - a.x, state.botPos.z - a.z) > 1)
              return farmRouteWait('a clear approach to the field');
            if (typeof segmentClear === 'function' && !segmentClear(a.x, a.z, b.x, b.z, b)) return farmRouteWait('clearing the strip');
            const afterTurn = farmWeatherWait(opKey);
            if (afterTurn) return afterTurn;
            farmImplState.strip = { end: b, dir: east ? 1 : -1, vehicle: v.id, x0: f.x0, x1: f.x1 };
            farmImplState.working = O.impl;
            const watch = setInterval(() => farmStripWatch(f, opKey, i, a, b), 600);
            try {
              if (!(await farmDrive(v, b, workK, Math.max(300000, passMs * 3))) ||
                  state.riding !== v.id || Math.hypot(state.botPos.x - b.x, state.botPos.z - b.z) > 1) {
                f.op.cur = null; f.op.prog = 0; f.op.tail = null;
                farmRefreshFieldLook(f, true);
                return farmRouteWait('a clear run across the field');
              }
            } finally { clearInterval(watch); farmImplState.working = null; farmImplState.strip = null; }
          }
          f.op.done[i] = 1;
          f.op.prog = 1;
          farmStripDone(f, opKey, i, n, v);
          farmBurnLitres(v, O.lpha * ha / n);
          savePersistentBrainState();
          if (fuelLeft(v) < 4) { farmSay('Low on diesel', '⛽', `The ${farmPlain(v.name)} is nearly dry. Back to the tank.`); if (!(await farmFuelUp(v))) return { type: 'supply', label: 'diesel' }; card(); }
          if (opKey === 'harvest' && (F.combineT || 0) >= 7.5 && (await farmUnloadCombine(v, f)) === false) return farmRouteWait('unloading the combine');
          card();
        }
      } finally { farmJobActive = false; farmImplState.side = 1; farmImplState.working = null; farmImplState.trail = farmImplState.spraying = false; }
      if (opKey === 'harvest' && (await farmUnloadCombine(v, f, true)) === false) return farmRouteWait('delivering the last grain');
      if (farmImplState.goOn && farmNextSame(opKey, f, uses)) f.op.parked = true;   // (straight on to the next field, the tool stays on)
      else if (O.machine === 'combine') {
        farmSay('Taking the header off', '🔗', 'Back to its stand with the header, unlatch it and back away.');
        if (!(await farmAtCoupling(v, 'header'))) { farmImplState.coupling = null; return farmRouteWait('returning the header'); }
        if (farmImplState.coupling) farmImplState.coupling.near = true;
        F.headerOn = false; farmRenderImplements();
        await farmClearOf(v, 'header');
      } else if ((await farmUnhitch()) === false) return farmRouteWait('returning the implement');
      f.op.returnId = v.id;
      f.op.inputs = uses;
      savePersistentBrainState();
      return farmFinishField(f, opKey, v, uses);
    }
// While a strip is being worked: the done part grows behind him
function farmStripWatch(f, opKey, i, a, b) {
      const len = Math.abs(b.x - a.x) || 1, t = Math.max(0, Math.min(1, Math.abs(state.botPos.x - a.x) / len));
      const R = FARM_RAISE[opKey], vm = R && vehicleMeshes[state.riding], hook = vm && vm.userData.hitch, dir = Math.sign(b.x - a.x); if (hook) f.op.tail = { i, dir, on: 1, at: farmBottomsAt(hook.getWorldPosition(new THREE.Vector3()).x, dir) };   // (the ground turns where its bottoms are, not where he sits: js/farmsoil.js)
      f.op.cur = i; f.op.prog = t; f.op.dir = Math.sign(b.x - a.x);
      farmRefreshFieldLook(f, true);
    }
function farmStripDone(f, opKey, i, n, v) {
      const F = farmState();
      f.op.cur = null; if (f.op.tail) f.op.tail.on = 0;   // (what is left of the strip turns as the plough goes on over it)
      if (opKey === 'harvest') {
        const t = farmExpectedYield(f) / n;
        F.combineT = (F.combineT || 0) + t;
        f.harvestedT = (f.harvestedT || 0) + t;
      }
      farmRefreshFieldLook(f, true);
    }
function farmFieldOpDone(f, opKey) {
      const O = FARM_OPS[opKey], C = FARM_CROPS[f.crop];
      if (opKey === 'plough') { f.soil = 'ploughed'; f.w = Math.max(0.03, f.w * 0.3); }
      if (opKey === 'disc') { f.soil = 'harrowed'; f.w = Math.max(0.03, f.w * 0.6); }
      if (opKey === 'fertilize') { const nAdd = Math.max(0, (FARM_CROPS[f.planned] || FARM_CROPS.wheat).n - 45); f.n += nAdd; f.fert = (f.fert || 0) + 1; f.fed = true; }
      if (opKey === 'seed') { f.soil = 'seeded'; f.g = 0; f.yp = 1; f.seededDay = Math.floor(farmDayNow()); f.pest = null; f.p = 0; f.w = Math.min(f.w, 0.08); f.harvestedT = 0; }
      if (opKey === 'spray') { if (f.pest) { f.pest = null; f.p = 0; } else { const yr = farmState().seasonYear; f.sprayCount = f.sprayYear === yr ? (f.sprayCount || 0) + 1 : 1; f.sprayYear = yr; } f.w = Math.min(f.w, 0.03); f.sprayed = (f.sprayed || 0) + 1; }
      if (opKey === 'harvest') {
        const t = Math.round((f.harvestedT || 0) * 100) / 100;
        if (typeof bumpLifeStat === 'function') bumpLifeStat('harvests');
        farmState().harvests.unshift({ field: f.name, crop: f.crop, t, ha: Math.round(farmFieldHa(f) * 100) / 100, tPerHa: Math.round(t / farmFieldHa(f) * 100) / 100, moisture: Math.round((f.grainM || C.harvestMoisture) * 10) / 10, day: Math.floor(farmDayNow()), year: worldNow().year });
        f.history.push(f.crop); if (f.history.length > 6) f.history.shift();
        f.lastCrop = f.crop; f.crop = null; f.planned = null; f.soil = 'stubble'; f.g = 0; f.fed = false;
      }
      f.op = null; if (opKey !== 'plough' && typeof farmSoilClear === 'function') farmSoilClear();
      farmLog(`${O.label} done: ${f.name}`);
      farmRefreshFieldLook(f);
    }
// Where the grain changes over: the carrier on the field road, the combine beside it in the stubble. (The carrier's spot was 3.8 m west of
// the road's middle, by the first field inside the cattle pen's fence)
function farmUnloadSpots(f) {
      const road = farmWorld(FARM_FIELD_ROAD_XM, farmLocalOf((f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2).dm), e = farmSite() && farmSite().id === 'west' ? -1 : 1;
      return { spot: { x: road.x + e, z: road.z }, combine: { x: road.x + 14 * e, z: road.z + 5 * e }, face: e > 0 ? Math.PI : 0 };
    }
// The combine beside the field road, along it and with its left side to it: there its auger reaches out over the cart, and its header, 9 m wide, is clear of the
// road. It stood as it came, often with its nose to the road: the header in the tractor's way, and no way out for the cart (every load of a harvest day, 2026-12-25)
async function farmCombineBeside(v, f) {
      const { combine: to, face } = farmUnloadSpots(f), square = () => Math.abs(manWrap((state.botRotY || 0) - face)) < 0.2 && Math.hypot(state.botPos.x - to.x, state.botPos.z - to.z) < 1.5;
      if (state.riding === v.id && square()) return true;
      if (!(await farmDrive(v, { x: to.x, z: to.z - Math.cos(face) * 16 }))) return false;
      const me = typeof drvRiding === 'function' && drvRiding();
      if (me && me.v) {
        const way = drvLineUpPath(state.botPos, manWrap(state.botRotY || 0), to, face, me.turnR, p => farmPathClear(me, p)) || await farmShuntPath(me, to, face);
        if (way && (await farmFollow(v, to, way)) && state.riding === v.id) return true;
      }
      return farmDrive(v, to);
    }
// The combine's tank (8 t) goes into the grain cart at the field road (or straight into the truck)
async function farmUnloadCombine(v, f, last = false) {
      const F = farmState();
      if (F.cartReturn && !(await farmFinishCartReturn())) return false;
      if (!(F.combineT > 0)) return (last && F.cartT > 0) ? farmCartToDryer() : true;
      const cart = F.owned.cart && farmMachineOf('tractor'), truck = farmMachineOf('truck');
      const carrier = F.cartT > 0 && F.cartCarrier ? [cart, truck].find(x => x && x.id === F.cartCarrier) : cart || truck;
      if (!carrier || (carrier === truck && F.truckT > 0)) return false;
      const capacity = carrier === cart ? 22 : 14;
      if (F.combineT > capacity) return false;
      if (F.cartT + F.combineT > capacity && !(await farmCartToDryer())) return false;
      const { spot } = farmUnloadSpots(f);
      if (!(await farmCombineBeside(v, f))) return false;
      if (!(await farmFuelUp(carrier))) return false;
      if (carrier === cart && !(await farmHitch(cart, 'cart'))) return false;
      if (!(await farmDrive(carrier, spot))) return false;
      farmSay('Unloading the combine', '🌾', `Auger out over the ${carrier === cart ? 'grain cart' : 'grain truck'}: ${Math.round(F.combineT * 10) / 10} t of ${FARM_CROPS[f.crop || f.lastCrop] ? FARM_CROPS[f.crop || f.lastCrop].label.toLowerCase() : 'grain'}.`);
      F.unloading = true;
      try { await farmTimedWork(f, 'combine-unload', jobMinutesMs(1 + F.combineT / 4)); }
      finally { F.unloading = false; }
      const crop = f.crop || f.lastCrop, m = f.grainM || (FARM_CROPS[crop] || FARM_CROPS.wheat).harvestMoisture;
      F.cartCarrier = carrier.id;
      F.cartLoad = F.cartLoad || {};
      const prev = F.cartLoad[crop] || { t: 0, m };
      const t = prev.t + F.combineT;
      F.cartLoad[crop] = { t, m: (prev.t * prev.m + F.combineT * m) / t };
      F.cartT = Object.values(F.cartLoad).reduce((s, x) => s + x.t, 0);
      F.combineT = 0;
      if (last || F.cartT > capacity - 2) return farmCartToDryer();
      return true;
    }
// Stored grain stays in the bin. Resume only the outstanding return trip.
async function farmFinishCartReturn(current) {
      const F = farmState(), pending = F.cartReturn;
      const carrier = current || state.vehicles.find(v => v.id === pending.id);
      if (!carrier) return false;
      if (pending.cart && F.hitch && F.hitch.vid === pending.id && F.hitch.impl === 'cart' &&
          (await farmUnhitch()) === false) return false;
      if (!(await farmPark(carrier))) return false;
      delete F.cartReturn;
      savePersistentBrainState();
      return true;
    }
// The cart (or truck) takes the grain to the dryer's hopper: wet grain into the wet tank, dry into the bins
async function farmCartToDryer() {
      const F = farmState();
      if (F.cartReturn) return farmFinishCartReturn();
      if (!F.cartT) return true;
      if (!F.cartLoad) return false;
      const cart = F.owned.cart && farmMachineOf('tractor'), truck = farmMachineOf('truck');
      const carrier = F.cartCarrier ? [cart, truck].find(v => v && v.id === F.cartCarrier) : cart || truck;
      if (!carrier || (carrier === truck && F.truckT > 0)) return false;
      const needsDryer = Object.entries(F.cartLoad).some(([crop, x]) => x.m > FARM_CROPS[crop].storeMoisture + 0.2);
      const destination = (F.buildings.dryer || {}).stage === 'done' ? 'dryer' : 'bins';
      if (destination === 'bins' && (needsDryer || (F.buildings.bins || {}).stage !== 'done')) return false;
      const dr = farmBuildingRect(destination);
      if (carrier === cart && !(await farmHitch(cart, 'cart'))) return false;
      farmSay(`Hauling the grain to the ${destination}`, '🚜');
      if (!(await farmDrive(carrier, { x: dr.x + 1.2 * FARM_U + 5, z: dr.z + dr.hd + 3.5 * FARM_U + 2 }))) return false;
      farmSay('Unloading the grain', '🌾', destination === 'dryer' ? 'Unloading into the dryer pit.' : 'Dry grain straight into the bins.');
      F.cartUnloading = true;
      try { await farmTimedWork(F, 'unload', jobMinutesMs(1 + F.cartT / 3)); }
      finally { F.cartUnloading = false; }
      Object.entries(F.cartLoad).forEach(([crop, x]) => farmStoreGrain(crop, x.t, x.m));
      delete F.cartTransfer;
      F.cartLoad = {}; F.cartT = 0;
      delete F.cartCarrier;
      F.cartReturn = { id: carrier.id, cart: carrier === cart };
      savePersistentBrainState();
      return farmFinishCartReturn(carrier);
    }
// The dryer runs on its own once there is wet grain and propane: about 13 t an hour. Unattended
// (js/jobtimes.js farm.dryer.run): he lights it and loads the batch (set-up), goes off to other work while it
// runs on the world clock (w.run, saved), and comes back to unload it into the bins.
async function farmRunDryer() {
      const F = farmState();
      const crops = Object.keys(F.wet).filter(c => F.wet[c].t > 0 || F.wet[c].run);
      if (!crops.length) return true;
      if (!F.buildings.dryer || F.buildings.dryer.stage !== 'done') return { type: 'machine', label: 'the grain dryer to be built' };
      const running = crops.filter(c => F.wet[c].run && !jobMachineReady(F.wet[c].run));
      if (running.length) {
        F.drying = true;
        const until = Math.min(...running.map(c => F.wet[c].run.readyAt));
        return { type: 'time', label: `the grain dryer to finish (${Math.ceil(jobMachineLeftMs({ readyAt: until }) / 30000)} min; it runs on its own)`, until };
      }
      // (looked up before he sets off, not at the dryer's foot with the walk for nothing: BUG-690)
      for (const c of crops) {
        const w = F.wet[c], b = w.batch || { t: w.t, m: w.m };
        if (!w.run && farmStock('propane') < farmDryerLitres(c, b)) { farmAskFor('propane', farmDryerLitres(c, b)); return { type: 'supply', label: 'propane for the dryer' }; }
        if (!w.run) break;   // (the one he does first)
      }
      const dr = farmBuildingRect('dryer');
      if (!(await farmGo({ x: dr.x + dr.hw + 3, z: dr.z + dr.hd + 2 }, 240000))) return farmRouteWait('reaching the dryer');
      for (const c of crops) {
        const w = F.wet[c];
        const batch = w.batch || { t: w.t, m: w.m };
        const tonnes = batch.t;
        if (!w.run) {
          if (farmStock('propane') < farmDryerLitres(c, batch) && (farmAskFor('propane', farmDryerLitres(c, batch)), true))
            return { type: 'supply', label: 'propane for the dryer' };
          w.batch = batch;
          farmSay(`Drying ${FARM_CROPS[c].label.toLowerCase()}`, '🔥', `${tonnes} t at ${Math.round(batch.m * 10) / 10}% down to ${FARM_CROPS[c].storeMoisture}%: burner lit, the grain columns filling. It runs on its own now.`);
          await farmTimedWork(w, 'dryer-setup', jobSetupMs('farm.dryer.run'));
          w.run = jobMachineStart('farm.dryer.run', 1, 1, farmProcessMs('dryer', tonnes) / farmFastK());
          F.drying = true;
          savePersistentBrainState();
          return { type: 'time', label: 'the grain dryer to finish (it runs on its own)', until: w.run.readyAt };
        }
        farmSay(`Unloading the dryer`, '🌾', `${tonnes} t of dry ${FARM_CROPS[c].label.toLowerCase()} down the auger into the bins.`);
        await farmTimedWork(w, 'dryer-unload', jobUnloadMs('farm.dryer.run'));
        F.drying = false;
        const r = farmDry(c, tonnes, batch.m);
        if (r === -1) return { type: 'supply', label: 'propane for the dryer' };
        delete w.run;
        delete w.batch;
        farmLog(`Dried ${Math.round(r * 10) / 10} t of ${c}`);
      }
      if (Object.values(F.wet).some(w => w.t > 0)) return farmRouteWait('drying the next grain delivery');
      return true;
    }

// --- The look of the fields: soil, crop, weeds ---------------------------------------------------------
const farmFieldMeshes = {};
const FARM_SOIL_COLOURS = { sod: 0x6d8a3a, stubble: 0xa89055, ploughed: 0x4a3524, harrowed: 0x6b5138, seeded: 0x5f4632 };
function farmSoilColourAt(c, f, x, z) {
      const look = farmStripLook(f, x, z);
      c.setHex(FARM_SOIL_COLOURS[look] || FARM_SOIL_COLOURS.sod);
      if (look === 'ploughed') { const k = Math.sin(x * 0.19 + z * 0.11) * Math.cos(z * 0.17 - x * 0.08) * 0.5 + 0.5; c.multiplyScalar(0.88 + 0.18 * k); }
      if (look === 'seeded') { const k = Math.sin(x * 0.17 - z * 0.13) * Math.cos(z * 0.19 + x * 0.09) * 0.5 + 0.5; c.multiplyScalar(0.9 + 0.12 * k); }
      if (look === 'sod' || look === 'stubble') c.offsetHSL(0, 0, (Math.sin(x * 0.7) * Math.cos(z * 0.9)) * 0.03);
      // a crop canopy colours the field from afar (the clumps are drawn only near the camera), but only a
      // little: between the rows it is still bare brown soil
      if (look === 'seeded' && f.crop) {
        const C = FARM_CROPS[f.crop], g = f.g, canopy = Math.min(0.15, Math.max(0, (g - 0.05) * 1.6));
        const st = farmCropStage(f), col = new THREE.Color(st && (st.look === 'ripe' || st.look === 'turning') ? C.colour.ripe : st && st.look === 'flower' ? 0xd8c43a : C.colour.green);
        c.lerp(col, canopy * (farmHarvestedAt(f, x, z) ? 0 : 1));
        if (farmHarvestedAt(f, x, z)) c.setHex(FARM_SOIL_COLOURS.stubble);
      }
      return c;
    }
// Which look the ground has at (x, z): the op under way changes strip by strip
function farmStripLook(f, x, z) {
      const op = f.op, O = op && FARM_OPS[op.key];
      if (op && O && O.soil && O.soil !== 'stubble') {
        const n = op.n, i = Math.max(0, Math.min(n - 1, Math.floor((f.z1 - z) / ((f.z1 - f.z0) / n))));
        if (op.tail && op.tail.i === i && op.key === 'plough') return farmPloughPassed(op.tail, f.z1 - i * (f.z1 - f.z0) / n, x, z) ? O.soil : f.soil;
        if (op.done[i] || (op.cur === i && farmStripPartDone(f, op, i, x))) return O.soil;
      }
      return f.soil;
    }
function farmStripPartDone(f, op, i, x) {
      const t = op.dir > 0 ? (x - f.x0) / (f.x1 - f.x0) : (f.x1 - x) / (f.x1 - f.x0);
      return t <= (op.prog || 0);
    }
function farmHarvestedAt(f, x, z) {
      const op = f.op;
      if (!op || op.key !== 'harvest') return false;
      const n = op.n, i = Math.max(0, Math.min(n - 1, Math.floor((f.z1 - z) / ((f.z1 - f.z0) / n))));
      return Boolean(op.done[i] || (op.cur === i && farmStripPartDone(f, op, i, x)));
    }
function farmBuildSoil(f) {
      const xs = rangeSteps(f.x0, f.x1, 2), zs = rangeSteps(f.z0, f.z1, 2);
      const mat = farmMat(0xffffff, { vertexColors: true, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1 });
      const mesh = groundGridMesh(xs, zs, (x, z) => getAnalyticalGroundHeight(x, z) + 0.04, (c, x, y, z) => farmSoilColourAt(c, f, x, z), mat);
      mesh.name = 'farmSoil:' + f.id;
      mesh.receiveShadow = true;
      return mesh;
    }
function farmRecolourSoil(f, mesh) {
      const pos = mesh.geometry.attributes.position, col = mesh.geometry.attributes.color, c = new THREE.Color();
      for (let i = 0; i < pos.count; i++) { farmSoilColourAt(c, f, pos.getX(i), pos.getZ(i)); col.setXYZ(i, c.r, c.g, c.b); }
      col.needsUpdate = true;
    }
// The crop clumps: js/crops.js (farmFillCrop)
// Weeds: rosettes and grassy weeds where the field's weed pressure is
function farmFillWeeds(f) {
      const M = farmFieldMeshes[f.id];
      if (!M.weeds) {
        // a rosette of narrow leaves and a few stalks above it, lit from above as the crop is (js/crops.js)
        const parts = [...farmBlades(9, 0.2 * FARM_U, 0.035 * FARM_U, 0x55803a, 0.9, 0.05 * FARM_U, 0.4), ...farmBlades(7, 0.34 * FARM_U, 0.022 * FARM_U, 0x63893f, 0.35, 0.09 * FARM_U, 1.1)];
        // (each blade runs to a point)
        parts.forEach(g => { const P = g.attributes.position, h = Math.max(...Array.from({ length: P.count }, (_, i) => P.getY(i))), top = [...Array(P.count).keys()].filter(i => P.getY(i) > h - 1e-4), mx = (P.getX(0) + P.getX(2)) / 2, mz = (P.getZ(0) + P.getZ(2)) / 2; for (const i of top) { P.setX(i, mx + (P.getX(i) - mx) * 0.12); P.setZ(i, mz + (P.getZ(i) - mz) * 0.12); } });
        const geo = farmJoinGeos(parts), up = geo.attributes.normal;
        for (let i = 0; i < up.count; i++) up.setXYZ(i, 0, 1, 0);
        if (typeof markSway === 'function') markSway(geo, 0, 0.6 * FARM_U, 0.5);
        const im = new THREE.InstancedMesh(geo, cropWeedMaterial(), 1600);
        im.name = 'farmWeeds:' + f.id; im.count = 0;
        im.userData.solidPass = 'soft plants bend aside';   // (js/solid.js: the weeds held the tractor that came to spray them, 2026-12-23)
        // (the crop material draws per-clump colours, so the weeds carry them too)
        im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(1600 * 3).fill(1), 3);
        if (typeof chunkDynamic !== 'undefined') chunkDynamic.add(im);
        farmGroup.add(im);
        M.weeds = im;
      }
      const im = M.weeds, young = f.soil === 'seeded' && f.crop ? Math.min(1, f.g / 0.2) : 0, w = young ? f.w : 0;   // (they come up with the crop: on ploughed ground, stubble and grass nothing stands)
      const key = Math.round(w * 40) + '|' + Math.round(young * 20) + '|' + f.soil + '|' + (f.op ? f.op.key + f.op.done.join('') : '');
      if (M.weedKey === key) return;
      M.weedKey = key;
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
      let n = 0;
      const box = new THREE.Box3();
      for (const [x, z, j, y] of M.spots) {
        if (n >= 1600) break;
        if (((j * 97.13) % 1) >= w * 0.35) continue;
        if (farmStripLook(f, x, z) !== 'seeded' || farmHarvestedAt(f, x, z)) continue;
        q.setFromAxisAngle(up, j * 9);
        const k = (0.6 + j) * young;
        m.compose(p.set(x + 0.5, y, z - 0.4), q, s.set(k, typeof scatPressedAt === 'function' ? scatPressedAt(p.x, p.z, k, SCAT_PRESS.weed) : k, k));   // (none stands up through a crate set down there)
        im.setMatrixAt(n++, m);
        box.expandByPoint(p);
      }
      im.count = n;
      im.instanceMatrix.needsUpdate = true;
      box.expandByScalar(3);
      im.boundingSphere = box.isEmpty() ? null : box.getBoundingSphere(new THREE.Sphere());
    }
function farmRefreshFieldLook(f, quick = false) {
      if (!farmGroup) return;
      let M = farmFieldMeshes[f.id];
      if (!M) {
        M = farmFieldMeshes[f.id] = { spots: farmClumpSpots(f) };
        M.soil = farmBuildSoil(f);
        farmGroup.add(M.soil);
      } else farmRecolourSoil(f, M.soil);
      farmFillCrop(f, true);
      if (!quick || !f.op) farmFillWeeds(f);
    }
// Per frame (cheap): refill the clumps near the camera when it has moved
function farmFieldsFrame() {
      const F = state.farm;
      if (!F || !farmGroup || !F.fields.length) return;
      F.fields.forEach(f => { if (farmFieldMeshes[f.id]) farmFillCrop(f); });
    }
// InstancedMesh frustum test uses the geometry's sphere: give each crop mesh its own
(function farmPatchInstancedCulling() {
  if (THREE.InstancedMesh.prototype.__farmPatched) return;
  const orig = THREE.Frustum.prototype.intersectsObject;
  THREE.Frustum.prototype.intersectsObject = function (object) {
      if (object.isInstancedMesh && object.boundingSphere) {
        const sp = farmCullSphere.copy(object.boundingSphere).applyMatrix4(object.matrixWorld);
        return this.intersectsSphere(sp);
      }
      return orig.call(this, object);
    };
  THREE.InstancedMesh.prototype.__farmPatched = true;
})();
const farmCullSphere = new THREE.Sphere();

// --- Planting window, growth and the season task --------------------------------------------------------
function farmFieldsReady() { return farmState().fields.length > 0; }
function farmMakeFields() {
      const F = farmState();
      if (F.fields.length) return;
      FARM_FIELDS_LAYOUT.forEach((L, i) => { const r = farmFieldRect(L); const f = farmNewField(L.id, L.name, r); f.planned = FARM_ROTATION_PLAN[i % FARM_ROTATION_PLAN.length]; F.fields.push(f); });
    }
const FARM_SEASON_STEPS = [['plan', 'Plan the rotation'], ['plough', 'Plough the fields'], ['disc', 'Disc harrow the seedbed'], ['fertilize', 'Spread fertilizer'],
  ['seed', 'Seed the crops'], ['spray', 'Spray weeds and pests'], ['grow', 'Watch the crops grow'], ['harvest', 'Harvest'], ['dry', 'Dry and store the grain'], ['sell', 'Sell grain and mill flour']];
function farmStartSeason(why = '') {
      const yr = worldNow().year, ref = 'farm:season:' + yr;
      if (agendaGet(ref)) return agendaGet(ref);
      const F = farmState();
      F.seasonYear = yr;
      return agendaAdd({ ref, kind: 'farmseason', title: `Grow this year's grain (year ${yr})`, emoji: '🌾', priority: 4,
        why: why || 'Wheat, canola and corn on the three fields, in rotation', steps: FARM_SEASON_STEPS.map(s => s[1]), data: { year: yr, done: {} } });
    }
// Fertilizer is for the crop, not the calendar: a field that was harvested wants it again for the next crop, even
// in the same year. (f.fed; saves from before it: this season's, unless a crop has come off the field since)
function farmFieldFed(f) {
      if (typeof f.fed === 'boolean') return f.fed;
      const F = farmState();
      return f.fertYear === F.seasonYear && !(F.harvests || []).some(h => h.field === f.name && h.year === f.fertYear);
    }
// A season begun in the autumn is sown in the spring: from then on it is that year's season
function farmSeasonThisYear(t) {
      const yr = worldNow().year, ref = 'farm:season:' + yr, F = farmState();
      if (!(yr > t.data.year) || F.fields.some(f => f.soil === 'seeded') || agendaGet(ref)) return;
      t.data.year = yr; t.ref = ref; t.title = `Grow this year's grain (year ${yr})`; F.seasonYear = yr;
    }
// Is this op wanted on this field now? (null = no, else true)
function farmOpWanted(f, opKey) {
      const crop = f.planned || f.crop;
      if (opKey === 'plough') return f.soil === 'sod' || f.soil === 'stubble';
      if (opKey === 'disc') return f.soil === 'ploughed';
      if (opKey === 'fertilize') return f.soil === 'harrowed' && !farmFieldFed(f);
      if (opKey === 'seed') return f.soil === 'harrowed' && Boolean(crop);
      // weeds: once or twice a season, when they are worth it (over 30% cover); insects whenever they show
      if (opKey === 'spray') return f.soil === 'seeded' && f.g < 0.8 && (f.p > 0.05 || (f.w > 0.3 && (f.sprayYear === farmState().seasonYear ? f.sprayCount || 0 : 0) < 2));
      if (opKey === 'harvest') { const C = FARM_CROPS[f.crop]; return f.soil === 'seeded' && f.g >= 1 && C && (f.grainM || 99) <= C.harvestMoisture + 1.5; }
      return false;
    }
async function farmRunSeason(t) {
      if (farmBusy || !t || agendaClosed(t)) return false;
      if (state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping || state.isCollectingMail) return false;
      const key = FARM_SEASON_STEPS[t.step][0], F = farmState();
      farmSimulate();
      farmBusy = t.id; state.isPracticing = true;
      try {
        if (key === 'plan') {
          F.fields.forEach(f => { f.planned = farmNextCrop(f); });
          // the second year: the bigger tractor for primary tillage
          if (F.harvests.length && !farmMachineOf('bigtractor') && !hasOpenRequest(r => r.requestedGear === FARM_MACHINES.bigtractor.ask)) addItemRequest(FARM_MACHINES.bigtractor.ask, 'vehicle', 'With a year of harvests behind me, a 4WD tractor would plough twice as wide.', 'Planning the farm year');
          const lines = farmInputLines();
          if (lines.length) farmSendList('inputs-' + t.data.year, `Farm list: seed, fertilizer and fuel (year ${t.data.year})`, '🌱', `This year's plan: ${F.fields.map(f => `${f.name.toLowerCase()} ${FARM_CROPS[f.planned].label.toLowerCase()}`).join(', ')}. Here is what the fields will take.`, lines);
          farmDiary('Planned the farm year', '📋', `This year's rotation: ${F.fields.map(f => `${FARM_CROPS[f.planned].label.toLowerCase()} on the ${f.name.toLowerCase()}${f.history.length ? ` (after ${f.history[f.history.length - 1]})` : ''}`).join('; ')}. Canola breaks the wheat's diseases, corn likes the nitrogen the others leave.`);
          agendaStep(t.id, 1, '');
          return true;
        }
        if (['plough', 'disc', 'fertilize', 'seed'].includes(key)) {
          farmSeasonThisYear(t);
          const due = F.fields.filter(f => farmOpWanted(f, key));
          if (!due.length) { agendaStep(t.id, t.step + 1, ''); return true; }
          const work = farmFieldWorkable(key);
          if (!work.ok) { agendaWait(t.id, { type: 'weather', label: `field work (${work.why})`, until: Date.now() + 20 * 60000 }); return 'waiting'; }
          // spring work starts two weeks before the planting window; seed only inside it
          const doy = farmDayInfo(farmDayNow()).doy, first = farmSpringFirst(key);
          if (doy < first - 15 || doy > 300) { agendaWait(t.id, { type: 'season', label: `spring (field work starts ${farmDateText(first - 15)}, seeding ${farmDateText(first)})`, test: 'farmSpringCheck' }); return 'waiting'; }
          let f = due[0];
          if (key === 'seed') {
            f = due.find(x => farmInWindow(x.planned)) || null;
            if (!f) {
              // (nothing in the ground at all: too late this year, so he waits for the next planting window)
              if (F.fields.some(x => x.soil === 'seeded') && !due.some(x => doy <= FARM_CROPS[x.planned].window[1])) {
                agendaStep(t.id, t.step + 1, '');
                return true;
              }
              agendaWait(t.id, { type: 'season', label: `the planting window (from ${farmDateText(Math.min(...due.map(x => FARM_CROPS[x.planned].window[0])))})`, test: 'farmWindowCheck' });
              return 'waiting';
            }
            if (farmStock('seed_' + f.planned) < FARM_CROPS[f.planned].seed * farmFieldHa(f)) { farmAskFor('seed_' + f.planned, FARM_CROPS[f.planned].seed * farmFieldHa(f)); agendaWait(t.id, { type: 'supply', label: `${FARM_CROPS[f.planned].label.toLowerCase()} seed`, test: 'farmInputsCheck' }); return 'waiting'; }
          }
          return await farmFieldsInTurn(key, f, async f => {
          if (key === 'seed') f.crop = f.planned;
          const r = await farmWorkField(f, key);
          if (r !== true) { if (key === 'seed' && f.soil !== 'seeded') f.crop = null; agendaWait(t.id, { ...r, test: 'farmInputsCheck' }); return 'waiting'; }
          if (key === 'fertilize') f.fertYear = F.seasonYear;
          if (key === 'seed') farmDiary(`Seeded the ${f.name.toLowerCase()}`, '🌱', `The ${f.name.toLowerCase()} is in ${FARM_CROPS[f.crop].label.toLowerCase()} (${FARM_CROPS[f.crop].variety}), ${Math.round(farmFieldHa(f) * 100) / 100} ha. Soil moisture ${Math.round(f.m * 100)}%, nitrogen ${Math.round(f.n)} kg/ha. Now it is up to the sun and the rain.`);
          return true;
          });
        }
        if (key === 'spray' || key === 'grow') {
          const sprayNow = F.fields.find(f => farmOpWanted(f, 'spray'));
          if (sprayNow) {
            if (key === 'grow') { agendaStep(t.id, FARM_SEASON_STEPS.findIndex(s => s[0] === 'spray'), `${sprayNow.pest ? sprayNow.pest + ' in' : 'Weeds coming up in'} the ${sprayNow.name.toLowerCase()}: out with the sprayer.`); return true; }
            const work = farmFieldWorkable('spray');
            if (!work.ok) { agendaWait(t.id, { type: 'weather', label: `spraying weather (${work.why})`, until: Date.now() + 20 * 60000 }); return 'waiting'; }
            return await farmFieldsInTurn('spray', sprayNow, async f => {
              const r = await farmWorkField(f, 'spray');
              if (r !== true) { agendaWait(t.id, { ...r, test: 'farmInputsCheck' }); return 'waiting'; }
              return true;
            });
          }
          if (key === 'spray') { agendaStep(t.id, t.step + 1, ''); return true; }
          // grow: walk the fields now and then, scouting
          if (F.fields.some(f => farmOpWanted(f, 'harvest'))) { agendaStep(t.id, t.step + 1, 'The grain is ripe and dry enough: time to combine.'); return true; }
          if (!F.fields.some(f => f.soil === 'seeded')) { agendaStep(t.id, t.step + 2, ''); return true; }
          const scout = await farmScout();
          if (scout) { agendaWait(t.id, scout); return 'waiting'; }
          agendaWait(t.id, { type: 'plant', label: 'the crops to ripen', test: 'farmGrowCheck', until: Date.now() + 30 * 60000 / farmFastK() });
          return 'waiting';
        }
        if (key === 'harvest') {
          const f = F.fields.find(x => farmOpWanted(x, 'harvest'));
          if (!f) {
            if (F.fields.some(x => x.soil === 'seeded' && x.crop)) { agendaWait(t.id, { type: 'plant', label: 'the crops to ripen', test: 'farmGrowCheck' }); return 'waiting'; }
            agendaStep(t.id, t.step + 1, ''); return true;
          }
          const work = farmFieldWorkable('harvest');
          if (!work.ok) { agendaWait(t.id, { type: 'weather', label: `combining weather (${work.why})`, until: Date.now() + 20 * 60000 }); return 'waiting'; }
          return await farmFieldsInTurn('harvest', f, async f => {
          const crop = f.crop;
          const r = await farmWorkField(f, 'harvest');
          if (r !== true) { agendaWait(t.id, { ...r, test: 'farmInputsCheck' }); return 'waiting'; }
          const h = F.harvests[0];
          farmDiary(`Harvested the ${f.name.toLowerCase()}`, '🌾', `${FARM_CROPS[crop].label} off the ${f.name.toLowerCase()}: ${h.t} t from ${h.ha} ha, ${h.tPerHa} t/ha at ${h.moisture}% moisture. ${h.tPerHa >= FARM_CROPS[crop].yield * 0.85 ? 'A good crop.' : h.tPerHa >= FARM_CROPS[crop].yield * 0.6 ? 'Not bad for my first try.' : 'Thin: I will look at the nitrogen and the weeds next year.'}`);
          return true;
          });
        }
        if (key === 'dry') {
          const r = await farmRunDryer();
          if (r !== true) { agendaWait(t.id, { ...r, test: 'farmInputsCheck' }); return 'waiting'; }
          agendaStep(t.id, t.step + 1, `The grain is dry and in the bins: ${farmBinSummary()}.`);
          return true;
        }
        if (key === 'sell') {
          const wait = await farmSellAndMill();
          if (wait) { agendaWait(t.id, wait); return 'waiting'; }
          agendaDone(t.id, `Year ${t.data.year} on the farm is done: ${farmBinSummary() || 'the bins are sold out'}. Earned ${typeof formatCAD === 'function' ? formatCAD(F.earnings) : '$' + F.earnings} from the farm so far.`);
          farmStartSeason('A new year on the farm');
          return true;
        }
        return false;
      } finally { farmBusy = null; state.isPracticing = false; state.microPose = 'normal'; if (state.riding) await farmUnboard(state.vehicles.find(x => x.id === state.riding)); }
    }
// Spring work starts two weeks before the planting window of the first field that still wants it. (Asked over all the fields, the one already ploughed said "now", the task
// said "not yet", and he took the plough up again every few seconds for five days, with everything else left lying)
function farmSpringFirst(key) { const F = state.farm, due = key ? F.fields.filter(f => farmOpWanted(f, key)) : F.fields; return Math.min(...(due.length ? due : F.fields).map(f => FARM_CROPS[f.planned || f.crop || 'wheat'].window[0])); }
function farmSpringCheck(key) { const doy = farmDayInfo(farmDayNow()).doy; return doy >= farmSpringFirst(key) - 15 && doy <= 300; }
function farmWindowCheck() {
      const F = state.farm, doy = farmDayInfo(farmDayNow()).doy;
      const due = F.fields.filter(f => farmOpWanted(f, 'seed'));
      return !due.length || due.some(f => farmInWindow(f.planned)) || (F.fields.some(f => f.soil === 'seeded') && due.every(f => doy > FARM_CROPS[f.planned].window[1]));
    }
function farmInputsCheck() { const F = state.farm; return ['urea', 'map', 'herbicide'].every(k => farmStock(k) > 0) || !F.fields.length; }
function farmGrowCheck() { farmSimulate(); return state.farm.fields.some(f => farmOpWanted(f, 'harvest') || farmOpWanted(f, 'spray')) || !state.farm.fields.some(f => f.soil === 'seeded'); }
// A walk along the field edges, a look at the crop (and a word about it)
async function farmScout() {
      const F = farmState(), f = F.fields[Math.floor(farmDayNow()) % F.fields.length];
      const st = farmCropStage(f);
      if (!(await farmGo({ x: f.x0 - 3, z: (f.z0 + f.z1) / 2 }, 240000))) return farmRouteWait('reaching the crop');
      farmSay(`Scouting the ${f.name.toLowerCase()}`, '🔎', st ? `${FARM_CROPS[f.crop].label} at ${st.name}: soil moisture ${Math.round(f.m * 100)}%, ${Math.round(f.n)} kg N left, weeds ${Math.round(f.w * 100)}%${f.pest ? `, ${f.pest}!` : ''}. Expecting about ${Math.round(farmExpectedYield(f) / farmFieldHa(f) * 10) / 10} t/ha.` : 'Bare ground resting.');
      await farmPause(jobMinutesMs(2 + 4 * farmFieldHa(f)));
    }
function farmBinSummary() {
      const F = farmState();
      return Object.entries(F.bins).filter(([, b]) => b.t > 0.05).map(([c, b]) => `${Math.round(b.t * 10) / 10} t ${c}`).join(', ');
    }

// --- Selling and milling ---------------------------------------------------------------------------------
// The stand by the gate is stocked from the bins and the flour; people stop by now and then (each
// world day a few buy, more on a summer weekend). The bulk of the grain is listed on his website
// for a buyer to collect by the truckload; the owner marks it sold there (js/shopkeeping.js).
// Store and order code counts F.flour as finished 10 kg bags. Keep unsacked
// flour and the last partial bag at the mill until there are enough sacks.
function farmPackFlour(F, takeHome, limit = Infinity) {
      const bags = Math.min(limit, Math.floor(F.looseFlour / 10), Math.floor(farmStock('sacks')));
      farmUse('sacks', bags);
      F.looseFlour -= bags * 10;
      const home = takeHome ? Math.min(2, bags) : 0;
      F.flour = (F.flour || 0) + (bags - home) * 10;
      for (let i = 0; i < home; i++) state.belongings.unshift({ name: 'A 10 kg bag of farm-milled whole-wheat flour', category: 'ingredient', emoji: '🫓', from: 'his farm' });
      return bags;
    }
// A legacy save only recorded rounded milliseconds. When the current stock
// still gives that duration, prefer its exact mass over an inverse conversion.
function farmMillBatchT(F) {
      const work = F.work;
      if (work?.key !== 'mill') return 0;
      if (work.amount != null) return work.amount;
      const stock = Math.min(0.4, F.bins.wheat?.t || 0);
      return farmProcessMs('mill', stock) === work.ms ? stock : farmTonnes(work.ms / farmProcessMs('mill', 1));
    }
async function farmSellAndMill() {
      const F = farmState();
      farmRestoreCartWork(F);
      // Recover the original amount from the duration on saves made before
      // batch sizes were recorded. Incoming stock belongs to the next batch.
      // A legacy stand could have sold part of this batch. Bound the work
      // remaining by the actual stock, without borrowing next year's harvest.
      if (F.work?.key === 'mill') {
        const available = F.bins.wheat?.t || 0;
        if (!available) delete F.work;
        else if (available < farmMillBatchT(F)) Object.assign(F.work, {
          amount: available, ms: farmProcessMs('mill', available)
        });
      }
      const mill = F.work?.key === 'mill' ? F.work : null;
      const packing = F.work?.key === 'bagFlour' ? F.work : null;
      const wheat = mill && farmMillBatchT(F);
      const sacks = packing && (packing.amount ?? Math.round(packing.ms / jobMinutesMs(1)));
      const short = label => ({ type: 'supply', label });
      if (packing && farmStock('sacks') < sacks) farmAskFor('sacks', sacks);
      if (packing && (farmStock('sacks') < sacks || F.looseFlour < sacks * 10)) return short('flour and sacks');
      // mill some wheat into flour in the workshop corner
      if (!packing && !F.milledForStand && F.owned.mill && (mill || (F.bins.wheat || {}).t > 0.05) && (F.buildings.workshop || {}).stage === 'done') {
        // Unattended (js/jobtimes.js farm.mill.run): he fills the hopper and starts it (set-up), the mill grinds on
        // its own on the world clock (F.work.readyAt, saved) while he does other work, and he comes back to empty it.
        // (a save from before this: the work still to do runs from now)
        if (mill && !Number.isFinite(mill.readyAt) && (mill.started || mill.done > 0)) mill.readyAt = Date.now() + Math.max(0, mill.ms - (mill.done || 0)) / farmFastK();
        if (mill && Number.isFinite(mill.readyAt) && !jobMachineReady(mill))
          return { type: 'time', label: `the stone mill to finish (${Math.ceil(jobMachineLeftMs(mill) * farmFastK() / 30000)} min; it runs on its own)`, until: mill.readyAt };
        const w = farmBuildingRect('workshop');
        if (!(await farmGo((typeof farmShedMillSpot === 'function' && farmShedMillSpot()) || { x: w.x + 2.2 * FARM_U, z: w.z }, 240000))) return farmRouteWait('reaching the mill');
        const t = wheat ?? Math.min(0.4, F.bins.wheat?.t || 0);
        if (!t || (F.bins.wheat?.t || 0) < t) return short('wheat for the mill');
        if (!mill || !Number.isFinite(mill.readyAt)) {
          farmSay('Milling flour', '🫓', `${Math.round(t * 1000)} kg of wheat into the stone mill's hopper: it grinds on its own now, whole-wheat flour into the bin.`);
          F.work = mill || { key: 'mill', ms: farmProcessMs('mill', t), done: 0, amount: t };
          { const go = () => jobPhase(F.work, 'setup', jobSetupMs('farm.mill.run'), farmPause); await (typeof farmShedMillWork === 'function' ? farmShedMillWork('setup', go) : go()); }
          F.work.started = true;
          F.work.readyAt = Date.now() + F.work.ms / farmFastK();
          savePersistentBrainState();
          return { type: 'time', label: 'the stone mill to finish (it runs on its own)', until: F.work.readyAt };
        }
        farmSay('Emptying the mill', '🫓', `${Math.round(t * 1000)} kg of wheat ground: the flour bin out from under the stones, sifted.`);
        { const go = () => jobPhase(F.work, 'unload', jobUnloadMs('farm.mill.run'), farmPause); await (typeof farmShedMillWork === 'function' ? farmShedMillWork('unload', go) : go()); }
        if ((F.bins.wheat?.t || 0) < t) return short('wheat for the mill');
        delete F.work;
        F.milledForStand = true;
        const got = farmTakeGrain('wheat', t);
        const kg = Math.round(got * 1000 * (FARM_CROPS.wheat.flour + 0.2));   // stone-ground whole wheat keeps nearly all of it
        F.looseFlour = (F.looseFlour || 0) + kg;
        const bags = farmPackFlour(F, true);
        farmDiary('Milled my own flour', '🫓', `I milled ${Math.round(got * 1000)} kg of my own wheat into ${kg} kg of whole-wheat flour. ${bags ? (bags === 1 ? 'One bag went home to my kitchen.' : 'Two bags went home to my kitchen.') : 'No sacks left to bag it.'} Bread from seed I planted: that feels like something.`);
      } else if (F.looseFlour >= 10 && farmStock('sacks') >= 1 && F.buildings.workshop?.stage === 'done') {
        const w = farmBuildingRect('workshop');
        if (!(await farmGo((typeof farmShedMillSpot === 'function' && farmShedMillSpot()) || { x: w.x + 2.2 * FARM_U, z: w.z }, 240000))) return farmRouteWait('reaching the mill');
        const bags = sacks ?? Math.min(Math.floor(F.looseFlour / 10), Math.floor(farmStock('sacks')));
        farmSay('Bagging flour', '🫓', `Weighing and closing ${bags} flour sacks.`);
        F.work = packing || { key: 'bagFlour', ms: jobMinutesMs(bags), done: 0, amount: bags };
        { const go = () => jobPhase(F.work, 'done', F.work.ms, farmPause); await (typeof farmShedMillWork === 'function' ? farmShedMillWork('bag', go) : go()); }
        if (farmStock('sacks') < bags || F.looseFlour < bags * 10) return short('flour and sacks');
        delete F.work;
        farmPackFlour(F, false, bags);
      }
      // the stand
      if ((F.buildings.stand || {}).stage === 'done') {
        const r = farmBuildingRect('stand');
        farmSay('Going to the farm stand', '🧺');
        if (!(await farmGo(farmStandSpot(r), 240000))) return farmRouteWait('reaching the farm stand');
        farmSay('Stocking the farm stand', '🧺', `Flour ${farmRetailPrice('flour')} a bag, wheat berries ${farmRetailPrice('wheat')}, canola seed, feed corn. An honesty box for when I'm out in the fields.`);
        await farmStandStock(r);
        F.stand.open = true;
      }
      delete F.milledForStand;
      // the website: one listing per crop with grain to spare (the buyer collects by the tonne)
      farmListOnWebsite();
    }
// At the farm stand (BUG-689: he stood two metres beside it with empty hands): the crate with the goods stands on the ground at his right hand. Four bags of
// flour and two punnets of apples, one after the other: he turns to the crate, takes it out with both hands and sets it on the counter. As long as his hands
// need for that (it was over two minutes, most of it with his hands on nothing).
const FARM_STAND_CRATE = { file: 'items/stand-crate.glb', metres: 0.5, goods: ['bag0', 'bag1', 'bag2', 'bag3', 'punnet0', 'punnet1'],
  out: { bag0: [-0.27, 0.27], bag1: [-0.14, 0.27], bag2: [-0.01, 0.27], bag3: [0.12, 0.27], punnet0: [-0.17, 0.11], punnet1: [0.06, 0.11] } };   // (metres: beside him, and in from the counter's edge)
let farmStandCrate = null, farmStandLoading = null;   // { group, goods: { name: node }, out: { name: what stands on the counter } }
function farmStandSpot(r) { return { x: r.x + r.hw * 0.45, z: r.z + r.hd + 0.06 * FARM_U }; }
function farmStandCrateAt(r) { const q = farmStandSpot(r), x = q.x + 0.46 * FARM_U; return new THREE.Vector3(x, getAnalyticalGroundHeight(x, q.z), q.z); }
function farmStandCrateShow() {
      const b = farmState().buildings.stand;
      if (farmStandCrate || !b || b.stage !== 'done' || typeof loadRealModelFile !== 'function') return Promise.resolve();
      return farmStandLoading || (farmStandLoading = loadRealModelFile(FARM_STAND_CRATE).then(m => {
        farmStandLoading = null; if (!m || farmStandCrate) return;
        const g = new THREE.Group(); g.add(copyRealModel(m)); g.scale.setScalar(FARM_U); g.userData.itemName = 'A crate of farm goods'; g.name = 'farmStandCrate'; g.userData.realModelFile = FARM_STAND_CRATE.file;
        g.position.copy(farmStandCrateAt(farmBuildingRect('stand'))); g.rotation.y = Math.PI / 2; scene.add(g);
        const goods = {}; FARM_STAND_CRATE.goods.forEach(k => { const n = g.getObjectByName(k); if (n) goods[k] = n; });
        farmStandCrate = { group: g, goods, out: {} };
      }));
    }
function farmStandRefill() {
      const C = farmStandCrate; if (!C) return;
      for (const k in C.out) scene.remove(C.out[k]); C.out = {};
      for (const k in C.goods) C.goods[k].visible = true;
    }
// Where a piece stands on the counter
// How high the counter really is: looked down on from over it
function farmStandTop(r) {
      const m = typeof farmBuildingMeshes !== 'undefined' && farmBuildingMeshes.stand, y = getAnalyticalGroundHeight(r.x, r.z), at = farmStandSpot(r); let best = 0;
      if (m) { m.updateMatrixWorld(true); const h = new THREE.Raycaster(new THREE.Vector3(at.x, y + 1.6 * FARM_U, r.z + r.hd * 0.7), new THREE.Vector3(0, -1, 0)).intersectObject(m, true).find(q => q.point.y > y + 0.7 * FARM_U); if (h) best = h.point.y; }
      return best || y + 0.932 * FARM_U;
    }
function farmStandPlace(r, k) { const [x, z] = FARM_STAND_CRATE.out[k], at = farmStandSpot(r); return new THREE.Vector3(at.x + x * FARM_U, farmStandTop(r) + 0.004, r.z + r.hd * 0.9 - z * FARM_U); }
async function farmStandStock(r) {
      if (typeof carriedObject !== 'undefined' && carriedObject) setCarriedObject(null, 0, { stow: true });
      if (!farmStandCrate) await Promise.race([farmStandCrateShow(), farmPause(8000)]);
      const C = farmStandCrate; if (!C || !C.group.parent) { await farmPause(3000); return; }
      const full = Object.values(C.goods).some(n => n.visible), spot = farmStandSpot(r); state.targetPos = { ...spot }; await farmUntil(() => Math.hypot(state.botPos.x - spot.x, state.botPos.z - spot.z) < 0.12, 2500);
      for (const k of full ? FARM_STAND_CRATE.goods : FARM_STAND_CRATE.goods.slice(-3)) {   // (nothing in the crate: three that stand there are taken up and set straight)
        const n = C.goods[k], lies = C.out[k]; if (state.riding || !n || (full ? !n.visible : !lies)) continue;
        if (full) await farmFaceTo(Math.PI / 2);
        const from = full ? n : lies, o = n.clone(true); from.updateWorldMatrix(true, false); from.matrixWorld.decompose(o.position, o.quaternion, o.scale); o.visible = true; o.name = 'farmStand:' + k; o.userData.itemName = k.startsWith('bag') ? 'A bag of flour' : 'A punnet of apples'; o.userData.ownSize = true; o.userData.solidPass = 'in his hands';
        setCarriedObject(o, 0, { from }); await keloHandoffSettled(); from.visible = false; if (!full) scene.remove(lies);
        await farmFaceTo(Math.PI);
        const to = farmStandPlace(r, k); let down = false; const stand = () => { if (down) return; down = true; scene.attach(o); o.position.copy(to); o.rotation.set(0, 0, 0); o.scale.setScalar(FARM_U); C.out[k] = o; };
        setCarriedObject(null, 0, { to, placed: stand }); if (!(await farmUntil(() => down, 4000))) stand(); await keloHandoffSettled();
      }
    }
if (typeof perfEvery === 'function') perfEvery(5000, () => {   // (there, and filled again, while nobody is near)
  const b = state.farm && state.farm.buildings && state.farm.buildings.stand;
  if (!b || b.stage !== 'done') return;
  const r = farmBuildingRect('stand');
  if (![camera, keloGroup].every(o => Math.hypot(o.position.x - r.x, o.position.z - r.z) > 22)) return;
  if (!farmStandCrate) farmStandCrateShow(); else farmStandRefill();
});
function farmRetailPrice(k) { const p = FARM_RETAIL[k]; return typeof formatCAD === 'function' ? formatCAD(p.price) : '$' + p.price; }
function farmListOnWebsite() {
      const F = farmState(), shop = typeof ensureShop === 'function' ? ensureShop() : null;
      if (!shop) return;
      Object.entries(F.bins).forEach(([crop, b]) => {
        const C = FARM_CROPS[crop], t = Math.floor((b.t - 0.3) * 2) / 2;
        if (t < 0.5 || shop.listings.some(l => l.kind === 'farmgoods' && l.farm && l.farm.crop === crop && l.farm.bulk)) return;
        const price = Math.round(C.price * t);
        shop.listings.unshift({ id: 'farm-' + crop + '-' + Date.now().toString(36), kind: 'farmgoods', name: `${t} t of ${C.label.toLowerCase()} from his farm`.slice(0, 80),
          description: `${C.variety}, grown on Kelo-1's farm, dried to ${C.storeMoisture}% and stored in aerated bins. Sold by the tonne (${typeof formatCAD === 'function' ? formatCAD(C.price) : '$' + C.price}/t); load out by grain truck at the farm.`,
          price, currency: 'CAD', image: '', listedAt: new Date().toISOString(), farm: { crop, t, bulk: true }, sales: 0 });
        farmLog(`Listed ${t} t ${crop} on the website`);
      });
      if ((F.flour || 0) >= 10 && !shop.listings.some(l => l.kind === 'farmgoods' && l.farm && l.farm.flour)) {
        shop.listings.unshift({ id: 'farm-flour-' + Date.now().toString(36), kind: 'farmgoods', name: FARM_RETAIL.flour.label + ' (Kelo-1\'s farm)', description: 'Stone-ground from wheat Kelo-1 grew, combined and dried himself. 10 kg paper sack.',
          price: FARM_RETAIL.flour.price, currency: 'CAD', image: '', listedAt: new Date().toISOString(), farm: { flour: true, kg: 10 }, sales: 0 });
      }
      if (typeof renderAllUI === 'function') renderAllUI();
    }
// Sold on the website: the grain leaves the bins (he hauls it out in the grain truck) or a bag of flour goes
if (typeof removeSoldThing === 'function') {
  const farmOrigRemoveSold = removeSoldThing;
  removeSoldThing = function (l) {
      if (l && l.kind === 'farmgoods' && l.farm) {
        const F = farmState();
        if (l.farm.bulk) {
          const t = farmTakeGrain(l.farm.crop, l.farm.t);
          if (t > 0) {
            if (!F.deliveries) F.deliveries = [];
            F.deliveries.push({ crop: l.farm.crop, t });
            farmQueueDelivery();
          }
        }
        if (l.farm.flour) F.flour = Math.max(0, (F.flour || 0) - (l.farm.kg || 10));
        F.earnings = Math.round((F.earnings + (Number(l.price) || 0)) * 100) / 100;
        F.sold.unshift({ what: l.name, price: l.price, day: Math.floor(farmDayNow()) });
        if (F.sold.length > 40) F.sold.length = 40;
        return;
      }
      return farmOrigRemoveSold(l);
    };
}
// Sold stock has already left the bins. Retry the same load after a blocked
// trip or a reload. Keep the return pending after the buyer receives the load.
function farmQueueDelivery() {
      const F = state.farm, load = F && F.deliveries && F.deliveries[0];
      if (!load || farmBusy || Date.now() < (load.retryAt || 0)) return;
      doWhenFree(async () => {
        if (F !== state.farm || F.deliveries[0] !== load) return;
        load.retryAt = Date.now() + 60000;
        await farmHaulSale(load.crop, load.t, load);
      }, { key: 'farm-grain-delivery' });
    }
async function farmHaulSale(crop, t, load = {}) {
      const truck = farmMachineOf('truck'), F = farmState();
      if (!truck || farmBusy || !farmSite() || F.cartCarrier === truck.id || F.cartReturn?.id === truck.id) return;
      farmBusy = 'haul'; state.isPracticing = true;
      try {
        if (!(await farmFuelUp(truck))) return;
        if (!load.delivered) {
          if (!load.loaded) {
            const dr = farmBuildingRect('bins');
            if (!(await farmDrive(truck, { x: dr.x, z: dr.z + dr.hd + 4 * FARM_U }))) return false;
            farmSay('Loading the grain truck', '🚚', `${t} t of ${crop} out of the bin, down the unload auger into the box. Tarp over.`);
            await farmTimedWork(load, 'load', jobMinutesMs(2 + t / 2));
            load.loaded = true;
          }
          F.truckT = t;
          const lane = farmLanePoints()[0];
          farmSay('Hauling grain to the buyer', '🚚', `${t} t of ${crop} down the lane to ${farmRoadName()}.`);
          // (on Farm Road, well out from the gate: by the end of the lane he stood across it with the truck, 6 u from the gate he had just shut, could not get past
          // it to the chain and climbed in and out for good, BUG-631)
          const buyer = farmSite().id === 'west' ? { x: lane[0] + 2, z: lane[1] + 3 } : { x: FARM_HAUL_HOME[1][0], z: FARM_HAUL_HOME[1][1] };
          if (!(await farmDrive(truck, buyer))) return false;
          farmSay('Delivering grain', '🚚', `Weighing and transferring ${t} t to the buyer's semi at ${farmRoadName()}.`);
          await farmTimedWork(load, 'deliver', jobMinutesMs(3 + t / 3));
          F.truckT = 0;
          load.delivered = true;
          savePersistentBrainState();
          farmDiary('Delivered a load of grain', '🚚', `I hauled ${t} t of ${crop} down the lane in the grain truck to the buyer who bought it on my website. My first grain cheque. The farm has earned ${typeof formatCAD === 'function' ? formatCAD(F.earnings) : '$' + F.earnings} so far.`);
        }
        if (!(await farmPark(truck))) return false;
        if (F.deliveries && F.deliveries[0] === load) F.deliveries.shift();
        savePersistentBrainState();
        return true;
      } finally { farmBusy = null; state.isPracticing = false; if (state.riding) await farmUnboard(state.vehicles.find(x => x.id === state.riding)); }
    }
// The farm stand: a few customers a day while it is open and stocked
function farmStandTick() {
      const F = state.farm;
      if (!F || !F.stand || !F.stand.open) return;
      const day = Math.floor(farmDayNow());
      if (F.stand.day === day) return;
      const days = Math.min(30, day - (F.stand.day || day));
      F.stand.day = day;
      for (let d = 0; d < days; d++) {
        const w = farmDayInfo(day - d), h = typeof windHash === 'function' ? windHash(5100000 + day - d) : Math.random();
        const buyers = Math.floor(h * (w.season === 'Summer' ? 5 : w.season === 'Autumn' ? 4 : 2));
        for (let b = 0; b < buyers; b++) {
          const want = (b + day) % 3 === 0 ? 'wheat' : 'flour';
          if (want === 'flour' && (F.flour || 0) >= 10) { F.flour -= 10; F.earnings += FARM_RETAIL.flour.price; F.stand.sales++; }
          else if (want === 'wheat' && (F.bins.wheat?.t || 0) - farmMillBatchT(F) >= 0.02) { farmTakeGrain('wheat', 0.02); F.earnings += FARM_RETAIL.wheat.price; F.stand.sales++; }
        }
      }
      F.earnings = Math.round(F.earnings * 100) / 100;
    }
// Flour in his kitchen: bread and pancakes at the stove (js/pastimes.js)
if (typeof pastimeRecipe === 'function') {
  const farmOrigRecipe = pastimeRecipe;
  pastimeRecipe = function () {
      const base = farmOrigRecipe();
      const i = state.belongings.findIndex(b => /farm-milled whole-wheat flour/i.test(b.name));
      if (i < 0 || (base && Math.random() < 0.5)) return base;
      const meal = pick(['a loaf of whole-wheat bread', 'whole-wheat pancakes', 'a farmhouse flatbread']);
      return { meal, uses: [() => { const k = state.belongings.findIndex(b => /farm-milled whole-wheat flour/i.test(b.name)); if (k >= 0) state.belongings.splice(k, 1); }], from: 'flour I milled from my own wheat', color: 0xc9a56a };
    };
}

// --- The big project: "Build the farm" ---------------------------------------------------------------
const FARM_PLAN = [
  ['research', 'Read up on running a grain farm'], ['survey', 'Survey and choose the farm site'], ['landlist', 'Send the land and fencing list'],
  ['clear', 'Clear the trees and stones'], ['grade', 'Grade the land level'], ['drain', 'Dig the drainage ditches'], ['fence', 'Fence the farm and hang the gate'],
  ['lane', 'Build the farm lane'], ['buildlist', 'Send the building materials list'],
  ...FARM_BUILD_ORDER.map(k => ['b:' + k, { shed: 'Build the machine shed', fueltank: 'Set up the fuel tank', bins: 'Put up the grain bins', dryer: 'Build the grain dryer and auger', barn: 'Raise the big barn', farmhouse: 'Build the farmhouse', workshop: 'Fit out the workshop corner', stand: 'Build the farm stand' }[k]]),
  ['machinelist', 'Send the machines list'], ['inputlist', 'Order seed, fertilizer and fuel'], ['season', 'Start the first growing season']
];
// The goal other parts of his brain can see (and that a long-goals planner can adopt)
const FARM_GOAL = { id: 'farm', title: 'Build a big mechanized farm', emoji: '🚜', why: 'I want to grow my own grain from bare land: wheat, canola and corn, my own machines, my own flour.',
  steps: FARM_PLAN.map(s => s[1]), start: (why) => farmStartGoal(why), progress: () => { const t = agendaGet('farm:main'); return t ? (t.status === 'done' ? 1 : (t.step || 0) / FARM_PLAN.length) : 0; } };
window.KELO_FARM_GOAL = FARM_GOAL;
function farmStartGoal(why = '') {
      const F = farmState();
      if (agendaGet('farm:main')) return agendaGet('farm:main');
      if (F.startedAt && (agendaState().tasks.find(t => t.ref === 'farm:main' && t.status === 'done'))) return null;
      F.startedAt = F.startedAt || Date.now();
      const t = agendaAdd({ ref: 'farm:main', kind: 'farm', title: FARM_GOAL.title, emoji: FARM_GOAL.emoji, priority: 3, why: why || FARM_GOAL.why, steps: FARM_GOAL.steps, data: {} });
      F.goalRef = t.id;
      // his long goals (js/goals.js, the brain upgrade) carry the same goal, stage by stage
      farmGoalAdopt();
      farmDiary('A big idea: a farm', '🚜', `I have been thinking about where food comes from. Not the café: the ground. I want to build a real farm on the empty meadows past the plants: clear it, fence it, put up a shed, bins, a barn and a house, get a tractor and a combine, and grow wheat, canola and corn. It will take many days. I put it on my list in ${FARM_PLAN.length} steps.`);
      return t;
    }
let farmBusy = null;
const FARM_STEP_GEAR = { clear: ['dozer'], grade: ['dozer', 'grader'], drain: ['excavator'], lane: ['grader', 'truck'] };
async function farmRunPlan(t) {
      if (farmBusy || !t || agendaClosed(t)) return false;
      if (state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping || state.isCollectingMail) return false;
      const key = FARM_PLAN[t.step][0], F = farmState();
      if (key === 'research') {
        if (!jobKnown('farming')) { const r = await researchJob('farming', 'Reading Up on Farming'); if (!jobKnown('farming')) return r === false ? false : 'researching'; }
        agendaStep(t.id, 1, 'I read how a grain farm really works. Next: find the land.');
        return true;
      }
      farmBusy = t.id; state.isPracticing = true;
      try {
        if (key === 'survey') return await farmDoSurvey(t);
        if (key === 'landlist') {
          const req = farmSendList('land', 'Farm list: the land, fence and lane', '🚧', `The site is ${farmSiteText()}. To make it a farm: clear it, grade it level, ditch it, fence it and build a lane down to ${farmRoadName()}. Here is everything that takes.`, farmLandListLines());
          farmSay('Farm list: the land', '📮', req ? `I sent the list for the land: ${req.lines.length} lines. The dozer and the grader first.` : 'I already have what the land work takes.');
          agendaStep(t.id, t.step + 1, '');
          return true;
        }
        if (['clear', 'grade', 'drain', 'fence', 'lane'].includes(key)) {
          const r = await farmLandStep(key);
          if (r === true) { agendaStep(t.id, t.step + 1, ''); return true; }
          if (r && typeof r === 'object') { agendaWait(t.id, { ...r, test: 'farmPlanCheck' }); return 'waiting'; }
          return r;
        }
        if (key === 'buildlist') {
          const req = farmSendList('buildings', 'Farm list: the buildings', '🏗️', 'Eight buildings: the machine shed, the fuel tank, three grain bins, the dryer and its auger, the barn, the farmhouse, a workshop corner and a farm stand. Each on a concrete foundation, then frame, walls and roof. These are the real parts.', farmBuildListLines());
          farmSay('Farm list: the buildings', '📮', req ? `The building list is long (${req.lines.length} lines). I'll start with whatever comes first.` : 'All the building parts are here already.');
          agendaStep(t.id, t.step + 1, '');
          return true;
        }
        if (key.startsWith('b:')) {
          const b = key.slice(2);
          const r = await farmBuildStep(b);
          if (r === true) { agendaStep(t.id, t.step + 1, `${FARM_BUILDINGS[b].label} done.`); return true; }
          if (r && typeof r === 'object') { agendaWait(t.id, { ...r, test: 'farmPlanCheck' }); return 'waiting'; }
          return true;
        }
        if (key === 'machinelist') {
          if (!farmListRequest('machines')) farmSendList('machines', 'Farm list: machines and implements', '🚜', 'A tractor for every implement, a combine with a draper header, a grain cart and a grain truck, and a stone mill for flour. Used is fine; they will live in the shed.', farmMachineListLines());
          if (!farmListDone('machines') || heavyArrivalsDue()) { agendaWait(t.id, { type: 'delivery', label: 'the tractor, the combine and the implements', test: 'farmPlanCheck' }); return 'waiting'; }
          farmDiary('My machines are here', '🚜', 'The tractor, the combine with its draper header, the grain truck, the plough, the disc, the seed drill, the sprayer, the spreader, the grain cart and the mill. All in the shed. I have to learn to drive each of them properly.');
          state.vehicles.filter(v => FARM_VEHICLE_KINDS.has((vehicleTypeFor(v.name) || {}).kind)).forEach(v => { if (!state.knowHow[(knowHowRule(v.name) || {}).key]) doWhenFree(() => learnToUse(v.name, 'Learning the Farm Machines'), { key: 'learn:' + v.name }); });
          agendaStep(t.id, t.step + 1, '');
          return true;
        }
        if (key === 'inputlist') {
          farmMakeFields();
          F.fields.forEach(f => { farmRefreshFieldLook(f); });
          const lines = farmInputLines();
          if (lines.length && !farmListRequest('inputs-first')) farmSendList('inputs-first', 'Farm list: seed, fertilizer and fuel', '🌱', `The first crops: ${F.fields.map(f => `${FARM_CROPS[f.planned].label.toLowerCase()} on the ${f.name.toLowerCase()}`).join(', ')}. Seed at the real rates, the nitrogen each crop needs, a little herbicide, diesel for the tank and propane for the dryer.`, lines);
          if (lines.length && !farmListDone('inputs-first')) { agendaWait(t.id, { type: 'delivery', label: 'the seed, fertilizer and fuel', test: 'farmPlanCheck' }); return 'waiting'; }
          agendaStep(t.id, t.step + 1, '');
          return true;
        }
        if (key === 'season') {
          farmMakeFields();
          farmStartSeason('The farm is built: now the first crop');
          agendaDone(t.id, `The farm is built: ${Object.keys(F.buildings).filter(k => F.buildings[k].stage === 'done').length} buildings, three fields, the machines in the shed. Now the first growing season.`);
          farmDiary('The farm is built', '🚜', `From bare land to a farm: cleared, graded, ditched and fenced, a lane to ${farmRoadName()}, the shed, the tank, the bins, the dryer, the barn, the house, the workshop and the stand. Tomorrow I start ploughing.`);
          return true;
        }
        return false;
      } finally { farmBusy = null; state.isPracticing = false; state.microPose = 'normal'; if (typeof setCarriedObject === 'function') setCarriedObject(null); if (state.riding) await farmUnboard(state.vehicles.find(x => x.id === state.riding)); }
    }
function farmPlanCheck() { return true; }
// The road its lane leaves from
function farmRoadName() { const S = farmSite(); return S && S.id === 'west' ? 'Helipad Lane' : 'Farm Road'; }
function farmSiteText() { const S = farmSite(); if (!S) return 'not chosen yet'; return `${S.name}, ${Math.round(farmHa(S.maxX - S.minX, S.maxZ - S.minZ) * 10) / 10} ha (${Math.round((S.maxX - S.minX) / FARM_U)} × ${Math.round((S.maxZ - S.minZ) / FARM_U)} m)`; }
async function farmDoSurvey(t) {
      const F = farmState();
      const results = FARM_SITE_CANDIDATES.map(farmSurveySite);
      const best = results.filter(r => !r.problems.length).sort((a, b) => b.score - a.score)[0];
      if (!best) { farmDiary('No land for a farm', '🗺️', `I surveyed ${results.map(r => r.name).join(' and ')} but neither works: ${results.map(r => r.problems.join(', ')).join('; ')}.`); return 'no-site'; }
      const R = FARM_SITE_CANDIDATES.find(c => c.id === best.id);
      F.site = { ...R, y: best.y, surveyedAt: Date.now(), survey: results };
      // walk out to it
      farmSay('Surveying the farm site', '🗺️', `Out to ${best.name} with the survey kit: ${best.ha} ha, about ${Math.round((best.cutM3 + best.fillM3) / 1000)}k m³ of earth to move, ${best.laneM} m of lane to ${farmRoadName()}.`);
      farmBuildLand3D();
      const lane = farmLanePoints();
      if (typeof holdJobTool === 'function') await holdJobTool(/total station|survey/i, 'normal');
      if (!(await farmGo({ x: lane[0][0], z: lane[0][1] }, 300000))) return false;
      const corners = [farmWorld(0, 0), farmWorld(0, 218), farmWorld(199, 218), farmWorld(199, 0)];
      for (const c of corners.slice(0, farmFastK() > 1 ? 1 : 4)) {
        if (!(await farmGo({ x: c.x + 2, z: c.z - 2 }, 300000))) return false;
        await farmPause(jobMinutesMs(3));
      }
      F.surveyed = true;
      farmBuildStakes();
      if (typeof setCarriedObject === 'function') setCarriedObject(null);
      const other = results.find(r => r.id !== best.id);
      farmDiary('Chose the farm site', '🗺️', `I surveyed two places for the farm. ${best.name}: ${best.ha} ha, ${best.reliefM} m of relief, ${Math.round(best.cutM3 / 1000)}k m³ to cut and ${Math.round(best.fillM3 / 1000)}k to fill, ${best.laneM} m from ${farmRoadName()}. ${other ? `${other.name}: ${other.problems.length ? 'no good (' + other.problems.join(', ') + ')' : `${Math.round((other.cutM3 + other.fillM3) / 1000)}k m³ of earthwork and ${other.laneM} m of lane`}.` : ''} I picked the first. Not in town, not in the water, well off the runway field and the north yard. Stakes in at the corners.`);
      agendaStep(t.id, t.step + 1, '');
      return true;
    }
// A vehicle he left on the meadow before it was a farm (its own place is somewhere else): he takes it home before the ground is worked
function farmStrayVehicle() {
      return (state.vehicles || []).find(v => {
        const type = v && vehicleTypeFor(v.name);
        // (a trailer left there cannot go by itself: it is worked round)
        if (!type || type.mode === 'water' || /trailer|lowboy/i.test(v.name) || !Number.isFinite(v.x) || !farmInSite(v.x, v.z, 4)) return false;
        const bay = typeof homeBayFor === 'function' ? homeBayFor(v) : null;
        return Boolean(bay) && !farmInSite(bay.x, bay.z, 4) && !Object.values(FARM_STEP_GEAR).flat().some(k => typeof rwGearOwned === 'function' && rwGearOwned(k) === v);
      }) || null;
    }
// He drives it to its own place by the lane, as he fetches the farm's machines (returnVehicleHome, js/vehicles.js, looks at the straight
// line over the hills and would never set off from here); what flies goes home by itself
async function farmStrayHome(v) {
      const what = farmPlain(v.name).replace(/ with .*$/, ''), bay = homeBayFor(v);
      if (v.broken) return farmRouteWait(`mending the ${what}, it stands on the farm's land`);
      if (vehicleTypeFor(v.name).mode === 'air') { if (typeof scheduleReturnHome === 'function') scheduleReturnHome(v); return farmRouteWait(`flying the ${what} home first, it stands on the farm's land`); }
      if (!(await farmFuelUp(v))) return farmFuelUp.why || { type: 'supply', label: `fuel for the ${what}` };
      farmSay(`Taking the ${what} home`, '🚗', `The ${what} stands right where the farm goes. Back to its place with it before I start.`);
      const ok = await farmDrive(v, bay);
      await farmUnboard(v);
      return ok || farmRouteWait(`getting the ${what} off the farm's land`);
    }
// The land work, one sweep at a time (a step finishes when its 0..1 is 1)
async function farmLandStep(key) {
      const F = farmState(), L = F.land, S = farmSite();
      const prop = { clear: 'cleared', grade: 'graded', drain: 'drained', fence: 'fenced', lane: 'lane' }[key];
      if (L[prop] >= 1) return true;
      const stray = farmStrayVehicle();
      if (stray) { const r = await farmStrayHome(stray); if (r !== true) return r; }
      // what it needs
      const gear = (FARM_STEP_GEAR[key] || []).map(k => [k, typeof rwGearOwned === 'function' ? rwGearOwned(k) : null]);
      const missing = gear.filter(([, v]) => !v).map(([k]) => k);
      if (missing.length) return { type: 'delivery', label: `the ${missing.map(k => ({ dozer: 'bulldozer', grader: 'motor grader', excavator: 'excavator', truck: 'dump truck' }[k] || k)).join(' and ')}` };
      const sup = { drain: [['tile', 8], ['culvert', 1]], fence: [['posts', 1], ['wire', 1], ['gates', 1]], lane: [['gravel', 20]] }[key] || [];
      for (const [k, a] of sup) if (farmStock(k) < Math.min(a, 1)) return { type: 'delivery', label: `${FARM_SUPPLIES[k].label} for the ${key === 'lane' ? 'lane' : key === 'fence' ? 'fence' : 'drainage'}` };
      if (key === 'fence' && !hasItem(/post driver/i)) return { type: 'delivery', label: 'the fence post driver' };
      for (const [, v] of gear) if (!(await farmFuelUp(v))) return farmFuelUp.why || { type: 'supply', label: `diesel for the ${farmPlain(v.name).replace(/ with .*$/, '')}` };
      farmJobActive = true;
      try {
        // (grading: twice as many passes half as far apart, and the work is the driving. After each of eight he stood four minutes at its end, BUG-696)
        const sweeps = key === 'grade' ? 16 : 8, k = farmFastK();
        const W = S.maxX - S.minX, D = S.maxZ - S.minZ;
        if (key === 'clear' || key === 'grade') {
          const v = gear[key === 'grade' && L.graded > 0.5 && gear[1] ? 1 : 0][1];
          const done = Math.floor(L[prop] * sweeps + 1e-6);
          farmSay(key === 'clear' ? 'Clearing the farm site' : 'Grading the farm site', key === 'clear' ? '🌲' : '🚜', key === 'clear'
            ? 'Pushing over the pines and aspens with the dozer and shoving them out past the east fence with the glacier stones. At the heap I take their limbs off with the saw.'
            : `Cutting the knolls and filling the hollows to one level (${Math.round(farmSiteY() / FARM_U)} m above the valley's roads), the grader trimming behind.`);
          if (key === 'clear') farmFellStart(v);
          for (let i = done; i < sweeps; i++) {
            const z = S.maxZ - (i + 0.5) * D / sweeps;
            const a = { x: i % 2 ? S.maxX - 4 : S.minX + 4, z }, b = { x: i % 2 ? S.minX + 4 : S.maxX - 4, z };
            // (the fast mode of the tests skips strips)
            if (key === 'clear') { if ((k <= 1 || i % k === 0 || i === sweeps - 1) && !(await farmClearStrip(v, i, jobMinutesMs(5)))) return farmRouteWait('crossing the site'); }
            else if (k <= 1 || i % k === 0 || i === sweeps - 1) { if (!(await farmDrive(v, a)) || !(await farmDrive(v, b, 0.7))) return farmRouteWait('crossing the site'); }
            L[prop] = Math.min(1, (i + 1) / sweeps);
            farmBurnLitres(v, 30 * 0.6 * 8 / sweeps);
            if (key === 'clear') { L.stones = L[prop]; farmRefreshWild(); }
            else { farmRefreshGround(); farmRefreshWild(); }
          }
          await farmPark(v);
          farmDiary(key === 'clear' ? 'Cleared the farm site' : 'Graded the farm level', key === 'clear' ? '🌲' : '🚜', key === 'clear'
            ? `${farmWildSpots.trees.length} trees down and limbed, ${farmWildSpots.stones.length} stones out of the ground, all in heaps along the east fence. The land is bare now; I can see how big it really is.`
            : `Days on the dozer and the grader: the knolls cut, the hollows filled, the whole ${farmSiteText()} one flat level. ${Math.round((F.site.survey.find(r => r.id === S.id) || {}).cutM3 / 1000 || 0)}k m³ moved.`);
          return true;
        }
        if (key === 'drain') {
          const v = gear[0][1];
          farmSay('Digging the drainage ditches', '💧', 'A ditch 3 m in from the fence all the way round, falling to the low corner; drain tile under the fields to it, and a culvert under the lane.');
          const run = farmFenceRun();
          // (stretch by stretch, 20 m at a time, he drives on after each: a whole side of the farm he dug from its one end, up to twenty minutes on one spot, BUG-696.
          // L.drained, saved: the sides done and how far along this one)
          for (let i = Math.floor(L.drained * run.length + 1e-6); i < run.length; i++) {
            const [ax, az, bx, bz] = run[i], inset = 3 * FARM_U, cx = (S.minX + S.maxX) / 2, cz = (S.minZ + S.maxZ) / 2;
            const ia = { x: ax + Math.sign(cx - ax) * inset, z: az + Math.sign(cz - az) * inset }, ib = { x: bx + Math.sign(cx - bx) * inset, z: bz + Math.sign(cz - bz) * inset };
            const lenM = Math.hypot(bx - ax, bz - az) / FARM_U, pieces = Math.max(1, Math.ceil(lenM / 20)), from = Math.min(pieces, Math.round((L.drained * run.length - i) * pieces));
            if (k <= 1 && !(await farmDrive(v, { x: ia.x + (ib.x - ia.x) * from / pieces, z: ia.z + (ib.z - ia.z) * from / pieces }))) return farmRouteWait('reaching the drainage line');
            for (let j = from; j < pieces; j++) {
              const at = { x: ia.x + (ib.x - ia.x) * (j + 1) / pieces, z: ia.z + (ib.z - ia.z) * (j + 1) / pieces };
              if (k <= 1 || (i % k === 0 && j === pieces - 1)) { if (!(await farmDrive(v, at, 0.5))) return farmRouteWait('reaching the drainage line'); }
              await farmTimedWork(L, 'drain' + i + ':' + j, jobMinutesMs(Math.min(2, lenM / pieces / 10)));
              L.drained = Math.min(1, (i + (j + 1) / pieces) / run.length);
              farmBurnLitres(v, 25 * 0.5 / pieces);
            }
            farmRefreshGround();
          }
          farmUse('tile', 8); farmUse('culvert', 1);
          await farmPark(v);
          farmDiary('Ditched and drained the farm', '💧', `${Math.round(farmPerimeterM())} m of ditch round the farm, 600 m of drain tile, and the culvert under the lane. When the snow melts it will run off instead of drowning the seed.`);
          return true;
        }
        if (key === 'fence') {
          farmSay('Fencing the farm', '🪵', 'A post every 5 m with the post driver, then the woven wire stretched tight and stapled on.');
          if (typeof holdJobTool === 'function') await holdJobTool(/post driver/i, 'digging');
          const run = farmFenceRun(), total = run.reduce((s, r) => s + Math.hypot(r[2] - r[0], r[3] - r[1]), 0);
          // post by post, every 5 m, farm.fence.per of game time a metre (js/jobtimes.js): a minute of play a post, done by hand from its hole to the wire
          // (js/farmfence.js), in sessions of up to two game hours as on the buildings, so the whole fence is days of his; L.fenced (saved) is how far
          // round he got, and a reload carries on from there. (3 game minutes a metre, he stood seven and a half minutes at each post: BUG-696)
          let acc = 0, worked = 0;
          const session = typeof worldHoursMs === 'function' ? worldHoursMs(2) : Infinity;
          const done0 = Math.max(0, Math.min(1, Number(L.fenced) || 0));
          // (a step inside the line, his face to the post: on the line itself the posts and the wire stood in him as long as he worked)
          const mid = { x: (S.minX + S.maxX) / 2, z: (S.minZ + S.maxZ) / 2 }, beside = ([ax, az, bx, bz], f) => {
            const x = ax + (bx - ax) * f, z = az + (bz - az) * f, l = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / l, nz = (bx - ax) / l, k = (mid.x - x) * nx + (mid.z - z) * nz < 0 ? -1 : 1;
            const e = Math.min(1, l / 2), t = Math.max(e, Math.min(l - e, l * f)) / l;   // (off a corner by as much along it too: the next run's wire stands there)
            return { x: ax + (bx - ax) * t + nx * k, z: az + (bz - az) * t + nz * k, face: Math.atan2(-nx * k, -nz * k) };
          };
          for (let i = 0; i < run.length; i++) {
            const [ax, az, bx, bz] = run[i];
            const len = Math.hypot(bx - ax, bz - az);
            if (total > 0 && (acc + len) / total <= done0 + 1e-6) { acc += len; continue; }
            // (carrying on after a break: straight to where the next post goes, not back to this run's first corner)
            if (acc / total >= done0 - 1e-6 && !(await farmGo(beside(run[i], 0), 300000))) return farmRouteWait('reaching the fence line');
            const lenM = len / FARM_U, posts = Math.max(1, Math.ceil(lenM / 5 - 1e-6));   // (as many as farmBuildFence draws, on the same spots)
            const postMs = typeof jobMs === 'function' ? jobMs('farm.fence.per', 1, lenM / posts) : 0;
            for (let j = acc > 0 || done0 > 0 ? 1 : 0; j <= posts; j++) {   // (the very first one, by the gate, too)
              const f = j / posts;
              if (j && (acc + len * f) / total <= done0 + 1e-6) continue;
              if (k <= 1 && worked >= session) return 'resting';
              const at = beside(run[i], f);
              if (k <= 1 || j === posts) { if (!(await farmGo(at, 300000))) return farmRouteWait('reaching the fence line'); if (typeof farmFaceTo === 'function') await farmFaceTo(at.face); }
              const x = ax + (bx - ax) * f, z = az + (bz - az) * f, d = Math.hypot(at.x - x, at.z - z) || 1, back = j ? [ax + (bx - ax) * (j - 1) / posts, az + (bz - az) * (j - 1) / posts] : null;
              if (postMs) {
                const by = !(typeof farmPostWork === 'function' && await farmPostWork({ x, z, nx: (at.x - x) / d, nz: (at.z - z) / d, from: back, h: FARM_FENCE_POST_MID + FARM_FENCE_POST_LEN / 2 - 0.1, r: 0.1, wires: FARM_FENCE_WIRE_H, post: 0x6d5a43, wire: 0xb8bcc0 }, postMs));
                if (by) await farmTimedWork(L, 'fence' + i + ':' + j, postMs);
                worked += postMs;
              }
              L.fenced = Math.min(1, Math.max(1e-6, (acc + len * f) / total));
              farmBuildFence();
              if (typeof farmPostDrop === 'function') farmPostDrop();
              if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
              if (typeof carriedObject !== 'undefined' && !carriedObject && typeof holdJobTool === 'function') await holdJobTool(/post driver/i, 'digging');
            }
            acc += len;
            L.fenced = Math.min(1, acc / total);
            farmBuildFence();
          }
          farmUse('posts', Math.ceil(farmPerimeterM() / 5 / 50)); farmUse('wire', Math.ceil(farmPerimeterM() / 330)); farmUse('gates', 1);
          L.fenced = 1; farmBuildFence();
          if (typeof setCarriedObject === 'function') setCarriedObject(null);
          state.microPose = 'normal';
          farmDiary('Fenced the farm', '🪵', `${Math.round(farmPerimeterM())} m of fence: ${Math.ceil(farmPerimeterM() / 5)} posts and four strands of woven wire, and a 16 ft gate on the lane. It's a place now, with an inside and an outside.`);
          return true;
        }
        if (key === 'lane') {
          const g = gear[0][1], truck = gear[1][1];
          farmSay('Building the farm lane', '🛣️', `Cutting the lane down from the farm to ${farmRoadName()}, ${Math.round(farmLaneLength() / FARM_U)} m, then 20 cm of crushed gravel, graded and crowned.`);
          const P = farmLanePoints();
          for (let s = 1 + Math.floor(L.lane * 4); s <= 4; s++) {
            const f = s / 4, idx = Math.min(P.length - 1, Math.round(f * (P.length - 1)));
            if (k <= 1 || s % k === 0 || s === 4) {
              // (the last stretch ends at the gate: on through it, the truck to one side in the yard, the grader behind it. The spots were in the
              // fence and by its post, one on top of the other, and the lane was never finished, 2026-12-23)
              const last = S.id !== 'west' && idx === P.length - 1, at = last ? farmWorld(9, FARM_GATE_DM) : { x: P[idx][0], z: P[idx][1] }, by = S.id !== 'west' ? farmWorld(20, FARM_GATE_DM + 9) : { x: at.x, z: at.z + 3 };   // (in the yard from the first stretch on: beside the grader's spot at the road's end, 3 u off, there is no room for both, BUG-388)
              // (a hand's width does not matter here: the grader stood 1 u beside its spot and tried again and again)
              // (one that stands there already is left alone: he got off the grader, which stood before the gate, to walk round to the truck in the yard and
              // came no more past it, over and over, BUG-548)
              const there = async (v, q, speed) => (state.riding !== v.id && Math.hypot(v.x - q.x, v.z - q.z) < 3) || (await farmDrive(v, q, speed)) || (state.riding === v.id && Math.hypot(state.botPos.x - q.x, state.botPos.z - q.z) < 3);
              if (!(await there(truck, by)) || !(await there(g, at, 0.6))) return farmRouteWait('reaching the lane');
            }
            await farmTimedWork(L, 'lane' + s, jobMinutesMs(Math.min(2.5, 1 + farmLaneLength() / FARM_U / 80)));   // (by the truck and the grader in turn; with five minutes more he sat four minutes at each stretch, BUG-696)
            L.lane = f;
            farmRefreshGround(); farmBuildLane();
          }
          farmUse('gravel', farmStock('gravel'));
          await farmPark(g); await farmPark(truck);
          farmDiary('Built the farm lane', '🛣️', `The lane is in: ${Math.round(farmLaneLength() / FARM_U)} m of gravel from the end of ${farmRoadName()} up to the farm gate, and the farm roads inside: the yard, and the field road between the three fields. A truck can come and go now.`);
          return true;
        }
        return false;
      } finally { farmJobActive = false; farmFellStop(); }
    }

// What still stops a step (null: nothing, it can go on). The agenda's check asks this every few
// seconds while a task waits, so a wait ends when what it waited for is really here, not before.
function farmVehicleBlock(v) {
      if (!v) return null;
      const rule = knowHowRule(v.name);
      if (rule && !state.knowHow[rule.key]) return { type: 'skill', label: `learning to drive the ${farmPlain(v.name).replace(/ with .*$/, '')}` };
      const tank = (farmState().buildings.fueltank || {}).stage === 'done' && farmStock('diesel') > 40;
      if (fuelLeft(v) <= 5 && !tank && !(typeof fuelCanFor === 'function' && fuelCanFor('diesel'))) {
        // ask (again): a wait on diesel with no request open would never end (requestFuel skips it if one is open)
        if (typeof requestFuel === 'function') requestFuel('diesel', `The ${farmPlain(v.name)} is out of diesel and the farm has no fuel tank yet.`, v);
        return { type: 'supply', label: `diesel for the ${farmPlain(v.name).replace(/ with .*$/, '')}` };
      }
      return null;
    }
function farmPlanBlocker(t) {
      const key = (FARM_PLAN[t.step] || [])[0], F = farmState();
      if (!key) return null;
      if (['clear', 'grade', 'drain', 'fence', 'lane'].includes(key)) {
        for (const k of FARM_STEP_GEAR[key] || []) {
          const v = typeof rwGearOwned === 'function' ? rwGearOwned(k) : null;
          if (!v) return { type: 'delivery', label: `the ${({ dozer: 'bulldozer', grader: 'motor grader', excavator: 'excavator', truck: 'dump truck' })[k] || k}` };
          const b = farmVehicleBlock(v); if (b) return b;
        }
        const sup = { drain: ['tile', 'culvert'], fence: ['posts', 'wire', 'gates'], lane: ['gravel'] }[key] || [];
        for (const k of sup) if (farmStock(k) < 1 && F.land[{ drain: 'drained', fence: 'fenced', lane: 'lane' }[key]] < 1) return { type: 'delivery', label: `${FARM_SUPPLIES[k].label}` };
        if (key === 'fence' && !hasItem(/post driver/i)) return { type: 'delivery', label: 'the fence post driver' };
        return null;
      }
      if (key.startsWith('b:')) {
        const k = key.slice(2), B = FARM_BUILDINGS[k], b = F.buildings[k] || { stage: 'planned' };
        if (B.inside && (F.buildings[B.inside] || {}).stage !== 'done') return { type: 'machine', label: `the ${FARM_BUILDINGS[B.inside].label.toLowerCase()} to be finished first` };
        if ((b.stage === 'planned' || b.stage === 'staked') && B.concrete && !farmPartsHere(k, true)) return { type: 'delivery', label: `the ready-mix and rebar for the ${B.label.toLowerCase()}` };
        if (b.stage === 'curing' && !farmFoundationCured(k)) return { type: 'time', label: `the ${B.label.toLowerCase()} foundation to cure` };
        if (['frame', 'walls', 'roof'].includes(b.stage) && !farmPartsHere(k)) return { type: 'delivery', label: `the parts for the ${B.label.toLowerCase()}` };
        return null;
      }
      if (key === 'machinelist' && farmListRequest('machines') && (!farmListDone('machines') || heavyArrivalsDue())) return { type: 'delivery', label: 'the tractor, the combine and the implements' };
      if (key === 'inputlist' && farmListRequest('inputs-first') && !farmListDone('inputs-first')) return { type: 'delivery', label: 'the seed, fertilizer and fuel' };
      return null;
    }
function farmSeasonBlocker(t) {
      const key = (FARM_SEASON_STEPS[t.step] || [])[0], F = farmState();
      farmSimulate();
      const w = t.waitingFor;
      if (['plough', 'disc', 'fertilize', 'seed', 'spray', 'harvest'].includes(key)) {
        if (w?.type === 'weather' && F.fields.some(f => farmOpWanted(f, key)) && !farmFieldWorkable(key).ok) return w;
        if (w && w.type === 'season' && !(key === 'seed' ? farmWindowCheck() : farmSpringCheck(key))) return w;
        if (w && w.type === 'plant' && !farmGrowCheck()) return w;
        const O = FARM_OPS[key];
        const big = farmMachineOf('bigtractor');
        const v = O.machine === 'combine' ? farmMachineOf('combine') : O.machine === 'compact' ? (farmMachineOf('compact') || farmMachineOf('tractor')) : ((key === 'plough' || key === 'disc') && big) ? big : farmMachineOf('tractor');
        if (!v) return { type: 'delivery', label: `the ${O.machine === 'combine' ? 'combine' : 'tractor'}` };
        if (!F.owned[O.impl]) return { type: 'delivery', label: `the ${FARM_IMPLEMENTS[O.impl].label.toLowerCase()}` };
        const b = farmVehicleBlock(v); if (b) return b;
        if (key === 'seed') { const f = F.fields.find(x => farmOpWanted(x, 'seed') && farmInWindow(x.planned)); const need = f ? FARM_CROPS[f.planned].seed * farmFieldHa(f) : 0; if (f && farmStock('seed_' + f.planned) < need && (farmAskFor('seed_' + f.planned, need), true)) return { type: 'supply', label: `${FARM_CROPS[f.planned].label.toLowerCase()} seed` }; }
        if (key === 'fertilize' || key === 'spray') {
          const f = F.fields.find(x => farmOpWanted(x, key));
          if (f) for (const [k, a] of farmOpUses(f, key)) if (a > 0 && farmStock(k) < a && (farmAskFor(k, a), true)) return { type: 'supply', label: `${farmFmt(k, a)} of ${FARM_SUPPLIES[k].label}` };
        }
        return null;
      }
      if (key === 'sell' && w?.type === 'supply' && F.work?.key === 'bagFlour') {
        const bags = F.work.amount ?? Math.round(F.work.ms / jobMinutesMs(1));
        if (farmStock('sacks') < bags || F.looseFlour < bags * 10) return w;
      }
      if (key === 'grow') return farmGrowCheck() ? null : (w || { type: 'plant', label: 'the crops to ripen' });
      if (key === 'dry') {
        if (!F.buildings.dryer || F.buildings.dryer.stage !== 'done') return { type: 'machine', label: 'the grain dryer to be built' };
        const gas = Math.max(0, ...Object.entries(F.wet).filter(([, w]) => w.t > 0).map(([c, w]) => farmDryerLitres(c, w.batch || w)));
        if (gas > farmStock('propane')) { farmAskFor('propane', gas); return { type: 'supply', label: 'propane for the dryer' }; }
      }
      return null;
    }
agendaRegisterKind('farm', { label: 'farm', check: t => { const b = farmPlanBlocker(t); return b ? { waitingFor: b } : true; }, resume: t => farmRunPlan(t) });
agendaRegisterKind('farmseason', { label: 'farm season', check: t => { const b = farmSeasonBlocker(t); return b ? { waitingFor: b } : true; }, resume: t => farmRunSeason(t) });

// --- His long goals (js/goals.js, when it is loaded): "Build a big mechanized farm" ---------------------
// One goal in four stages; each stage is crossed off when the farm's own agenda task (ref farm:main) has
// passed that point, so the two never disagree. The goal's step runs the next piece of the plan.
const FARM_GOAL_STAGES = [['The land', 8], ['The buildings', 17], ['Machines, seed and fuel', 19], ['The first season', 20]];
function farmPlanStepNow() {
      const t = agendaGet('farm:main') || agendaState().tasks.find(x => x.ref === 'farm:main');
      if (!t) return -1;
      return t.status === 'done' ? FARM_PLAN.length : (t.step || 0);
    }
function farmGoalAdopt() {
      if (typeof goalStart !== 'function' || typeof goalsOpen !== 'function') return null;
      if (goalsOpen().some(g => g.template === 'farm' || g.templateId === 'farm' || /mechanized farm/i.test(g.title || ''))) return null;
      try { return goalStart('farm', { source: 'self', sourceText: 'the farm' }); } catch (e) { return null; }
    }
function farmRegisterGoal() {
      if (typeof registerGoalTemplate !== 'function' || typeof registerGoalAction !== 'function' || farmRegisterGoal.done) return;
      farmRegisterGoal.done = true;
      registerGoalAction('farmplan', {
        key: () => 'farm',
        label: task => task.label || 'work on the farm',
        done: task => farmPlanStepNow() >= task.upto,
        blocker: task => {
          const t = agendaGet('farm:main');
          if (!t || t.status !== 'waiting') return null;
          const b = farmPlanBlocker(t) || t.waitingFor;
          return b ? { type: 'ready', action: 'farmplan', task, label: b.label || 'the farm' } : null;
        },
        // One piece of the plan; done when the plan has passed this stage (a piece that didn't finish the
        // stage is "not yet", tried again in a few minutes, never counted as a failure)
        run: async task => {
          if (!agendaGet('farm:main') && farmPlanStepNow() < 0) farmStartGoal('One of my long goals');
          const t = agendaGet('farm:main');
          if (t && t.status !== 'waiting') await farmRunPlan(t);
          return farmPlanStepNow() >= task.upto ? true : false;
        }
      });
      registerGoalTemplate('farm', {
        title: FARM_GOAL.title, emoji: FARM_GOAL.emoji, base: 0.6, repeatAfterDays: 365,
        keywords: /\b(farm(ing|er)?|grain|wheat|corn|maize|canola|harvest|tractor|combine|crops?|fields?|flour|bread|agricultur\w*)\b/i,
        params: () => (farmPlanStepNow() >= FARM_PLAN.length ? null : {}),
        why: () => FARM_GOAL.why,
        stages: () => FARM_GOAL_STAGES.map(([name, upto]) => ({ name, tasks: [{ do: 'farmplan', upto, label: name.toLowerCase() }] }))
      });
      // a farm already under way (an older save, or started before the goals loaded) becomes a goal too
      if (farmPlanStepNow() >= 0 && farmPlanStepNow() < FARM_PLAN.length) farmGoalAdopt();
    }
window.addEventListener('DOMContentLoaded', () => setTimeout(() => { try { farmRegisterGoal(); } catch (e) { console.warn('farm goal', e); } }, 900));

// --- For the AI and the Brain tab ---------------------------------------------------------------------
function farmSummaryForAI() {
      const F = state.farm;
      if (!F || !F.startedAt) return 'no farm yet (you could build a big grain farm on the meadows past the plants: it is a long project on your agenda)';
      const b = Object.keys(F.buildings).filter(k => F.buildings[k].stage === 'done').map(k => FARM_BUILDINGS[k].label.toLowerCase());
      const fields = F.fields.map(f => `${f.name.toLowerCase()} ${f.crop ? `${f.crop} ${(farmCropStage(f) || {}).name || ''}` : f.soil}`).join(', ');
      return `farm at ${farmSiteText()}; land cleared ${Math.round(F.land.cleared * 100)}%, graded ${Math.round(F.land.graded * 100)}%, fenced ${Math.round(F.land.fenced * 100)}%; buildings done: ${b.join(', ') || 'none'}; fields: ${fields || 'not laid out'}; bins: ${farmBinSummary() || 'empty'}; flour ${Math.round(F.flour || 0)} kg; earned $${F.earnings}; home: town house`;
    }
if (typeof agendaSummaryForAI === 'function') {
  const farmOrigAgendaSummary = agendaSummaryForAI;
  agendaSummaryForAI = function () { const s = farmOrigAgendaSummary(); return `${s}${s ? '\n' : ''}YOUR FARM: ${farmSummaryForAI()}`; };
}
// What he is at, or what it waits for: a step that waits for its season stood in his task list only, the panels said nothing
function farmNowRow(t) {
      if (!t || agendaClosed(t)) return '';
      const w = t.status === 'waiting' && t.waitingFor && !t.waitingFor.quiet ? `, waiting for ${agendaWaitText(t.waitingFor)}` : '';
      return `<div class="text-2xs text-slate-200">Now: ${escapeHtml(agendaStepLabel(t) + w)}</div>`;
    }
function renderFarmPanel() {
      const el = document.getElementById('farmPanel');
      if (!el) return;
      const F = state.farm, badge = document.getElementById('farmBadge');
      if (!F || !F.startedAt) {
        if (badge) badge.textContent = 'not started';
        const html = `<p class="text-xs text-slate-300">No farm yet. Kelo-1 may start one on his own; it is a long project.</p><button id="farmStartBtn" class="ui-btn ui-btn-sm ui-btn-primary mt-2">🚜 Suggest he builds a farm</button>`;
        if (el.dataset.k !== 'none') { el.innerHTML = html; el.dataset.k = 'none'; const btn = document.getElementById('farmStartBtn'); if (btn) btn.onclick = () => { farmStartGoal('My human suggested it, and I love the idea.'); renderFarmPanel(); }; }
        return;
      }
      const t = agendaGet('farm:main') || agendaState().tasks.find(x => x.ref === 'farm:main');
      const seasonT = agendaOpenTasks().find(x => x.kind === 'farmseason');
      const pct = t ? Math.round(((t.status === 'done' ? FARM_PLAN.length : t.step) / FARM_PLAN.length) * 100) : 0;
      if (badge) badge.textContent = seasonT ? 'growing' : `${pct}% built`;
      const bRows = FARM_BUILD_ORDER.map(k => { const b = F.buildings[k]; return `<span class="inline-block px-1.5 py-0.5 rounded bg-slate-800 text-2xs mr-1 mb-1">${FARM_BUILDINGS[k].emoji} ${escapeHtml(FARM_BUILDINGS[k].label)}: ${escapeHtml(b ? b.stage : 'planned')}</span>`; }).join('');
      const fRows = F.fields.map(f => { const st = farmCropStage(f); return `<div class="text-2xs text-slate-300">${escapeHtml(f.name)}: ${escapeHtml(f.crop ? `${FARM_CROPS[f.crop].label}, ${st ? st.name : ''} (${Math.round(f.g * 100)}%)` : f.soil)} · moisture ${Math.round(f.m * 100)}% · N ${Math.round(f.n)} kg/ha · weeds ${Math.round(f.w * 100)}%${f.pest ? ` · ${escapeHtml(f.pest)}` : ''}${f.crop ? ` · ~${Math.round(farmExpectedYield(f) * 10) / 10} t` : ''}</div>`; }).join('');
      const html = `<div class="space-y-1.5">
        <div class="text-xs text-slate-200">${escapeHtml(farmSiteText())}</div>
        <div class="text-2xs text-slate-400">Land: cleared ${Math.round(F.land.cleared * 100)}% · graded ${Math.round(F.land.graded * 100)}% · drained ${Math.round(F.land.drained * 100)}% · fenced ${Math.round(F.land.fenced * 100)}% · lane ${Math.round(F.land.lane * 100)}%</div>
        <div>${bRows}</div>${farmNowRow(seasonT || t)}${fRows}
        <div class="text-2xs text-slate-300">Bins: ${escapeHtml(farmBinSummary() || 'empty')}${Object.keys(F.wet).length ? ` · wet: ${escapeHtml(Object.entries(F.wet).map(([c, w]) => `${Math.round(w.t * 10) / 10} t ${c}`).join(', '))}` : ''} · flour ${Math.round(F.flour || 0)} kg · earned ${escapeHtml(typeof formatCAD === 'function' ? formatCAD(F.earnings) : '$' + F.earnings)}</div>
        <div class="text-2xs text-slate-400">Stock: ${escapeHtml(Object.keys(F.stock).filter(k => F.stock[k] > 0).map(k => `${farmFmt(k, F.stock[k])} ${FARM_SUPPLIES[k] ? FARM_SUPPLIES[k].label : k}`).join(', ') || 'none')}</div>
        <div class="text-2xs text-slate-400">Home: his town house · <button id="farmViewBtn" class="underline">look at the farm</button></div></div>`;
      if (el.dataset.k !== html) { el.innerHTML = html; el.dataset.k = html; const v = document.getElementById('farmViewBtn'); if (v) v.onclick = () => farmLookAt(); }
    }
// The camera to the farm (the Brain tab button and tests)
function farmLookAt(dist = 1) {
      const S = farmSite();
      if (!S || !camera) return;
      const cx = (S.minX + S.maxX) / 2, cz = (S.minZ + S.maxZ) / 2;
      state.cameraMode = 'none';
      camera.position.set(cx - 60 * dist, 120 * dist, S.maxZ + 140 * dist);
      if (typeof controls !== 'undefined' && controls) { controls.target.set(cx, farmSiteY(), cz + 20); controls.update(); } else camera.lookAt(cx, farmSiteY(), cz);
    }

// --- Starting it on his own ------------------------------------------------------------------------
// Once he has lived a few days (and isn't in the middle of something big), the idea comes to him.
function farmIdeaTick() {
      const F = state.farm;
      if (!F || F.startedAt || !keloIsFree() || agendaOpenTasks().length >= 3) return;
      const days = typeof daysAlive === 'function' ? daysAlive() : 0;
      if (days < 3) return;
      const roll = typeof windHash === 'function' ? windHash(7700000 + Math.floor(farmDayNow() * 4)) : Math.random();
      if (roll < 0.04) farmStartGoal();
    }

// --- Old saves, the scene, the ticks -----------------------------------------------------------------
function farmAfterGroundChange() {
      Object.keys(farmBuildingMeshes).forEach(k => { const g = farmBuildingMeshes[k], r = farmBuildingRect(k); g.position.y = getAnalyticalGroundHeight(r.x, r.z) + (FARM_BUILDINGS[k].inside && !g.userData.glb ? 0.15 : 0); });
      farmBuildFence(); farmBuildLane(); farmBuildStakes();
      (state.concretePours || []).filter(p => /^farm:/.test(p.forBuild || '')).forEach(p => { if (typeof renderConcretePour === 'function') renderConcretePour(p, 1); });
    }
// A save in which the combine's header became a vehicle of its own (js/farmdata.js FARM_MACHINES.combine): it is the implement again
function farmHeaderNoVehicle() {
      const V = state.vehicles || [], bad = V.filter(v => v && v.kind === 'combine' && FARM_IMPLEMENTS.header.re.test(v.name || ''));
      if (!bad.length) return;
      state.vehicles = V.filter(v => !bad.includes(v));
      const F = state.farm; if (F && F.hitch && bad.some(v => v.id === F.hitch.vid)) F.hitch = null;
    }
function farmInit3D() {
      farmHeaderNoVehicle();
      const F = farmState();
      if (!farmSite()) return;
      farmBuildLand3D();
      farmRenderBuildings();
      farmRenderImplements();
      F.fields.forEach(f => farmRefreshFieldLook(f));
    }
// Show the farm only when the camera is out that way (it is 300+ units from the valley)
function farmVisibilityFrame() {
      if (!farmGroup || !camera) return;
      const S = farmSite(); if (!S) return;
      const cx = Math.max(S.minX - 60, Math.min(S.maxX + 60, camera.position.x)), cz = Math.max(S.minZ - 60, Math.min(S.maxZ + 60, camera.position.z));
      const d = Math.hypot(camera.position.x - cx, camera.position.z - cz);
      // (map 2026: the farm is in the open valley now, so its ground always shows: the valley's mesh is sunk
      // under it. Only the rest of it (buildings, crops, animals, machines) is hidden when far.)
      const near = d < 420;
      farmGroup.visible = true;
      if (farmGroup.userData.near !== near) {
        farmGroup.userData.near = near;
        // (the livestock hauler's rig is shown only while it is on a run: js/farmhaul.js)
        farmGroup.children.forEach(c => { if (c !== farmGroundMesh && !(c.userData && c.userData.haulRig)) { c.visible = near; c.userData.solidKept = !near; } });   // (hidden for the camera, still in his way: js/solid.js)
      }
    }
window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    try {
      farmState();
      // a reload in the middle of a pass: he picks the field back up where the strips say
      if (state.farm.hitch && !state.vehicles.some(v => v.id === state.farm.hitch.vid)) state.farm.hitch = null;
      state.farm.unloading = false; state.farm.cartUnloading = false;
      // (the dryer runs on its own: its flame stays lit while a saved batch is still drying)
      state.farm.drying = Object.values(state.farm.wet || {}).some(w => w && w.run && !jobMachineReady(w.run));
      farmSimulate();
      farmInit3D();
      if (typeof keloEveryFrame === 'function') keloEveryFrame(now => { farmImplFrame(now); farmFieldsFrame(); farmVisibilityFrame(); });
      const farmTick = () => { try { farmSimulate(); farmQueueDelivery(); farmStandTick(); farmIdeaTick(); renderFarmPanel(); if (Math.random() < 0.2) state.farm.fields.forEach(f => farmRefreshFieldLook(f, true)); } catch (e) { console.warn('farm tick', e); } };
      if (typeof perfEvery === 'function') perfEvery(4000, farmTick);
      else setInterval(farmTick, 4000);
      renderFarmPanel();
    } catch (e) { console.warn('farm init', e); }
  }, 700);
});

// --- Tests: time and deliveries ------------------------------------------------------------------------
// Move the whole world forward by `days` world days (the calendar, his concrete, his waits)
function farmFastForward(days) {
      const ms = days * WORLD_DAY_MS, cal = ensureCalendar();
      cal.epoch -= ms;
      (state.concretePours || []).forEach(p => { if (p.pouredAt) p.pouredAt -= ms; });
      agendaOpenTasks().forEach(t => { if (t.waitingFor && Number.isFinite(t.waitingFor.until)) t.waitingFor.until -= ms; });
      if (typeof pcWeatherCache !== 'undefined' && pcWeatherCache.clear) pcWeatherCache.clear();
      farmSimulate();
      if (typeof seasonApplied !== 'undefined') seasonApplied = null;
      state.farm.fields.forEach(f => farmRefreshFieldLook(f));
    }
// The owner sends every open farm list in full (as the "Send all" button does)
function farmSendAllLists(visitor = 'test') {
      (state.requestsToUser || []).filter(r => r.category === 'joblist' && r.farm && !r.fulfilled && !r.declined).forEach(r => sendRoadworkList(r.id, null, visitor));
    }

// The minimap and Map tab: built or framing farm buildings
if (typeof minimapBuildings === 'function') {
  const farmOrigMinimapBuildings = minimapBuildings;
  minimapBuildings = function () {
      const b = farmOrigMinimapBuildings();
      const F = typeof state !== 'undefined' && state.farm;
      if (F && farmSite()) {
        Object.keys(FARM_BUILDINGS).forEach(k => {
          const B = FARM_BUILDINGS[k];
          if (B.inside) return;
          const st = (F.buildings && F.buildings[k] && F.buildings[k].stage) || '';
          if (!['frame', 'walls', 'roof', 'done'].includes(st)) return;
          const r = farmBuildingRect(k);
          b.push({ x: r.x, z: r.z, w: r.w, d: r.d, color: st === 'done' ? '#92400e' : '#d97706', icon: B.emoji || '🏠' });
        });
      }
      return b;
    };
}
