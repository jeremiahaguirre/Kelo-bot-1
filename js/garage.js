// Kelo-bot-1 — js/garage.js
// Loaded after electronics.js. Floor 2 of his Workshop, the car garage: a two-post lift and a
// four-post lift, a tire changer, a wheel balancer, a brake lathe, an engine hoist, a hydraulic shop
// press, a big air compressor with hard lines to the air tools (impact wrench, air
// jack, sandblaster) and a parts washer. (Its CNC plasma table and the MIG/TIG welder stand in the wing, with the
// Welding Studio: at the end of this file.)
// He drives his own vehicles in through door 1, up the car elevator and onto the lift, and
// services them: tires, oil changes, brakes, engine pulls and weld repairs. Vehicles wear as he
// drives them (wearVehicle, called from js/vehicles.js; fuel stays js/knowhow.js's business), and a
// service puts that part back to new.

const GARAGE_PARTS = {
  tires: { label: 'tires', perUnit: 0.05 },
  brakes: { label: 'brakes', perUnit: 0.04 },
  oil: { label: 'engine oil', perUnit: 0.09 },
  engine: { label: 'engine', perUnit: 0.015 },
  body: { label: 'body and frame', perUnit: 0.01 }
};

function g2(def) {
      return registerWorkshopMachine({ floor: 2, kind: 'garage', learnAs: 'garage', ...def });
    }

const LIFT2 = { x: 5.85, z: -2.6 };      // the two-post lift, behind the car elevator (the truck backs on)
g2({ key: 'lift2', name: 'Two-post lift', short: 'two-post lift', at: { x: LIFT2.x, z: LIFT2.z, ry: 0 }, size: { w: 4.3, h: 3.6, d: 0.6 }, skill: 'Using a two-post lift', model: () => twoPostLiftModel(3.8, 1.6), stand: { x: 3.55, z: -1.2 } });
g2({ key: 'lift4', name: 'Four-post lift', short: 'four-post lift', at: { x: -2.0, z: 2.0, ry: 0 }, size: { w: 3.8, h: 2.9, d: 7.0 }, skill: 'Using a four-post lift', model: () => fourPostLiftModel(6.8, 2.1), stand: { x: -0.1, z: 5.9 } });
g2({ key: 'tirechanger', name: 'Tire changer', short: 'tire changer', at: { x: 0.9, z: 4.55, ry: Math.PI }, size: { w: 1.0, h: 1.8, d: 0.8 }, skill: 'Changing tires', model: tireChangerModel, stand: { x: 0.9, z: 3.45 } });
g2({ key: 'balancer', name: 'Wheel balancer', short: 'wheel balancer', at: { x: 2.55, z: 4.6, ry: Math.PI }, size: { w: 1.2, h: 1.4, d: 0.6 }, skill: 'Balancing wheels', model: wheelBalancerModel, stand: { x: 2.55, z: 3.65 } });
g2({ key: 'brakelathe', name: 'Brake lathe', short: 'brake lathe', at: { x: 3.5, z: 2.6, ry: -Math.PI / 2 }, size: { w: 1.0, h: 1.3, d: 0.5 }, skill: 'Turning brake rotors', model: brakeLatheModel, stand: { x: 2.7, z: 2.6 } });
g2({ key: 'hoist', name: 'Engine hoist (cherry picker)', short: 'engine hoist', at: { x: 5.85, z: 4.6, ry: Math.PI }, size: { w: 0.8, h: 1.8, d: 1.6 }, skill: 'Pulling engines', model: engineHoistModel, stand: { x: 2.6, z: 3.7 } });
g2({ key: 'press', name: 'Hydraulic shop press (20 t)', short: 'shop press', at: { x: 0.75, z: 2.6, ry: Math.PI / 2 }, size: { w: 0.9, h: 1.9, d: 0.4 }, skill: 'Pressing bearings', model: shopPressModel, stand: { x: 1.45, z: 2.6 } });
g2({ key: 'partswasher', name: 'Parts washer', short: 'parts washer', at: { x: 2.1, z: 1.0, ry: Math.PI }, size: { w: 0.85, h: 1.2, d: 0.6 }, skill: 'Cleaning parts', model: partsWasherModel, stand: { x: 2.1, z: 0.3 } });
g2({ key: 'compressor', name: '80-gallon air compressor', short: 'air compressor', at: { x: 1.7, z: 6.75, ry: Math.PI }, size: { w: 1.7, h: 1.3, d: 0.8 }, skill: 'Running the air system', model: compressorModel, stand: { x: 1.7, z: 5.85 } });
g2({ key: 'airtools', name: 'Air tools: impact wrench, air jack, sandblaster', short: 'air tools', at: { x: 0.35, z: 6.8, ry: Math.PI }, size: { w: 0.9, h: 1.5, d: 0.6 }, skill: 'Using air tools', model: airToolsModel, stand: { x: 0.35, z: 5.9 } });

