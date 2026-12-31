// Kelo-bot-1 — js/insidecam.js
// Loaded after followrig.js. "Inside": a view in the cabin with him, beside Follow, Explore and Eyes (Jeremiah, 2026-12-31: "For the helicopters
// and train allow for a another camera view inside with Kelo as well as the others", BUG-773).
//   - The button in the camera bar and the key I are there only while he is aboard one of INSIDE_CABINS.
//   - The lens stands at a spot in the cabin's own frame (it rides, climbs and leans with it: no lag, no shake) and looks at him, his hands and
//     the window behind him. A drag, the arrow keys or the joystick turn it on its spot; let go, it comes back to him. Wheel and pinch move it
//     along its own line, nearer to him and further off: every point of that line is clear of walls, seats and roof (tests/inside-view.test.js).
//   - When he gets out it goes out after him (`out`, never through a wall that is not glass) and the view before takes over from there.
// Another closed vehicle is one more line in INSIDE_CABINS. All in the cabin's own frame, in units (1.6 a metre):
//   id, name    'the train'
//   aboard()    null, or { key, frame (an Object3D), and what spot() and out() need }; a new key: he sits elsewhere, a new frame: another car
//   root()      where he is (the world's frame): what the vehicle carries him by, of this same frame
//   box         the room the lens may be in: [x0, x1, y0, y1, z0, z1], a hand's breadth inside the walls
//   dome        (a bubble) { c: [x, y, z], r: [x, y, z] }: inside this as well
//   solids(c)   what stands in there: boxes [x0, x1, y0, y1, z0, z1] (seat backs, poles, a panel)
//   glass       which sides one looks out through, and only through which the lens may leave
//   spot(c)     { near, at, far }: the lens's line, nearest to him first
//   out(c)      the way out after him, points
//   order(o)    (if there is one) in which turn its parts are drawn, 0 first: what stands before the rest first, and what is dear and mostly hidden last
//   shell(o)    (if there is one) parts nobody in there sees, the outside behind its lining: not drawn while the lens is in, but they throw their shadow
//   fill        (if there is one) { material's name: share }: the daylight the lining throws back into the cabin, only while the lens is in there (from outside
//               it stays as it is); by the sky's light, so none at night
//   back(P, T)  (if there is one) he is out and the lens has come out after him: his trip's own view goes on from here (P, T: the lens and what it looks at)
//   cut         true: with him still aboard the view before comes back with a cut (between here and there is only the wall)
//   fov         the picture's height in degrees, on a wide screen

const INSIDE_FOV_WIDE = 52;      // on a tall narrow screen the picture is at least so many degrees wide
const INSIDE_BACK_MS = 5000;     // let go for so long, it looks at him again
const INSIDE_HEAD = 0.95;        // never nearer to the middle of his head
const INSIDE_OUT_SPEED = 6.5;    // units a second at most, to another seat and on its way out after him
const INSIDE_BEHIND = 1.9;       // so far behind him, over the ground, on that way
const INSIDE_OUT_S = 5;       // but for so long at most: then the view before has him anyway
const INSIDE_GONE = 45;          // farther than this from the middle of what he was in: no way out after him, the view before at once
const INSIDE_LOOK_UNDER = 0.42;  // it looks so far under the middle of his head: head, hands and window in the picture

