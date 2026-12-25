// Kelo-bot-1 — js/cabs.js
// Loaded after the vehicle files (vehicles.js, roadworks.js, the farm files). A working cab for every
// vehicle he drives, made in code: a steering wheel (or handlebars), levers and joysticks, pedals,
// analog dials whose needles move with the engine, and a small screen (a CanvasTexture) with the
// machine's own readouts. Each vehicle kind supplies a small spec (CAB_SPECS): which controls it has,
// which dials and readouts, and which control moves which part of the machine.
//   - A lever is tied to a value of the machine (the dump bed's angle, the excavator's boom, the grader's
//     moldboard...). When that value changes, the lever deflects with it and his hand goes to it, so he
//     is seen pushing the right control at the moment the machine does that thing; otherwise his hands
//     stay on the wheel (js/kelo-clips.js keloClipRideReach, wrapped here).
//   - The cab is built the first time it is needed (he rides it, or the camera comes close), so a yard
//     full of parked machines costs nothing; the screen redraws a few times a second only while he rides
//     (2/4/8 Hz on Low/Medium/High), the needles and levers are only rotated.
//   - Through his eyes (js/eyecam.js) the view tips down a little in a cab so the dash and the controls
//     are in sight.
// Seat-relative layout (x forward, y up, z to his right), measured from his seated body:
// his eyes sit about (0.1, 1.3, 0) from the seat point, his shoulders (0.06, 0.83, +-0.33).

