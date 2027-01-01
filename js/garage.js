// Kelo-bot-1 — js/garage.js
// Loaded after electronics.js. His car garage, in the north yard's garage hall (js/garagehall.js): a two-post lift and a
// four-post lift, a tire changer, a wheel balancer, a brake lathe, an engine hoist, a hydraulic shop
// press, a MIG welder, a big air compressor with hard lines to the air tools (impact wrench, air
// jack, sandblaster) and a parts washer. (The CNC plasma table and his
// own MIG/TIG welder stand in the Workshop's wing, with the Welding Studio: at the end of this file.)
// He drives his own vehicles in through a bay door and onto the lift, and
// services them: tires, oil changes, brakes, engine pulls and weld repairs. Vehicles wear as he
// drives them (wearVehicle, called from js/vehicles.js; fuel stays js/knowhow.js's business), and a
// service puts that part back to new.

// (percent per unit driven. A truck's oil is good for 250 engine hours, 25 at the game's scale of long times (js/projects.js MEGA_TIME_SCALE);
// an engine hour is 250 units (js/maintenance.js), so 6250 units: it was 1100, and a new dump truck was worn out within one road, BUG-587)
const GARAGE_PARTS = {
  tires: { label: 'tires', perUnit: 0.009 },
  brakes: { label: 'brakes', perUnit: 0.007 },
  oil: { label: 'engine oil', perUnit: 0.016 },
  engine: { label: 'engine', perUnit: 0.0027 },
  body: { label: 'body and frame', perUnit: 0.0018 }
};

// The garage's machines stand in the north yard's garage hall (hall-local spots in units; js/garagehall.js). Each is a
// real-size Blender model (tools/blender/workshop/garage.py, sizes from the makers' sheets listed there): size, posts and
// stand are replaced by the loaded model's own.
function gh(def) {
      const model = def.model;
      return registerWorkshopMachine({ floor: 1, building: 'hall', kind: 'garage', learnAs: 'garage', file: `garage-${def.key}.glb`, ...def, model: () => garageModel(def.key, model) });
    }
// Its size in units without what is only there during a job (a wheel, the rotor, the engine)
const GARAGE_LOOSE = ['wheel', 'sideWheel', 'rotor', 'engine'];
function garageGlbSize(scene) {
      scene.updateMatrixWorld(true);
      const b = new THREE.Box3();
      const add = o => { if (GARAGE_LOOSE.includes(o.name)) return; if (o.isMesh) b.union(new THREE.Box3().setFromObject(o, true)); else o.children.forEach(add); };
      add(scene);
      const s = b.getSize(new THREE.Vector3());
      return { w: +(s.x * WOOD_U).toFixed(3), h: +(s.y * WOOD_U).toFixed(3), d: +(s.z * WOOD_U).toFixed(3) };
    }
// The loaded model with its moving parts by name in userData (the drawn stand-in only if the file did not load)
const GARAGE_MODEL_PARTS = ['turntable', 'wheel', 'sideWheel', 'column', 'mountHead', 'breaker', 'gauge', 'shaft', 'hood', 'arbor', 'rotor', 'bits', 'boom', 'hook', 'engine', 'ram', 'door', 'basket', 'fan', 'jack', 'pot', 'impact', 'gun', 'tip', 'head', 'jaw', 'crank', 'lever'];
function garageModel(key, drawn) {
      const rec = typeof garageGlb === 'function' ? garageGlb(`garage-${key}.glb`) : { scene: null };
      if (!rec.scene) return drawn();
      const g = new THREE.Group(), m = woodGlbClone(rec.scene), u = { glb: m, unit: WOOD_U };
      m.scale.setScalar(WOOD_U);
      g.add(m);
      if (key === 'hallmig') { const gun = new THREE.Group(); gun.name = 'gun'; m.add(gun); }   // (the gun in its holder and its coiled lead, js/machinelooks.js draws them into it: gone from there while he has it in his hand)
      GARAGE_MODEL_PARTS.forEach(n => { const o = m.getObjectByName(n); if (o) u[n] = o; });
      [['carriages', 'carriage_'], ['runways', 'runway_'], ['jaws', 'jaw_']].forEach(([n, pre]) => {
        const list = [];
        for (let i = 0; i < 4; i++) { const o = m.getObjectByName(pre + i); if (o) list.push(o); }
        if (list.length) u[n] = list;
      });
      // (shown only while a job has them there: a wheel on the machine, the rotor on the arbor, the engine on the hook)
      GARAGE_LOOSE.forEach(n => { if (u[n]) u[n].visible = false; });
      if (key === 'partswasher' && u.door) Object.assign(u, garageDoorHung(u.door, { x: 1.005, y: 0.025, z: 0.045, beside: PARTSWASHER_BESIDE }));
      const b = garageGlbSize(rec.scene);
      return mmFinish(g, key, { ...u, w: b.w, d: b.d });
    }

// A machine's door on a hinge js/additive.js amDoor turns by its handle (grip: in the door's own space, metres)
function garageDoorHung(door, grip) {
      const hinge = new THREE.Group(), turn = new THREE.Group(), leaf = new THREE.Group();
      hinge.position.copy(door.position); door.parent.add(hinge); hinge.add(turn); turn.add(leaf); leaf.add(door);
      door.position.set(0, 0, 0);
      return { doorHinge: hinge, doorTurn: turn, doorLeaf: leaf, doorGrip: grip };
    }
const PARTSWASHER_BESIDE = { side: [0.6, 0.72], out: [0.6, 0.22] };   // (js/additive.js AM_DOOR_BESIDE: this door goes on 17 cm past its handle)
const PARTSWASHER_LOAD = new THREE.Vector3(0, 0.2, 0.42);   // (from its turntable's middle to the near side of what lies on it, units)

const LIFT2 = { x: 12, z: 4.2, back: 1.4 }, LIFT4 = { x: 12, z: -4.6 };      // bay 4: the two-post in front, the four-post behind it (back: so far behind its posts a car's middle stands on it, or its doors open into them)
gh({ key: 'lift2', name: 'Two-post lift', short: 'two-post lift', at: { x: LIFT2.x, z: LIFT2.z, ry: 0 }, size: { w: 5.6, h: 5.8, d: 1 }, posts: [{ x: -2.5, z: 0, r: 0.4 }, { x: 2.5, z: 0, r: 0.4 }], skill: 'Using a two-post lift', model: () => twoPostLiftModel(4.5, 1.6), stand: { x: 9.6, z: 7.4 } });
gh({ key: 'lift4', name: 'Four-post lift', short: 'four-post lift', at: { ...LIFT4, ry: 0 }, size: { w: 5.2, h: 3.6, d: 9.1 }, posts: [-1, 1].flatMap(x => [-1, 1].map(z => ({ x: x * 2.4, z: z * 3.9, r: 0.35 }))), skill: 'Using a four-post lift', model: () => fourPostLiftModel(8.8, 3.2), stand: { x: 9.0, z: -4.0 } });
gh({ key: 'tirechanger', name: 'Tire changer', short: 'tire changer', at: { x: 1.1, z: -11.4, ry: 0 }, size: { w: 1.42, h: 2.84, d: 1.79 }, skill: 'Changing tires', model: tireChangerModel });
gh({ key: 'balancer', name: 'Wheel balancer', short: 'wheel balancer', at: { x: 3.25, z: -11.4, ry: 0 }, size: { w: 1.8, h: 2.1, d: 1.3 }, skill: 'Balancing wheels', model: wheelBalancerModel });
gh({ key: 'brakelathe', name: 'Brake lathe', short: 'brake lathe', at: { x: 5.6, z: -11.7, ry: 0 }, size: { w: 1.6, h: 2.1, d: 1 }, skill: 'Turning brake rotors', model: brakeLatheModel });
gh({ key: 'hoist', name: 'Engine hoist (cherry picker)', short: 'engine hoist', at: { x: 8.1, z: 10.2, ry: Math.PI }, size: { w: 1.6, h: 2.6, d: 2.6 }, skill: 'Pulling engines', model: engineHoistModel });
gh({ key: 'press', name: 'Hydraulic shop press (20 t)', short: 'shop press', at: { x: 7.7, z: -11.8, ry: 0 }, size: { w: 1.2, h: 2.9, d: 1.1 }, skill: 'Pressing bearings', model: shopPressModel });
gh({ key: 'partswasher', name: 'Spray-cabinet parts washer', short: 'parts washer', at: { x: 13.0, z: -11.4, ry: 0 }, size: { w: 1.6, h: 2.4, d: 1.5 }, skill: 'Cleaning parts', model: partsWasherModel });
gh({ key: 'compressor', name: '80-gallon air compressor', short: 'air compressor', at: { x: -14.6, z: -7.5, ry: Math.PI / 2 }, size: { w: 3, h: 2, d: 1 }, skill: 'Running the air system', model: compressorModel });
gh({ key: 'airtools', name: 'Air tools: impact wrench, air jack, sandblaster', short: 'air tools', at: { x: 14.95, z: 10.9, ry: -Math.PI / 2 }, size: { w: 1.4, h: 1.7, d: 0.8 }, skill: 'Using air tools', model: airToolsModel });
gh({ key: 'hallmig', name: 'MIG welder on its cart', short: 'MIG welder', at: { x: 8.1, z: -7.4, ry: Math.PI / 2 }, size: { w: 0.8, h: 1.6, d: 1.6 }, skill: 'MIG and TIG welding', model: migTigModel });
// The bicycle's stand, in bay 3 before the cabinets (js/bikestand.js): posts: its foot plate, and the arm at his chest
gh({ key: 'bikestand', name: 'Bicycle repair stand', short: 'repair stand', at: { x: 1.5, z: -5.6, ry: 0 }, size: { w: 1.5, h: 1.95, d: 0.98 }, posts: [{ x: 0.23, z: 0, r: 0.55 }, { x: 0.8, z: 0, r: 0.2 }], skill: 'Working on bicycles', model: () => bikeStandDrawn(), stand: { x: 4.1, z: -5.6 } });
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

// On tracks, not wheels: its 'tires' are its tracks (js/trackservice.js)
function isTracked(v) { return Boolean(v && typeof MAINT_TRACKED !== 'undefined' && MAINT_TRACKED.has(v.kind)); }
function garageServiceTitle(v, service) { return service === 'tires' && isTracked(v) ? 'a track service' : GARAGE_SERVICES[service].title; }