const INSIDE_CABINS = [
  {
    // js/gearmodels.js helicopterModel: a Robinson R22, he flies from the right seat (+z)
    id: 'helicopter', name: 'the helicopter', fov: 82,
    aboard() {
      if (!state.riding || typeof vehicleMeshes === 'undefined') return null;
      const v = (state.vehicles || []).find(o => o.id === state.riding), m = vehicleMeshes[state.riding];
      if (!v || !m || typeof cabdKind !== 'function' || v.kind !== 'air' || cabdKind(v) !== 'helicopter' || (m.userData && m.userData.fixedWing)) return null;
      if (typeof keloCabBoarding === 'function' && keloCabBoarding()) return null;
      return { key: 'heli:' + v.id, frame: m };
    },
    root: () => keloGroup.position,
    box: [0.1, 1.9, 1.9, 3.2, -0.75, 0.75],
    dome: { c: [0.32, 1.84, 0], r: [1.7, 1.46, 0.86] },
    solids: () => [[-0.6, 0.0, 0, 3.2, -0.9, 0.9]],
    glass: ['front', 'left', 'right'],
    fill: { paint_lining: 0.30, seat: 0.34, seat_passenger: 0.34, seat_web: 0.3, console_grey: 0.3, black: 0.3, rubber: 0.25, frame_dark: 0.3 },
    // (seats and sticks, then the lining behind them. Nobody in there sees the outside's paint; and on Low its clear panes are left out: near nothing to see, a tenth of the frame)
    order: o => (o.material.name === 'paint_lining' ? 2 : 0),
    shell: o => (/^paint_(blue|white)$/.test(o.material.name) && !/otor/.test(o.parent.name + o.name)) || (o.material.name === 'glass' && typeof graphicsLevel === 'string' && graphicsLevel === 'fast'),
    // (Jeremiah on this place, 2026-12-31: "Yes". The panel slopes so that its dials show from here, tools/blender/vehicles/helicopter.py)
    spot: () => ({ near: [1.1, 2.62, -0.3], at: [1.42, 2.52, -0.42], far: [1.56, 2.45, -0.44] }),
    // (by the windscreen and round to his door's side, under the rotor: there Follow stands as he climbs out. Off the other side it swung half round him in 0.8 s)
    out: () => [[2.7, 2.9, -0.5], [4.2, 3.3, 1.8], [3.6, 3.4, 4.6], [2.2, 3.4, 6.2]]
  },
  {
    // js/latrain.js laBuildCar: the car's frame, y = 0 the top of the rail. He sits by the aisle; the lens stands across it, over the seats on the other side
    id: 'train', name: 'the train', fov: 62,
    aboard() {
      if (typeof laTrip === 'undefined' || !laTrip.train || !laTrip.cam || !laTrip.camAt || typeof indoorTrip === 'undefined' || !indoorTrip.active) return null;
      const seat = laTrip.seat || laTrip.camAt.seat, car = laTrip.train.cars[laTrip.camAt.car]; if (!seat || !car) return null;
      const h = car.group.worldToLocal(insideTmp.h.set(indoorTrip.pos.x, indoorTrip.pos.y, indoorTrip.pos.z));
      if (Math.abs(h.z) > LA_CAR.w / 2 - 0.1 || Math.abs(h.x) > LA_CAR.len / 2) return null;   // (on the platform still, or again)
      return { key: 'train:' + laTrip.camAt.car + ':' + seat.x + ':' + seat.z, frame: car.group, seat, door: laTrip.camAt.door, side: laTrip.camAt.side };
    },
    root: () => indoorTrip.pos,
    // (seats, then the walls' panels and all that stands before them, the floor last: its shade costs the most)
    order(o) { const M = laTrainMaterials(), m = o.material; return o.isInstancedMesh ? (/seat_far/.test(o.name) ? 1 : 0) : m === M.trim ? 1 : m === M.floor ? 9 : 2; },
    shell(o) { const M = laTrainMaterials(), m = o.material; return m === M.body || m === M.stripe || m === M.roof || m === M.under || m === M.bogie || m === M.wheel; },
    get box() { const C = LA_CAR; return [-C.len / 2 + 0.6, C.len / 2 - 0.6, C.floor + 1.0, C.floor + C.inside - 0.75, -C.w / 2 + 0.35, C.w / 2 - 0.35]; },
    solids(c) {
      const C = LA_CAR, F = C.floor, out = [];
      for (const d of [-C.doorX, C.doorX]) for (const o of [-1, 1]) out.push([d + o * 1.45 - 0.04, d + o * 1.45 + 0.04, F, F + C.inside, 0.55 * o - 0.04, 0.55 * o + 0.04]);
      for (const b of LA_BAYS) for (const dir of [-1, 1]) for (const s of [-1, 1]) { const x = b - dir * 1.25; out.push([x - 0.14, x + 0.14, F, F + LA_SEAT_H + 1.02, Math.min(s * 0.69, s * 2.19), Math.max(s * 0.69, s * 2.19)]); }
      return out;
    },
    glass: ['left', 'right'],
    // (1.7 aside: at 1.45 the pole by the door stood right before his head as he waited in the doorway)
    spot(c) { const s = c.seat, y = LA_CAR.floor + 2.15, X = d => s.x + s.dir * d; return { near: [X(0.95), y, -s.side * 0.3], at: [X(1.3), y, -s.side * 1.7], far: [X(1.95), y + 0.1, -s.side * 1.85] }; },
    out(c) { const y = LA_CAR.floor + 2.3, d = c.door, to = Math.sign(c.seat.x - d) || 1; return [[d + to * 1.45, y, 0], [d, y, c.side * 0.7], [d, y, c.side * (LA_CAR.w / 2 + 1.6)]]; }
  },
  {
    // js/laheli.js: the penthouse's helicopter in LA. He sits aft on the door's side (-z) and looks forward; the lens stands over the chair across the table, before it
    // the marble, him and the windows behind and beside him. Its frame is the machine's own, nose +x, y = 0 the pad. What nobody sees from in there is left out by itself (laHeliInside)
    id: 'laheli', name: 'his helicopter in LA', fov: 74, cut: true,
    aboard() {
      if (typeof laTrip === 'undefined' || !laTrip.heli || typeof laHeliRide === 'undefined' || !laHeliRide.on || !laTrip.heli.aboard) return null;
      return { key: 'laheli', frame: laTrip.heli.body };
    },
    root: () => indoorTrip.pos,
    get box() { return [-0.85, 2.1, 1.15, 2.5, -0.95, 0.95].map(v => v * 1.6); },
    solids: () => [[-0.95, -0.35, 0.95, 2.25, -1, -0.33], [2.05, 2.5, 0.95, 2.3, 0.33, 1], [2.05, 2.5, 0.95, 2.3, -1, -0.33], [0.2, 1.3, 0.95, 1.8, -0.25, 0.25]].map(b => b.map(v => v * 1.6)),
    glass: ['left'],
    order: o => (o.userData.one ? 2 : 0),
    spot: () => ({ near: [1.6, 3.39, 0.56], at: [2.32, 3.52, 1.09], far: [2.8, 3.6, 1.12] }),
    // (by the open door after him)
    out: () => [[1.06, 3.44, 0], [1.06, 3.36, -1.9], [1.5, 4.2, -6.4]],
    back(P, T) { const H = laTrip.heli; if (H) H.cam = { k: 0, yaw: H.at.yaw, turn: 0, tip: 0, zoom: 1, seen: null, p: P, t: T, in: 0 }; }
  }
];