const CAB_EYE = { x: 0.1, y: 1.3, z: 0 };
const CAB_NEAR = 16;                 // build and animate a parked cab when the camera is this close
const CAB_SCREEN_MS = { fast: 500, balanced: 250, high: 125 };
const CAB_DIALS = {
  speed: { label: 'km/h', max: 40, marks: [0, 10, 20, 30, 40] },
  rpm: { label: 'rpm x100', max: 30, marks: [0, 5, 10, 15, 20, 25, 30], red: 25 },
  fuel: { label: 'FUEL', max: 100, marks: [0, 50, 100], words: ['E', '½', 'F'], low: 15 },
  temp: { label: '°C', max: 120, min: 40, marks: [40, 80, 120], red: 105 },
  alt: { label: 'ALT m', max: 30, marks: [0, 10, 20, 30] },
  load: { label: 'LOAD t', max: 20, marks: [0, 5, 10, 15, 20] }
};
// What each control is tied to. get(m, v, rs) returns the value it follows; when the value moves the
// lever deflects (by `gain` per unit a second) and his hand goes to it.
const cabHyd = (key, prop, axis) => m => { const p = m.userData[key]; return p && p.isObject3D ? p[prop][axis] : 0; };
const CAB_CTRL = {
  gear: { label: 'GEAR', side: 'r', kind: 'shift' },
  dump: { label: 'BED', side: 'r', get: cabHyd('bed', 'rotation', 'z'), gain: 1.2 },
  boom: { label: 'BOOM', side: 'r', kind: 'stick', get: cabHyd('boom', 'rotation', 'z'), gain: 1.4 },
  swing: { label: 'SWING', side: 'l', kind: 'stick', get: cabHyd('house', 'rotation', 'y'), gain: 1.0 },
  mast: { label: 'TILT', side: 'r', get: cabHyd('mast', 'rotation', 'z'), gain: 2 },
  forks: { label: 'LIFT', side: 'r', get: cabHyd('carriage', 'position', 'y'), gain: 1.5 },
  chute: { label: 'CHUTE', side: 'r', get: cabHyd('chute', 'rotation', 'y'), gain: 1.2 },
  drum: { label: 'DRUM', side: 'r', kind: 'button', get: m => m.userData.drum ? 1 : 0 },
  blade: { label: 'BLADE', side: 'r', kind: 'stick', get: m => { const p = m.userData.blade; return p && p.isObject3D ? p.position.y + p.rotation.z : 0; }, gain: 3 },
  screed: { label: 'SCREED', side: 'r', get: cabHyd('screed', 'position', 'y'), gain: 3 },
  vibe: { label: 'VIB', side: 'r', kind: 'button', get: (m, v) => state.riding === v.id ? 1 : 0 },
  hitch: { label: 'HITCH', side: 'r', get: cabHyd('hitch', 'position', 'y'), gain: 3 },
  pto: { label: 'PTO', side: 'r', kind: 'button', get: (m, v) => state.riding === v.id && /plough|plow|disc|seed|mow|rake|bale|spray|tedd/i.test(state.moodTitle || '') ? 1 : 0 },
  header: { label: 'HEADER', side: 'r', kind: 'stick', get: cabHyd('header', 'position', 'y'), gain: 3 },
  burner: { label: 'BURNER', side: 'r', kind: 'button', get: m => (m.userData.flame && m.userData.flame.visible) ? 1 : 0 },
  collective: { label: 'COLL', side: 'l', get: m => m.userData.alt || 0, gain: 0.2 },
  throttle: { label: 'THR', side: 'r', kind: 'throttle' },
  // The motor grader's moldboard (js/grading.js keeps userData.grd)
  liftL: { label: 'L LIFT', side: 'l', get: m => m.userData.grd ? m.userData.grd.lift + m.userData.grd.bank * 3 : 0, gain: 1.6 },
  artic: { label: 'ARTIC', side: 'l', get: m => m.userData.grd ? m.userData.grd.artic : 0, gain: 3 },
  circle: { label: 'CIRCLE', side: 'r', get: m => m.userData.grd ? m.userData.grd.angle : 0, gain: 2 },
  tilt: { label: 'TILT', side: 'r', get: m => m.userData.grd ? m.userData.grd.tilt : 0, gain: 4 },
  liftR: { label: 'R LIFT', side: 'r', get: m => m.userData.grd ? m.userData.grd.lift - m.userData.grd.bank * 3 : 0, gain: 1.6 }
};
// Per vehicle kind: steer ('wheel', 'bars', 'stick' or none), controls, dials and the screen's readouts
const CAB_SPECS = {
  land: { steer: 'wheel', ctrls: ['gear'], dials: ['speed', 'rpm'], screen: 'basic', pedals: true },
  truck: { steer: 'wheel', ctrls: ['gear', 'dump'], dials: ['speed', 'rpm'], screen: 'truck', pedals: true },
  graintruck: { steer: 'wheel', ctrls: ['gear', 'dump'], dials: ['speed', 'rpm'], screen: 'truck', pedals: true },
  mixer: { steer: 'wheel', ctrls: ['gear', 'chute', 'drum'], dials: ['speed', 'rpm'], screen: 'basic', pedals: true },
  excavator: { steer: null, ctrls: ['swing', 'boom'], dials: ['rpm', 'temp'], screen: 'excavator', pedals: true },
  forklift: { steer: 'wheel', ctrls: ['forks', 'mast'], dials: ['speed'], screen: 'basic', pedals: true },
  dozer: { steer: null, ctrls: ['gear', 'blade'], dials: ['rpm', 'temp'], screen: 'basic', pedals: true },
  grader: { steer: 'wheel', ctrls: ['liftL', 'artic', 'circle', 'tilt', 'liftR', 'gear'], dials: ['rpm', 'temp'], screen: 'grader', pedals: true },
  soilroller: { steer: 'wheel', ctrls: ['gear', 'vibe'], dials: ['speed', 'rpm'], screen: 'roller', pedals: true },
  tandemroller: { steer: 'wheel', ctrls: ['gear', 'vibe'], dials: ['speed', 'rpm'], screen: 'roller', pedals: true },
  paver: { steer: 'wheel', ctrls: ['screed', 'gear'], dials: ['speed', 'temp'], screen: 'basic', pedals: true },
  farmtractor: { steer: 'wheel', ctrls: ['gear', 'hitch', 'pto'], dials: ['speed', 'rpm'], screen: 'basic', pedals: true },
  farmbigtractor: { steer: 'wheel', ctrls: ['gear', 'hitch', 'pto'], dials: ['speed', 'rpm'], screen: 'basic', pedals: true },
  farmcompact: { steer: 'wheel', ctrls: ['gear', 'hitch', 'pto'], dials: ['speed', 'rpm'], screen: 'basic', pedals: true },
  combine: { steer: 'wheel', ctrls: ['header', 'gear'], dials: ['speed', 'rpm'], screen: 'basic', pedals: true },
  kart: { steer: 'wheel', ctrls: [], dials: ['speed'], screen: null, pedals: true },
  bike: { steer: 'bars', ctrls: [], dials: [], screen: 'tiny' },
  snowmobile: { steer: 'bars', ctrls: [], dials: ['speed'], screen: null },
  boat: { steer: 'wheel', ctrls: ['throttle'], dials: ['speed', 'rpm'], screen: null },
  helicopter: { steer: 'stick', ctrls: ['collective'], dials: ['alt', 'speed'], screen: 'air' },
  plane: { steer: 'stick', ctrls: ['throttle'], dials: ['alt', 'speed', 'rpm'], screen: 'air' },
  balloon: { steer: null, ctrls: ['burner'], dials: ['alt'], screen: null }
};
function cabSpecFor(v) {
      const n = String(v.name || '');
      if (v.kind === 'boat') return /canoe|kayak|raft|row ?boat|paddle|sail/i.test(n) ? null : CAB_SPECS.boat;
      if (v.kind === 'scooter') return null;
      if (v.kind === 'bike') return /skateboard/i.test(n) ? null : CAB_SPECS.bike;
      if (v.kind === 'air') return /balloon/i.test(n) ? CAB_SPECS.balloon : /glider/i.test(n) ? { ...CAB_SPECS.plane, ctrls: [] } : CAB_SPECS.helicopter;
      if (CAB_SPECS[v.kind]) return CAB_SPECS[v.kind];
      const type = vehicleTypeFor(v.name);
      return type && type.mode === 'land' ? CAB_SPECS.land : null;
    }

// --- Shared materials and dial faces ---------------------------------------------------------------
const cabMats = {};
function cabMat(key) {
      if (cabMats[key]) return cabMats[key];
      const M = {
        dash: () => new THREE.MeshStandardMaterial({ color: 0x2a2e35, roughness: 0.7, metalness: 0.05 }),
        metal: () => new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.35, metalness: 0.8 }),
        black: () => new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.6 }),
        red: () => new THREE.MeshStandardMaterial({ color: 0xc81e1e, roughness: 0.45 }),
        yellow: () => new THREE.MeshStandardMaterial({ color: 0xf2b705, roughness: 0.45 }),
        blue: () => new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.45 }),
        needle: () => new THREE.MeshBasicMaterial({ color: 0xff5a1f }),
        bezel: () => new THREE.MeshStandardMaterial({ color: 0x3a3f47, roughness: 0.4, metalness: 0.6 }),
        lampOff: () => new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 }),
        lampOn: () => new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.2 })
      }[key];
      cabMats[key] = M();
      return cabMats[key];
    }
