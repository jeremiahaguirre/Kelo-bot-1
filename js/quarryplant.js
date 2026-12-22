// Kelo-bot-1 — js/quarryplant.js
// Loaded before quarry.js. The quarry's mobile plant at real size (1.6 units a metre), drawn here and shown in
// Blender by js/vehicleglb.js (assets/models/vehicles/crusher.glb, screenplant.glb):
//   - the tracked jaw crusher: Metso Lokotrack LT106 (Metso leaflet and dealer listings): 15.2 m long, 2.8 m wide
//     and 3.4 m high in transport, a 6 m³ feed hopper, a Nordberg C106 jaw with a 1,060 x 700 mm feed opening.
//     userData.jaw is the swing jaw on its pivot (js/quarry.js rocks it while crushing), userData.flywheels the
//     two flywheels on the eccentric shaft (they spin while crushing).
//   - the tracked screen: Powerscreen Chieftain 2100X, three decks (Stevens Group dealer page): 18.7 m long, 3.0 m
//     wide and 3.47 m high in transport (19.2 m x 18.3 m and 6.7 m high working with its long conveyors out);
//     here its tail and side conveyors are short ones that feed the three radial stackers out to the stockpiles.
// Each is built along +x (the crusher's feed hopper at -x, its product conveyor at +x; the screen's feed hopper at
// +x), centred on its own origin, standing on y = 0, and wrapped like a vehicle (userData.mini) so the Blender model
// hangs on the same pivots.

const QP_U = 1.6;
const QP_CRUSHER = { len: 15.2, w: 2.8, h: 3.4, jawPivot: [0.15, 3.05], flyAxle: [0.55, 2.55], flyR: 0.85, feedEnd: -7.6, dischargeEnd: 7.6, dischargeY: 3.2 };
const QP_SCREEN = { len: 18.7, w: 3.0, h: 3.47, feed: [6.4, 3.3], deckY: 2.2 };

function qpBox(parent, mat, w, h, d, x, y, z, label) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w * QP_U, h * QP_U, d * QP_U), mat);
      m.position.set(x * QP_U, y * QP_U, z * QP_U);
      m.castShadow = m.receiveShadow = true;
      if (label) m.userData.plantLabel = label;
      parent.add(m);
      return m;
    }
function qpCyl(parent, mat, r, len, x, y, z, label) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r * QP_U, r * QP_U, len * QP_U, 18), mat);
      m.rotation.x = Math.PI / 2;
      m.position.set(x * QP_U, y * QP_U, z * QP_U);
      m.castShadow = true;
      if (label) m.userData.plantLabel = label;
      parent.add(m);
      return m;
    }
function qpMats() {
      const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.2, ...o });
      return { yellow: std(0xe7a417, { roughness: 0.45 }), dark: std(0x2a2d31, { roughness: 0.8 }), steel: std(0x6b7280, { metalness: 0.6, roughness: 0.45 }), belt: std(0x18191b, { roughness: 0.9 }) };
    }
// Wrap a plant body like a vehicle model (miniature at scale 1), so js/vehicleglb.js can put its Blender model on it
function qpWrap(body, info) {
      const mini = new THREE.Group(); mini.add(body);
      const wrap = new THREE.Group(); wrap.add(mini);
      wrap.userData = { mini, ...info };
      return wrap;
    }

// The screen folded for the road (k 1) or out to work (k 0), or part way (the hydraulics swing the side conveyors
// back along the frame): folded it is the Chieftain 2100X's 3.0 m transport width. Same rotation on the Blender model
// (its conv_* nodes hang under these parts).
const QP_SCREEN_FOLD_YAW = Math.PI;   // the side conveyors' heading folded: back along the frame (-x)
// The screen box's tilt (radians about z, its feed end up): 0.3 working; for the road it is let down on its rams to
// QP_SCREEN_DECK_ROAD so the machine is the Chieftain 2100X's 3.47 m transport height (est. angle: the box's top
// corner, 3.15 m along and 1.15 m up from the pivot 2.2 m up, at 3.44 m; at 0.3 rad it stood 4.23 m high)
const QP_SCREEN_DECK_WORK = 0.3, QP_SCREEN_DECK_ROAD = 0.03;
function quarryScreenFold(model, k) {
      const u = model && model.userData;
      if (!u) return;
      k = Math.max(0, Math.min(1, Number(k) || 0));
      ['conv_mid', 'conv_fines'].forEach(n => {
        const g = u[n];
        if (!g) return;
        const w = g.userData.workYaw, d = Math.atan2(Math.sin(QP_SCREEN_FOLD_YAW - w), Math.cos(QP_SCREEN_FOLD_YAW - w));
        // (the mid conveyor, on the +z side, swings back clockwise and the fines one the other way: neither crosses the frame)
        g.rotation.y = w + (n === 'conv_mid' ? -Math.abs(d) : Math.abs(d)) * k;
      });
      if (u.deck) u.deck.rotation.z = QP_SCREEN_DECK_WORK + (QP_SCREEN_DECK_ROAD - QP_SCREEN_DECK_WORK) * k;
      u.folded = k;
    }