const insideTmp = { h: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3(), d: new THREE.Vector3(), up: new THREE.Vector3(), him: new THREE.Vector3(), want: new THREE.Vector3(), q: new THREE.Quaternion() };
const insideCam = { on: false, cabin: null, at: null, key: '', frame: null, p: new THREE.Vector3(), look: new THREE.Vector3(), zoom: 0, zoomTo: 0, yaw: 0, pitch: 0, lastInput: 0, before: 'follow', leaving: null, saved: null, fov: 0, shown: false };
// The rain and snow (js/matterstate.js matterFallStops): none is drawn in here. half 0: no cabin
const insideDry = { inv: { value: new THREE.Matrix4() }, mid: { value: new THREE.Vector3() }, half: { value: new THREE.Vector3() } };

// The cabin he is in now: { cabin, at } or null
function insideAboard() {
      for (const cabin of INSIDE_CABINS) { let at = null; try { at = cabin.aboard(); } catch (e) {} if (at && at.frame) return { cabin, at }; }
      return null;
    }
// A point of the lens's line: z -1 nearest to him, 0 its place, 1 farthest
function insideSpotAt(S, z, out) {
      const a = z < 0 ? S.near : S.at, b = z < 0 ? S.at : S.far, k = z < 0 ? z + 1 : z;
      return out.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k);
    }