const cabDialFaces = {};
function cabDialFace(kind) {
      if (cabDialFaces[kind]) return cabDialFaces[kind];
      const d = CAB_DIALS[kind], c = document.createElement('canvas');
      c.width = c.height = 128;
      const g = c.getContext('2d'), min = d.min || 0;
      g.fillStyle = '#0b0e13'; g.beginPath(); g.arc(64, 64, 62, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#e5e7eb'; g.fillStyle = '#e5e7eb'; g.lineWidth = 3;
      const ang = f => -Math.PI / 2 - 2.2 + f * 4.4;   // 0..1 round the dial, from lower left over the top
      for (let i = 0; i <= 20; i++) {
        const a = ang(i / 20), r0 = i % 5 ? 50 : 44;
        g.beginPath(); g.moveTo(64 + Math.cos(a) * r0, 64 + Math.sin(a) * r0); g.lineTo(64 + Math.cos(a) * 56, 64 + Math.sin(a) * 56); g.stroke();
      }
      if (d.red) { g.strokeStyle = '#ef4444'; g.lineWidth = 6; g.beginPath(); g.arc(64, 64, 53, ang((d.red - min) / (d.max - min)), ang(1)); g.stroke(); }
      if (d.low) { g.strokeStyle = '#ef4444'; g.lineWidth = 6; g.beginPath(); g.arc(64, 64, 53, ang(0), ang(d.low / d.max)); g.stroke(); }
      g.font = 'bold 15px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f3f4f6';
      d.marks.forEach((v, i) => { const a = ang((v - min) / (d.max - min)); g.fillText(d.words ? d.words[i] : String(v), 64 + Math.cos(a) * 32, 64 + Math.sin(a) * 32); });
      g.font = 'bold 13px sans-serif'; g.fillStyle = '#fbbf24'; g.fillText(d.label, 64, 96);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      cabDialFaces[kind] = t;
      return t;
    }

// --- Building a cab --------------------------------------------------------------------------------
const _cabV = new THREE.Vector3(), _cabZ = new THREE.Vector3(0, 0, 1);
// Turn a flat part (its face is +z) toward his eyes
function cabFaceEye(o, x, y, z) {
      o.position.set(x, y, z);
      _cabV.set(CAB_EYE.x - x, CAB_EYE.y - y, CAB_EYE.z - z).normalize();
      o.quaternion.setFromUnitVectors(_cabZ, _cabV);
      return o;
    }
function cabBox(w, h, d, mat, x, y, z) {
      const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), cabMat(mat));
      o.position.set(x, y, z);
      return o;
    }
function cabSeatOf(m, v) {
      if (m.userData.seat) return m.userData.seat;
      const type = vehicleTypeFor(v.name);
      return { x: 0, y: type ? type.seatY : 0.6, z: 0 };
    }

