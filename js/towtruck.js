// Kelo-bot-1 — js/towtruck.js
// Loaded after js/machinepark.js, before js/maintenance.js. A heavy tow truck (a "wrecker"), the machine
// maintenance.js sends for a broken-down vehicle away from the shop. Like the other heavy machines he asks
// for one at the Post Office, learns it (know-how, diesel) and parks it with the heavy machines.
// Built in metres at a heavy wrecker's real size, about 10 m long, 2.5 m wide and 3.75 m tall to its exhaust
// stacks (3.3 m to the light bar), with a 6.5 m wheelbase (steer axle to the middle of the tandem), then scaled to world units
// (1.6 a metre, HV_U, like the modern dump truck, dozer, grader and excavator in js/heavymodels.js); +x is
// forward. Three axles, a rotating recovery boom with its winch, and a hydraulic wheel-lift (underlift) at the
// back whose arm lowers, reaches under a vehicle's front wheels and lifts them clear (maintenance.js
// animates it, in the model's own metres).
const WRECKER_U = typeof HV_U === 'number' ? HV_U : 1.6;

const WRECKER_RE = /\b(tow ?truck|wrecker|recovery truck|rotator truck)\b/i;
const WRECKER_ASK = 'A heavy wrecker tow truck';   // (with a recovery boom and a wheel-lift: the model below)
// The wheel-lift arm's angles (radians about the truck's width axis): stowed folded up against the back (its
// reach slid in), lowered to the ground under the tyres, and lifting a towed vehicle's front wheels about
// 40 cm clear. `reach`: how far the inner arm slides out (model units)
const WRECKER_LIFT = { stowed: 1.35, down: -0.16, up: -0.05 };
const WRECKER_REACH = { in: -0.2, out: -1.4 };

function wreckerModel() {
      const red = 0xb91c1c, white = 0xf8fafc, dark = 0x1f2937, steel = 0x6b7280, chrome = 0xcbd5e1, amber = 0xf59e0b;
      const b = group();
      // Frame rails, three axles (steer, tandem drive) and fenders
      [-0.5, 0.5].forEach(z => b.add(at(mesh(new THREE.BoxGeometry(8.6, 0.32, 0.26), dark), -0.3, 0.95, z)));
      [3.55, -2.25, -3.6].forEach(x => [-1.04, 1.04].forEach(z => b.add(at(wheel(0.55, 0.42), x, 0.55, z))));
      [-1.12, 1.12].forEach(z => {
        b.add(at(mesh(new THREE.BoxGeometry(2.9, 0.1, 0.55), dark), -2.92, 1.24, z));
        const arch = mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.5, 16, 1, true, Math.PI / 2, Math.PI), red, { side: THREE.DoubleSide });
        arch.rotation.x = Math.PI / 2;
        b.add(at(arch, 3.55, 0.6, z));
      });
      // Cab (conventional nose ahead of it), windscreen, grille, lamps and the amber light bar on the roof
      b.add(at(mesh(new THREE.BoxGeometry(1.7, 1.95, 2.45), red, { metalness: 0.35, roughness: 0.4 }), 2.6, 2.15, 0));
      b.add(at(mesh(new THREE.BoxGeometry(1.5, 1.0, 2.2), red, { metalness: 0.35, roughness: 0.4 }), 4.15, 1.55, 0));
      b.add(at(mesh(new THREE.BoxGeometry(0.06, 0.75, 2.2), 0x0f172a, { metalness: 0.2, roughness: 0.1, transparent: true, opacity: 0.85 }), 3.46, 2.55, 0));
      [-1.23, 1.23].forEach(z => b.add(at(mesh(new THREE.BoxGeometry(1.0, 0.7, 0.04), 0x0f172a, { roughness: 0.1, transparent: true, opacity: 0.8 }), 2.75, 2.55, z)));
      for (let i = 0; i < 5; i++) b.add(at(mesh(new THREE.BoxGeometry(0.06, 0.05, 1.5), chrome, { metalness: 0.9, roughness: 0.2 }), 4.92, 1.2 + i * 0.14, 0));
      [-0.85, 0.85].forEach(z => {
        const lamp = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 14), 0xfffbeb, { emissive: 0xfef3c7, emissiveIntensity: 0.6 });
        lamp.rotation.z = Math.PI / 2;
        b.add(at(lamp, 4.92, 1.75, z));
      });
      b.add(at(mesh(new THREE.BoxGeometry(0.3, 0.14, 1.9), amber, { emissive: amber, emissiveIntensity: 0.5 }), 2.5, 3.2, 0));
      // twin exhaust stacks behind the cab, up to 3.75 m
      [-1.12, 1.12].forEach(z => b.add(at(mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.45, 10), chrome, { metalness: 0.9, roughness: 0.25 }), 1.62, 2.525, z)));
      b.add(at(mesh(new THREE.BoxGeometry(0.4, 0.06, 2.6), white), 4.15, 2.06, 0));                         // bumper line
      // Body: side toolboxes behind the cab, a deck, and the boom's turret at the back
      [-1.0, 1.0].forEach(z => b.add(at(mesh(new THREE.BoxGeometry(3.6, 0.9, 0.5), white, { metalness: 0.4, roughness: 0.35 }), -0.6, 1.55, z)));
      b.add(at(mesh(new THREE.BoxGeometry(4.4, 0.12, 2.3), steel, { metalness: 0.6, roughness: 0.5 }), -0.9, 1.14, 0));
      const turret = group();
      turret.add(mesh(new THREE.CylinderGeometry(0.6, 0.7, 1.1, 18), dark, { metalness: 0.5 }));
      turret.position.set(-1.5, 1.75, 0);
      b.add(turret);
      // The recovery boom (rotates on the turret; its extension slides inside it; the winch cable hangs from
      // its head). Stowed level over the deck, its head at the back of the body.
      const boom = group();
      const arm = mesh(new THREE.BoxGeometry(3.0, 0.42, 0.5), red, { metalness: 0.4, roughness: 0.4 });
      arm.position.set(-1.5, 0, 0);
      boom.add(arm);
      boom.add(at(mesh(new THREE.BoxGeometry(1.0, 0.3, 0.36), white, { metalness: 0.5 }), -2.8, 0, 0));   // extension, slid in
      const sheave = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.3, 14), steel, { metalness: 0.8 });
      sheave.rotation.x = Math.PI / 2;
      boom.add(at(sheave, -3.1, -0.05, 0));
      const cable = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 6), dark);
      boom.add(at(cable, -3.1, -0.5, 0));
      boom.position.set(-1.5, 2.55, 0);
      b.add(boom);
      // The wheel-lift: an arm hinged under the back of the frame, its crossbar and two L-shaped wheel cradles
      const lift = group();
      lift.add(at(mesh(new THREE.BoxGeometry(1.6, 0.22, 0.34), dark, { metalness: 0.6, roughness: 0.4 }), -0.8, 0, 0));
      const reach = group();
      reach.add(at(mesh(new THREE.BoxGeometry(1.2, 0.18, 0.28), steel, { metalness: 0.7, roughness: 0.35 }), -0.6, 0, 0));
      reach.add(at(mesh(new THREE.BoxGeometry(0.22, 0.2, 2.2), dark, { metalness: 0.6 }), -1.2, 0, 0));    // crossbar
      [-0.95, 0.95].forEach(z => {
        reach.add(at(mesh(new THREE.BoxGeometry(0.75, 0.12, 0.2), amber, { metalness: 0.5 }), -1.55, 0, z * 0.85));
        reach.add(at(mesh(new THREE.BoxGeometry(0.12, 0.25, 0.32), amber, { metalness: 0.5 }), -1.9, 0.1, z * 0.85));
      });
      reach.position.set(WRECKER_REACH.in, 0, 0);
      lift.add(reach);
      lift.position.set(-4.6, 0.75, 0);
      lift.rotation.z = -WRECKER_LIFT.stowed;   // (+x forward: the arm points back, so tipping it up is negative z)
      b.add(lift);
      // Rear lamps and the hitch plate
      [-1.0, 1.0].forEach(z => b.add(at(mesh(new THREE.BoxGeometry(0.06, 0.18, 0.3), 0xdc2626, { emissive: 0x7f1d1d, emissiveIntensity: 0.5 }), -4.62, 1.3, z)));
      // Inside: a seat and a steering wheel, where he sits on the left
      b.add(at(mesh(new THREE.BoxGeometry(0.55, 0.15, 0.55), dark), 2.4, 1.3, -0.45));
      const sw = mesh(new THREE.TorusGeometry(0.2, 0.03, 8, 20), dark);
      sw.rotation.y = Math.PI / 2;
      b.add(at(sw, 3.05, 1.85, -0.45));
      // to world units; the wheels' spin follows their scaled radius
      b.scale.setScalar(WRECKER_U);
      b.traverse(o => { if (o.userData && Number.isFinite(o.userData.wheelRadius)) o.userData.wheelRadius *= WRECKER_U; });
      return miniature(group(b), { seat: { x: 2.4 * WRECKER_U, y: 1.35 * WRECKER_U - KELO_SIT_OFFSET, z: -0.45 * WRECKER_U }, lift, liftReach: reach, boom, wrecker: true });
    }