// Is this point room for the lens?
function insideClear(cabin, at, p, gap = 0.12) {
      const b = cabin.box, D = cabin.dome;
      if (p.x < b[0] || p.x > b[1] || p.y < b[2] || p.y > b[3] || p.z < b[4] || p.z > b[5]) return false;
      if (D && ((p.x - D.c[0]) / D.r[0]) ** 2 + ((p.y - D.c[1]) / D.r[1]) ** 2 + ((p.z - D.c[2]) / D.r[2]) ** 2 > 1) return false;
      return !cabin.solids(at).some(s => p.x > s[0] - gap && p.x < s[1] + gap && p.y > s[2] - gap && p.y < s[3] + gap && p.z > s[4] - gap && p.z < s[5] + gap);
    }
// The middle of his head in the cabin's frame. By where the vehicle carries him this frame and how far his head is from there, so it never trails a train at 117 km/h
function insideHead(cabin, frame, out) {
      const r = cabin.root(); keloHead.updateWorldMatrix(true, false);
      const g = keloGroup.position; keloHead.localToWorld(out.set(0, 0.3, 0)); out.x += r.x - g.x; out.y += r.y - g.y; out.z += r.z - g.z;
      return frame.worldToLocal(out);
    }

// The daylight that comes back from the lining: each material its own colour, by the sky's light now; put back when the frame changes or the view ends
const insideFilled = [];
function insideFill(cabin, frame) {
      insideFilled.forEach(q => { q.m.emissive.copy(q.was); q.m.emissiveIntensity = q.wasK; }); insideFilled.length = 0; if (!frame || !cabin.fill) return;
      const seen = new Set();
      frame.traverse(o => { if (!o.isMesh) return; [].concat(o.material).forEach(m => { const k = m && m.emissive && !seen.has(m) && cabin.fill[String(m.name).replace(/[._]\d{3}$/, '')]; if (!k) return; seen.add(m); insideFilled.push({ m, k, was: m.emissive.clone(), wasK: m.emissiveIntensity }); m.emissive.copy(m.color); }); });
      insideFillNow();
    }
function insideFillNow() { if (!insideFilled.length) return; const sky = typeof hemiLight !== 'undefined' && hemiLight ? Math.min(1, hemiLight.intensity) : 0.7; insideFilled.forEach(q => { q.m.emissiveIntensity = q.k * sky; }); }

// He and his cabin are drawn first, near to far: what lies behind the walls is then never painted (the train on Low: 330 ms a frame -> 219, the same picture;
// all its parts have the car's middle for theirs, so by itself the land came first). Put back when the frame changes or the view ends
const insideFirst = [];
function insideDrawFirst(cabin, frame) {
      insideFirst.forEach(([o, was, before, after]) => { o.renderOrder = was; if (before) { o.onBeforeRender = before; o.onAfterRender = after; } }); insideFirst.length = 0; if (!frame) return;
      const go = (root, k) => root.traverse(o => {
        if (!o.isMesh || !o.material) return;
        const shell = root === frame && !Array.isArray(o.material) && cabin.shell && cabin.shell(o), clear = [].concat(o.material).some(m => m.transparent); if (clear && !shell) return;
        insideFirst.push(shell ? [o, o.renderOrder, o.onBeforeRender, o.onAfterRender] : [o, o.renderOrder]); if (!clear) o.renderOrder = k(o);
        if (shell) insideUnseen(o);
      });
      go(frame, o => (cabin.order ? cabin.order(o) : 0) - 20); go(keloGroup, () => -30);
    }
// In the picture (never in the shadow's) nothing of this mesh is drawn while the lens is in there
function insideUnseen(o) {
      const before = o.onBeforeRender, after = o.onAfterRender, G = o.geometry; let n = null;
      o.onBeforeRender = function (...a) { before.apply(this, a); if (insideCam.on && !insideCam.leaving) { n = G.drawRange.count; G.drawRange.count = 0; } };
      o.onAfterRender = function (...a) { if (n !== null) { G.drawRange.count = n; n = null; } after.apply(this, a); };
    }