function cabBuild(m, v) {
      const spec = cabSpecFor(v);
      m.userData.cab = spec ? { spec, ctrls: [], dials: [], screen: null, last: {}, hand: { l: null, r: null }, handUntil: { l: 0, r: 0 }, t0: 0, screenAt: 0 } : false;
      if (!spec) return;
      const cab = m.userData.cab, seat = cabSeatOf(m, v);
      const root = new THREE.Group();
      root.name = 'cab';
      root.position.set(seat.x, seat.y, seat.z);
      cab.root = root;
      const open = spec.steer === 'bars';
      // The dash: a panel ahead of him with the dials and the screen on it
      if (!open && spec.steer !== null || spec.dials.length > 1 || spec.screen) {
        const dash = typeof hvRBox === 'function' ? new THREE.Mesh(hvRBox(0.12, 0.26, 0.9, 0.05), cabMat('dash')) : cabBox(0.1, 0.26, 0.95, 'dash', 0.92, 0.8, 0);
        dash.position.set(0.92, 0.8, 0);
        dash.rotation.z = 0.35;
        dash.userData.cabDash = true;
        root.add(dash);
      }
      // Steering: the model's own wheel if it is within his reach, else a new one on a column
      if (spec.steer === 'wheel') {
        let wh = typeof keloSteeringWheelOf === 'function' ? keloSteeringWheelOf(m) : null;
        if (wh) {
          // (a wheel out of reach is moved to where his hands are; the column follows it)
          m.updateMatrixWorld(true);
          const p = m.worldToLocal(wh.getWorldPosition(new THREE.Vector3()));
          const far = Math.hypot(p.x - (seat.x + 0.55), p.y - (seat.y + 0.72), p.z - seat.z);
          if (far > 0.35) wh = null;
        }
        if (!wh) {
          const old = typeof keloSteeringWheelOf === 'function' ? keloSteeringWheelOf(m) : null;
          if (old) { old.userData.steeringWheel = false; old.visible = false; cab.hidWheel = old; }
          wh = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.026, 10, 40), cabMat('black'));
          wh.rotation.y = Math.PI / 2; wh.rotation.x = 0.5;
          wh.position.set(0.55, 0.72, 0);
          wh.userData.steeringWheel = true;
          [0, 2.2, -2.2].forEach(a => { const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.03, 0.014), cabMat('black')); spoke.position.set(Math.cos(a) * 0.085, Math.sin(a) * 0.085, 0); spoke.rotation.z = a; wh.add(spoke); });
          const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 12), cabMat('yellow'));
          hub.rotation.x = Math.PI / 2;
          wh.add(hub);
          root.add(wh);
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.42, 8), cabMat('dash'));
          col.position.set(0.72, 0.62, 0); col.rotation.z = 1.0;
          root.add(col);
          // The ride code turns every steering wheel with the front wheels (js/vehicles.js)
          if (typeof vehicleRideStates !== 'undefined' && vehicleRideStates.has(m)) vehicleRideStates.get(m).steering.push({ o: wh, base: wh.rotation.z });
          if (typeof keloWheelCache !== 'undefined') keloWheelCache.delete(m);
        }
        cab.wheel = wh;
        cab.madeWheel = wh.parent === root ? wh : null;
      } else if (spec.steer === 'bars') {
        const bars = new THREE.Group();
        bars.position.set(0.62, 0.75, 0);
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.62, 8), cabMat('metal'));
        bar.rotation.x = Math.PI / 2;
        bars.add(bar);
        [-1, 1].forEach(s => { const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.12, 8), cabMat('black')); grip.rotation.x = Math.PI / 2; grip.position.z = s * 0.27; grip.userData.cabGrip = true; bars.add(grip); });
        root.add(bars);
        cab.bars = bars;
      } else if (spec.steer === 'stick') {
        cab.ctrls.push(cabMakeCtrl(root, { id: 'stick', label: 'STICK', side: 'r', kind: 'stick' }, { x: 0.45, y: 0.42, z: 0.12 }, 0.32));
      }
      // Levers, joysticks and buttons: a bank either side of the wheel, buttons under the screen
      const slots = { l: 0, r: 0, bl: 0, br: 0 };
      spec.ctrls.forEach(id => {
        const c = CAB_CTRL[id];
        if (!c) return;
        const side = c.side === 'l' ? 'l' : 'r';
        const s = side === 'l' ? -1 : 1;
        let at;
        if (c.kind === 'button') { const k = 'b' + side; at = { x: 0.86, y: 0.74, z: s * (0.18 + slots[k] * 0.065) }; slots[k]++; }
        else if (c.kind === 'shift') at = { x: 0.3, y: 0.5, z: s * 0.4 };
        else if (c.kind === 'stick' && spec.steer === null) { at = { x: 0.42 + slots[side] * 0.1, y: 0.52, z: s * 0.34 }; slots[side]++; }
        else { at = { x: 0.6 - slots[side] * 0.02, y: 0.68, z: s * (0.26 + slots[side] * 0.065) }; slots[side]++; }
        cab.ctrls.push(cabMakeCtrl(root, { id, ...c }, at, c.kind === 'shift' ? 0.24 : 0.17));
      });
      // Pedals: throttle on the right, brake beside it
      if (spec.pedals) {
        cab.pedals = [0.08, -0.08].map(z => { const p = new THREE.Group(); p.position.set(0.9, -0.55, z); const pad = cabBox(0.04, 0.16, 0.07, 'black', 0, 0.08, 0); p.add(pad); root.add(p); return p; });
      }
      // Dials, left of the screen
      spec.dials.forEach((kind, i) => {
        const g = new THREE.Group();
        const zz = open ? -0.06 + i * 0.12 : -0.12 - i * 0.15;
        cabFaceEye(g, open ? 0.64 : 0.85, open ? 0.82 : 0.9, zz);
        const face = new THREE.Mesh(new THREE.CircleGeometry(0.06, 28), new THREE.MeshBasicMaterial({ map: cabDialFace(kind) }));
        g.add(face);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.006, 6, 28), cabMat('bezel'));
        g.add(rim);
        const needle = new THREE.Group();
        const n = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.048, 0.002), cabMat('needle'));
        n.position.set(0, 0.022, 0.003);
        needle.add(n);
        needle.position.z = 0.002;
        g.add(needle);
        root.add(g);
        cab.dials.push({ kind, needle, shown: 0 });
      });
      // The screen: a CanvasTexture redrawn while he rides
      if (spec.screen) {
        const tiny = spec.screen === 'tiny';
        const c = document.createElement('canvas');
        c.width = tiny ? 128 : 256; c.height = tiny ? 80 : 160;
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        const w = tiny ? 0.09 : 0.27, h = tiny ? 0.056 : 0.17;
        const g = new THREE.Group();
        cabFaceEye(g, tiny ? 0.64 : 0.84, tiny ? 0.84 : 0.95, tiny ? 0 : 0.3);
        g.add(new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, h + 0.02, 0.012), cabMat('bezel')));
        const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
        glass.position.z = 0.007;
        g.add(glass);
        root.add(g);
        cab.screen = { canvas: c, ctx: c.getContext('2d'), tex, kind: spec.screen };
        cabDrawScreen(m, v, cab, null);
      }
      // A road machine's two old fixed sticks (js/roadworks.js rwCab) give way to the working controls
      m.traverse(o => { if (o.userData && o.userData.cabStickPlaceholder) o.visible = false; });
      root.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
      const host = m.userData.house;
      if (host) {
        root.position.set(seat.x - host.position.x, seat.y - host.position.y, seat.z - host.position.z);
        host.add(root);
      } else {
        m.add(root);
      }
    }