// Which vehicles the garage takes (called every frame from the cab's lamps: no new array each call)
const GARAGE_TAKES_KINDS = new Set(['truck', 'excavator', 'bike', 'snowmobile']);
// (never by a word in the name alone: "An electric forklift truck" and "A carbon fibre kayak" went in for an oil change)
const GARAGE_NOT_KINDS = new Set(['boat', 'trailer', 'forklift', 'scooter', 'air', 'plane']);
function garageTakes(v) {
      return GARAGE_TAKES_KINDS.has(v.kind) || !GARAGE_NOT_KINDS.has(v.kind) && /truck|car|jeep|van|kart/i.test(v.name);
    }
function garageVehicles() {
      return (state.vehicles || []).filter(garageTakes);
    }

// --- Wear and condition ------------------------------------------------------------------------------
// What drives a vehicle, by what it is and not by a word of its maker's name (BUG-679: "Pacific Motors electric bike" had an engine and oil):
// 'engine' (with its oil and a starter battery), 'electric' (a motor and a battery that is charged: no engine, no oil) or 'none' (his own legs and
// arms, the wind, the truck that pulls it: no battery either)
const POWER_BY_KIND = { forklift: 'electric', scooter: 'electric', trailer: 'none' };
const POWER_ENGINE_RE = { bike: /\bmotor ?(bi(ke|cycle)|cycle)|motori[sz]ed|\bdirt ?bike|moped/i, boat: /\bmotor ?boat|motori[sz]ed|speed ?boat|outboard/i };
function vehiclePower(v) {
      if (!v) return 'none';
      if (POWER_BY_KIND[v.kind]) return POWER_BY_KIND[v.kind];
      const re = POWER_ENGINE_RE[v.kind], n = v.name || '';
      if (re) return re.test(n) ? 'engine' : /\belectric\b|\be-?bike\b/i.test(n) ? 'electric' : 'none';
      return v.kind === 'air' && /balloon|glider/i.test(n) ? 'none' : 'engine';
    }
// (what has no engine has no such jobs: a bicycle wore an engine and oil like a truck, and he pulled and rebuilt a mountain bike's engine)
const GARAGE_ENGINE_JOBS = new Set(['engine', 'oil', 'battery', 'hydraulics']);
function garageNoEngine(v) { return Boolean(v) && vehiclePower(v) !== 'engine'; }
// (a bicycle goes into its repair stand, on no lift: js/bikestand.js)
function bikeStandTakes(v) { return Boolean(v && v.kind === 'bike' && garageNoEngine(v) && !/skate/i.test(v.name || '')); }
function vehicleService(v) {
      if (!v.service || typeof v.service !== 'object') v.service = {};
      const none = garageNoEngine(v);
      Object.keys(GARAGE_PARTS).forEach(k => { if (none && GARAGE_ENGINE_JOBS.has(k)) delete v.service[k]; else if (!Number.isFinite(v.service[k])) v.service[k] = 0; });
      return v.service;
    }

function vehicleCondition(v) {
      const s = vehicleService(v);
      const worst = Math.max(...Object.values(s));
      return Math.max(0, Math.round(100 - worst));
    }

// The parts of a job are new from the moment its last step is done, not only when it is booked at home: on the ride home on four new tires he said they
// were getting bald (js/garagehall.js runGarageHallVisit, and once more when it is booked)
function garagePartsNew(v, service) {
      const s = vehicleService(v);
      // (hydraulics and the battery are not in GARAGE_PARTS: js/maintenance.js keeps their wear)
      if (GARAGE_PARTS[service] && service in s) s[service] = 0;
      if (service === 'engine' && 'oil' in s) s.oil = 0;
      v.wear = Math.round(100 - vehicleCondition(v));
    }