function insideCamStart() {
      const now = insideAboard(); if (!now) return false;
      if (state.cameraMode === 'inside') return true;
      if (state.cameraMode === 'visit' && typeof shopVisitExit === 'function') return false;
      if (typeof exploreCam !== 'undefined') { exploreCam.fly = null; exploreLetGo?.(); exploreHideSpotMenu?.(); exploreTogglePlaces?.(false); }
      insideCam.before = ['follow', 'explore', 'eyes'].includes(state.cameraMode) ? state.cameraMode : 'follow';
      if (typeof exploreViewWorld === 'function') exploreViewWorld(null);
      state.cameraMode = 'inside';
      if (typeof exploreUpdateUI === 'function') exploreUpdateUI();
      return true;
    }
function insideCamToggle() {
      if (state.cameraMode !== 'inside') return insideCamStart();
      insideCamBack(); return true;
    }
// To the view before (the button or key while he is still aboard, or he is out and the lens is out after him)
function insideCamBack() {
      const to = insideCam.before, onTrain = insideCam.cabin && (insideCam.cabin.id === 'train' || insideCam.cabin.cut); insideCamLeave();
      if (to === 'follow' && !onTrain && typeof exploreFlyToKelo === 'function' && typeof exploreCam !== 'undefined' && exploreCam.ready) return exploreFlyToKelo();   // (a short flight that eases in and out: let go at once it swung round him at 20 u a second)
      if (to === 'eyes' && typeof eyeCamStart === 'function') return eyeCamStart();
      state.cameraMode = to;
      if (typeof exploreUpdateUI === 'function') exploreUpdateUI();
    }

function insideCamEnter(now) {
      const I = insideCam;
      I.on = true; I.key = ''; I.leaving = null; I.yaw = I.pitch = I.zoom = I.zoomTo = 0;
      I.saved = { fov: camera.fov, near: camera.near, maxPolar: controls.maxPolarAngle, minDist: controls.minDistance };
      camera.near = 0.12; controls.maxPolarAngle = Math.PI; controls.minDistance = 0.5;
    }
function insideCamLeave() {
      const I = insideCam; if (!I.on) return;
      const S = I.saved, train = I.cabin && I.cabin.id === 'train'; if (I.leaving && I.cabin.back) I.cabin.back(camera.position.clone(), controls.target.clone());
      I.on = false; I.leaving = null; I.cabin = I.at = I.frame = null; I.key = '';
      camera.fov = S.fov; camera.near = S.near; camera.up.set(0, 1, 0); camera.updateProjectionMatrix();
      controls.maxPolarAngle = S.maxPolar; controls.minDistance = S.minDist;
      insideDry.half.value.set(0, 0, 0); insideDrawFirst(null, null); insideFill(null, null);
      if (train) insideTrainBack();
      if (typeof exploreCam !== 'undefined' && exploreCam.ready) { exploreCam.driving = false; exploreCam.goalWas = null; exploreCam.arm = null; if (typeof exploreSyncFromCamera === 'function') exploreSyncFromCamera(); }
      if (typeof fcamLetGo === 'function') fcamLetGo();
    }
// Follow goes on behind the whole train (js/latrip.js laTrainCamFrame) with a cut: between here and there is only its wall. Is he out already, the follow view on foot goes on from here
function insideTrainBack() {
      if (typeof laTrip === 'undefined' || !laTrip.cam || !laTrip.camAt) return;
      if (laTrip.cam === 'alight') { laTrip.cam = laTrip.rideCur = laTrip.camAt = null; return; }
      if (laTrip.cam !== 'ride' || (laTrip.rideCur && laTrip.rideCur.out)) return;
      const g = laTrip.train.cars[laTrip.camAt.car].group;
      laTrip.rideCur = { at: laTrip.camAt, p: g.worldToLocal(camera.position.clone()), t: g.worldToLocal(controls.target.clone()), yaw: 0, pitch: 0, zoom: 1, seen: null, leg: null, far: 0, out: true };
    }