// One lever, joystick, button or gear shift: a pivot at its base, a rod, a knob
function cabMakeCtrl(root, c, at, len) {
      const pivot = new THREE.Group();
      pivot.position.set(at.x, at.y, at.z);
      const ctrl = { id: c.id, c, pivot, len, deflect: 0, last: null, active: 0, knob: null, hand: at.z < 0 ? 'r' : 'l' };
      if (c.kind === 'button') {
        const base = cabBox(0.05, 0.02, 0.05, 'bezel', 0, 0, 0);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 12), cabMat('lampOff'));
        cap.position.y = 0.018;
        pivot.add(base, cap);
        pivot.rotation.z = 0.5;
        ctrl.knob = cap;
      } else {
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.012, len, 8), cabMat('metal'));
        rod.position.y = len / 2;
        const knobMat = c.kind === 'stick' ? 'black' : c.kind === 'shift' || c.kind === 'throttle' ? 'black' : /LIFT/.test(c.label) ? 'yellow' : /CIRCLE|SWING/.test(c.label) ? 'blue' : 'red';
        const knob = c.kind === 'stick'
          ? new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.09, 10), cabMat(knobMat))
          : new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 8), cabMat(knobMat));
        knob.position.y = len + (c.kind === 'stick' ? 0.04 : 0.01);
        const boot = cabBox(0.06, 0.02, 0.06, 'black', 0, 0, 0);
        boot.userData.cabBootPlaceholder = true;
        pivot.add(boot, rod, knob);
        ctrl.knob = knob;
      }
      root.add(pivot);
      return ctrl;
    }

// --- The screen ------------------------------------------------------------------------------------
function cabGearText(kmh, dir) {
      if (kmh < 0.3) return 'N';
      return (dir < 0 ? 'R' : 'F') + Math.min(6, 1 + Math.floor(kmh / 4));
    }