// --- The tracked jaw crusher (Lokotrack LT106 size) ----------------------------------------------------------
function quarryCrusherModel() {
      const M = qpMats(), b = new THREE.Group(), C = QP_CRUSHER;
      // tracks (crawler units under the middle), the main frame
      [-1, 1].forEach(s => qpBox(b, M.dark, 4.6, 0.85, 0.5, -0.4, 0.425, s * 1.05, 'Crusher tracks'));
      qpBox(b, M.yellow, 10.2, 0.5, 1.7, -1.9, 1.1, 0, 'Mobile jaw crusher (main frame)');
      // the feed hopper (6 m³) over the vibrating grizzly feeder
      const hop = new THREE.Mesh(new THREE.CylinderGeometry(1.95 * QP_U, 0.75 * QP_U, 1.8 * QP_U, 4, 1, true), M.yellow);
      hop.geometry.rotateY(Math.PI / 4); hop.scale.set(1.45, 1, 1.0); hop.position.set(-5.4 * QP_U, 2.5 * QP_U, 0);   // (a square funnel, 4.0 x 2.76 m at the top) hop.castShadow = true;
      hop.material = M.yellow.clone(); hop.material.side = THREE.DoubleSide;
      hop.userData.plantLabel = 'Crusher feed hopper (6 m³)'; b.add(hop);
      qpBox(b, M.steel, 3.4, 0.3, 1.1, -3.2, 1.65, 0, 'Vibrating grizzly feeder');
      // the jaw crusher (C106): its frame, and the swing jaw on its pivot (rocked while crushing)
      qpBox(b, M.yellow, 2.0, 2.1, 2.1, 0.1, 2.0, 0, 'Jaw crusher frame (C106, 1060 x 700 mm)');
      const jaw = new THREE.Group(); jaw.position.set(C.jawPivot[0] * QP_U, C.jawPivot[1] * QP_U, 0);
      qpBox(jaw, M.steel, 0.4, 1.7, 1.06, -0.25, -0.85, 0, 'Swing jaw');
      b.add(jaw);
      // two flywheels on the eccentric shaft (spun while crushing)
      const fly = new THREE.Group(); fly.position.set(C.flyAxle[0] * QP_U, C.flyAxle[1] * QP_U, 0);
      [-1, 1].forEach(s => qpCyl(fly, M.dark, C.flyR, 0.22, 0, 0, s * 1.2, 'Crusher flywheel'));
      qpCyl(fly, M.steel, 0.12, 2.6, 0, 0, 0, 'Eccentric shaft');
      b.add(fly);
      // the power unit (diesel and hydraulics) behind the jaw, and the walkway
      qpBox(b, M.yellow, 2.6, 1.9, 2.4, 2.6, 2.3, 0, 'Power unit (diesel engine)');
      qpBox(b, M.dark, 0.8, 0.4, 0.8, 2.6, 3.2, 0.6, 'Engine exhaust and air filter');
      // the main product conveyor: from under the jaw up to the discharge end
      const cx0 = 0.4, cy0 = 0.7, cx1 = C.dischargeEnd, cy1 = C.dischargeY, L = Math.hypot(cx1 - cx0, cy1 - cy0);
      const conv = new THREE.Group(); conv.position.set(cx0 * QP_U, cy0 * QP_U, 0); conv.rotation.z = Math.atan2(cy1 - cy0, cx1 - cx0);
      qpBox(conv, M.belt, L, 0.08, 1.0, L / 2, 0.1, 0, 'Main product conveyor');
      [-1, 1].forEach(s => qpBox(conv, M.yellow, L, 0.3, 0.08, L / 2, -0.05, s * 0.56, 'Product conveyor frame'));
      b.add(conv);
      return qpWrap(b, { jaw, flywheels: fly, plant: 'crusher' });
    }