// Look round (pixels dragged) and nearer or further (factor > 1: further)
function insideCamLook(dx, dy) {
      const I = insideCam; I.lastInput = performance.now();
      I.yaw = Math.atan2(Math.sin(I.yaw - dx * 0.005), Math.cos(I.yaw - dx * 0.005));
      I.pitch = Math.max(-1.2, Math.min(1.2, I.pitch + dy * 0.004));
    }
function insideCamZoom(factor) {
      const I = insideCam;
      I.zoomTo = Math.max(-1, Math.min(1, I.zoomTo + Math.log(Math.max(0.2, Math.min(5, factor))) * 1.6));
    }
function insideCamKeys(dt) {
      if (typeof exploreCam === 'undefined') return;
      const k = exploreCam.keys, h = exploreCam.held, s = exploreCam.stick;
      const turn = (k.KeyD || k.ArrowRight || k.KeyE || h.right || h.turnRight ? 1 : 0) - (k.KeyA || k.ArrowLeft || k.KeyQ || h.left || h.turnLeft ? 1 : 0) + s.x;
      const tilt = (k.KeyS || k.ArrowDown || k.KeyF || h.down || h.tiltDown ? 1 : 0) - (k.KeyW || k.ArrowUp || k.KeyR || h.up || h.tiltUp ? 1 : 0) + s.y;
      const zoom = (k.Equal || k.NumpadAdd || h.zoomIn ? 1 : 0) - (k.Minus || k.NumpadSubtract || h.zoomOut ? 1 : 0);
      if (turn || tilt) insideCamLook(turn * 380 * dt, tilt * 300 * dt);
      if (zoom) insideCamZoom(Math.exp(-zoom * 0.8 * dt));
    }