function cabDrawScreen(m, v, cab, vals) {
      const S = cab.screen, g = S.ctx, W = S.canvas.width, H = S.canvas.height;
      g.fillStyle = '#05140c'; g.fillRect(0, 0, W, H);
      if (!vals) {
        g.fillStyle = '#14532d'; g.font = `bold ${Math.round(H / 7)}px monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('ENGINE OFF', W / 2, H / 2);
        S.tex.needsUpdate = true;
        return;
      }
      g.textAlign = 'left'; g.textBaseline = 'top';
      if (S.kind === 'tiny') {
        g.fillStyle = '#86efac'; g.font = 'bold 30px monospace'; g.fillText(vals.kmh.toFixed(1), 8, 10);
        g.font = '14px monospace'; g.fillText('km/h', 8, 50); g.fillText(`${Math.round(vals.trip)} m`, 64, 50);
        S.tex.needsUpdate = true;
        return;
      }
      const row = (y, label, val, col = '#86efac') => { g.fillStyle = '#4ade80'; g.font = '13px monospace'; g.fillText(label, 8, y); g.fillStyle = col; g.font = 'bold 17px monospace'; g.fillText(val, 92, y - 2); };
      // header: the machine and the gear
      g.fillStyle = '#16a34a'; g.fillRect(0, 0, W, 20);
      g.fillStyle = '#04110a'; g.font = 'bold 13px monospace';
      g.fillText(String(v.kind).toUpperCase().slice(0, 12), 6, 3);
      g.textAlign = 'right'; g.fillText(`${vals.gear}  ${Math.round(vals.rpm)} rpm`, W - 6, 3); g.textAlign = 'left';
      if (S.kind === 'grader' && m.userData.grd) {
        const d = m.userData.grd, deg = r => `${Math.round(r * 180 / Math.PI)}°`;
        const edge = (typeof gradeEdgeCm === 'function') ? gradeEdgeCm(m) : 0;
        row(26, 'BLADE', d.mode.toUpperCase(), d.mode === 'cut' ? '#fde047' : '#86efac');
        row(46, 'EDGE', `${edge > 0 ? '+' : ''}${edge} cm`, edge < 0 ? '#fde047' : '#86efac');
        row(66, 'ANGLE', deg(d.angle));
        row(86, 'SLOPE', `${(Math.tan(d.bank) * 100).toFixed(1)} %`);
        row(106, 'TILT', deg(d.tilt));
        row(126, 'ARTIC', deg(d.artic));
        // a plan view of the moldboard on the circle, with the windrow coming off the trailing end
        const cx = 206, cy = 70;
        g.strokeStyle = '#166534'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, 30, 0, Math.PI * 2); g.stroke();
        g.strokeStyle = d.mode === 'cut' ? '#fde047' : '#86efac'; g.lineWidth = 5; g.beginPath();
        const ax = Math.sin(d.angle) * 40, ay = Math.cos(d.angle) * 40;
        g.moveTo(cx - ay, cy - ax); g.lineTo(cx + ay, cy + ax); g.stroke();
        if (d.load > 0.05) { g.fillStyle = '#a16207'; for (let i = 0; i < Math.round(d.load * 6); i++) g.fillRect(cx + ay * 0.9 + 4 + i * 3, cy + ax + 2 + i * 4, 4, 4); }
        g.fillStyle = '#4ade80'; g.font = '12px monospace'; g.fillText(`${vals.kmh.toFixed(1)} km/h`, 162, 112);
        g.fillText(`pass ${d.pass || '-'}`, 162, 128);
        cabFuelBar(g, 162, 144, 86, vals.fuel);
      } else {
        row(28, 'SPEED', `${vals.kmh.toFixed(1)} km/h`);
        const extra = cabScreenExtra(m, v, S.kind);
        if (extra) row(52, extra[0], extra[1], '#fde047');
        row(76, 'TEMP', `${Math.round(vals.temp)} °C`);
        row(100, 'HOURS', `${(vals.hours || 0).toFixed(1)} h`);
        g.fillStyle = '#4ade80'; g.font = '13px monospace'; g.fillText('FUEL', 8, 126);
        cabFuelBar(g, 92, 128, 150, vals.fuel);
      }
      S.tex.needsUpdate = true;
    }
function cabFuelBar(g, x, y, w, fuel) {
      g.strokeStyle = '#4ade80'; g.lineWidth = 1; g.strokeRect(x, y, w, 12);
      const f = Math.max(0, Math.min(100, Number(fuel) || 0)) / 100;
      g.fillStyle = f < 0.15 ? '#ef4444' : '#22c55e'; g.fillRect(x + 1, y + 1, (w - 2) * f, 10);
    }
function cabScreenExtra(m, v, kind) {
      const u = m.userData;
      if (kind === 'truck') return ['BED', u.bed ? `${Math.round(u.bed.rotation.z * 180 / Math.PI)}°  load ${v.load ? 'yes' : 'none'}` : '-'];
      if (kind === 'excavator') return ['BOOM', u.boom ? `${Math.round(-u.boom.rotation.z * 180 / Math.PI)}°  swing ${Math.round((u.house ? u.house.rotation.y : 0) * 180 / Math.PI)}°` : '-'];
      if (kind === 'roller') return ['VIB', state.riding === v.id ? 'ON  2 passes' : 'OFF'];
      if (kind === 'air') return ['ALT', `${Math.round((u.alt || 0) / 1.6)} m`];
      return null;
    }

// --- Every frame -----------------------------------------------------------------------------------
function cabWheelBack(m, cab, glb) {
      const o = cab.hidWheel, rs = typeof vehicleRideStates !== 'undefined' && vehicleRideStates.get(m);
      o.visible = glb; o.userData.steeringWheel = glb;
      if (rs && !rs.steering.some(s => s.o === o)) rs.steering.push({ o });
      delete m.userData.keloCab;   // (his hands were hung on the other one)
    }
const _cabW = new THREE.Vector3(), _cabHandL = new THREE.Vector3(), _cabHandR = new THREE.Vector3();
let cabLastNow = 0;
function cabFrame(now) {
      const dt = cabLastNow ? Math.min(0.1, Math.max(0, (now - cabLastNow) / 1000)) : 1 / 60;
      cabLastNow = now;
      if (!state.vehicles || !state.vehicles.length || typeof camera === 'undefined' || !camera) return;
      for (const v of state.vehicles) {
        const m = vehicleMeshes[v.id];
        if (!m || !m.parent) continue;
        const riding = state.riding === v.id;
        const near = riding || camera.position.distanceToSquared(m.position) < CAB_NEAR * CAB_NEAR;
        // (built as he walks up to it, not in the frame he gets in: that one has enough to do)
        if (m.userData.cab === undefined) { if (!near && !(keloGroup && keloGroup.position.distanceToSquared(m.position) < CAB_NEAR * CAB_NEAR)) continue; cabBuild(m, v); if (!riding) return; }
        const cab = m.userData.cab;
        if (!cab) continue;
        // (a Blender cab has its own wheel, levers, pedals and dash: the code-made ones, and js/cabdetail.js's,
        // would sit inside it as duplicates)
        const glb = cabGlbInterior(m);
        if (glb !== Boolean(cab.glb) && !(cab.hidWheel && riding && typeof keloCabBoarding === 'function' && keloCabBoarding())) {
          cab.glb = glb;
          if (cab.madeWheel) cab.madeWheel.userData.steeringWheel = !glb;
          // (the wheel hidden for the made one is the one the file's hangs on: hidden still, he held nothing in both older tractors)
          if (cab.hidWheel) cabWheelBack(m, cab, glb);
          if (typeof keloWheelCache !== 'undefined') keloWheelCache.delete(m);
        }
        cab.root.visible = near && !glb;
        if (!near) continue;
        cabUpdate(m, v, cab, riding, dt, now);
      }
    }

// A Blender cab with its own controls (js/vehicleglb.js anchors with an H-point; the GLB can load after the
// code-made cab is built). His hands and feet there are js/kelo-cab.js's.
function cabGlbInterior(m) {
      // (a finished build, the ultralight, has them deeper: as js/kelo-cab.js found them. Missed here, a second cockpit stood in its
      // own, and his hands went to that one's levers, 40 cm off the stick the whole flight)
      if (m.userData.fixedWing && typeof keloCabOf === 'function') return Boolean(keloCabOf(m));
      // (the balloon has a place to stand and no seat: a second burner lever hung in its basket, and as it rose his hand left the vent line for that, 80 cm off, 1.5 s: BUG-571)
      const w = m.userData.keloCab ? m.userData.keloCab.model : m.userData.anchors ? m : (m.children || []).find(c => c.userData && c.userData.anchors);
      return Boolean(w && w.userData.anchors && (w.userData.anchors.hpoint || w.userData.anchors.stand) && !w.userData.cabDrawn);   // (cabDrawn: marks on a cab drawn in code, js/heavymodels.js hvCabMarks: its wheel and dash stay)
    }

function cabUpdate(m, v, cab, riding, dt, now) {
      const rs = typeof vehicleRideStates !== 'undefined' ? vehicleRideStates.get(m) : null;
      const acc = rs ? rs.acc : 0;
      // (speed from the real clock: the ride state's step is capped at 0.1 s, which overstates it on slow frames)
      const realDt = cab.lastT ? Math.min(1, (now - cab.lastT) / 1000) : 0;
      if (realDt > 0) {
        const fx = Math.cos(m.rotation.y), fz = -Math.sin(m.rotation.y);
        const along = cab.lastP ? ((m.position.x - cab.lastP.x) * fx + (m.position.z - cab.lastP.z) * fz) : 0;
        cab.spd = dampTo(cab.spd || 0, Math.abs(along) > 6 ? 0 : along / realDt, 6, realDt);
      }
      cab.lastT = now; cab.lastP = cab.lastP || { x: 0, z: 0 }; cab.lastP.x = m.position.x; cab.lastP.z = m.position.z;
      const speed = cab.spd || 0;
      if (riding && !cab.t0) { cab.t0 = now; cab.trip = 0; }
      if (!riding) cab.t0 = 0;
      const on = riding;
      const kmh = Math.abs(speed) / (typeof RW_UNITS_PER_M === 'number' ? RW_UNITS_PER_M : 1.6) * 3.6;
      if (on) cab.trip = (cab.trip || 0) + Math.abs(speed) * dt / 1.6;
      const working = m.userData.grd && m.userData.grd.mode === 'cut' ? 1 : 0;
      const rpmGoal = on ? 800 + Math.min(1, kmh / 12) * 1100 + Math.max(0, acc) * 160 + working * 350 : 0;
      cab.rpm = dampTo(cab.rpm || 0, rpmGoal, on ? 3 : 1.5, dt);
      const tempGoal = on ? 86 + working * 6 : 40;
      cab.temp = dampTo(cab.temp || 40, tempGoal, on ? 0.08 : 0.02, dt);
      const vals = { kmh, rpm: cab.rpm, temp: cab.temp, fuel: Number(v.fuel) || 0, gear: on ? cabGearText(kmh, speed) : 'P', alt: (m.userData.alt || 0) / 1.6, trip: cab.trip || 0, hours: (Number(v.wear) || 0) / 10, load: v.load ? 8 : 0 };
      // Needles
      cab.dials.forEach(d => {
        const D = CAB_DIALS[d.kind], min = D.min || 0;
        const val = d.kind === 'speed' ? kmh : d.kind === 'rpm' ? cab.rpm / 100 : d.kind === 'fuel' ? vals.fuel : d.kind === 'temp' ? cab.temp : d.kind === 'alt' ? vals.alt : vals.load;
        const f = Math.max(0, Math.min(1, (val - min) / (D.max - min)));
        d.shown = dampTo(d.shown, f, 6, dt);
        d.needle.rotation.z = 2.2 - d.shown * 4.4;
      });
      // Pedals: throttle down with the speed and the push, brake when slowing hard
      if (cab.pedals) {
        cab.pedals[0].rotation.z = dampTo(cab.pedals[0].rotation.z, on ? -Math.min(0.45, kmh * 0.03 + Math.max(0, acc) * 0.1) : 0, 8, dt);
        cab.pedals[1].rotation.z = dampTo(cab.pedals[1].rotation.z, on && acc < -0.6 ? -0.35 : 0, 8, dt);
      }
      // Handlebars turn with the steering
      if (cab.bars && rs) cab.bars.rotation.y = rs.steer * 1.2;
      // Levers follow what they move; his hand goes to whichever just moved
      let dirFlip = false;
      if (on && cab.lastSpeedSign !== undefined && Math.abs(speed) > 0.15 && Math.sign(speed) !== cab.lastSpeedSign) dirFlip = true;
      if (Math.abs(speed) > 0.15) cab.lastSpeedSign = Math.sign(speed);
      const justIn = on && now - cab.t0 < 1400;
      cab.ctrls.forEach(ct => {
        const c = ct.c;
        let want = 0, busy = false;
        if (c.kind === 'shift') {
          busy = justIn || dirFlip || (ct.flipUntil && now < ct.flipUntil);
          if (dirFlip) ct.flipUntil = now + 900;
          want = busy ? (speed < 0 ? 0.6 : -0.6) : (on ? (speed < -0.1 ? 0.5 : speed > 0.1 ? -0.5 : 0) : 0);
        } else if (c.kind === 'throttle') {
          want = on ? -Math.min(0.7, kmh * 0.04) : 0;
        } else if (ct.id === 'stick') {
          // (an aircraft's stick follows its bank and pitch, js/aircockpit.js cabAirStick)
          const air = typeof cabAirStick === 'function' && typeof flyKindOf === 'function' && flyKindOf(v) ? cabAirStick(m, v) : null;
          const lat = air ? air.lat : rs ? rs.steer : 0;
          want = lat;
          ct.pivot.rotation.x = on ? -lat * 0.8 : 0;
          if (air) ct.pivot.rotation.z = on ? -air.lon * 0.5 : 0;
          busy = on;
        } else if (c.get) {
          const val = c.get(m, v, rs);
          if (ct.last === null) ct.last = val;
          const rate = (val - ct.last) / Math.max(dt, 1e-3);
          ct.last = val;
          if (c.kind === 'button') {
            ct.knob.material = cabMat(val ? 'lampOn' : 'lampOff');
            if (val && !ct.was) ct.pressUntil = now + 700;
            ct.was = val;
            busy = ct.pressUntil && now < ct.pressUntil;
            ct.knob.position.y = busy ? 0.008 : 0.018;
            want = 0;
          } else {
            want = Math.max(-0.6, Math.min(0.6, rate * (c.gain || 1)));
            if (Math.abs(rate) > 0.015) { busy = true; ct.holdUntil = now + 500; }
            else busy = ct.holdUntil && now < ct.holdUntil;
          }
        }
        if (c.kind !== 'button' && ct.id !== 'stick') {
          ct.deflect = dampTo(ct.deflect, want, 10, dt);
          ct.pivot.rotation.z = -ct.deflect;
        }
        ct.active = on && busy ? now : ct.active;
      });
      // His hands: on the wheel unless a control is in use on that side ('l'/'r' are his two arms:
      // keloLeftArm hangs on the vehicle's +z side, so a control on -z is reached with keloRightArm)
      if (riding) cab.hand.l = cab.hand.r = null;
      if (riding && !cab.glb) {
        ['l', 'r'].forEach(side => {
          let best = null;
          cab.ctrls.forEach(ct => { if (ct.hand === side && ct.active && now - ct.active < 450 && (!best || ct.active > best.active)) best = ct; });
          // no wheel to hold: a hand rests on its side's stick
          if (!best && !cab.wheel && !cab.bars) best = cab.ctrls.find(ct => ct.hand === side && ct.c.kind !== 'button') || null;
          if (best) {
            best.knob.updateMatrixWorld(true);
            const p = (side === 'l' ? _cabHandL : _cabHandR).setFromMatrixPosition(best.knob.matrixWorld);
            p.y += best.c.kind === 'button' ? 0.035 : 0.02;
            cab.hand[side] = p;
          }
        });
        if (cab.bars) {
          cab.bars.updateMatrixWorld(true);
          cab.hand.l = cab.hand.l || cab.bars.localToWorld(_cabHandL.set(0, 0, 0.27));
          cab.hand.r = cab.hand.r || cab.bars.localToWorld(_cabHandR.set(0, 0, -0.27));
        }
      }
      // The screen, a few times a second while he rides
      if (cab.screen) {
        const every = CAB_SCREEN_MS[typeof graphicsLevel === 'string' ? graphicsLevel : 'balanced'] || 250;
        if (on && now - cab.screenAt > every) { cab.screenAt = now; cabDrawScreen(m, v, cab, vals); cab.screenOn = true; }
        else if (!on && cab.screenOn) { cab.screenOn = false; cabDrawScreen(m, v, cab, null); }
      }
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(cabFrame);

// The cab he is riding in now (for the eye camera), or null
function cabRiding() {
      if (!state.riding) return null;
      const m = vehicleMeshes[state.riding];
      return m && m.userData.cab ? m.userData.cab : null;
    }

// His hands: the drive clip holds the wheel (js/kelo-clips.js); a control in use takes that hand. It goes over to it, and
// back, in CAB_HAND_MS: set there at once, it went 32 cm in a frame (the low-loader's lever, live, BUG-195)
const CAB_HAND_MS = 450;
// A hand's way between the two, kept with the cab: h.k 0 on the wheel, 1 on the control; h.at the control's place in the
// vehicle's own frame (he lets go of it there). Sets `out`, or gives null when there is neither
function cabHandWay(h, wheel, control, mesh, dt, out) {
      if (control) h.at = mesh.worldToLocal((h.at || new THREE.Vector3()).copy(control));
      // (just in the seat, or no wheel to come from: there already)
      if (h.k === undefined || !wheel || !h.at) h.k = control ? 1 : 0;
      else h.k = Math.max(0, Math.min(1, h.k + (control ? dt : -dt) / CAB_HAND_MS));
      if (h.k === 0) return wheel ? out.copy(wheel) : null;
      const e = h.k * h.k * (3 - 2 * h.k);
      mesh.localToWorld(out.copy(h.at));
      return wheel ? out.lerp(wheel, 1 - e) : control ? out : null;
    }
if (typeof keloClipRideReach === 'function') {
  const cabBaseRideReach = keloClipRideReach;
  const cabReachOut = { l: null, r: null, ol: null, or: null }, cabReachAt = { l: new THREE.Vector3(), r: new THREE.Vector3() };
  keloClipRideReach = function () {
      const base = cabBaseRideReach();
      const cab = cabRiding();
      if (!cab || !cab.hand) return base;
      const cur = keloClip.cur, mesh = vehicleMeshes[state.riding];
      if (!cur || cur.A.name !== 'drive' || cur.phase !== 'loop') { cab.handWay = null; return base; }
      if (!cab.handWay && !cab.hand.l && !cab.hand.r) return base;
      const W = cab.handWay || (cab.handWay = { l: { k: 0 }, r: { k: 0 }, step: null }), step = typeof keloSim !== 'undefined' ? keloSim.step : 0;
      // (once a frame, however often it is asked for: by the steps the game ran)
      const dt = W.step === null ? 0 : Math.min(100, (step - W.step) * KELO_SIM_H * 1000);
      W.step = step;
      for (const s of ['l', 'r']) {
        const w = base && base[s], q = cabHandWay(W[s], w, cab.hand[s], mesh, dt, cabReachAt[s]);
        cabReachOut[s] = q; cabReachOut['o' + s] = q && W[s].k === 0 ? base['o' + s] || null : null;
      }
      if (!cab.hand.l && !cab.hand.r && W.l.k === 0 && W.r.k === 0) cab.handWay = null;
      return cabReachOut.l || cabReachOut.r ? cabReachOut : null;
    };
}