// --- One of his vehicles: type, know-how (diesel), skill, model, parking, driving size, cab --------------
if (typeof VEHICLE_TYPES !== 'undefined' && !VEHICLE_TYPES.some(t => t.kind === 'wrecker')) {
  VEHICLE_TYPES.unshift({ kind: 'wrecker', re: WRECKER_RE, mode: 'land', speed: 1.9, scale: 1, seatY: 1.3 });
}
if (typeof GEAR_KNOWHOW !== 'undefined' && !GEAR_KNOWHOW.some(r => r.key === 'wrecker')) {
  GEAR_KNOWHOW.unshift({ key: 'wrecker', re: WRECKER_RE, label: 'a heavy tow truck', wiki: 'Tow truck', fuel: 'diesel',
    how: 'Back square up to the casualty, lower the wheel-lift under its front tyres, strap both wheels, lift them clear, take it out of gear and brakes off, then drive smoothly with wide turns: it swings behind you.' });
}
if (typeof SKILL_WORDS !== 'undefined') SKILL_WORDS.unshift({ kind: 'wrecker', re: WRECKER_RE, verb: 'driving', noun: 'tow truck' });
if (typeof ITEM_MODEL_RULES !== 'undefined') ITEM_MODEL_RULES.unshift([/\b(tow ?truck|wrecker|recovery truck|rotator truck)\b/, () => wreckerModel()]);
if (typeof DRV_WIDTH_M !== 'undefined') DRV_WIDTH_M.wrecker = 2.5;
if (typeof PARK_HEAVY !== 'undefined') PARK_HEAVY.add('wrecker');
if (typeof PARK_KIND_LEN !== 'undefined') PARK_KIND_LEN.wrecker = 16.4;   // (its drawn length, 10.25 m: too long for the west bays)
if (typeof CAB_SPECS !== 'undefined' && !CAB_SPECS.wrecker) CAB_SPECS.wrecker = { steer: 'wheel', ctrls: ['gear', 'boom'], dials: ['speed', 'rpm'], screen: 'basic', pedals: true };