// --- The tracked three-deck screen (Chieftain 2100X size) ----------------------------------------------------
function quarryScreenModel() {
      const M = qpMats(), b = new THREE.Group(), S = QP_SCREEN;
      [-1, 1].forEach(s => qpBox(b, M.dark, 4.2, 0.8, 0.45, -1.5, 0.4, s * 1.2, 'Screen tracks'));
      qpBox(b, M.yellow, 15.0, 0.5, 2.0, -0.5, 1.05, 0, 'Screen plant (main frame)');
      // the feed hopper and the belt feeder up to the screen box
      const hop = new THREE.Mesh(new THREE.CylinderGeometry(2.0 * QP_U, 0.9 * QP_U, 1.4 * QP_U, 4, 1, true), M.yellow);
      hop.geometry.rotateY(Math.PI / 4); hop.scale.set(1.3, 1, 1.0); hop.position.set(S.feed[0] * QP_U, (S.feed[1] - 0.6) * QP_U, 0);
      hop.material = M.yellow.clone(); hop.material.side = THREE.DoubleSide; hop.castShadow = true;
      hop.userData.plantLabel = 'Screen feed hopper'; b.add(hop);
      // the screen box: three decks (6.1 x 1.5 m), high at the feed end (+x) and sloping down toward -x; the vibrator
      const deck = new THREE.Group(); deck.position.set(0.8 * QP_U, S.deckY * QP_U, 0); deck.rotation.z = QP_SCREEN_DECK_WORK;
      ['Screen deck: 20 mm', 'Screen deck: gravel', 'Screen deck: fines'].forEach((lab, i) => qpBox(deck, i ? M.steel : M.yellow, 6.1, 0.08, 1.5, 0, 0.45 * (2 - i), 0, lab));
      [-1, 1].forEach(s => qpBox(deck, M.yellow, 6.3, 1.4, 0.1, 0, 0.45, s * 0.85, 'Screen box side'));
      qpCyl(deck, M.dark, 0.3, 2.0, 0.6, 0.45, 0, 'Screen vibrator');   // (the exciter shaft through the box, its bearings outside the side plates)
      b.add(deck);
      qpBox(b, M.yellow, 2.2, 1.6, 2.4, -6.2, 2.0, 0, 'Power unit (diesel engine)');
      // the tail conveyor (oversize) and the two side conveyors (mid size, fines), folded out
      // (each a moving part on its hinge, turned about the vertical, the belt pitched up inside: folded for the road
      // by quarryScreenFold; the Blender model's conv_* nodes hang on the same hinges)
      const belt = (x0, y0, z0, x1, y1, z1, lab) => {
        const L = Math.hypot(x1 - x0, y1 - y0, z1 - z0), g = new THREE.Group(), p = new THREE.Group();
        g.position.set(x0 * QP_U, y0 * QP_U, z0 * QP_U);
        g.rotation.y = Math.atan2(-(z1 - z0), x1 - x0);
        g.userData.workYaw = g.rotation.y;
        p.rotation.z = Math.atan2(y1 - y0, Math.hypot(x1 - x0, z1 - z0));
        qpBox(p, M.belt, L, 0.06, 0.8, L / 2, 0.08, 0, lab);
        [-1, 1].forEach(s => qpBox(p, M.yellow, L, 0.22, 0.06, L / 2, -0.04, s * 0.45, lab + ' (frame)'));
        g.add(p); b.add(g);
        return g;
      };
      // (each feeds one of the radial stackers out to the stockpiles, js/quarry.js: userData.outlets, metres)
      const outlets = [[-7.5, 3.2, 0], [-0.8, 3.0, 5.0], [-0.8, 3.0, -5.0]];
      const conv_tail = belt(-3.0, 1.3, 0, ...outlets[0], 'Tail conveyor (oversize)');
      const conv_mid = belt(-0.8, 1.2, 1.0, ...outlets[1], 'Side conveyor (mid size)');
      const conv_fines = belt(-0.8, 1.2, -1.0, ...outlets[2], 'Side conveyor (fines)');
      return qpWrap(b, { deck, outlets, plant: 'screens', conv_tail, conv_mid, conv_fines });
    }