// Called after every drive (js/vehicles.js): distance in world units
function wearVehicle(v, dist) {
      if (!v || !Number.isFinite(dist) || dist <= 0) return;
      const s = vehicleService(v);
      const rough = v.load ? 1.4 : 1;
      Object.entries(GARAGE_PARTS).filter(([k]) => k in s).forEach(([k, p]) => { s[k] = Math.min(100, Math.round((s[k] + dist * p.perUnit * rough * (0.8 + Math.random() * 0.4)) * 1000) / 1000); });
      v.wear = Math.round(100 - vehicleCondition(v));
      // Worn parts make themselves known
      const worst = Object.entries(s).sort((a, b) => b[1] - a[1])[0];
      if (worst && worst[1] > 70 && Math.random() < 0.3 && garageVehicles().includes(v)) {   // (a kayak's never: it has no place in the garage)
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
      return { key: 'garage', job: { vehicle: best.v, service: best.part }, why: `My ${plainItem(best.v.name).toLowerCase()} needs ${garageServiceTitle(best.v, best.part)} (${Math.round(best.wear)}% worn).` };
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
// Raise the lift his vehicle is on (js/garagehall.js) to height h above the floor
function liftTo(ctx, h, ms = 2500) { return hallLiftTo(ctx, h, ms); }

// --- A wheel or rotor in his hands ---------------------------------------------------------------------
// Taken off the car (or out of a machine) and carried to the next machine, where the machine's own copy shows from
// the frame his hands let go of it (js/kelo-handoff.js). (Jeremiah: "his hands are empty"; the wheel was shown and
// hidden on each machine while he stood there with nothing.) Without the hand-off code the parts show as before.
function garageCanCarry() { return typeof setCarriedObject === 'function' && typeof keloHandoffSettled === 'function' && typeof keloHandoffDispose === 'function'; }
function garageTripVehicle() { return (typeof wnTrip !== 'undefined' && wnTrip.vehicle) || workshopTrip.vehicle; }
// The side of the car on the lift nearest him, at wheel height (where a wheel or rotor comes off and goes back on)
// (dy over its lowest point; the body itself, not its box: the mirrors stand out 20 cm past the wheels)
const GARAGE_SIDE_LOOKS = [0, -0.04, 0.04, -0.08, 0.08, -0.15, 0.15, -0.25, 0.25, 0.35, 0.45], GARAGE_SIDE_DEEP = 0.55;   // (the mirrors stand out 0.39)
let garageSideWas = null;
function garageCarSide(dy = 0.55) {
      const v = garageTripVehicle(), mesh = v && typeof vehicleMeshes !== 'undefined' && vehicleMeshes[v.id];
      if (!mesh || typeof keloGroup === 'undefined') return null;
      const b = new THREE.Box3().setFromObject(mesh);
      if (b.isEmpty()) return null;
      const p = b.clampPoint(new THREE.Vector3(keloGroup.position.x, b.min.y + dy, keloGroup.position.z), new THREE.Vector3());
      // (through a gap in the body at just that height: a little lower or higher then. The dump truck stood 3 cm higher once, nothing was found, and the
      // oil's nozzle hung at his own chest for the whole refill)
      // (nor in under the sill: behind the back wheel the first look met the frame 0.55 u in, and he walked up to that, 12.5 cm into the
      // pickup's side, BUG-521. The outermost of the looks then, kept while he stands there: it is asked every frame)
      const k = keloGroup.position, W = garageSideWas, same = W && W.mesh === mesh && W.dy === dy && Math.hypot(W.x - k.x, W.z - k.z) < 0.06;
      const look = up => {
        const o = new THREE.Vector3(k.x, p.y + up, k.z), to = new THREE.Vector3(mesh.position.x, o.y, THREE.MathUtils.clamp(o.z, b.min.z + 0.5, b.max.z - 0.5));
        return new THREE.Raycaster(o, to.sub(o).normalize(), 0, 4).intersectObject(mesh, true).find(h => h.object.visible);
      };
      let hit = same ? look(W.up) : null;
      if (!hit) {
        let up = 0;
        for (const u of GARAGE_SIDE_LOOKS) {
          const h = look(u);
          if (!h) continue;
          if (!hit || h.distance < hit.distance - 0.1) { hit = h; up = u; }
          if (Math.hypot(hit.point.x - p.x, hit.point.z - p.z) < GARAGE_SIDE_DEEP) break;
        }
        garageSideWas = hit ? { mesh, dy, x: k.x, z: k.z, up } : null;
      }
      if (hit) p.set(hit.point.x, hit.point.y, hit.point.z);
      return { x: p.x, y: p.y, z: p.z, side: true };
    }
// Into his hands: a copy of model (a machine's wheel or rotor), from an object shown at a machine (hidden as his
// hands take it) or a world point. False when he can't
// He steps up to it first (ctx: the stop's), so his hands reach it: its near side a short step in front of him. The
// wheel against the tire changer's pad and on the balancer's shaft were picked up 25-26 cm past his hands from the
// machine's own stand (live, 2026-12-21). Only where there is a clear way to that spot; else from where he is.
// (size: the thing itself, for a bare point: a wheel picked off the hub is as wide as the wheel. Distances are to its
// near face along the line to him, not to its middle)
async function garageStepTo(ctx, at, size = null, step0 = 0) {
      if (!ctx || typeof ctx.walk !== 'function' || !at || typeof keloGroup === 'undefined' || !keloGroup || !ctx.site || !ctx.site.group) return;
      let c = null, hx = 0, hz = 0;
      const halves = o => { const b = new THREE.Box3().setFromObject(o); return b.isEmpty() ? null : b; };
      if (at.isObject3D) {
        // (what it stands on first: on a bench built a moment ago and not drawn yet it lay at 0,0 of the map, and he walked there out of the Workshop with his 3D printer and stood shut in all morning)
        if (at.parent) at.parent.updateWorldMatrix(true, false);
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
      const G = ctx.site.group.position;
      // (near enough: turned to it. He took the drain pan up beside him, his hands 37 cm off)
      // (a vehicle's side: a little further off, he bends to it and his chest met the fender over it, 10 cm at 0.4, nothing from 0.6 on;
      // his hands come as near to it from 0.9 as from 0.4, measured)
      const step = step0 || (at.side && !size ? GARAGE_SIDE_STEP : GARAGE_REACH_STEP);
      if (d - r <= step) { if (d > 0.2) await garageTurnTo(c); return; }
      const cur = { x: k.x - G.x, z: k.z - G.z }, w0 = Math.atan2(dx, dz), edge = w => { const a = Math.abs(Math.sin(w)), b = Math.abs(Math.cos(w)); return Math.min(a > 1e-6 ? hx / a : Infinity, b > 1e-6 ? hz / b : Infinity); };
      // (straight up to it; where something stands there, from the side he gets nearest to it, the least way round first: a bracket on
      // the table came to him over 1.1 m)
      const spots = [];
      for (const turn of [0, 0.5, -0.5, 1, -1, 1.57, -1.57, 2.2, -2.2, Math.PI]) for (const gap of [0.75, 1, 1.4]) { const g = Math.max(step * gap, step0 || !at.side || size ? 0 : GARAGE_SIDE_LEAST); if (!turn || d - r > g + 0.25) spots.push({ turn, gap: g, sort: (turn ? 10 : 0) + gap * 2 + Math.abs(turn) }); }
      spots.sort((a, b) => a.sort - b.sort);
      for (const { turn, gap } of spots) {
        const w = w0 + turn, out = edge(w) + gap, p = { x: c.x + Math.sin(w) * out - G.x, z: c.z + Math.cos(w) * out - G.z };
        let ok = false;
        try { ok = typeof wsRouteInside === 'function' ? Boolean(await wsRouteInside(ctx.site, cur, p)) : typeof routeInsideOrNull !== 'function' || Boolean(routeInsideOrNull(ctx.site, cur, p)); } catch (e) { ok = false; }
        if (!ok) { await new Promise(res => setTimeout(res, 0)); continue; }   // (each search over frames, js/workshopbuilding.js: two that found no way beside the welding table held the picture for a second each)
        try { await ctx.walk(p.x, p.z); } catch (e) { return; }
        if (typeof ctx.face === 'function') ctx.face(c.x - G.x, c.z - G.z);
        return;
      }
    }
const GARAGE_REACH_STEP = 0.4, GARAGE_SIDE_STEP = 0.7, GARAGE_SIDE_LEAST = 0.62;   // (LEAST: the first step tried was three quarters of 0.7: his trunk 5 cm in the heavy wrecker's frame)
// And back from p when he stands nearer to it than room (a long tool goes between them)
async function garageStepBack(ctx, p, room) {
      const g = ctx.site.group.position, k = keloGroup.position, dx = k.x - p.x, dz = k.z - p.z, d = Math.hypot(dx, dz); if (!(d > 0.05 && d < room - 0.05) || typeof ctx.walk !== 'function') return;
      try { await ctx.walk(p.x + dx / d * room - g.x, p.z + dz / d * room - g.z); } catch (e) { /* (no room behind him either) */ }
    }
// At the shop press: one hand on the pump's lever, stroke by stroke, the other on the plate beside the bearing; the ram comes down a little with each stroke and goes
// up again when it is home. (He held both hands before his face for the whole step, the press worked by itself.) lever: the pin, grip: its grip's middle, metres from the pin
const PRESS_PUMP = { grip: [0, 0.153, 0.222], rest: -0.1, swing: 0.34, stroke: 1.4, down: 9, up: 1.6, travel: 0.15, plate: [-0.13, 0.855, 0.075] };
function garagePressAt(t) {
      const P = PRESS_PUMP, all = P.stroke * P.down + P.up, c = t % all, n = c / P.stroke, up = c > P.stroke * P.down ? smoothstep((c - P.stroke * P.down) / P.up) : 0, i = Math.min(P.down, Math.floor(n)), f = i < P.down ? n - i : 0;
      const push = f < 0.45 ? smoothstep(f / 0.45) : 1 - smoothstep((f - 0.45) / 0.55);
      return { lever: P.rest + P.swing * push, ram: -P.travel * (i + (f < 0.45 ? push : f ? 1 : 0)) / P.down * (1 - up) };
    }
async function garagePressWork(ctx, u) {
      const title = 'Pressing new bearings in', say = 'A bit of oil, square in its seat, and stroke by stroke until it stops.', m = u.glb, L = u.lever, P = PRESS_PUMP;
      if (!m || !L || typeof wshHands !== 'function') return garageStep(ctx, () => garageNear(ctx.model, 1.3), title, 3000, k => garageMove(u.ram, 'y', -Math.sin(k * Math.PI) * 0.15 * 3 / (u.unit || 1)), say);
      // (a step nearer than he stands before a machine: from there both hands stopped short, 13 and 19 cm)
      if (ctx.def && ctx.def.at) { try { await ctx.walk(ctx.def.at.x + 0.12, ctx.def.at.z + 0.9); } catch (e) { /* (from where he stands) */ } ctx.face(ctx.def.at.x + 0.12, ctx.def.at.z); }
      const l = new THREE.Vector3(), r = new THREE.Vector3(), ax = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), ran = keloClock();
      const grip = () => { L.updateWorldMatrix(true, false); L.localToWorld(l.fromArray(P.grip)); return l; }, pose = () => { const g = grip(), p = indoorTrip.pos; reachPose(g.y - p.y, Math.hypot(g.x - p.x, g.z - p.z)); };
      const free = wshHands(() => { grip(); ax.fromArray(P.grip).transformDirection(L.matrixWorld); m.localToWorld(r.fromArray(P.plate)); return { l, r, gl: 0.88, al: ax, gr: 0.2, nr: up }; });
      indoorTrip.pose = pose;
      try { await machineStep({ ...ctx, work: () => { indoorTrip.pose = pose; } }, title, 3000, () => { const q = garagePressAt(ran() / 1000); L.rotation.x = q.lever; garageMove(u.ram, 'y', q.ram); }, say); }
      finally { free(); indoorTrip.pose = null; indoorTrip.crouchTarget = 0; L.rotation.x = 0; garageMove(u.ram, 'y', 0); }
    }
// He turns to a point in the world where he stands, over a moment
async function garageTurnTo(p) {
      if (typeof indoorTrip === 'undefined' || !indoorTrip.active || !indoorTrip.pos || typeof wsAnimate !== 'function') return;
      const r0 = indoorTrip.rotY, a = Math.atan2(p.x - indoorTrip.pos.x, p.z - indoorTrip.pos.z) - r0, da = Math.atan2(Math.sin(a), Math.cos(a));
      if (Math.abs(da) > 0.05) await wsAnimate(150 + Math.abs(da) * 250, k => { indoorTrip.rotY = r0 + da * k * k * (3 - 2 * k); });
    }
// A part low down (the wheel stood against the bead-breaker pad, on the floor): he squats and leans in to it before
// his hands take it or let it go (reachPose: a squat below half his shoulder height, a lean when it is out in front),
// and stands up after. Live, standing, his hands stopped 25.6 cm off the wheel at the pad. Returns the stand-up.
// How far he may lean, as deep as he squats just then, before his head is in what he bends to (b: its box): over a small table standing on another his face went into its top
function garageLeanMost(b) {
      if (typeof keloHead === 'undefined' || !keloHead || typeof KELO_HIP_Y === 'undefined' || !b || b.isEmpty()) return null;
      const h = new THREE.Box3().setFromObject(keloHead), k = keloGroup.position, R = (h.max.x - h.min.x + h.max.z - h.min.z) / 4, L = h.min.y + R - k.y - KELO_HIP_Y;
      if (!(R > 0) || !(L > 0)) return null;
      const off = Math.hypot(k.x - Math.max(b.min.x, Math.min(b.max.x, k.x)), k.z - Math.max(b.min.z, Math.min(b.max.z, k.z)));
      return () => { let a = 0; for (; a < 1.2; a += 0.04) if (Math.hypot(Math.max(0, off - L * Math.sin(a)), Math.max(0, keloGroup.position.y + KELO_HIP_Y + L * Math.cos(a) - b.max.y)) < R + 0.04) break; return Math.max(0, a - 0.04); };
    }
async function garageBendTo(at, size = null, ms = 600, squat = false) {   // (squat: down on his knees as far as his hands need, from where he stands now: before a shelf with others over it he can't lean in; a number: no further bent than that, radians)
      if (typeof indoorTrip === 'undefined' || !indoorTrip.active || !indoorTrip.pos || typeof reachPose !== 'function' || typeof KELO_SHOULDER === 'undefined' || !at) return null;
      let top = null, c = null;
      if (at.isObject3D) {
        at.updateMatrixWorld(true);
        const b = new THREE.Box3().setFromObject(at);
        if (b.isEmpty()) return null;
        top = b.min.y + 0.45 * (b.max.y - b.min.y); c = b.getCenter(new THREE.Vector3());
      } else if (Number.isFinite(at.y)) {
        const b = size && size.isObject3D ? new THREE.Box3().setFromObject(size) : null;
        top = at.y + (b && !b.isEmpty() ? 0.45 * (b.max.y - b.min.y) : 0); c = at;
      }
      if (top === null) return null;
      // (his hands go to its sides, a little under its middle: js/kelo-handoff.js keloHandoffSides)
      const h = top - indoorTrip.pos.y, out = Math.min(0.95, Math.hypot(c.x - indoorTrip.pos.x, c.z - indoorTrip.pos.z));   // (a long thing by its near part)
      if (!(h < KELO_SHOULDER.y * 0.5) && out < 0.7 && !(squat && reachCrouch(h, out, 0, 0.9 * (KELO_UPPER_ARM + KELO_FOREARM + KELO_PALM)) > 0.02)) return null;
      const box = new THREE.Box3(); if (at.isObject3D) box.setFromObject(at); else if (size && size.isObject3D) { box.setFromObject(size); const m = box.getCenter(new THREE.Vector3()); box.translate(m.set(at.x - m.x, at.y - box.min.y, at.z - m.z)); }
      const most = garageLeanMost(box);
      indoorTrip.pose = () => {
        reachPose(h, out); if (most) keloBody.rotation.x = Math.min(keloBody.rotation.x, most()); if (squat > 0 && squat !== true) keloBody.rotation.x = Math.min(keloBody.rotation.x, squat);
        if (squat) { const k = reachCrouch(h, Math.hypot(c.x - indoorTrip.pos.x, c.z - indoorTrip.pos.z), keloBody.rotation.x, 0.9 * (KELO_UPPER_ARM + KELO_FOREARM + KELO_PALM)); if (k > indoorTrip.crouchTarget) { indoorTrip.crouchTarget = k; keloSquat(indoorTrip.crouch); } }
      };
      if (typeof tripPause === 'function') await tripPause(ms);
      const up = async () => {
        indoorTrip.pose = null; indoorTrip.crouchTarget = 0;
        if (typeof tripPause === 'function') await tripPause(400);
      };
      up.most = most; return up;
    }   // his hands reach a thing whose near side is this far in front of him (units)
async function garageTake(model, from, ctx = null, opts = null) {
      if (!garageCanCarry() || !model || !from) return false;
      await keloHandoffSettled();
      // (his hands off the machine's controls first: held there, they went to the rotor only as it left the lathe, 27 cm short, BUG-122)
      if (ctx && typeof ctx.idle === 'function') ctx.idle();
      await garageStepTo(ctx, from, model, opts && opts.step);
      const part = model.clone(true), c = new THREE.Group();
      // (at the size it is drawn at: a machine's parts are in metres inside a group scaled 1.6, and a wheel shrank from
      // 1.09 to 0.68 units as he took it)
      // (a copy given for it, in no group yet: at the scale of the place it is taken from)
      const place = model.parent ? model.parent : from.isObject3D ? from.parent : null;
      if (place) { place.updateWorldMatrix(true, false); part.scale.multiply(place.getWorldScale(new THREE.Vector3())); }
      part.visible = true; part.position.set(0, 0, 0); part.rotation.set(0, 0, 0);
      // (carried by its base, js/animations.js keloHoldInHands: a wheel, whose origin is its hub, sank 0.33 into the floor as
      // he lifted it)
      part.updateMatrixWorld(true);
      const pb = new THREE.Box3().setFromObject(part);
      if (Number.isFinite(pb.min.y)) { const pc = pb.getCenter(new THREE.Vector3()); part.position.set(-pc.x, -pb.min.y, -pc.z); }
      c.add(part);
      c.userData = { ...part.userData, garagePart: true, ownSize: true };   // (ownSize: never shrunk to an armful, js/items3d.js; a routed 1.75 m sign was half its size in his hands)
      if (opts && opts.fist) c.userData.fist = { ...opts.fist, at: opts.fist.at.slice() };
      c.traverse(o => { o.visible = true; });
      let up = opts && opts.bent ? null : await garageBendTo(from, model, 600, (opts && opts.squat) || false);   // (bent: he is bent to it already)
      try {
        // (the very thing he takes: from how it lies, turned into his hands as he lifts it, not at once as he touches it)
        setCarriedObject(c, 0, { from, turned: model === from && from.isObject3D, ...(opts || {}) });
        // (up again as soon as it is in his hands: bent over still, a wheel came into them through his head)
        for (let i = 0; up && i < 90 && typeof keloHand !== 'undefined' && keloHand.up && keloHand.up.obj === c && !keloHand.up.attached; i++) await keloNextFrame();
        if (up) await Promise.all([up(), keloHandoffSettled()]); up = null;
        await keloHandoffSettled();
        if (from.isObject3D) from.visible = false;
      } finally { if (up) await up(); }
      return true;
    }
// Out of his hands into part's place (part shows as he lets go), or onto a world point { x, y, z } (put back on the car)
async function garageSetDown(part, ctx = null, opts = null) {
      if (!garageCanCarry() || typeof carriedObject === 'undefined' || !carriedObject) { if (part && part.isObject3D) part.visible = true; return; }
      await garageStepTo(ctx, part, carriedObject, opts && opts.step);
      let to = part, shown = false;
      if (part && part.isObject3D) {
        part.updateMatrixWorld(true);
        const b = new THREE.Box3().setFromObject(part), c = b.getCenter(new THREE.Vector3());
        to = { x: c.x, y: b.min.y, z: c.z };
      }
      const up = await garageBendTo(part && part.isObject3D ? part : to, carriedObject, 150, (opts && opts.squat) || false);   // (down with it: bent before it goes down, a wheel stood in his head)
      try {
        setCarriedObject(null, 0, { to, way: (opts && opts.way) || null, placed: obj => { if (obj) keloHandoffDispose(obj); if (part && part.isObject3D) part.visible = true; shown = true; } });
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

// The impact wrench by its pistol grip (units over its foot, its nose ahead of him), and at a nut: his right fist a wrench's length short of p, its nose level with it,
// his left palm at its side. (Held by its middle it stood on his fist, its back 5 cm in his head)
const GARAGE_WRENCH = { at: [0, 0.08, -0.098], thick: 0.028, tilt: [0, 0] };
function garageWrenchHands(p, l, r, t) {
      const f = keloGroup.rotation.y, fx = Math.sin(f), fz = Math.cos(f), j = 0.008 * Math.sin(t * 40);
      r.set(p.x - fx * (0.26 + j), p.y - 0.13, p.z - fz * (0.26 + j)); l.set(p.x - fx * (0.13 + j) - fz * 0.075, p.y - 0.02, p.z - fz * (0.13 + j) + fx * 0.075); return { l, r, own: true, gl: 0.45, gr: 0.9 };
    }
// The tire changer's jaws, 0 open to 1 clamped (in toward the middle, wherever each stands)
function garageJaws(u, c) {
      (u.jaws || []).forEach(j => {
        if (!u.unit) { j.position.x = 0.27 - 0.06 * c; return; }
        if (!j.userData.rest) j.userData.rest = j.position.clone();
        j.position.x = j.userData.rest.x * (1 - 0.2 * c); j.position.z = j.userData.rest.z * (1 - 0.2 * c);
      });
    }
// The MIG gun of the welder on its cart: the Welding Studio's own (js/weldlook.js), taken at its holder, in his right fist to the crack with its nozzle on it
// and his other hand steadying it, its lead behind him to the cart, and back again. (Sparks flew off his bare fist: the card said "then the torch")
const GARAGE_MIG = { holder: [0.200, 0.545, 0.118], socket: [0.085, 0.400, 0.505], fwd: 0.33, up: 0.16 };   // (metres on the cart, tools/blender/workshop/machines/hall.py hallmig; units from his palm to the nozzle)
async function garageMigTake(ctx) {
      if (typeof weldToolMake !== 'function' || !garageCanCarry()) return null;
      for (let i = 0; i < 20 && !weldToolsLoad(); i++) await ctx.wait(200);
      const gun = weldToolMake('mig_gun'); if (!gun) return null;
      const st = machineStand(ctx.def), at = a => wshWorld(ctx.model, ...a.map(v => v * 1.6)); await ctx.walk(st.x, st.z); ctx.face(ctx.def.at.x, ctx.def.at.z);
      ctx.say('Taking the MIG gun off the cart', 'The gun, and enough lead to reach.'); await garageStepTo(ctx, at(GARAGE_MIG.holder));
      gun.userData.itemName = 'the MIG gun'; gun.userData.garagePart = true; gun.userData.ownSize = true; gun.userData.fist = { at: [0, 0, 0], thick: 0.02, tilt: [0, 0] };
      gun.userData.popOk = 'off the holder on the cart'; const hung = ctx.model.userData.gun; if (hung) hung.visible = false; setCarriedObject(gun, 0, { from: at(GARAGE_MIG.holder) }); await keloHandoffSettled(); if (carriedObject !== gun) { if (hung) hung.visible = true; return null; }
      // (the lead: from the socket down to the floor, along it, and up to the gun, drawn anew as he moves)
      const lead = { mesh: new THREE.Mesh(new THREE.BufferGeometry(), weldMat(0x1b1d20, 0.75)), radius: 0.016 }, A = new THREE.Vector3(), B = new THREE.Vector3(), W = new THREE.Vector3(); lead.mesh.name = 'MIG gun lead'; lead.mesh.frustumCulled = false; scene.add(lead.mesh);
      const T = { gun, on: true, at, done() { T.on = false; if (hung) hung.visible = true; if (lead.mesh.parent) lead.mesh.parent.remove(lead.mesh); if (lead.tube) lead.tube.dispose(); } };
      (async () => {
        while (T.on && gun.parent) {
          A.copy(at(GARAGE_MIG.socket)); const b = gun.userData.back; if (b) b.getWorldPosition(B); else gun.getWorldPosition(B); const floor = indoorTrip.active ? indoorTrip.pos.y + 0.02 : A.y - 0.6, out = W.set(0, 0, 1).transformDirection(ctx.model.matrixWorld);
          const p = k => new THREE.Vector3(A.x + (B.x - A.x) * k, floor, A.z + (B.z - A.z) * k), near = B.distanceTo(A) < 1.4;
          weldLeadEase(lead, new THREE.CatmullRomCurve3(near ? [A, new THREE.Vector3(A.x + out.x * 0.25, (A.y + floor) / 2, A.z + out.z * 0.25), new THREE.Vector3((A.x + B.x) / 2, floor + 0.1, (A.z + B.z) / 2), B].map(q => q.clone()) : [A.clone(), new THREE.Vector3(A.x + out.x * 0.2, (A.y + floor) / 2, A.z + out.z * 0.2), p(0.25), p(0.5), p(0.75), new THREE.Vector3(B.x + (A.x - B.x) * 0.06, (B.y + floor) / 2, B.z + (A.z - B.z) * 0.06), B.clone()], false, 'centripetal'), A, B);
          await keloNextFrame();
        }
        T.done();
      })();
      return T;
    }
async function garageMigBack(ctx, T) {
      if (!T) return; const st = machineStand(ctx.def);
      if (carriedObject === T.gun) { await ctx.walk(st.x, st.z); ctx.face(ctx.def.at.x, ctx.def.at.z); ctx.say('Hanging the MIG gun up', 'Back in its holder, its lead round the hook.'); await garageStepTo(ctx, T.at(GARAGE_MIG.holder)); setCarriedObject(null, 0, { to: T.at(GARAGE_MIG.holder), placed: o => { T.done(); if (o) keloHandoffDispose(o); } }); await keloHandoffSettled(); }
      T.done();
    }
// Where the nozzle of the gun in his hand is now (world); null: no gun
function garageMigTip(T) { const o = T && T.gun && T.gun.userData.tip; if (!o || typeof carriedObject === 'undefined' || carriedObject !== T.gun) return null; o.updateWorldMatrix(true, false); return o.getWorldPosition(new THREE.Vector3()); }
// The crack: a point of the vehicle's own metal, seen from where he stands beside it, at the height he welds at (over the floor), as far out as it comes
// and no more than a step to either side. Asked once: the seam stays where it is. Null: nothing there
function garageFramePoint(ctx) {
      const v = garageTripVehicle(), mesh = v && vehicleMeshes[v.id]; if (!mesh) return null; const k = keloGroup.position, floor = indoorTrip.pos.y, b = new THREE.Box3().setFromObject(mesh), sx = Math.sign(mesh.position.x - k.x) || 1; let best = null, score = 1e9;
      const inWheel = o => { for (; o && o !== mesh; o = o.parent) if (/wheel|tire|tyre/i.test(o.name)) return true; return false; };
      const ray = new THREE.Raycaster(), o = new THREE.Vector3(), d = new THREE.Vector3(sx, 0, 0), n = new THREE.Vector3(), x0 = sx > 0 ? b.min.x - 0.1 : b.max.x + 0.1;
      // (the frame's own steel before anything else, looked for finely: its plates are 2 cm thick seen from the side, and on the dump truck he welded at the fuel tank)
      const bare = [], isFrame = m => /frame|chassis/i.test((m && m.name) || ''); mesh.traverse(m => { if (m.isMesh && isFrame(m.material) && !inWheel(m)) bare.push(m); });
      const look = (step, on, far) => { for (let z = -1.5; z <= 1.51; z += step) for (let y = 0.95; y <= 1.56; y += 0.1) {
        ray.set(o.set(x0, floor + y, THREE.MathUtils.clamp(k.z + z, b.min.z + 0.2, b.max.z - 0.2)), d); ray.far = far; if (on && !ray.intersectObjects(on, false).length) continue;
        const h = ray.intersectObject(mesh, true).find(q => q.object.visible && q.face && !(q.object.material && q.object.material.transparent)); if (!h || inWheel(h.object) || (on && !isFrame(h.object.material))) continue;
        n.copy(h.face.normal).transformDirection(h.object.matrixWorld); if (Math.abs(n.x) < 0.6) continue;
        const s = h.distance * 2 + Math.abs(z) * 0.35 + Math.abs(y - 1.25) * 0.5 + (/tire|tyre|rubber/i.test(h.object.material.name || '') ? 9 : 0); if (s < Math.min(score, 8)) { score = s; best = h.point.clone(); }
      } };
      if (bare.length) look(0.012, bare, 1.2);
      // (a plate seen on its edge: the seam runs up it, and in the middle of what there is of it, not off its corner)
      if (best) {
        const on = (y, z) => { ray.set(o.set(best.x - sx * 0.1, y, z), d); ray.far = 0.13; const h = ray.intersectObjects(bare, false)[0]; return Boolean(h); };
        if (!on(best.y, best.z - 0.05) || !on(best.y, best.z + 0.05)) { best.upright = true; let lo = best.y, hi = best.y; while (hi < best.y + 0.3 && hi < floor + 1.5 && on(hi + 0.02, best.z)) hi += 0.02; while (lo > best.y - 0.3 && lo > floor + 0.95 && on(lo - 0.02, best.z)) lo -= 0.02; best.y = (lo + hi) / 2; }
      }
       if (!best) look(0.25, null, 1.2);
      return best ? () => best : null;
    }
// The weld itself at point() (world): his right palm a gun's length short of it
// The arc at the crack while he welds it, as at the welding table (js/weldlook.js); p: the crack, the world
function garageMigArc(ctx, T, p) { const tip = garageMigTip(T); weldLooseArc(p || tip, tip, (indoorTrip.pos ? indoorTrip.pos.y : ctx.site.group.position.y) + 0.02); }
async function garageMigWeld(ctx, T, point, title, ms, anim, speech) {
      if (!T || carriedObject !== T.gun) return garageStep(ctx, point, title, ms, anim, speech);
      const p = point(); if (!p) return machineStep(ctx, title, ms, anim, speech);
      if (!point.still) await garageStepTo(ctx, p, null, GARAGE_MIG.fwd + 0.42);
      // (hard by it already: back until the gun and his arms have room. At the excavator's track the gun was 13 cm in his chest)
      await garageStepBack(ctx, p, GARAGE_MIG.fwd + 0.42);
      const G = ctx.site.group.position, l = new THREE.Vector3(), r = new THREE.Vector3(), fix = new THREE.Vector3(), G0 = new THREE.Vector3(), way = new THREE.Vector3(), run = keloClock(); ctx.face(p.x - G.x, p.z - G.z);   // (fix: what his palm is moved by so that the nozzle itself meets the crack, by where the last picture had it: worked out anew here his body is half posed)
      // (a crack up at his face, the truck on its lift: the gun turned up from under it, his hands at his chest)
      const F = T.gun.userData.fist, nose = 1.2 * Math.max(0, Math.min(1, (p.y - indoorTrip.pos.y - 0.9) / 0.6)), c = Math.cos(nose), n = Math.sin(nose), up = GARAGE_MIG.up * c - GARAGE_MIG.fwd * n, fwd = GARAGE_MIG.up * n + GARAGE_MIG.fwd * c;
      const pose = () => { const q = point() || p; reachPose(q.y + up - indoorTrip.pos.y, Math.max(0.3, Math.hypot(q.x - indoorTrip.pos.x, q.z - indoorTrip.pos.z) - fwd)); };
      indoorTrip.pose = pose; await ctx.wait(500);
      const free = wshHands(() => {
        const q = point() || p, f = indoorTrip.rotY, fx = Math.sin(f), fz = Math.cos(f), s0 = 0.05 * Math.sin(run() / 1000 * 0.5), s = q.upright ? 0 : s0, sy = q.upright ? s0 : 0; F.tilt[0] = -nose * Math.min(1, run() / 900);   // (slowly along the crack and back)
        r.set(q.x - fx * fwd + fz * s, q.y + up + sy, q.z - fz * fwd - fx * s); const m = T.gun.userData.tip, tip = m && G0.setFromMatrixPosition(m.matrixWorld); if (tip && run() > 900) { fix.x += (q.x + fz * s - tip.x) * 0.12; fix.y += (q.y + sy - tip.y) * 0.12; fix.z += (q.z - fx * s - tip.z) * 0.12; fix.clampLength(0, 0.45); } r.add(fix); way.set(fx * c, n, fz * c); l.set(r.x + fx * (0.2 * c + 0.01 * n), r.y + 0.2 * n - 0.01 * c, r.z + fz * (0.2 * c + 0.01 * n)); return { l, r, own: true, gl: 0.75, gr: 0.92, al: way, ar: way };   // (his other fist round the neck: told from the gun as drawn, which is laid straight again before this is asked, it was 13 cm under it, round nothing) // (the handle runs through his fist: it lay along his wrist, the fist shut on nothing before it)
      });
      try { await machineStep({ ...ctx, work: () => { indoorTrip.pose = pose; } }, title, ms, anim, speech); } finally { free(); F.tilt[0] = 0; indoorTrip.pose = null; indoorTrip.crouchTarget = 0; }
    }
function garageLocal(model, p) { model.updateMatrixWorld(true); return p ? model.worldToLocal(new THREE.Vector3(p.x, p.y, p.z)) : new THREE.Vector3(0.38, 0.62, 0.2); }

// Which service a job is: its own, else the one its words name, else an oil change (readiness and the plan agree)
function garageServiceFor(job) {
      return job.service && GARAGE_SERVICES[job.service] ? job.service : Object.keys(GARAGE_SERVICES).find(k => GARAGE_SERVICES[k].words.test(job.make || job.service || '')) || 'oil';
    }

// --- The garage job ----------------------------------------------------------------------------------
registerWorkshopMachine({
  key: 'garage', name: 'Garage lift bay', short: 'garage', kind: 'garage', floor: 1, building: 'hall', learnAs: 'garage', emoji: '🔧', skill: 'Servicing vehicles',
  teaches: ['lift2', 'lift4', 'bikestand', 'tirechanger', 'balancer', 'brakelathe', 'hoist', 'press', 'partswasher', 'hallmig', 'compressor', 'airtools'],
  wiki: ['Automobile repair shop', 'Vehicle lift', 'Tire changer'],
  learned: 'In a garage the vehicle goes up on a lift at its jacking points. Wheels come off with an impact wrench from the air compressor; tires are swapped on a tire changer and balanced with weights; brake pads are replaced and rotors turned on a brake lathe; oil drains from the sump and a new filter goes on; an engine comes out with a hoist after everything is disconnected.',
  needsFor: job => { const s = garageServiceFor(job), n = GARAGE_SERVICES[s].needs; if (bikeStandTakes(job.vehicle)) return n.filter(k => k !== 'wheelWeights' && k !== 'airToolOil'); return s === 'tires' && isTracked(job.vehicle) ? n.filter(k => k !== 'tires' && k !== 'wheelWeights') : n; },
  words: [/garage|lift|oil change|tire|tyre|brake|engine pull|service (the|my)|truck|mechanic/i],
  products: [], noSolo: false,
  plan(job) {
    // (his own vehicle, not the copy of it a saved job came back with after a reload: what was done to that one was lost)
    const v = (job.vehicle && (state.vehicles || []).find(x => x.id === job.vehicle.id)) || job.vehicle || garageVehicles()[0];
    if (!v) { state.speechBubble = 'I don\'t have a vehicle to work on yet.'; return null; }
    const service = garageServiceFor(job);
    // (one an older save left on its lift is finished and driven out all the same)
    if (garageNoEngine(v) && GARAGE_ENGINE_JOBS.has(service) && !v.hallStay) { state.speechBubble = `The ${plainItem(v.name).toLowerCase()} ${vehiclePower(v) === 'electric' ? 'has an electric motor: no engine and no oil. Its battery is charged, not changed.' : 'has no engine and no battery. There is nothing like that to do on it.'}`; return null; }
    job.vehicle = v;
    job.service = service;
    // With its trailer: the drive-through bay
    if (garageHallWanted(v, job)) return garageHallPlan(job, v, service);
    const svc = { ...GARAGE_SERVICES[service], title: garageServiceTitle(v, service) }, tracked = isTracked(v), hyd = service === 'hydraulics';
    const vname = plainItem(v.name).toLowerCase();
    // The lift for it, where he stands beside the vehicle on it, and under it
    const lift = garageLiftFor(v, service), spot = hallLiftSpot(lift), size = vehicleSizeOf(v);
    const side = { x: spot.x - (size ? Math.min(size.x, size.z) / 2 : 1.4) - 0.75, z: spot.z + (/^(tires|brakes)$/.test(service) ? (lift === 'columns' ? 1.2 : 2.4) : lift === 'lift2' ? 1.5 : service === 'body' ? -0.5 : 0.9) };   // (the frame's crack between the wheels: hard by the tire nobody saw the gun in his hands)   // (on the column lifts between two of them: at 2.4 he was to stand in the handle of one, and stood 35 to 40 s before it, BUG-557)
    const nose = { x: spot.x - (size ? Math.min(size.x, size.z) / 2 : 1.4) - 0.45, z: spot.z - 2.2 };
    const low = () => garageCarSide(0.75), hub = () => garageCarSide(0.62), big = lift === 'columns' || lift === 'floor', hood = () => (!big && hallHoodPoint(vehicleMeshes[v.id])) || garageCarSide(big ? 1.35 : 1.1);   // (a big machine's hood is 1.5 m over his reach: he works at the side of its frame, BUG-206)
    hood.still = true;
    // (the column lifts are the hall's own, not a machine of the list: the garage job itself is at them)
    const liftKey = lift === 'columns' || lift === 'floor' ? 'garage' : lift, up = lift === 'lift4' ? Math.max(1.7, KELO_SHOULDER.y + 0.14) : 1.9;   // (four-post: the drain plug just over his shoulders, whatever his height)
    const stops = [];
    const at = (key, stand, act) => stops.push({ floor: 1, key, stand, act });
    // (oil, brake dust, battery acid, tyre lube: nitrile gloves from the box between the bays, before the first dirty step,
    // or again when he comes back to a job left half done; off when it is done)
    const oily = !['body', 'brakes'].includes(service);
    const nitrile = async (ctx, spot = null, why = 'Hands clean, and nothing soaks in: gloves on.') => { if (nitrileWorn() || wshHolding() || carriedObject) return; if (await nitrileOn(ctx, why) && spot) await ctx.walk(spot.x, spot.z); };
    // Up it goes
    at(liftKey, side, async ctx => {
      if ((service === 'oil' || hyd) && !(await oilBegin(v, hyd))) { ctx.say(hyd ? 'No hydraulic repair now' : 'No oil change now', "I can't get to the drain on this one, or my tools aren't here yet."); return false; }
      useWorkshopSupply('gloves', 1, 'Garage work');
      if (lift === 'floor') { await garageStep(ctx, low, 'Key out, parking brake on', 1200, null, 'It stays on the floor: a column lift takes a machine by its wheels, and this one has none.'); machineSkill(liftKey, 2); await nitrile(ctx); return true; }
      if (lift === 'columns') { if (!(await hallColumnsPush(ctx, true))) return false; ctx.say('Column lifts at the wheels', 'Forks under every tyre, all four columns paired to the console.'); await ctx.wait(900); }
      else await garageStep(ctx, low, ...(lift === 'lift2' ? ['Lift arms under the jacking points', 1800, null, 'Pads under the pinch welds, all four.'] : ['Chocks behind the wheels', 1800, null, 'On the runways, brake on, chocked front and back.']));
      if (service === 'battery') { machineSkill(liftKey, 2); await nitrile(ctx); return true; }   // (its hood is at his height on the floor)
      // (gone on with, the new filter on already: the rest is done on the floor)
      if ((service === 'oil' || hyd) && oilUnderDone(oilJob)) { machineSkill(liftKey, 2); await nitrile(ctx); return true; }
      // (gloves before it goes up: fetched after that, he walked through under it, its wheels 25 cm in his head)
      if (oily && lift === 'columns') await nitrile(ctx, { x: keloGroup.position.x - ctx.site.group.position.x, z: keloGroup.position.z - ctx.site.group.position.z });
      await machineStep(ctx, `Raising the ${vname}`, 100);
      await liftTo(ctx, service === 'oil' || hyd ? oilJob.S.up : service === 'engine' ? up : service === 'body' && big ? 0.3 : 1.2, 2800);   // (the frame of a big one is at his chest as it stands: lifted 1.2 he welded the air under it, BUG-744)
      machineSkill(liftKey, 2);
      if (oily) await nitrile(ctx);
      return true;
    });
    if (service === 'tires' && tracked) trackStops(v, at, side);
    if ((service === 'tires' || service === 'brakes') && !tracked) {
      at('compressor', null, async ctx => {
        const u = ctx.model.userData;
        useWorkshopSupply('airToolOil', 1, 'Air tools');
        await garageStep(ctx, () => garageNear(ctx.model), 'Starting the compressor', 2200, (k, t) => { u.fan.rotation.y = t * 30; if (u.gauge) u.gauge.rotation.z = -k * 2; }, 'Tank up to 175 psi. A few drops of air tool oil in the wrench.');
        machineSkill('compressor', 2);
        return true;
      });
      at('airtools', null, async ctx => {
        await garageWithTool(ctx, ctx.model.userData.impact, side, { x: spot.x, z: side.z }, 'Lug nuts off with the impact wrench', 2400, 'Brrrrt! Brrrrt! Four wheels off.');
        machineSkill('airtools', 2);
        // (a wheel off the hub into his hands, to the tire changer; a rotor for the brake lathe)
        const tc = hallMachineModel(service === 'tires' ? 'tirechanger' : 'brakelathe'), tu = tc && tc.userData;
        const part = tu && (service === 'tires' ? tu.sideWheel || tu.wheel : tu.rotor);
        if (part) { ctx.say(service === 'tires' ? 'Lifting the wheel off the hub' : 'Taking the rotor off the hub'); const w = service === 'tires' ? hallWheelNear() : null, hub = w ? null : hallLugPoint(); if (hub) hub.y -= 0.3; /* (the rotor's foot: it comes off the hub itself, not off the fender) */ await garageTake(part, w || hub || garageCarSide(), ctx, w ? { step: 0.85, way: new THREE.Vector3(-0.3, 0, 0) } : null); if (w && carriedObject) { wnTrip.wheelOff = w.name; hallVehicleParts(vehicleMeshes[v.id]); } }
        return true;
      });
    }
    if (service === 'tires' && !tracked) {
      at('tirechanger', null, async ctx => {
        const u = ctx.model.userData;
        useWorkshopSupply('tires', 1, 'Tire change');
        await nitrile(ctx, machineStand(ctx.def));
        // 1. The wheel stood against the rubber pad, the bead breaker blade pushes the bead off the rim
        // (the wheel he carried over stood against the pad)
        if (u.sideWheel) {   // (squatting before the wheel's own place, not before the machine's housing: his shins were in it for 2.7 s)
          const b = new THREE.Box3().setFromObject(u.sideWheel, true), G = ctx.site.group.position;
          if (!b.isEmpty()) { try { await ctx.walk((b.min.x + b.max.x) / 2 + 0.12 - G.x, b.max.z + 0.7 - G.z); } catch (e) { /* from where he stands */ } }
          await garageSetDown(u.sideWheel, ctx, { step: 0.8 });
        }
        await machineStep(ctx, 'Breaking the bead on the tire changer', 3000, k => {
          const push = Math.sin(Math.min(1, k * 2.5) * Math.PI);
          u.breaker.rotation.z = -0.32 * push;
          if (u.sideWheel) u.sideWheel.scale.x = 1 - 0.08 * push;
        }, 'Valve core out, wheel against the pad, step on the bead breaker. Both sides.');
        // 2. Lifted off the pad onto the turntable: jaws clamp the rim, the column tilts in, the head comes down, it turns
        if (u.sideWheel && await garageTake(u.sideWheel, u.sideWheel, ctx, { step: 0.62 })) await garageSetDown(u.wheel, ctx, { step: 0.55 });   // (at 0.4 it was 5 and 4 cm in his leg)
        else { if (u.sideWheel) u.sideWheel.visible = false; u.wheel.visible = true; }
        await machineStep(ctx, 'Demounting the old tire, new one on', 4500, (k, t) => {
          const clamp = Math.min(1, k * 5);
          garageJaws(u, clamp);
          if (u.column) u.column.rotation.x = k < 0.12 ? -0.35 * (1 - k / 0.12) : k > 0.92 ? -0.35 * (k - 0.92) / 0.08 : 0;
          garageMove(u.mountHead, 'y', (k > 0.15 && k < 0.9 ? -0.05 : 0) / (u.unit || 1));
          u.turntable.rotation.y = k > 0.2 && k < 0.9 ? t * 3 : u.turntable.rotation.y;
        }, 'Rim clamped, head set a hair off the rim, tire iron over the head... turntable round. Then the new one on.');
        // 3. Inflating to the door-sticker pressure on the gauge
        await machineStep(ctx, 'Seating the beads and inflating the tire', 2200, k => {
          u.wheel.scale.set(1 + 0.03 * Math.min(1, k * 1.5), 1, 1 + 0.03 * Math.min(1, k * 1.5));
          if (u.gauge) u.gauge.rotation.x = k * 2.2;
        }, 'Pop, pop: both beads seated. Valve core back in, 35 psi.');
        u.wheel.scale.set(1, 1, 1);
        garageJaws(u, 0);
        // (off the turntable into his hands, to the balancer)
        const bal = hallMachineModel('balancer');
        if (!(await garageTake(u.wheel, u.wheel, ctx))) u.wheel.visible = false;
        else if (!(bal && bal.userData.wheel)) await garageSetDown(garageCarSide(), ctx);
        machineSkill('tirechanger', 4);
        return true;
      });
      at('balancer', null, async ctx => {
        const u = ctx.model.userData;
        useWorkshopSupply('wheelWeights', 4, 'Balancing');
        // (the wheel he carried over onto the balancer's shaft)
        const off = new THREE.Vector3(-0.6, 0, 0);   // (along its shaft)
        await ctx.animate(500, k => { u.hood.rotation.x = -1.1 * k; });   // (the hood up and back first: the wheel went on through it)
        await garageSetDown(u.wheel, ctx, { way: off, step: 0.85 });
        await machineStep(ctx, 'Spinning each wheel on the balancer', 4000, (k, t) => {
          u.hood.rotation.x = -1.1 * (1 - smoothstep(k / 0.1) * (1 - smoothstep((k - 0.85) / 0.12)));
          u.wheel.rotation.x = k > 0.15 && k < 0.8 ? t * 30 : 0;
        }, '15 grams on the inside... spin again: zero, zero. Balanced.');
        // (off the shaft and carried back to the car)
        if (!(await garageTake(u.wheel, u.wheel, ctx, { way: off, step: 0.85 }))) u.wheel.visible = false;
        machineSkill('balancer', 4);
        return true;
      });
    }
    if (service === 'brakes' && tracked) {
      // (no wheels, no rotors: its brakes sit in the drive, behind a cover at its side)
      at('garage', side, async ctx => {
        useWorkshopSupply('brakeCleaner', 1, 'Brakes');
        await nitrile(ctx, side, 'Brake dust and brake cleaner: gloves on.');
        await garageStep(ctx, low, 'Side cover off, the old brake parts out', jobMinutesMs(4), null, 'Bolts out crosswise, cover off, everything washed with brake cleaner.');
        await garageStep(ctx, low, 'New brake parts in, cover back on', jobMinutesMs(5), null, 'New ones in, a new gasket, the cover bolts tight crosswise.');
        return true;
      });
    }
    if (service === 'brakes' && !tracked) {
      at('brakelathe', null, async ctx => {
        const u = ctx.model.userData;
        // (the rotor he carried over onto the arbor)
        await garageSetDown(u.rotor, ctx);
        await machineStep(ctx, 'Turning the brake rotors true', 4500, (k, t) => { u.arbor.rotation.x = t * 20; garageMove(u.bits, 'y', Math.sin(k * Math.PI) * 0.02 / (u.unit || 1)); });
        if (!(await garageTake(u.rotor, u.rotor, ctx))) u.rotor.visible = false;
        machineSkill('brakelathe', 4);
        return true;
      });
      at(liftKey, side, async ctx => {
        useWorkshopSupply('brakeCleaner', 1, 'Brakes');
        useWorkshopSupply('brakePads', 1, 'Brakes');
        // (the rotor he carried back goes on the hub first)
        if (typeof carriedObject !== 'undefined' && carriedObject) { const p = garageCarSide(); if (p) await garageSetDown(p, ctx); }
        await nitrile(ctx, side, 'Brake dust and brake cleaner: gloves on.');
        // (a truck on the column lifts: at the hub of the wheel that stands clearest of them. The side of the truck nearest him was behind a column, and he cleaned the calipers at the column's post)
        const lug = big && hallLugPoint(hallWheelFree() || undefined), at = lug ? { x: lug.x, y: Math.min(lug.y, KELO_SHOULDER.y + indoorTrip.pos.y), z: lug.z, side: true } : null;
        await garageStep(ctx, at ? () => at : hub, 'Calipers cleaned, new pads in', 3500, null, 'Brake cleaner, new pads, a dab of grease on the slides.');
        return true;
      });
    }
    if (service === 'oil') {
      // (the drain pan, the wrenches, the filters and the fresh oil, all from their places in the hall: js/oilchange.js)
      at(liftKey, side, async ctx => {
        // (gone on with after a reload: this stop first, nothing got ready for it; up it goes again if he still has to be under it)
        if (!oilJob) {
          if (!(await oilBegin(v))) return false;
          if (oilJob.done.all) return true;
          if (!oilUnderDone(oilJob) && oilJob.S.up > 0) await liftTo(ctx, oilJob.S.up, 2800);
        }
        await nitrile(ctx);
        return oilChange(ctx, { nose: oilJob.S.fill || nose, bay: () => (!oilJob.S.heavy && hallHoodPoint(vehicleMeshes[v.id])) || garageCarSide(1.35), down: () => liftTo(ctx, 0, 2200), hoodTo: async k => { if (!oilJob.S.heavy) await hallHoodTo(ctx, k); } });
      });
      Object.assign(stops[stops.length - 1], { resumable: true, rest: true });   // (js/machines.js wsCollectCycle: carried on by this stop, by what v.oilDone says is done)
    }
    if (service === 'engine') {
      // A heavy machine's engine is overhauled where it sits, as big diesels are: heads, pistons and liners out piece by piece. The
      // cherry picker is for a car or a pickup on the two-post lift; for a machine in bay 2 or 3 it rolled to the empty lift
      // in bay 4 and pulled an engine out of the air there (BUG-206). (as many stops as with the hoist: a save's step number keeps its meaning)
      const inFrame = big;
      if (inFrame) at(liftKey, nose, async ctx => {
        await nitrile(ctx, nose);
        if (lift === 'columns') await liftTo(ctx, 0, 2000);
        await ctx.walk(nose.x, nose.z);
        await garageStep(ctx, hood, 'Coolant drained, valve cover off', 2500, null, 'This engine weighs more than my hoist lifts. It stays in the frame, the side panel off: everything comes out piece by piece.');
        await garageStep(ctx, hood, 'Heads off, pistons and liners out', 4500, null, 'Each one marked with its cylinder.');
        return true;
      });
      else at('hoist', nose, async ctx => {
        const u = hallMachineModel('hoist').userData;
        await nitrile(ctx, nose);
        await liftTo(ctx, 0.3, 2000);
        await hallHoodTo(ctx, 1);
        await garageStep(ctx, hood, 'Disconnecting hoses, wiring, mounts', 2500);
        // Rolled up to the nose with its boom over the fender, down onto the engine, up and out with it
        ctx.say('Rolling the engine hoist to the truck');
        await hallHoistGo(ctx, 2);
        await hallHoistBoom(ctx, HOIST_BOOM.up, 'Pumping the boom up', 1800);
        if (!(await hallHoistGo(ctx, 3))) return false;
        await hallHoistBoom(ctx, HOIST_BOOM.bay, 'Hook down onto the engine', 1800, 'Chain on both heads, hook in the middle.');
        u.engine.visible = true;
        v.engineOut = true;
        await hallHoistBoom(ctx, HOIST_BOOM.up, 'Pulling the engine with the hoist', 4500);
        ctx.say('Rolling the engine out');
        await hallHoistGo(ctx, 2);
        await hallHoistBoom(ctx, HOIST_BOOM.bay, 'Letting the engine down low', 1500);
        await hallHoistGo(ctx, 0);
        machineSkill('hoist', 4);
        return true;
      });
      at('partswasher', null, async ctx => {
        const u = ctx.model.userData;
        useWorkshopSupply('solvent', 1, 'Parts washer');
        // (the door by its handle, from beside it, clear of its swing, as the printers' doors: it went through him, his hands on the cabinet's face)
        if (u.doorTurn) {
          const S = machineStand(ctx.def), front = async () => { await ctx.walk(S.x, S.z); ctx.face(ctx.def.at.x, ctx.def.at.z); };
          await amDoor(ctx, u, true);
          if (indoorTrip.active && ctx.world) await tripWalk([ctx.world(S.x, S.z)]);   // (straight in from beside the door: the floor's plan still had it half open, and he went all the way round)
          await front();
          await garageStep(ctx, Object.assign(() => u.basket.getWorldPosition(new THREE.Vector3()).add(PARTSWASHER_LOAD), { still: true }), 'Loading the spray cabinet', 2200);
          await amDoor(ctx, u, false);
          await front();
        }
        await machineStep(ctx, 'Washing the parts in the spray cabinet', 3500, (k, t) => { if (u.basket) u.basket.rotation.y = t * 0.6; else if (u.brush) u.brush.rotation.z = 0.8 + Math.sin(t * 9) * 0.3; }, 'Hot wash on the timer.');
        machineSkill('partswasher', 3);
        return true;
      });
      at('press', null, async ctx => {
        const u = ctx.model.userData;
        useWorkshopSupply('gasketSet', 1, 'Engine rebuild');
        await garagePressWork(ctx, u);
        machineSkill('press', 3);
        return true;
      });
      if (inFrame) at(liftKey, nose, async ctx => {
        useWorkshopSupply('engineOil', 1, 'Engine rebuild');
        await nitrile(ctx, nose);
        await garageStep(ctx, hood, 'New liners, pistons and gaskets in', 4000, null, 'Ring gaps staggered, everything oiled as it goes in.');
        await garageStep(ctx, hood, 'Heads on, torqued in three passes', 2500, null, 'From the middle out. Then fresh oil and coolant.');
        if (v.engineOut) { delete v.engineOut; const m = hallMachineModel('hoist'); if (m && m.userData.engine) m.userData.engine.visible = false; }   // (a job begun with the hoist before this)
        return true;
      });
      else at('hoist', null, async ctx => {
        const u = ctx.model.userData;
        useWorkshopSupply('engineOil', 1, 'Engine rebuild');
        await liftTo(ctx, 0.3, 1200);
        ctx.say('Rolling the engine back to the truck');
        await hallHoistGo(ctx, 2);
        await hallHoistBoom(ctx, HOIST_BOOM.up, 'Pumping the engine up', 2000);
        if (!(await hallHoistGo(ctx, 3))) return false;
        await hallHoistBoom(ctx, HOIST_BOOM.bay, 'New gaskets, engine back in', 4000);
        u.engine.visible = false;
        delete v.engineOut;
        await hallHoistBoom(ctx, HOIST_BOOM.up, 'Boom up, clear of the hood', 1500);
        await hallHoistGo(ctx, 2);
        await hallHoistBoom(ctx, HOIST_BOOM.down, 'Boom down', 1200);
        await hallHoistGo(ctx, 0);
        await ctx.walk(nose.x, nose.z);
        await hallHoodTo(ctx, 0);
        await liftTo(ctx, 0, 1200);
        return true;
      });
    }
    if (service === 'body') {
      at('hallmig', side, async ctx => {
        const u = ctx.model.userData;
        useWorkshopSupply('migWire', 1, 'Frame repair');
        useWorkshopSupply('shieldGas', 1, 'Frame repair');
        const back = { x: keloGroup.position.x - ctx.site.group.position.x, z: keloGroup.position.z - ctx.site.group.position.z }, hood = await faceGearOn(ctx, 'hood', null, 'My helmet first, then the torch.'); await gloveFor(ctx, 'weld');
        const T = await garageMigTake(ctx); if (hood || T) { ctx.say('Back to the cracked frame', 'The gun in my hand, its lead behind me.'); await ctx.walk(back.x, back.z); } if (hood) { faceGear.dark = true; await faceGearDown(true); }
        const crack = garageFramePoint(ctx) || low; await garageMigWeld(ctx, T, crack, 'MIG welding the cracked frame', 4500, (k, t) => {
          if (u.tip) wsGlowSet(u.tip, Math.random());
          garageMigArc(ctx, T, crack());
        }, hood ? 'Helmet down. A nice stack of dimes.' : 'A nice stack of dimes.');
        if (hood) await faceGearDown(false); await garageMigBack(ctx, T);
        await gloveDone(ctx); if (hood) await faceGearOff(ctx);
        if (u.tip) wsGlowSet(u.tip, 0);
        if (typeof wsClearSpray === 'function') wsClearSpray(ctx.model);
        machineSkill('hallmig', 4);
        return true;
      });
    }
    if (service === 'hydraulics') {
      // (the pan, the wrench, the O-rings, the filter and the hydraulic oil, all from their places in the hall: js/trackservice.js)
      at(liftKey, side, async ctx => {
        if (!oilJob) {
          if (!(await oilBegin(v, true))) return false;
          if (oilJob.done.all) return true;
          if (!oilUnderDone(oilJob) && oilJob.S.up > 0) await liftTo(ctx, oilJob.S.up, 2800);
        }
        await nitrile(ctx);
        return oilChange(ctx, { nose: oilJob.S.fill || nose, bay: () => hydAt(v, 'hydfill') || garageCarSide(1.35), down: () => liftTo(ctx, 0, 2200), hoodTo: async () => {} });
      });
      Object.assign(stops[stops.length - 1], { resumable: true, rest: true });   // (v.hydDone says what is done)
    }
    if (service === 'battery') {
      at(liftKey, nose, async ctx => {
        await nitrile(ctx, nose);
        if (!big) await hallHoodTo(ctx, 1);   // (a big machine's battery box is on the side of its frame)
        await garageStep(ctx, hood, 'Old battery out, negative first', 2500, null, 'Negative clamp off first, then positive, then the hold-down. Lift with the legs.');
        await garageStep(ctx, hood, 'Terminals cleaned, new battery in', 3000, null, 'Wire brush on the clamps. New battery in, positive on first, then negative. Hold-down tight.');
        await garageStep(ctx, hood, 'Starting it, checking the charge', 2000, null, 'It turns over first time, and the voltmeter shows the alternator charging it.');
        await hallHoodTo(ctx, 0);
        return true;
      });
    }
    if ((service === 'tires' || service === 'brakes') && !tracked) {
      at('airtools', side, async ctx => {
        // (what he carried back goes on the hub)
        if (typeof carriedObject !== 'undefined' && carriedObject) { const at = garageCarSide(); if (at) await garageSetDown(at, ctx); wnTrip.wheelOff = null; hallVehicleParts(vehicleMeshes[v.id]); }
        await garageWithTool(ctx, ctx.model.userData.impact, side, { x: spot.x, z: side.z }, 'Wheels on, torqued in a star pattern', 2500, 'Impact wrench to snug, then the torque wrench: 140 ft-lb.');
        return true;
      });
    }
    // Down it comes (unless it already is)
    at(liftKey, side, async ctx => {
      if (service !== 'oil' && service !== 'engine' && service !== 'hydraulics') await liftTo(ctx, 0, 2200);
      if (lift === 'columns') { if (!(await hallColumnsPush(ctx, false))) return false; }
      else if (lift !== 'floor') await garageStep(ctx, low, lift === 'lift2' ? 'Swinging the arms out' : 'Taking the chocks away', 900);
      await nitrileOff(ctx);
      return true;
    });
    if (lift === 'stand') { stops.length = 0; bikeStandStops(v, service, at, nitrile); }   // (a bicycle: none of the machines for cars, js/bikestand.js)
    return {
      title: `${svc.title[0].toUpperCase()}${svc.title.slice(1)} on the ${vname}`, product: `${svc.title} on the ${vname}`,
      speech: `Taking the ${vname} to the garage hall for ${svc.title}.`,
      stops,
      // (gone on with after a reload, js/machines.js wsStopsFrom: up on the lift again first, and what he was carrying from one
      // machine to the next is back on the hub: from there)
      goFrom: i => {
        if (i >= stops.length - 1 || i === 0) return i;
        if (lift === 'stand') return [0, ...stops.map((_, k) => k).filter(k => k >= i)];
        const from = !tracked && ((service === 'tires' && (i === 3 || i === 4)) || (service === 'brakes' && i === 3)) ? 2 : i;
        return [0, ...stops.map((_, k) => k).filter(k => k >= from)];
      },
      // (stopped part way: nothing left in his hands)
      cleanup: () => { oilEnd(); trackEnd(); return garageLetGo(); },
      // (all its steps done, but the game was closed before he had it home and booked: js/machines.js wsCollectCycle)
      over: () => (v.hallDone === service ? (v.hallStay ? 'drive' : 'book') : ''),
      finish: () => {
        delete v.hallDone;
        if (typeof maintPartsUsed === 'function') maintPartsUsed(v, service);
        if (service === 'oil') delete v.oilDone;
        if (service === 'hydraulics') delete v.hydDone;
        if (v.hallWork) delete v.hallWork[service];
        garagePartsNew(v, service);
        machineSkill('garage', 8);
        state.moodEmoji = '🔧';
        state.moodTitle = `Finished ${svc.title} on the ${vname}`.slice(0, 80);
        state.speechBubble = `All done: the ${vname} is at ${vehicleCondition(v)}% now.`;
        state.diaryEntries.unshift({
          time: 'In the Garage Hall', location: 'his garage hall', mood: `🔧 ${state.moodTitle}`.slice(0, 80),
          vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: `Dear Diary, I drove the ${vname} into my garage hall in the north yard and did ${svc.title} myself. It's at ${vehicleCondition(v)}% condition now.`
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
const PLASMA_AT = { x: 4.2, z: -14.62, ry: 0 }, PLASMA_STAND = 1.361 + 0.36;   // (he stands this far in front of its middle)
registerWorkshopMachine({
  key: 'plasma', name: 'CNC plasma table', short: 'plasma table', kind: 'cnc', floor: 1, at: PLASMA_AT, size: { w: 3.008, h: 2.56, d: 2.723 }, ring: true, emoji: '⚡', skill: 'CNC plasma cutting',
  model: plasmaTableModel, stand: { x: PLASMA_AT.x, z: PLASMA_AT.z + PLASMA_STAND },
  wiki: ['Plasma cutting'], learned: 'A plasma cutter blows an electric arc through a jet of compressed air hot enough to melt steel plate. On a CNC table the torch follows the G-code; the electrode and nozzle wear and must be replaced, and the bright arc needs eye protection.',
  needs: ['steelPlate', 'plasmaKit', 'weldHelmet', 'cutGloves'], words: [/plasma/i],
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
const PLASMA_STACK_X = 0.75, PLASMA_CUT_X = -0.55, PLASMA_PART_X = 0.1, PLASMA_Z = 0.8, PLASMA_WATCH_X = 0.55, PLASMA_RAIL = new THREE.Vector3(0.25, 1.385, 1.21), PLASMA_SCRAP = { x: -1.9, z: 1.05 };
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
      u.plateStacked = placeStack('steelPlate', WORKSHOP_SUPPLIES.steelPlate.re, st.children.slice());   // (js/realplaces.js)
      return st;
    }
// Where he stands in front of a point on the table's x (the floor's own space)
function plasmaStandAt(def, lx) {
      return { x: def.at.x + lx * Math.cos(def.at.ry || 0), z: def.stand.z };
    }
async function plasmaCut(ctx, name) {
      const m = ctx.model, u = m.userData, def = WORKSHOP_MACHINES.plasma;
      const pts = strokePoints(PART_STROKES, 0.4, 0.3);
      await writeCam(ctx, def, name, pts);
      plasmaStack(m);
      const walk = async lx => {
        if (!ctx.walk) return;
        const p = plasmaStandAt(def, lx);
        await ctx.walk(p.x, p.z);
        if (ctx.face) ctx.face(p.x, def.at.z);
      };
      // (the last part made, still across the slats: it went into his things when it was made)
      if (u.plasmaPart && u.plasmaPart.parent) u.plasmaPart.parent.remove(u.plasmaPart);
      // the top sheet off the stack, into his hands
      await gloveFor(ctx, 'cut', null, 'Sheared plate has edges like knives: cut gloves on.');
      await walk(PLASMA_WATCH_X);   // (left of the stack's middle: before it the console's screen is at his ear)
      ctx.say('Taking a sheet of plate off the stack');
      await wshTake(await placeStackReady(ctx, u.plateStacked, 'New plate onto the stack', () => walk(PLASMA_WATCH_X)));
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
      // while it cuts: beside the console, the hand on that side on the e-stop, the other on the front rail, his eyes on the torch
      // (before the screen it was 0.2 m from his face, his arms went to it crossed and a hand was in his chin, 19 cm in the Lightning Bot's, BUG-491)
      await walk(PLASMA_WATCH_X);
      const watch = wshHands(() => ({ l: u.estop.getWorldPosition(new THREE.Vector3()), r: m.localToWorld(PLASMA_RAIL.clone()) }));   // (held: the working clip lifted them off, under his chin)
      // (the torch travels from its home to the first point, and back again after: it never jumps)
      const travel = async (x, z) => { const p = plasmaToolAt(u); await ctx.animate(1200, k => { const e = k * k * (3 - 2 * k); plasmaToolTo(u, p.x + (x - p.x) * e, p.z + (z - p.z) * e); }); };
      // (his eyes on the torch before the arc is lit, while it cuts and till it is home again: he looked at the screen, BUG-333)
      const cut = new THREE.Vector3(), bed = new THREE.Vector3(), lookV = new THREE.Vector3(), look = () => u.torch.getWorldPosition(lookV), before = typeof keloFocus !== 'undefined' ? keloFocus.fn : null;
      if (typeof setKeloFocus === 'function') setKeloFocus(look);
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
          if (b.down) weldLooseSparks(m.localToWorld(cut.set(tx, PLASMA_ON_SLATS - 0.03, tz)), m.localToWorld(bed.set(tx, 1.22, tz)).y);   // (down through the slats onto the water, as the jet blows them)
        }, 'Shade 5 lenses down. The arc screams through the steel.');
        u.arc.visible = false;
        wsGlowSet(u.arc, 0);
        wsClearSpray(m);
        await travel(PLASMA_HOME.x, PLASMA_HOME.z);
      } finally { watch(); u.arc.visible = false; wsGlowSet(u.arc, 0); wsClearSpray(m); if (typeof keloFocus !== 'undefined' && keloFocus.fn === look) keloFocus.fn = before; }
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
      u.plasmaPart = placeProduct(laid);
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
      await gloveDone(ctx);
      return true;
    }

// The MIG/TIG welder is the one on its cart in the Welding Studio (js/weldstudio.js draws it, js/welding.js works it):
// a multi-process machine, so vehicle fabrication is cut on the plasma table and welded there (js/shopmaker.js)
registerWorkshopMachine({ key: 'migtig', name: 'MIG/TIG welder', short: 'MIG/TIG welder', kind: 'cnc', floor: 1, stand: { x: -1.15, z: -16.52 }, skill: 'MIG and TIG welding' });

// Old saves (called once the save is loaded, js/main.js): a plasma cut or a hitch under way on Workshop floor 2, where both
// machines stood, goes on in the wing. He, or a vehicle, left where the table now stands: he is in the aisle in front of
// it, the vehicle on the north yard by the garage hall. Returns how many it moved
function plasmaMigrateSave() {
      const w = typeof workshopState === 'function' ? workshopState() : null, S = WORKSHOP_SITE, D = WORKSHOP_MACHINES.plasma;
      const list = w && Array.isArray(w.cycles) ? w.cycles.filter(c => c && /^(plasma|migtig)$/.test(c.key) && c.floor !== 1) : [];
      list.forEach(c => { c.floor = 1; });
      const under = (p, room) => Boolean(p) && Math.abs(p.x - S.x - D.at.x) < D.size.w / 2 + room && Math.abs(p.z - S.z - D.at.z) < D.size.d / 2 + room;
      let n = list.length;
      if (under(state.botPos, 0.35)) { state.botPos = { ...state.botPos, z: S.z + WS_WING.aisleZ }; state.targetPos = { x: state.botPos.x, z: state.botPos.z }; n++; }
      (state.vehicles || []).filter(v => Number.isFinite(v.x) && under(v, 0.6)).forEach(v => {
        const slots = [0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ x: GARAGE_HALL.x + GARAGE_HALL_BAYS[3 - i % 4].x, z: GARAGE_HALL.z + GARAGE_HALL.d / 2 + 9 + 10 * Math.floor(i / 4) }));
        Object.assign(v, slots.find(p => !state.vehicles.some(o => o !== v && Math.hypot(o.x - p.x, o.z - p.z) < 5)) || slots[0], { rotY: Math.PI / 2 }); n++;
      });
      return n;
    }