// Every frame, from exploreCameraUpdate() (js/explore.js). Returns true when it placed the camera.
function insideCamFrame(dt) {
      const I = insideCam, T = insideTmp;
      if (state.cameraMode !== 'inside') { if (I.on) insideCamLeave(); return false; }
      if (!keloGroup || !keloHead || !camera || !controls) return false;
      const now = insideAboard();
      if (!I.on) { if (!now) { state.cameraMode = insideCam.before || 'follow'; exploreUpdateUI?.(); return false; } insideCamEnter(now); }
      if (typeof fcamFadeRest === 'function') fcamFadeRest(dt);   // (what Follow had faded comes back)
      insideCamKeys(dt);
      if (performance.now() - I.lastInput > INSIDE_BACK_MS) { I.yaw *= Math.exp(-1.6 * dt); I.pitch *= Math.exp(-1.6 * dt); }
      I.zoom += (I.zoomTo - I.zoom) * (1 - Math.exp(-8 * dt));

      if (now) {
        I.leaving = null;
        const cut = !I.frame || I.frame !== now.at.frame, spot = insideSpotAt(now.cabin.spot(now.at), I.zoom, T.want);
        I.cabin = now.cabin; I.at = now.at; I.frame = now.at.frame; I.frame.updateWorldMatrix(true, false);
        insideHead(I.cabin, I.frame, T.him);
        const look = T.b.copy(T.him); look.y -= INSIDE_LOOK_UNDER;
        // (another seat: over there softly; in its place it stands still in the cabin whatever the cabin does)
        insideFillNow();
        if (cut) { insideDrawFirst(I.cabin, I.frame); insideFill(I.cabin, I.frame); I.p.copy(spot); I.look.copy(look); I.key = now.at.key; I.slide = 0; }
        else {
          if (I.key !== now.at.key) { I.key = now.at.key; I.slide = 1; }
          if (I.slide) { const far = I.p.distanceTo(spot); I.p.lerp(spot, Math.min(1 - Math.exp(-3 * dt), INSIDE_OUT_SPEED * dt / Math.max(far, 1e-6))); if (far < 0.01) I.slide = 0; } else I.p.copy(spot);
          I.look.lerp(look, 1 - Math.exp(-4 * dt));
        }
        // (he walks by close before it: it gives way, flat, and never past the wall)
        const near = T.a.copy(I.p).sub(T.him), n = near.length();
        if (n < INSIDE_HEAD && n > 0.01) { near.multiplyScalar(INSIDE_HEAD / n).add(T.him); if (insideClear(I.cabin, I.at, near, 0.05)) I.p.copy(near); }
      } else {
        // he is out: after him, by its own way out; there the view before takes over
        if (!I.frame) { insideCamBack(); return false; }
        const L = I.leaving || (I.leaving = { way: I.cabin.out(I.at), i: 0, t: 0 }); L.t += dt;
        I.frame.updateWorldMatrix(true, false);
        insideHead(I.cabin, I.frame, T.him);
        if (!I.frame.parent || T.him.length() > INSIDE_GONE) { insideCamBack(); return false; }   // (the trip was broken off, or he was put somewhere else)
        // (behind him, not on his heels: he had stopped before the door and his back filled the picture)
        const p = T.want.copy(I.p), flat = q => Math.hypot(q.x - T.him.x, q.z - T.him.z); let i = L.i;
        for (let go = INSIDE_OUT_SPEED * Math.min(1, L.t / 0.5) * dt; i < L.way.length && go > 0;) { const w = T.a.fromArray(L.way[i]), d = p.distanceTo(w); if (d <= go) { p.copy(w); i++; go -= d; } else { p.lerp(w, go / d); go = 0; } }
        if (flat(p) >= Math.min(INSIDE_BEHIND, flat(I.p)) || L.t > INSIDE_OUT_S) { I.p.copy(p); L.i = i; }
        const look = T.b.copy(T.him); look.y -= INSIDE_LOOK_UNDER; I.look.lerp(look, 1 - Math.exp(-4 * dt));
        I.yaw *= Math.exp(-4 * dt); I.pitch *= Math.exp(-4 * dt);
      }

      // The way it looks: at him, and round from there as far as it was turned
      const d = T.d.copy(I.look).sub(I.p), yaw = Math.atan2(d.x, d.z) + I.yaw, pitch = Math.max(-1.35, Math.min(1.35, Math.atan2(-d.y, Math.hypot(d.x, d.z)) + I.pitch));
      d.set(Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
      I.frame.localToWorld(camera.position.copy(I.p));
      I.frame.localToWorld(controls.target.copy(I.p).addScaledVector(d, 6));
      // (it leans with the cabin, and stands upright again on its way out)
      T.up.set(0, 1, 0).applyQuaternion(I.frame.getWorldQuaternion(T.q));
      if (I.leaving) T.up.lerp(T.h.set(0, 1, 0), Math.min(1, I.leaving.t / 0.8)).normalize();
      camera.up.copy(T.up);
      const wide = Math.atan(Math.tan(INSIDE_FOV_WIDE * Math.PI / 360) / Math.max(0.2, camera.aspect)) * 360 / Math.PI, fov = Math.min(100, Math.max(I.cabin.fov, wide));
      if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
      { const b = I.cabin.box, out = I.leaving ? 0 : 1; insideDry.inv.value.copy(I.frame.matrixWorld).invert(); insideDry.mid.value.set((b[0] + b[1]) / 2, (b[2] + b[3]) / 2 - 0.8, (b[4] + b[5]) / 2); insideDry.half.value.set((b[1] - b[0]) / 2 + 0.3, (b[3] - b[2]) / 2 + 1.4, (b[5] - b[4]) / 2 + 0.25).multiplyScalar(out); }
      if (I.leaving && I.leaving.i >= I.leaving.way.length) insideCamBack();
      return true;
    }

// The button: there while he is aboard, and while the view is on
function insideCamButton() {
      const show = state.cameraMode === 'inside' || Boolean(insideAboard());
      if (show === insideCam.shown) return;
      insideCam.shown = show;
      document.querySelectorAll('[data-explore-mode="inside"]').forEach(b => b.classList.toggle('hidden', !show));
      if (typeof exploreFitToPanel === 'function') exploreFitToPanel();
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(insideCamButton);