// The garage itself: what the AI or a visitor asks for ("change the truck's oil")
const GARAGE_SERVICES = {
  tires: { title: 'a tire change', words: /tire|tyre|wheel/i, needs: ['tires', 'wheelWeights', 'airToolOil', 'safetyGlasses', 'gloves'] },
  // (the hydraulic and battery jobs use the machine's own parts from the Post Office, js/maintenance.js;
  // hydraulics is ahead of oil so "hydraulic oil" names the hydraulic job)
  hydraulics: { title: 'a hydraulic repair', words: /hydraulic/i, needs: ['gloves', 'safetyGlasses'] },
  oil: { title: 'an oil change with new oil and air filters', words: /oil/i, needs: ['engineOil', 'oilFilter', 'gloves'] },
  brakes: { title: 'a brake job', words: /brake/i, needs: ['brakePads', 'brakeCleaner', 'airToolOil', 'gloves', 'safetyGlasses'] },
  // (the first whose words match is the job: the battery is ahead of the engine, so "the engine won't start"
  // or "the motor's battery" is the battery job; "motor" is a whole word, so a motorbike is not an engine pull)
  battery: { title: 'a new battery', words: /battery|batteries|won['’]?t start/i, needs: ['gloves', 'safetyGlasses'] },
  engine: { title: 'an engine pull and rebuild', words: /engine|\bmotor\b|rebuild|\bpull/i, needs: ['gasketSet', 'solvent', 'engineOil', 'gloves', 'safetyGlasses'] },
  body: { title: 'a weld repair on the frame', words: /weld|frame|body|crack/i, needs: ['migWire', 'shieldGas', 'weldHelmet', 'gloves'] }
};

// Which vehicles the garage takes (called every frame from the cab's lamps: no new array each call)
const GARAGE_TAKES_KINDS = new Set(['truck', 'excavator', 'bike', 'snowmobile']);
function garageTakes(v) {
      return GARAGE_TAKES_KINDS.has(v.kind) || /truck|car|jeep|van|kart/i.test(v.name);
    }
function garageVehicles() {
      return (state.vehicles || []).filter(garageTakes);
    }

// --- Wear and condition ------------------------------------------------------------------------------
function vehicleService(v) {
      if (!v.service || typeof v.service !== 'object') v.service = {};
      Object.keys(GARAGE_PARTS).forEach(k => { if (!Number.isFinite(v.service[k])) v.service[k] = 0; });
      return v.service;
    }

function vehicleCondition(v) {
      const s = vehicleService(v);
      const worst = Math.max(...Object.values(s));
      return Math.max(0, Math.round(100 - worst));
    }

// Called after every drive (js/vehicles.js): distance in world units
function wearVehicle(v, dist) {
      if (!v || !Number.isFinite(dist) || dist <= 0) return;
      const s = vehicleService(v);
      const rough = v.load ? 1.4 : 1;
      Object.entries(GARAGE_PARTS).forEach(([k, p]) => { s[k] = Math.min(100, Math.round((s[k] + dist * p.perUnit * rough * (0.8 + Math.random() * 0.4)) * 10) / 10); });
      v.wear = Math.round(100 - vehicleCondition(v));
      // Worn parts make themselves known
      const worst = Object.entries(s).sort((a, b) => b[1] - a[1])[0];
      if (worst && worst[1] > 70 && Math.random() < 0.3) {
        const say = { tires: 'The tires are getting bald.', brakes: 'The brakes are starting to squeal.', oil: 'The oil is overdue for a change.', engine: 'The engine sounds rough.', body: 'There\'s a crack starting in the frame.' }[worst[0]];
        state.speechBubble = `${say} I should take the ${plainItem(v.name).toLowerCase()} into the garage.`;
      }
    }

// The most worn vehicle part that's due a service, if any: { key: 'garage', job, why }
function garageServiceDue() {
      let best = null;
      garageVehicles().forEach(v => {
        const s = vehicleService(v);
        Object.entries(s).forEach(([part, wear]) => {
          if (wear >= 60 && (!best || wear > best.wear)) best = { v, part, wear };
        });
      });
      if (!best) return null;
      return { key: 'garage', job: { vehicle: best.v, service: best.part }, why: `My ${plainItem(best.v.name).toLowerCase()} needs ${GARAGE_SERVICES[best.part].title} (${Math.round(best.wear)}% worn).` };
    }

function garageConditionHtml() {
      const vs = garageVehicles();
      if (!vs.length) return '';
      return `<div class="text-2xs uppercase tracking-wide text-slate-500 mt-1">Vehicle condition</div>` + vs.map(v => {
        const s = vehicleService(v), c = vehicleCondition(v);
        return `<div class="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-2xs text-slate-200">
          <div class="flex items-center gap-2"><span class="flex-1">🚗 ${escapeHtml(v.name)}</span><span class="${c > 60 ? 'text-emerald-300' : c > 30 ? 'text-amber-300' : 'text-red-300'} font-bold">${c}%</span></div>
          <div class="text-2xs text-slate-400">${Object.entries(s).map(([k, w]) => `${GARAGE_PARTS[k].label} ${Math.round(100 - w)}%`).join(' · ')}</div></div>`;
      }).join('');
    }

// --- The lift and the vehicle on it -------------------------------------------------------------------
// Raise the two-post lift (and the vehicle sitting on its arms) to height h above the floor
async function liftTo(ctx, h, ms = 2500) {
      const lift = workshopModel('lift2');
      const v = workshopTrip.vehicle;
      const mesh = v && vehicleMeshes[v.id];
      const u = lift.userData;
      const from = u.carriages[0].position.y - u.liftY;
      if (Math.abs(from - h) < 0.01) return;
      const base = wsGroup.position.y + WS_F2;
      await ctx.animate(ms, k => {
        const e = k * k * (3 - 2 * k), y = from + (h - from) * e;
        u.carriages.forEach(c => { c.position.y = u.liftY + y; });
        if (mesh) { mesh.position.y = base + y; if (typeof wsHoldVehicle === 'function') wsHoldVehicle(mesh); }
      });
    }

// --- A wheel or rotor in his hands ---------------------------------------------------------------------
// Taken off the car (or out of a machine) and carried to the next machine, where the machine's own copy shows from
// the frame his hands let go of it (js/kelo-handoff.js). (Jeremiah: "his hands are empty"; the wheel was shown and
// hidden on each machine while he stood there with nothing.) Without the hand-off code the parts show as before.
function garageCanCarry() { return typeof setCarriedObject === 'function' && typeof keloHandoffSettled === 'function' && typeof keloHandoffDispose === 'function'; }
// The side of the car on the lift nearest him, at wheel height (where a wheel or rotor comes off and goes back on)
function garageCarSide() {
      const v = workshopTrip.vehicle, mesh = v && typeof vehicleMeshes !== 'undefined' && vehicleMeshes[v.id];
      if (!mesh || typeof keloGroup === 'undefined') return null;
      const b = new THREE.Box3().setFromObject(mesh);
      if (b.isEmpty()) return null;
      const p = b.clampPoint(new THREE.Vector3(keloGroup.position.x, b.min.y + 0.55, keloGroup.position.z), new THREE.Vector3());
      return { x: p.x, y: p.y, z: p.z };
    }
// Into his hands: a copy of model (a machine's wheel or rotor), from an object shown at a machine (hidden as his
// hands take it) or a world point. False when he can't
// He steps up to it first (ctx: the stop's), so his hands reach it: its near side a short step in front of him. The
// wheel against the tire changer's pad and on the balancer's shaft were picked up 25-26 cm past his hands from the
// machine's own stand (live, 2026-12-21). Only where there is a clear way to that spot; else from where he is.
// (size: the thing itself, for a bare point: a wheel picked off the hub is as wide as the wheel. Distances are to its
// near face along the line to him, not to its middle)
async function garageStepTo(ctx, at, size = null) {
      if (!ctx || typeof ctx.walk !== 'function' || !at || typeof keloGroup === 'undefined' || !keloGroup || typeof wsGroup === 'undefined' || !wsGroup) return;
      let c = null, hx = 0, hz = 0;
      const halves = o => { const b = new THREE.Box3().setFromObject(o); return b.isEmpty() ? null : b; };
      if (at.isObject3D) {
        at.updateMatrixWorld(true);
        const b = halves(at);
        if (!b) return;
        c = b.getCenter(new THREE.Vector3());
        hx = (b.max.x - b.min.x) / 2; hz = (b.max.z - b.min.z) / 2;
      } else if (Number.isFinite(at.x) && Number.isFinite(at.z)) {
        c = { x: at.x, z: at.z };
        const b = size && size.isObject3D ? halves(size) : null;
        if (b) hx = hz = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2;
      }
      if (!c) return;
      const k = keloGroup.position, dx = k.x - c.x, dz = k.z - c.z, d = Math.hypot(dx, dz);
      if (d < 1e-3) return;
      const ux = Math.abs(dx / d), uz = Math.abs(dz / d), r = Math.min(ux > 1e-6 ? hx / ux : Infinity, uz > 1e-6 ? hz / uz : Infinity);
      if (d - r <= GARAGE_REACH_STEP) return;
      const G = wsGroup.position, cur = { x: k.x - G.x, z: k.z - G.z };
      for (const gap of [GARAGE_REACH_STEP * 0.75, GARAGE_REACH_STEP, GARAGE_REACH_STEP * 1.4]) {
        const p = { x: c.x + dx / d * (r + gap) - G.x, z: c.z + dz / d * (r + gap) - G.z };
        let ok = false;
        try { ok = typeof routeInsideOrNull !== 'function' || Boolean(routeInsideOrNull(ctx.site, cur, p)); } catch (e) { ok = false; }
        if (!ok) continue;
        try { await ctx.walk(p.x, p.z); } catch (e) { return; }
        if (typeof ctx.face === 'function') ctx.face(c.x - G.x, c.z - G.z);
        return;
      }
    }
const GARAGE_REACH_STEP = 0.4;
// A part low down (the wheel stood against the bead-breaker pad, on the floor): he squats and leans in to it before
// his hands take it or let it go (reachPose: a squat below half his shoulder height, a lean when it is out in front),
// and stands up after. Live, standing, his hands stopped 25.6 cm off the wheel at the pad. Returns the stand-up.
async function garageBendTo(at) {
      if (typeof indoorTrip === 'undefined' || !indoorTrip.active || !indoorTrip.pos || typeof reachPose !== 'function' || typeof KELO_SHOULDER === 'undefined' || !at) return null;
      let top = null, c = null;
      if (at.isObject3D) {
        at.updateMatrixWorld(true);
        const b = new THREE.Box3().setFromObject(at);
        if (b.isEmpty()) return null;
        top = b.max.y; c = b.getCenter(new THREE.Vector3());
      } else if (Number.isFinite(at.y)) { top = at.y; c = at; }
      if (top === null) return null;
      // (his hands go to its upper part: a little under its top)
      const h = top - 0.08 - indoorTrip.pos.y;
      if (!(h < KELO_SHOULDER.y * 0.5)) return null;
      const out = Math.hypot(c.x - indoorTrip.pos.x, c.z - indoorTrip.pos.z);
      indoorTrip.pose = () => reachPose(h, out);
      if (typeof tripPause === 'function') await tripPause(600);
      return async () => {
        indoorTrip.pose = null; indoorTrip.crouchTarget = 0;
        if (typeof tripPause === 'function') await tripPause(400);
      };
    }   // his hands reach a thing whose near side is this far in front of him (units)
async function garageTake(model, from, ctx = null) {
      if (!garageCanCarry() || !model || !from) return false;
      await keloHandoffSettled();
      await garageStepTo(ctx, from, model);
      const c = model.clone(true);
      c.userData = { ...c.userData, garagePart: true };
      c.visible = true; c.position.set(0, 0, 0); c.rotation.set(0, 0, 0);
      c.traverse(o => { o.visible = true; });
      const up = await garageBendTo(from);
      try {
        setCarriedObject(c, 0, { from });
        await keloHandoffSettled();
        if (from.isObject3D) from.visible = false;
      } finally { if (up) await up(); }
      return true;
    }
// Out of his hands into part's place (part shows as he lets go), or onto a world point { x, y, z } (put back on the car)
async function garageSetDown(part, ctx = null) {
      if (!garageCanCarry() || typeof carriedObject === 'undefined' || !carriedObject) { if (part && part.isObject3D) part.visible = true; return; }
      await garageStepTo(ctx, part, carriedObject);
      let to = part, shown = false;
      if (part && part.isObject3D) {
        part.updateMatrixWorld(true);
        const b = new THREE.Box3().setFromObject(part), c = b.getCenter(new THREE.Vector3());
        to = { x: c.x, y: b.min.y, z: c.z };
      }
      const up = await garageBendTo(part && part.isObject3D ? part : to);
      try {
        setCarriedObject(null, 0, { to, placed: obj => { if (obj) keloHandoffDispose(obj); if (part && part.isObject3D) part.visible = true; shown = true; } });
        await keloHandoffSettled();
      } finally { if (up) await up(); }
      if (!shown && part && part.isObject3D) part.visible = true;
    }

// A job stopped part way (he was called away, the trip ended) with a wheel or rotor still in his hands: back onto
// the car if its side is within his reach, else set down on the floor in front of him, where it stays (it is
// not taken away in front of him; the next garage job's stops start from the machines' own parts)
async function garageLetGo() {
      if (!garageCanCarry() || typeof carriedObject === 'undefined' || !carriedObject) return false;
      let mine = false;
      carriedObject.traverse(o => { if (o.userData && o.userData.garagePart) mine = true; });
      if (!mine) return false;
      const side = garageCarSide(), k = keloGroup.position;
      if (side && Math.hypot(side.x - k.x, side.z - k.z) < 0.9) { await garageSetDown(side); return true; }
      const f = keloGroup.rotation.y;
      setCarriedObject(null, 0, { to: { x: k.x + Math.sin(f) * 0.45, y: k.y, z: k.z + Math.cos(f) * 0.45 } });
      await keloHandoffSettled();
      return true;
    }

// Which service a job is: its own, else the one its words name, else an oil change (readiness and the plan agree)
function garageServiceFor(job) {
      return job.service && GARAGE_SERVICES[job.service] ? job.service : Object.keys(GARAGE_SERVICES).find(k => GARAGE_SERVICES[k].words.test(job.make || job.service || '')) || 'oil';
    }

// --- The garage job ----------------------------------------------------------------------------------
registerWorkshopMachine({
  key: 'garage', name: 'Garage lift bay', short: 'garage', kind: 'garage', floor: 2, learnAs: 'garage', emoji: '🔧', skill: 'Servicing vehicles',
  teaches: ['lift2', 'lift4', 'tirechanger', 'balancer', 'brakelathe', 'hoist', 'press', 'partswasher', 'compressor', 'airtools'],
  wiki: ['Automobile repair shop', 'Vehicle lift', 'Tire changer'],
  learned: 'In a garage the vehicle goes up on a lift at its jacking points. Wheels come off with an impact wrench from the air compressor; tires are swapped on a tire changer and balanced with weights; brake pads are replaced and rotors turned on a brake lathe; oil drains from the sump and a new filter goes on; an engine comes out with a hoist after everything is disconnected.',
  needsFor: job => GARAGE_SERVICES[garageServiceFor(job)].needs,
  words: [/garage|lift|oil change|tire|tyre|brake|engine pull|service (the|my)|truck|mechanic/i],
  products: [], noSolo: false,
  plan(job) {
    const v = job.vehicle || garageVehicles()[0];
    if (!v) { state.speechBubble = 'I don\'t have a vehicle to work on yet.'; return null; }
    const service = garageServiceFor(job);
    job.vehicle = v;
    job.service = service;
    // Too big for door 1 and the car elevator (the mixer truck), or asked for there, or the pickup with
    // its trailer: the garage hall over the pass does it instead (js/workshopnorth.js)
    if (typeof garageHallWanted === 'function' && (service === 'body' || garageHallWanted(v, job))) return garageHallPlan(job, v, service);
    const svc = GARAGE_SERVICES[service];
    const vname = plainItem(v.name).toLowerCase();
    const side = { x: 3.9, z: -1.2 };
    const under = { x: LIFT2.x - 0.2, z: LIFT2.z - 1.2 };
    const stops = [];
    const at = (key, stand, act) => stops.push({ floor: 2, key, stand, act });
    // Up it goes
    at('lift2', side, async ctx => {
      useWorkshopSupply('gloves', 1, 'Garage work');
      await machineStep(ctx, 'Lift arms under the jacking points', 1800, null, 'Pads under the pinch welds, all four.');
      await machineStep(ctx, `Raising the ${vname}`, 100);
      await liftTo(ctx, service === 'oil' || service === 'engine' || service === 'hydraulics' ? 1.9 : 1.2, 2800);
      machineSkill('lift2', 2);
      return true;
    });
    if (service === 'tires' || service === 'brakes') {
      at('compressor', null, async ctx => {
        const u = ctx.model.userData;
        useWorkshopSupply('airToolOil', 1, 'Air tools');
        await machineStep(ctx, 'Starting the compressor', 2200, (k, t) => { u.fan.rotation.y = t * 30; if (u.gauge) u.gauge.rotation.z = -k * 2; }, 'Tank up to 175 psi. A few drops of air tool oil in the wrench.');
        machineSkill('compressor', 2);
        return true;
      });
      at('airtools', side, async ctx => {
        ctx.face(LIFT2.x, LIFT2.z + 1.5);
        await machineStep(ctx, 'Lug nuts off with the impact wrench', 2400, null, 'Brrrrt! Brrrrt! Four wheels off.');
        machineSkill('airtools', 2);
        // (a wheel off the hub into his hands, to the tire changer; a rotor for the brake lathe)
        const tc = workshopModel(service === 'tires' ? 'tirechanger' : 'brakelathe'), tu = tc && tc.userData;
        const part = tu && (service === 'tires' ? tu.sideWheel || tu.wheel : tu.rotor);
        if (part) { ctx.say(service === 'tires' ? 'Lifting the wheel off the hub' : 'Taking the rotor off the hub'); await garageTake(part, garageCarSide(), ctx); }
        return true;
      });
    }
    if (service === 'tires') {
      at('tirechanger', null, async ctx => {
        const u = ctx.model.userData;
        useWorkshopSupply('tires', 1, 'Tire change');
        // 1. The wheel stood against the rubber pad, the bead breaker blade pushes the bead off the rim
        // (the wheel he carried over stood against the pad)
        if (u.sideWheel) await garageSetDown(u.sideWheel, ctx);
        await machineStep(ctx, 'Breaking the bead on the tire changer', 3000, k => {
          const push = Math.sin(Math.min(1, k * 2.5) * Math.PI);
          u.breaker.rotation.z = -0.32 * push;
          if (u.sideWheel) u.sideWheel.scale.x = 1 - 0.08 * push;
        }, 'Valve core out, wheel against the pad, step on the bead breaker. Both sides.');
        // 2. Lifted off the pad onto the turntable: jaws clamp the rim, the column tilts in, the head comes down, it turns
        if (u.sideWheel && await garageTake(u.sideWheel, u.sideWheel, ctx)) await garageSetDown(u.wheel, ctx);
        else { if (u.sideWheel) u.sideWheel.visible = false; u.wheel.visible = true; }
        await machineStep(ctx, 'Demounting the old tire, new one on', 4500, (k, t) => {
          const clamp = Math.min(1, k * 5);
          (u.jaws || []).forEach(j => { j.position.x = 0.27 - 0.06 * clamp; });
          if (u.column) u.column.rotation.x = k < 0.12 ? -0.35 * (1 - k / 0.12) : k > 0.92 ? -0.35 * (k - 0.92) / 0.08 : 0;
          u.mountHead.position.y = -0.6 - (k > 0.15 && k < 0.9 ? 0.05 : 0);
          u.turntable.rotation.y = k > 0.2 && k < 0.9 ? t * 3 : u.turntable.rotation.y;
        }, 'Rim clamped, head set a hair off the rim, tire iron over the head... turntable round. Then the new one on.');
        // 3. Inflating to the door-sticker pressure on the gauge
        await machineStep(ctx, 'Seating the beads and inflating the tire', 2200, k => {
          u.wheel.scale.set(1 + 0.03 * Math.min(1, k * 1.5), 1, 1 + 0.03 * Math.min(1, k * 1.5));
          if (u.gauge) u.gauge.rotation.x = k * 2.2;
        }, 'Pop, pop: both beads seated. Valve core back in, 35 psi.');
        u.wheel.scale.set(1, 1, 1);
        (u.jaws || []).forEach(j => { j.position.x = 0.27; });
        // (off the turntable into his hands, to the balancer)
        const bal = workshopModel('balancer');
        if (!(await garageTake(u.wheel, u.wheel, ctx))) u.wheel.visible = false;
        else if (!(bal && bal.userData.wheel)) await garageSetDown(garageCarSide(), ctx);
        machineSkill('tirechanger', 4);
        return true;
      });
      at('balancer', null, async ctx => {
        const u = ctx.model.userData;
        useWorkshopSupply('wheelWeights', 4, 'Balancing');
        // (the wheel he carried over onto the balancer's shaft)
        await garageSetDown(u.wheel, ctx);
        await machineStep(ctx, 'Spinning each wheel on the balancer', 4000, (k, t) => {
          u.hood.rotation.z = k > 0.1 && k < 0.85 ? 0 : 1.1;
          u.wheel.rotation.x = k > 0.15 && k < 0.8 ? t * 30 : 0;
        }, '15 grams on the inside... spin again: zero, zero. Balanced.');
        // (off the shaft and carried back to the car)
        if (!(await garageTake(u.wheel, u.wheel, ctx))) u.wheel.visible = false;
        machineSkill('balancer', 4);
        return true;
      });
    }
    if (service === 'brakes') {
      at('brakelathe', null, async ctx => {
        const u = ctx.model.userData;
        // (the rotor he carried over onto the arbor)
        await garageSetDown(u.rotor, ctx);
        await machineStep(ctx, 'Turning the brake rotors true', 4500, (k, t) => { u.arbor.rotation.x = t * 20; u.bits.position.y = 1.12 + Math.sin(k * Math.PI) * 0.02; });
        if (!(await garageTake(u.rotor, u.rotor, ctx))) u.rotor.visible = false;
        machineSkill('brakelathe', 4);
        return true;
      });
      at('lift2', side, async ctx => {
        useWorkshopSupply('brakeCleaner', 1, 'Brakes');
        useWorkshopSupply('brakePads', 1, 'Brakes');
        await machineStep(ctx, 'Calipers cleaned, new pads in', 3500, null, 'Brake cleaner, new pads, a dab of grease on the slides.');
        return true;
      });
    }
    if (service === 'oil') {
      at('lift2', under, async ctx => {
        const lift = ctx.model;
        const pan = new THREE.Group();
        mmCyl(pan, 0.3, 0.12, 'yellow', 0, 0.06, 0);
        mmCyl(pan, 0.25, 0.02, 'oil', 0, 0.11, 0);
        const stream = mmCyl(pan, 0.025, 1, 'oil', 0, 0.6, 0);
        stream.visible = false;
        pan.position.set(-0.2, 0, -1.6);
        lift.add(pan);
        ctx.reach(2.2);
        await machineStep(ctx, 'Pulling the drain plug', 4000, (k, t) => { stream.visible = k < 0.85; stream.scale.y = 1.6 * (1 - k * 0.3); stream.position.y = 0.11 + stream.scale.y / 2; }, 'Dark and thin. It was overdue.');
        useWorkshopSupply('oilFilter', 1, 'Oil change');
        await machineStep(ctx, 'Changing the oil filter', 2500, null, 'A smear of fresh oil on the gasket, hand tight plus a quarter.');
        lift.remove(pan);
        ctx.idle();
        await liftTo(ctx, 0, 2200);
        useWorkshopSupply('engineOil', 1, 'Oil change');
        await machineStep(ctx, 'Filling with fresh 5W-30', 3000, null, 'Right on the full mark.');
        return true;
      });
    }
    if (service === 'engine') {
      at('hoist', null, async ctx => {
        const u = ctx.model.userData;
        await machineStep(ctx, 'Disconnecting hoses, wiring, mounts', 2500);
        await liftTo(ctx, 0, 2000);
        u.engine.visible = true;
        await machineStep(ctx, 'Pulling the engine with the hoist', 4500, (k) => { u.boom.rotation.x = -0.2 * k; u.hook.position.y = 0.5 * k; ctx.model.position.z = 4.6 - Math.sin(k * Math.PI) * 0.9; });
        machineSkill('hoist', 4);
        return true;
      });
      at('partswasher', null, async ctx => {
        const u = ctx.model.userData;
        useWorkshopSupply('solvent', 1, 'Parts washer');
        await machineStep(ctx, 'Scrubbing the parts in the parts washer', 3500, (k, t) => { u.brush.position.x = 0.2 + Math.sin(t * 6) * 0.15; u.brush.rotation.z = 0.8 + Math.sin(t * 9) * 0.3; });
        machineSkill('partswasher', 3);
        return true;
      });
      at('press', null, async ctx => {
        const u = ctx.model.userData;
        useWorkshopSupply('gasketSet', 1, 'Engine rebuild');
        await machineStep(ctx, 'Pressing new bearings in', 3000, k => { u.ram.position.y = 1.4 - Math.sin(k * Math.PI) * 0.45; });
        machineSkill('press', 3);
        return true;
      });
      at('hoist', null, async ctx => {
        const u = ctx.model.userData;
        useWorkshopSupply('engineOil', 1, 'Engine rebuild');
        await machineStep(ctx, 'New gaskets, engine back in', 4000, (k) => { u.boom.rotation.x = -0.2 * (1 - k); u.hook.position.y = 0.5 * (1 - k); });
        u.engine.visible = false;
        return true;
      });
    }
    if (service === 'hydraulics') {
      at('lift2', under, async ctx => {
        ctx.reach(2.2);
        await machineStep(ctx, 'Draining the hydraulic tank', 3500, null, 'Cylinders all retracted first, then the tank drain open. The old fluid goes into the caddy.');
        await machineStep(ctx, 'New seals on the leaking line, new return filter', 4000, null, 'The weeping fitting gets new O-rings. A fresh return filter while the tank is empty.');
        ctx.idle();
        await liftTo(ctx, 0, 2200);
        await machineStep(ctx, 'Refilling and bleeding the cylinders', 4000, null, 'Filled to the sight glass, every cylinder run end to end to push the air out, then topped up again.');
        return true;
      });
    }
    if (service === 'battery') {
      at('lift2', side, async ctx => {
        await machineStep(ctx, 'Old battery out, negative first', 2500, null, 'Negative clamp off first, then positive, then the hold-down. Lift with the legs.');
        await machineStep(ctx, 'Terminals cleaned, new battery in', 3000, null, 'Wire brush on the clamps. New battery in, positive on first, then negative. Hold-down tight.');
        await machineStep(ctx, 'Starting it, checking the charge', 2000, null, 'It turns over first time, and the voltmeter shows the alternator charging it.');
        return true;
      });
    }
    if (service === 'tires' || service === 'brakes') {
      at('airtools', side, async ctx => {
        // (what he carried back goes on the hub)
        if (typeof carriedObject !== 'undefined' && carriedObject) { const at = garageCarSide(); if (at) await garageSetDown(at, ctx); }
        await machineStep(ctx, 'Wheels on, torqued in a star pattern', 2500, null, 'Impact wrench to snug, then the torque wrench: 140 ft-lb.');
        return true;
      });
    }
    // Down it comes (unless it already is)
    at('lift2', side, async ctx => {
      if (service !== 'oil' && service !== 'engine' && service !== 'hydraulics') await liftTo(ctx, 0, 2200);
      await machineStep(ctx, 'Swinging the arms out', 900);
      return true;
    });
    return {
      title: `${svc.title[0].toUpperCase()}${svc.title.slice(1)} on the ${vname}`, product: `${svc.title} on the ${vname}`,
      speech: `Taking the ${vname} into the garage for ${svc.title}.`,
      stops,
      // (stopped part way: nothing left in his hands)
      cleanup: garageLetGo,
      finish: () => {
        const s = vehicleService(v);
        // (hydraulics and the battery are not in GARAGE_PARTS: js/maintenance.js keeps their wear)
        if (GARAGE_PARTS[service]) s[service] = 0;
        if (service === 'engine') s.oil = 0;
        v.wear = Math.round(100 - vehicleCondition(v));
        machineSkill('garage', 8);
        state.moodEmoji = '🔧';
        state.moodTitle = `Finished ${svc.title} on the ${vname}`.slice(0, 80);
        state.speechBubble = `All done: the ${vname} is at ${vehicleCondition(v)}% now.`;
        state.diaryEntries.unshift({
          time: 'In the Garage', location: "his Workshop garage", mood: `🔧 ${state.moodTitle}`.slice(0, 80),
          vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: `Dear Diary, I drove the ${vname} up the car elevator and did ${svc.title} myself. It's at ${vehicleCondition(v)}% condition now.`
        });
        showToast(`🔧 Kelo-1 did ${svc.title} on the ${vname}`);
      }
    };
  }
});

// The CNC plasma table, in the wing with the other welding: cut a steel bracket from plate. A 4 x 4 ft water table of the
// Torchmate 4400 class (1.880 x 1.702 x 1.600 m, tools/blender/workshop/plasma_table.py); the water under the slats takes
// the fumes and the sparks. Its long side is along the forklift aisle, its front to it.
const PLASMA_U = 1.6;   // (units a metre)
const PLASMA_AT = { x: 4.2, z: -14.42, ry: 0 }, PLASMA_STAND = 1.361 + 0.36;   // (he stands this far in front of its middle)
registerWorkshopMachine({
  key: 'plasma', name: 'CNC plasma table', short: 'plasma table', kind: 'cnc', floor: 1, at: PLASMA_AT, size: { w: 3.008, h: 2.56, d: 2.723 }, emoji: '⚡', skill: 'CNC plasma cutting',
  model: plasmaTableModel, stand: { x: PLASMA_AT.x, z: PLASMA_AT.z + PLASMA_STAND },
  wiki: ['Plasma cutting'], learned: 'A plasma cutter blows an electric arc through a jet of compressed air hot enough to melt steel plate. On a CNC table the torch follows the G-code; the electrode and nozzle wear and must be replaced, and the bright arc needs eye protection.',
  needs: ['steelPlate', 'plasmaKit', 'weldHelmet', 'gloves'], words: [/plasma/i],
  products: ['A plasma-cut steel bracket', 'A plasma-cut steel go-kart frame gusset'], makes: [/gusset|steel bracket|plate bracket/],
  plan(job) {
    const key = this.key;
    const name = job.make ? madeName('plasma-cut', 'steel', job.make, this.products[0]) : wsPick(this.products);
    return {
      title: `Plasma cutting ${wsWhat(name)}`, product: name,
      stops: [{ floor: 1, key, act: async ctx => { await plasmaCut(ctx, name); return true; } }],
      // (stopped part way: the sheet or the part in his hands is set down in front of him)
      cleanup: () => (typeof wshLetGo === 'function' ? wshLetGo() : false),
      finish: () => { addMadeThing(name, 'plasma table', { emoji: '⚡' }); machineSkill(key, 6); }
    };
  }
});

// Job time: CAM plus a bracket out of one sheet, about 4 game min (JOB_TIMES 'garage.plasma.cut' of js/jobtimes.js)
if (typeof WS_CYCLES !== 'undefined' && WS_CYCLES.plasma) WS_CYCLES.plasma.hours = 4 / 60;
// The table's model: the Blender one once it is in, until then (or if it fails to load) the drawn one stretched to its
// size. userData.k: the units each of its moving parts goes for one of its own (plasmaToolTo)
function plasmaTableModel() {
      const rec = typeof woodGlb === 'function' ? woodGlb('plasma-table.glb') : null;
      const g = new THREE.Group();
      if (rec && rec.scene) {
        const m = woodGlbClone(rec.scene);
        m.scale.setScalar(PLASMA_U);
        g.add(m);
        const get = n => m.getObjectByName(n), arc = mmSphere(get('torch'), 0.012, mmGlow('arc'), 0.15, 0.866, 0);
        arc.visible = false;
        get('gantry').position.x = PLASMA_HOME.x / PLASMA_U - 0.15;   // (home, not in the middle)
        return mmFinish(g, 'plasma', { glb: m, gantry: get('gantry'), torch: get('torch'), arc, screen: get('mark_screen'), estop: get('mark_estop'), k: { x: PLASMA_U, z: PLASMA_U }, toolX: 0.15, plate: { y: PLASMA_ON_SLATS }, w: 3.008, d: 2.723 });
      }
      const m = plasmaTableDrawnModel(), u = m.userData, k = { x: 3.008 / 1.7, y: PLASMA_ON_SLATS / 0.651, z: 2.723 / 1.3 };
      m.scale.set(k.x, k.y, k.z);
      g.add(m);
      const mark = (x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); g.add(o); return o; };
      return mmFinish(g, 'plasma', { gantry: u.gantry, torch: u.torch, arc: u.arc, screen: mark(1.36, 1.97, 1.36), estop: mark(1.28, 1.7, 1.36), k, toolX: 0.06, plate: { y: PLASMA_ON_SLATS }, w: 3.008, d: 2.723 });
    }
// The torch over a point of the table (units, the table's own); null: where it is now
function plasmaToolTo(u, x, z) {
      u.gantry.position.x = x / u.k.x - u.toolX;
      u.torch.position.z = z / u.k.z;
    }
function plasmaToolAt(u) { return { x: (u.gantry.position.x + u.toolX) * u.k.x, z: u.torch.position.z * u.k.z }; }
// (the model came after the table was built: rebuilt with it, unless he is at it)
if (typeof window !== 'undefined' && typeof document !== 'undefined') setTimeout(() => {
  if (typeof woodGlb !== 'function') return;
  woodGlb('plasma-table.glb').promise.then(scene => {
    if (!scene || typeof wsModels === 'undefined' || !wsModels.plasma || wsModels.plasma.userData.glb) return;
    const again = () => { if (workshopTrip.stop && workshopTrip.stop.key === 'plasma') { setTimeout(again, 5000); return; } wsDropModel('plasma'); wsBuildModel(WORKSHOP_MACHINES.plasma); };
    again();
  });
}, 0);
// The plasma table's work, by his hands: a sheet of 10-gauge plate (3.4 mm, 0.4 x 0.3 m, about 3.2 kg: carried by
// hand) taken off the stack on the table's right end and laid on the slats at the cutting end, along the front edge
// where he reaches; the torch follows the part's outline with the kerf glowing behind it and cooling; the part is lifted
// out of the skeleton and laid across the slats between the two, and the skeleton goes on the scrap pile on the floor by
// the table's end (the last one shows there). Sizes in the table's own space, in units (1.6 a metre).
const PLASMA_SHEET = { w: 0.64, t: 0.0054, d: 0.48 };
const PLASMA_STACK_X = 0.75, PLASMA_CUT_X = -0.55, PLASMA_PART_X = 0.1, PLASMA_Z = 0.8, PLASMA_SCRAP = { x: -1.9, z: 1.05 };
const PLASMA_HOME = { x: -1.04, z: 0 };   // (the torch's home, at the left end behind the sheet)
// (the slats' tops, 0.86 m: a sheet lies on them)
const PLASMA_ON_SLATS = 1.377;
function plasmaSheet() {
      const g = new THREE.Group();
      mmBox(g, PLASMA_SHEET.w, PLASMA_SHEET.t, PLASMA_SHEET.d, 'steel', 0, 0, 0);
      return g;
    }
// The stack of plate on the slats at the stack end (made once with the table, kept)
function plasmaStack(m) {
      const u = m.userData;
      if (u.plateStack) return u.plateStack;
      const st = new THREE.Group();
      st.position.set(PLASMA_STACK_X, PLASMA_ON_SLATS, PLASMA_Z);
      for (let i = 0; i < 3; i++) { const sh = plasmaSheet(); sh.position.y = i * (PLASMA_SHEET.t + 0.001); st.add(sh); }
      m.add(st);
      u.plateStack = st;
      return st;
    }
const PLASMA_STACK_TOP = 3 * (PLASMA_SHEET.t + 0.001);
// Where he stands in front of a point on the table's x (the floor's own space)
function plasmaStandAt(def, lx) {
      return { x: def.at.x + lx * Math.cos(def.at.ry || 0), z: def.stand.z };
    }
async function plasmaCut(ctx, name) {
      const m = ctx.model, u = m.userData, def = WORKSHOP_MACHINES.plasma;
      const pts = strokePoints(PART_STROKES, 0.4, 0.3);
      await writeCam(ctx, def, name, pts);
      const stack = plasmaStack(m);
      const walk = async lx => {
        if (!ctx.walk) return;
        const p = plasmaStandAt(def, lx);
        await ctx.walk(p.x, p.z);
        if (ctx.face) ctx.face(p.x, def.at.z);
      };
      // (the last part made, still across the slats: it went into his things when it was made)
      if (u.plasmaPart && u.plasmaPart.parent) u.plasmaPart.parent.remove(u.plasmaPart);
      // the top sheet off the stack, into his hands
      await walk(PLASMA_STACK_X);
      ctx.say('Taking a sheet of plate off the stack');
      const top = plasmaSheet();
      top.position.set(PLASMA_STACK_X, PLASMA_ON_SLATS + PLASMA_STACK_TOP, PLASMA_Z);
      m.add(top);
      await wshTake(top);
      m.remove(top);
      // laid on the slats at the cutting end
      await walk(PLASMA_CUT_X);
      const sheet = plasmaSheet();
      sheet.position.set(PLASMA_CUT_X, PLASMA_ON_SLATS, PLASMA_Z);
      m.add(sheet);
      ctx.say('Laying the plate on the slats');
      if (wshHolding()) await wshPut(sheet); else sheet.visible = true;
      useWorkshopSupply('steelPlate', 1, 'Plasma');
      useWorkshopSupply('plasmaKit', 1, 'Plasma');
      // the kerf: one strip per cut segment, grown as the torch passes
      const kerf = [];
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        if (!b.down) continue;
        const seg = mmBox(sheet, 1, PLASMA_SHEET.t + 0.0006, 0.008, 'dark', 0, -0.0003, 0);
        seg.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
        seg.visible = false;
        seg.userData.kerf = true;
        kerf.push({ seg, a, b, len: Math.hypot(b.x - a.x, b.z - a.z), i });
      }
      const showKerf = f => kerf.forEach(K => {
        const p = Math.max(0, Math.min(1, f - (K.i - 1)));
        K.seg.visible = p > 0;
        // (BUG-93: the cut glows behind the torch, yellow to dull red, and cools: js/matterstate.js)
        if (p > 0 && p < 1 && typeof hotThing === 'function') hotThing(K.seg, { heat: 0.95, secs: 2.5 });
        K.seg.scale.x = Math.max(0.0001, K.len * p);
        K.seg.position.x = K.a.x + (K.b.x - K.a.x) * p / 2;
        K.seg.position.z = K.a.z + (K.b.z - K.a.z) * p / 2;
      });
      // while it cuts: at the console end, his right hand by the screen and his left on the e-stop
      await walk(1.2);
      const watch = wshHands(() => ({ r: u.screen.getWorldPosition(new THREE.Vector3()), l: u.estop.getWorldPosition(new THREE.Vector3()) }), false);
      // (the torch travels from its home to the first point, and back again after: it never jumps)
      const travel = async (x, z) => { const p = plasmaToolAt(u); await ctx.animate(1200, k => { const e = k * k * (3 - 2 * k); plasmaToolTo(u, p.x + (x - p.x) * e, p.z + (z - p.z) * e); }); };
      try {
        await travel(PLASMA_CUT_X + pts[0].x, PLASMA_Z + pts[0].z);
        await machineStep(ctx, `Cutting ${wsWhat(name)} out of the plate`, 7000, (k, t) => {
          const f = Math.min(0.9999, k) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), uu = f - i;
          const a = pts[i], b = pts[i + 1];
          const tx = PLASMA_CUT_X + a.x + (b.x - a.x) * uu, tz = PLASMA_Z + a.z + (b.z - a.z) * uu;
          plasmaToolTo(u, tx, tz);
          u.arc.visible = b.down;
          wsGlowSet(u.arc, b.down ? 0.8 + Math.random() * 0.2 : 0);
          showKerf(f);
          if (b.down) wsSpray(m, new THREE.Vector3(tx, PLASMA_ON_SLATS - 0.03, tz), { color: 0xffa94d, rate: 3, speed: 0.4, up: -0.2, size: 0.012, floor: 1.22, life: 0.4, max: 40 });
        }, 'Shade 5 lenses down. The arc screams through the steel.');
        u.arc.visible = false;
        wsGlowSet(u.arc, 0);
        wsClearSpray(m);
        await travel(PLASMA_HOME.x, PLASMA_HOME.z);
      } finally { watch(); u.arc.visible = false; wsGlowSet(u.arc, 0); wsClearSpray(m); }
      showKerf(pts.length);
      // the part, cut free inside the outer kerf (its window cut out too), lifted out of the skeleton
      await walk(PLASMA_CUT_X);
      const o = PART_STROKES[0], h = PART_STROKES[1];
      const part = new THREE.Group();
      mmBox(part, (o[1][0] - o[0][0]) * 0.4 - 0.008, PLASMA_SHEET.t, (o[2][1] - o[1][1]) * 0.3 - 0.008, 'steel', 0, 0, 0);
      mmBox(part, (h[1][0] - h[0][0]) * 0.4 + 0.008, PLASMA_SHEET.t + 0.001, (h[2][1] - h[1][1]) * 0.3 + 0.008, 'dark', 0, -0.0005, 0);
      part.position.set(PLASMA_CUT_X, PLASMA_ON_SLATS + 0.0004, PLASMA_Z);
      m.add(part);
      ctx.say(`Lifting ${wsWhat(name)} out of the skeleton`);
      await wshTake(part);
      m.remove(part);
      // what is left: the sheet with the part's hole in it
      const hw = (o[1][0] - o[0][0]) * 0.4, hd = (o[2][1] - o[1][1]) * 0.3, W = PLASMA_SHEET.w, D = PLASMA_SHEET.d;
      sheet.children.slice().forEach(c => sheet.remove(c));
      [-1, 1].forEach(s => {
        mmBox(sheet, (W - hw) / 2, PLASMA_SHEET.t, D, 'steel', s * (W + hw) / 4, 0, 0);
        mmBox(sheet, hw, PLASMA_SHEET.t, (D - hd) / 2, 'steel', 0, 0, s * (D + hd) / 4);
      });
      // across the slats, between the stack and the cutting end
      await walk(PLASMA_PART_X);
      const laid = part.clone(true);
      laid.rotation.y = Math.PI / 2;
      laid.position.set(PLASMA_PART_X, PLASMA_ON_SLATS, PLASMA_Z);
      m.add(laid);
      u.plasmaPart = laid;
      ctx.say(`Setting ${wsWhat(name)} down`);
      if (wshHolding()) await wshPut(laid); else laid.visible = true;
      // the skeleton off the slats onto the scrap pile by the table's end
      await walk(PLASMA_CUT_X);
      ctx.say('Lifting the skeleton off the slats');
      await wshTake(sheet);
      m.remove(sheet);
      await walk(PLASMA_SCRAP.x);
      if (u.plasmaScrap && u.plasmaScrap.parent) u.plasmaScrap.parent.remove(u.plasmaScrap);
      const scrap = sheet.clone(true);
      scrap.position.set(PLASMA_SCRAP.x, 0.002, PLASMA_SCRAP.z);
      scrap.visible = false;
      m.add(scrap);
      u.plasmaScrap = scrap;
      ctx.say('Onto the scrap pile with the skeleton');
      if (wshHolding()) await wshPut(scrap); else scrap.visible = true;
      return true;
    }

// The MIG/TIG welder is the one on its cart in the Welding Studio (js/weldstudio.js draws it, js/welding.js works it):
// a multi-process machine, so vehicle fabrication is cut on the plasma table and welded there (js/shopmaker.js)
registerWorkshopMachine({ key: 'migtig', name: 'MIG/TIG welder', short: 'MIG/TIG welder', kind: 'cnc', floor: 1, stand: { x: -1.15, z: -16.52 }, skill: 'MIG and TIG welding' });
