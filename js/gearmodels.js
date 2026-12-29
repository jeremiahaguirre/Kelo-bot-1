// Kelo-bot-1 — js/gearmodels.js
// Loaded after items3d.js. Detailed models of vehicles and tools, used by the rules in items3d.js.
// Vehicles are built at their real size next to Kelo-1 (he is about 2.8 units tall and sits with his
// seat about 0.3 above his feet), then shrunk to a miniature for the Post Office counter.
// vehicles.js scales them back to full size and seats Kelo-1 at userData.seat.
// Tools are built in item units (about a metre each), like the other items.

const KELO_SIT_OFFSET = 0.3; // Kelo-1's seated bottom, above his feet

// --- Helpers ----------------------------------------------------------------------------------
function at(object3d, x, y, z) {
      object3d.position.set(x, y, z);
      return object3d;
    }

function glassMat() {
      return { transparent: true, opacity: 0.32, metalness: 0.1, roughness: 0.05 };
    }

function glass(geometry) {
      const m = typeof hvMat === 'function'
        ? new THREE.Mesh(geometry, hvMat('glass'))
        : mesh(geometry, 0xbfdbfe, glassMat());
      m.castShadow = false;
      return m;
    }

function gRBox(w, h, d, r) {
      return typeof hvRBox === 'function' ? hvRBox(w, h, d, r) : new THREE.BoxGeometry(w, h, d);
    }

function gMatSet(m, hvKey, grime) {
      if (hvKey && typeof hvMat === 'function') m.material = hvMat(hvKey);
      else if (grime && typeof hvGrime === 'function') hvGrime(m.material, grime);
      return m;
    }

// A cylinder running from point a to point b
function rod(a, b, radius, color, extra = {}) {
      const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b);
      const dir = to.clone().sub(from);
      const m = mesh(new THREE.CylinderGeometry(radius, radius, dir.length(), 10), color, extra);
      m.position.copy(from).add(to).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      return m;
    }

// A flat outline in the x-y plane, given thickness along z and centred on z = 0
function slab(points, depth, color, extra = {}, holes = []) {
      const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
      holes.forEach(h => shape.holes.push(h));
      const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 12 });
      geo.translate(0, 0, -depth / 2);
      return mesh(geo, color, extra);
    }

function circlePath(x, y, r) {
      const p = new THREE.Path();
      p.absarc(x, y, r, 0, Math.PI * 2, true);
      return p;
    }

// A tyre with a rim and hub, axle along z
function wheel(radius, width, rimColor = 0x94a3b8) {
      const tyre = mesh(new THREE.CylinderGeometry(radius, radius, width, 22), 0x16181d, { roughness: 0.95 });
      tyre.rotation.x = Math.PI / 2;
      const rim = mesh(new THREE.CylinderGeometry(radius * 0.58, radius * 0.58, width + 0.02, 16), rimColor, { metalness: 0.7, roughness: 0.35 });
      rim.rotation.x = Math.PI / 2;
      const hub = mesh(new THREE.CylinderGeometry(radius * 0.2, radius * 0.25, width + 0.08, 10), 0x334155, { metalness: 0.8 });
      hub.rotation.x = Math.PI / 2;
      const g = group(tyre, rim, hub);
      g.userData.wheelRadius = radius; // js/vehicles.js spins it to match the ground speed
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const nut = mesh(new THREE.CylinderGeometry(0.03, 0.03, width + 0.06, 6), 0x1f2937);
        nut.rotation.x = Math.PI / 2;
        nut.position.set(Math.cos(a) * radius * 0.38, Math.sin(a) * radius * 0.38, 0);
        g.add(nut);
      }
      return g;
    }

// Shrink a full-size vehicle so its longest side is about 0.7 (a miniature on the counter);
// vehicles.js sets userData.mini back to scale 1 to park it full size.
function miniature(body, info) {
      const box = new THREE.Box3().setFromObject(body);
      const size = new THREE.Vector3();
      box.getSize(size);
      // The shrink lives one level down, so callers can still scale the miniature as they like
      const mini = group(body);
      mini.scale.setScalar(0.7 / Math.max(size.x, size.y, size.z));
      const wrap = group(mini);
      wrap.userData = { fullSize: true, mini, ...info };
      return wrap;
    }

// --- Vehicles (world units, +x is forward, the seat is where Kelo-1 sits) ----------------------
function dumpTruckModel() {
      const red = 0xc62828, yellow = 0xf4b400, dark = 0x1f2937, chrome = 0xcbd5e1;
      const b = group();
      // Frame, wheels and fenders
      [-0.55, 0.55].forEach(z => b.add(at(mesh(new THREE.BoxGeometry(6.6, 0.3, 0.28), dark), -0.1, 0.95, z)));
      [2.5, -1.6, -2.8].forEach(x => [-1.05, 1.05].forEach(z => b.add(at(wheel(0.62, 0.45), x, 0.62, z))));
      [-1.12, 1.12].forEach(z => {
        b.add(at(mesh(new THREE.BoxGeometry(2.7, 0.1, 0.55), dark), -2.2, 1.34, z));
        const arch = mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.5, 16, 1, true, Math.PI / 2, Math.PI), red, { side: THREE.DoubleSide });
        arch.rotation.x = Math.PI / 2;
        b.add(at(arch, 2.5, 0.66, z));
      });
      // Cab: painted lower body, glass upper, pillars and a roof with marker lights
      b.add(at(mesh(new THREE.BoxGeometry(1.9, 1.25, 2.5), red), 2.5, 1.63, 0));
      b.add(at(mesh(new THREE.BoxGeometry(0.75, 0.95, 2.3), red), 3.8, 1.48, 0));
      b.add(at(mesh(new THREE.BoxGeometry(0.05, 0.75, 1.6), dark), 4.18, 1.48, 0));
      for (let i = 0; i < 5; i++) b.add(at(mesh(new THREE.BoxGeometry(0.06, 0.05, 1.5), chrome, { metalness: 0.9, roughness: 0.2 }), 4.2, 1.18 + i * 0.15, 0));
      [-0.85, 0.85].forEach(z => {
        const lamp = mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.06, 14), 0xfffbeb, { emissive: 0xfef3c7, emissiveIntensity: 0.6 });
        lamp.rotation.z = Math.PI / 2;
        b.add(at(lamp, 4.2, 1.7, z));
      });
      b.add(at(mesh(new THREE.BoxGeometry(0.28, 0.32, 2.7), dark), 4.25, 0.92, 0));
      b.add(at(glass(new THREE.BoxGeometry(1.8, 1.5, 2.4)), 2.5, 3.0, 0));
      [[1.6, -1.2], [1.6, 1.2], [3.4, -1.2], [3.4, 1.2]].forEach(([x, z]) => b.add(at(mesh(new THREE.BoxGeometry(0.12, 1.5, 0.12), red), x, 3.0, z)));
      b.add(at(mesh(new THREE.BoxGeometry(2.0, 0.16, 2.6), red), 2.5, 3.83, 0));
      [-0.6, 0, 0.6].forEach(z => b.add(at(mesh(new THREE.BoxGeometry(0.12, 0.1, 0.22), 0xf59e0b, { emissive: 0xf59e0b, emissiveIntensity: 0.4 }), 3.4, 3.95, z)));
      // Inside: a seat and a steering wheel
      b.add(at(mesh(new THREE.BoxGeometry(0.8, 0.22, 0.9), dark), 2.2, 1.14, -0.45));
      b.add(at(mesh(new THREE.BoxGeometry(0.2, 1.0, 0.9), dark), 1.8, 1.7, -0.45));
      const steer = mesh(new THREE.TorusGeometry(0.26, 0.04, 8, 20), dark);
      steer.rotation.y = Math.PI / 2;
      steer.rotation.x = 0.5;
      b.add(at(steer, 3.05, 2.15, -0.45));
      steer.userData.steeringWheel = true; // turns with the front wheels (js/vehicles.js)
      // Mirrors, steps, fuel tank and exhaust stack
      [-1, 1].forEach(s => {
        b.add(rod([3.3, 2.7, s * 1.25], [3.3, 2.7, s * 1.6], 0.03, dark));
        b.add(at(mesh(new THREE.BoxGeometry(0.08, 0.5, 0.26), dark), 3.3, 2.6, s * 1.62));
        b.add(at(mesh(new THREE.BoxGeometry(0.5, 0.06, 0.3), chrome, { metalness: 0.8 }), 2.0, 0.78, s * 1.3));
      });
      const tank = mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.0, 16), chrome, { metalness: 0.85, roughness: 0.25 });
      tank.rotation.z = Math.PI / 2;
      b.add(at(tank, 0.9, 1.0, -1.05));
      b.add(at(mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.4, 10), chrome, { metalness: 0.9, roughness: 0.2 }), 1.45, 2.6, 1.05));
      // The dump bed, hinged at the back so it can tip
      const bed = at(group(), -3.45, 1.15, 0);
      bed.add(at(mesh(new THREE.BoxGeometry(4.9, 0.15, 2.5), yellow), 2.45, 0.08, 0));
      [-1.2, 1.2].forEach(z => {
        bed.add(at(mesh(new THREE.BoxGeometry(4.9, 1.1, 0.12), yellow), 2.45, 0.7, z));
        [0.9, 1.9, 2.9, 3.9].forEach(x => bed.add(at(mesh(new THREE.BoxGeometry(0.12, 1.1, 0.08), 0xd99a00), x, 0.7, z * 1.06)));
        bed.add(at(mesh(new THREE.BoxGeometry(4.9, 0.12, 0.18), 0xd99a00), 2.45, 1.28, z));
      });
      bed.add(at(mesh(new THREE.BoxGeometry(0.15, 1.5, 2.5), yellow), 4.85, 0.9, 0));
      bed.add(at(mesh(new THREE.BoxGeometry(0.12, 1.1, 2.5), 0xd99a00), 0.06, 0.7, 0));
      bed.add(at(mesh(new THREE.BoxGeometry(0.9, 0.12, 2.5), yellow), 5.25, 1.62, 0));
      const load = mesh(new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0x7a4b2a, { roughness: 1, flatShading: true });
      load.scale.set(2.2, 0.6, 1.1);
      load.visible = false;
      bed.add(at(load, 2.45, 0.9, 0));
      b.add(bed);
      return miniature(b, { seat: { x: 2.2, y: 1.25 - KELO_SIT_OFFSET, z: -0.45 }, bed, loadMesh: load });
    }

function excavatorModel() {
      const yellow = 0xf4b400, dark = 0x1f2937, steel = 0x475569, chrome = 0xe2e8f0;
      const b = group();
      // Tracks: rounded ends, rollers and cleats
      [-1.05, 1.05].forEach(z => {
        b.add(at(mesh(new THREE.BoxGeometry(3.0, 0.7, 0.6), 0x111827, { roughness: 0.95 }), 0, 0.4, z));
        [-1.5, 1.5].forEach(x => {
          const end = mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.6, 16), 0x111827, { roughness: 0.95 });
          end.rotation.x = Math.PI / 2;
          b.add(at(end, x, 0.4, z));
          const hub = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.64, 12), yellow);
          hub.rotation.x = Math.PI / 2;
          b.add(at(hub, x, 0.4, z));
        });
        for (let i = 0; i < 13; i++) b.add(at(mesh(new THREE.BoxGeometry(0.09, 0.06, 0.62), 0x374151), -1.45 + i * 0.24, 0.77, z));
        [-0.75, -0.25, 0.25, 0.75].forEach(x => {
          const roller = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.64, 10), steel);
          roller.rotation.x = Math.PI / 2;
          b.add(at(roller, x, 0.16, z));
        });
      });
      b.add(at(mesh(new THREE.BoxGeometry(1.6, 0.5, 1.5), dark), 0, 0.62, 0));
      b.add(at(mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.12, 24), dark), 0, 0.92, 0));
      // The upper house turns on the tracks
      const house = at(group(), 0, 0.98, 0);
      house.add(at(mesh(new THREE.BoxGeometry(1.8, 1.05, 2.4), yellow), -0.7, 0.55, 0));
      const counterweight = mesh(new THREE.CylinderGeometry(1.2, 1.2, 1.05, 24), yellow);
      counterweight.scale.set(0.42, 1, 1);
      house.add(at(counterweight, -1.6, 0.55, 0));
      house.add(at(mesh(new THREE.BoxGeometry(0.9, 0.04, 0.9), dark), -0.9, 1.09, 0.6));
      house.add(at(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.6, 8), chrome, { metalness: 0.9 }), -1.2, 1.35, 0.85));
      house.add(at(mesh(new THREE.BoxGeometry(1.4, 0.45, 1.15), yellow), 0.9, 0.3, 0.62));
      // Cab on the left with big windows and a roof
      house.add(at(mesh(new THREE.BoxGeometry(1.4, 0.3, 1.25), yellow), 0.9, 0.15, -0.62));
      house.add(at(glass(new THREE.BoxGeometry(1.4, 2.5, 1.25)), 0.9, 1.55, -0.62));
      [[0.2, -1.25], [0.2, 0], [1.6, -1.25], [1.6, 0]].forEach(([x, z]) => house.add(at(mesh(new THREE.BoxGeometry(0.1, 2.5, 0.1), dark), x, 1.55, z)));
      house.add(at(mesh(new THREE.BoxGeometry(1.55, 0.14, 1.4), yellow), 0.9, 2.87, -0.62));
      house.add(at(mesh(new THREE.BoxGeometry(0.6, 0.2, 0.7), dark), 0.75, 0.38, -0.62));
      house.add(at(mesh(new THREE.BoxGeometry(0.15, 0.8, 0.7), dark), 0.45, 0.8, -0.62));
      // Boom, stick and bucket, each on its own hinge, with chrome hydraulic rams
      const boom = at(group(), 1.1, 0.7, 0.62);
      boom.rotation.z = 0.75;
      boom.add(at(mesh(new THREE.BoxGeometry(3.2, 0.38, 0.32), yellow), 1.6, 0, 0));
      boom.add(rod([0.3, -0.35, 0], [2.2, -0.2, 0], 0.07, chrome, { metalness: 0.9, roughness: 0.2 }));
      boom.add(rod([0.3, -0.35, 0], [1.1, -0.29, 0], 0.11, steel));
      const stick = at(group(), 3.2, 0, 0);
      stick.rotation.z = -1.95;
      stick.add(at(mesh(new THREE.BoxGeometry(2.4, 0.3, 0.26), yellow), 1.2, 0, 0));
      stick.add(rod([0.1, 0.26, 0], [2.1, 0.22, 0], 0.06, chrome, { metalness: 0.9, roughness: 0.2 }));
      const bucket = at(group(), 2.4, 0, 0);
      bucket.rotation.z = 0.5;
      const scoop = slab([[0, 0.15], [0.55, 0.2], [0.85, -0.1], [0.75, -0.55], [0.35, -0.6], [0.05, -0.25]], 0.75, steel, { metalness: 0.5 });
      bucket.add(scoop);
      for (let i = 0; i < 4; i++) {
        const tooth = mesh(new THREE.ConeGeometry(0.06, 0.2, 4), 0x94a3b8, { metalness: 0.8 });
        tooth.rotation.z = Math.PI * 0.85;
        bucket.add(at(tooth, 0.8, -0.62, -0.28 + i * 0.19));
      }
      stick.add(bucket);
      boom.add(stick);
      house.add(boom);
      b.add(house);
      return miniature(b, { seat: { x: 0.75, y: 1.33 - KELO_SIT_OFFSET, z: -0.62 }, house, boom });
    }

// A rowboat hull lofted from U-shaped sections: pointed bow (+x), flat transom at the stern
function hullGeometry(len, beam, depth, sheer) {
      const nx = 24, nu = 12, pos = [], idx = [];
      for (let i = 0; i <= nx; i++) {
        const t = (i / nx) * 2 - 1;
        const x = (t * len) / 2;
        const taper = t > 0 ? Math.sqrt(Math.max(0, 1 - Math.pow(t, 1.8))) : Math.max(0.55, Math.sqrt(1 - Math.pow(-t, 3.5)));
        const w = Math.max(0.02, (beam / 2) * taper);
        const top = sheer * t * t;
        const d = depth * (1 - 0.35 * Math.pow(Math.abs(t), 3));
        for (let j = 0; j <= nu; j++) {
          const a = (Math.PI * j) / nu;
          pos.push(x, top - d * Math.sin(a), w * Math.cos(a));
        }
      }
      for (let i = 0; i < nx; i++) {
        for (let j = 0; j < nu; j++) {
          const a = i * (nu + 1) + j, c = a + nu + 1;
          idx.push(a, a + 1, c, c, a + 1, c + 1);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      geo.userData = { nx, nu, pos };
      return geo;
    }

const ROWBOAT_SCALE = 3.68 * 1.6 / 4.6;   // 12 ft over the 4.6-unit hull drawn below
// Kelo-1 rows facing the stern, as a real rower (Jeremiah, 2026-12-15: "Face the back like a real rower"): the oarlocks
// are aft of the rowing thwart (x -0.9, its aft edge -1.06), 13 in (0.33 m, 0.4125 drawn units) back from its aft edge
// (Small Craft Advisor, 'Fixed Seat Rowing Geometry'), on the gunwales (half beam 0.854 drawn units there)
const ROWBOAT_LOCK_X = -1.47;              // the oarlocks' x on the drawn hull (rowboatModel)
const ROWBOAT_LOCK_Z = 0.8;                // and their z: on the gunwales
// The oar (left one, its own frame round the oarlock; drawn units, 0.8 m each): its grip, 0.2 m from the middle in front
// of his chest, the handle a little toward the bow with the oar square across the boat at rest; 2.29 m long (7.5 ft, the
// usual oar for a 12 ft rowboat), 0.545 m inboard to the handle's end, the shaft to 1.606 outboard, then the blade
const ROWBOAT_OAR = { grip: [0.0725, 0.19, -0.55], inEnd: 0.681, gripHalf: 0.094, outEnd: 1.606 };
const ROWBOAT_BLADE = { len: 0.625, lap: 0.05 };   // the blade's length along the shaft, and how far it overlaps the shaft's end
const ROWBOAT_THWART_TOP = 0.1775;                  // the thwarts' tops over the floorboards (drawn units: 0.142 m at 12 ft)
const ROWBOAT_STOW = { tipX: -1.85, y: 0.13 + ROWBOAT_THWART_TOP + 0.045, z: 0.45 }; // shipped oars: blade tip x, shaft height (on the thwarts), z each side
// The oars at the oarlocks (stowed = false: rowing, or ready to row) or shipped inside the hull (stowed = true: parked);
// the same for the canoe's and kayak's paddle (in his hands, or laid in the boat)
// (a share between 0 and 1: on the way in or out)
function rowboatOarPose(u, stowed) {
      const k = Number(stowed);
      [u && u.oarL, u && u.oarR, u && u.paddle].forEach(oar => {
        if (!oar) return;
        const d = oar.userData || {};
        if (k >= 1 && d.stowPos) { oar.position.copy(d.stowPos); oar.quaternion.copy(d.stowQuat); return; }
        if (d.restPos) oar.position.copy(d.restPos);
        if (d.restQuat) oar.quaternion.copy(d.restQuat);
        else oar.rotation.set(0, 0, 0);
        if (k > 0 && d.stowPos) { oar.position.lerp(d.stowPos, k); oar.quaternion.slerp(d.stowQuat, k); }
      });
    }
function rowboatModel() {
      const len = 4.6, beam = 1.9, depth = 0.75, sheer = 0.25, lift = 0.35;
      const b = group();
      const geo = hullGeometry(len, beam, depth, sheer);
      b.add(at(gMatSet(mesh(geo, 0xf8fafc, { side: THREE.FrontSide }), null, { top: 0.8, dirt: 0.25, wear: 0.35 }), 0, lift, 0));
      b.add(at(gMatSet(mesh(geo, 0xb7793e, { side: THREE.BackSide, roughness: 0.8 }), null, { top: 0.8, dirt: 0.25, wear: 0.35 }), 0, lift, 0));
      // Teal stripe and wooden gunwales along the top edges
      const { nx, nu, pos } = geo.userData;
      [0, nu].forEach(j => {
        const pts = [], stripe = [];
        for (let i = 0; i <= nx; i++) {
          const k = (i * (nu + 1) + j) * 3;
          pts.push(new THREE.Vector3(pos[k], pos[k + 1] + lift, pos[k + 2]));
          stripe.push(new THREE.Vector3(pos[k], pos[k + 1] + lift - 0.18, pos[k + 2] * 0.97));
        }
        const gunwale = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.06, 6), new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.8 }));
        gMatSet(gunwale, null, { top: 0.8, dirt: 0.2, wear: 0.4 });
        b.add(gunwale);
        const band = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stripe), 40, 0.035, 6), new THREE.MeshStandardMaterial({ color: 0x0d9488 }));
        gMatSet(band, 'paint:0d9488@0.8');
        b.add(band);
      });
      // Flat transom at the stern
      const stern = [];
      for (let j = 0; j <= nu; j++) stern.push(new THREE.Vector2(pos[j * 3 + 2], pos[j * 3 + 1]));
      const transom = gMatSet(mesh(new THREE.ShapeGeometry(new THREE.Shape(stern)), 0xf8fafc, { side: THREE.DoubleSide }), null, { top: 0.8, dirt: 0.25, wear: 0.35 });
      transom.rotation.y = Math.PI / 2;
      b.add(at(transom, -len / 2, lift, 0));
      // Floorboards just above the waterline, cut to the hull's shape, so the lake doesn't show inside the boat
      // (the boat sits 0.05 below the water surface, so the surface is at y = 0.05 here)
      const floorY = 0.13, side = [];
      for (let i = 0; i <= nx; i++) {
        const t = (i / nx) * 2 - 1, k = (i * (nu + 1)) * 3;
        const top = pos[k + 1] + lift;                       // gunwale height at this station
        const halfBeam = Math.abs(pos[k + 2]);               // hull half-width at the gunwale
        const d = depth * (1 - 0.35 * Math.pow(Math.abs(t), 3));
        const below = (top - floorY) / d;                    // how far down the U the floor sits
        if (below >= 1) continue;
        side.push([(t * len) / 2, halfBeam * Math.sqrt(1 - below * below) * 0.97]);
      }
      if (side.length > 2) {
        const outline = new THREE.Shape([...side.map(([x, w]) => new THREE.Vector2(x, w)), ...side.slice().reverse().map(([x, w]) => new THREE.Vector2(x, -w))]);
        const floor = gMatSet(mesh(new THREE.ShapeGeometry(outline), 0x9a6b3f, { side: THREE.DoubleSide, roughness: 0.85 }), null, { top: 0.5, dirt: 0.3, wear: 0.3 });
        floor.rotation.x = -Math.PI / 2;
        b.add(at(floor, 0, floorY, 0));
        for (let k = -2; k <= 2; k++) b.add(at(gMatSet(mesh(new THREE.BoxGeometry(len * 0.7, 0.012, 0.025), 0x7c5230), null, { top: 0.5, dirt: 0.3, wear: 0.3 }), 0, floorY + 0.007, k * 0.12));
      }
      // Thwarts (seats), oarlocks and a pair of pivoted oars (s = +1 is Kelo-1's left, s = -1 his right)
      // The thwarts' tops ROWBOAT_THWART_TOP over the floorboards (0.142 m at 12 ft: fixed-seat rowing puts the seat
      // 5.5-8 in over the bilge and the oarlocks 8-11 in over the seat; the oarlock rings here are 0.202 m over it),
      // each reaching across to the hull's sides (0.97 of the inside width at its underside)
      const thwartY = floorY + ROWBOAT_THWART_TOP - 0.035;
      const halfAt = (x, y) => { const i = Math.max(0, Math.min(nx, Math.round((x / len + 0.5) * nx))), t = i / nx * 2 - 1, k = i * (nu + 1) * 3;
        const below = (pos[k + 1] + lift - y) / (depth * (1 - 0.35 * Math.pow(Math.abs(t), 3))); return below >= 1 ? 0 : Math.abs(pos[k + 2]) * Math.sqrt(1 - below * below); };
      [-0.9, 0.5].forEach(x => { const w = 2 * 0.97 * Math.min(halfAt(x - 0.16, thwartY - 0.035), halfAt(x + 0.16, thwartY - 0.035));
        b.add(at(gMatSet(mesh(gRBox(0.32, 0.07, w, 0.02), 0xa16207), null, { top: 0.6, dirt: 0.2, wear: 0.45 }), x, thwartY, 0)); });
      // The oarlocks sit ROWBOAT_LOCK_X along the hull, aft of the rowing thwart, on the gunwales (ROWBOAT_LOCK_Z); he
      // faces the stern, so the grips (ROWBOAT_OAR) are in front of his chest, between him and the oarlocks
      const lockX = ROWBOAT_LOCK_X, O = ROWBOAT_OAR;
      let oarL = null, oarR = null;
      [-1, 1].forEach(s => {
        const oar = at(group(), lockX, 0.52, s * ROWBOAT_LOCK_Z);
        const G = new THREE.Vector3(O.grip[0], O.grip[1], s * O.grip[2]), un = G.clone().normalize();
        const A = un.clone().multiplyScalar(O.inEnd), B = un.clone().multiplyScalar(-O.outEnd);
        oar.add(gMatSet(rod(A.toArray(), B.toArray(), 0.04, 0xd6a35c), null, { top: 0.8, dirt: 0.15, wear: 0.3 }));
        oar.add(gMatSet(rod(un.clone().multiplyScalar(G.length() - O.gripHalf).toArray(), A.toArray(), 0.046, 0x334155), 'rubber:334155'));
        // the blade continues the shaft, level across (as tools/blender/vehicles/rowboat.py)
        const dir = B.clone().sub(A).normalize(), across = dir.clone().cross(new THREE.Vector3(0, 1, 0)).normalize(), up = across.clone().cross(dir);
        const blade = gMatSet(mesh(gRBox(ROWBOAT_BLADE.len, 0.03, 0.2, 0.01), 0xd6a35c), null, { top: 0.8, dirt: 0.15, wear: 0.3 });
        blade.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(dir, up, across));
        blade.position.copy(B).addScaledVector(dir, ROWBOAT_BLADE.len / 2 - ROWBOAT_BLADE.lap);
        oar.add(blade);
        oar.userData.gripOffset = G.clone();
        oar.userData.shaft = { tip: B.clone().addScaledVector(B.clone().sub(A).normalize(), ROWBOAT_BLADE.len - ROWBOAT_BLADE.lap), along: un.clone(), row: [O.outEnd + ROWBOAT_BLADE.len - ROWBOAT_BLADE.lap + G.length()] };   // (the blade's end, which way its handle is from there, and how far up it he holds it as he rows)
        // Shipped (parked): drawn in through the oarlock and laid fore and aft on the thwarts, blade aft, so the oars stay
        // inside the hull and clear of the next boat at the dock (rowboatOarPose; at the oarlock again when he rows)
        const tip = B.clone().addScaledVector(dir, ROWBOAT_BLADE.len - ROWBOAT_BLADE.lap), L = tip.distanceTo(A);
        const R = new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1))
          .multiply(new THREE.Matrix4().makeBasis(dir, up, across).transpose());
        const stowQuat = new THREE.Quaternion().setFromRotationMatrix(R);
        const Aw = new THREE.Vector3(ROWBOAT_STOW.tipX + L, ROWBOAT_STOW.y, s * ROWBOAT_STOW.z);
        oar.userData.restPos = oar.position.clone();
        oar.userData.stowPos = Aw.sub(A.clone().applyQuaternion(stowQuat));
        oar.userData.stowQuat = stowQuat;
        b.add(oar);
        if (s === 1) oarL = oar; else oarR = oar;
        b.add(at(gMatSet(mesh(new THREE.TorusGeometry(0.06, 0.015, 6, 12), 0x64748b, { metalness: 0.8 }), 'steel:64748b'), lockX, 0.56, s * ROWBOAT_LOCK_Z));
      });
      // Real size: a 12 ft rowboat, Lowe V1260 (3.68 m long, 1.52 m beam). Drawn above 4.6 x 1.9 units, the whole boat
      // (hull, seats, oarlocks, oars and their hand grips) is scaled up together to 3.68 m: 1.52 m beam, 0.6 m deep
      const k = ROWBOAT_SCALE;
      b.scale.setScalar(k);
      rowboatOarPose({ oarL, oarR }, true);
      return miniature(b, { seat: { x: -0.9 * k, y: (0.13 + ROWBOAT_THWART_TOP) * k - KELO_SIT_OFFSET, z: 0 }, oarL, oarR });   // on the rowing thwart
    }

// --- Canoe and kayak (Jeremiah, 2026-12-15: their own real models; until now every boat kind drew the rowboat) ------
// Metres. Both are double-ended hulls lofted from U sections (+x the bow), floating like the rowboat: the model's origin
// sits 0.05 units (0.03 m) under the water (js/vehicles.js), the keel D.keel below it: a draft of about 5 cm (est.: the
// boat and an adult, about 120 kg, over about 2.5 m2 of waterplane). A floor (floorY, over the water and its bob) keeps
// the lake from showing inside the hull, as the rowboat's floorboards do.
// Canoe: Old Town Discovery 158 (Old Town / Johnson Outdoors listing, MEC): 477.5 cm long, 90 cm beam, 34 cm centre
// depth, 55 cm bow height; polyethylene, two seats and a centre yoke. Seat positions and heights, rocker, the paddle
// (a 57 in / 1.45 m T-grip canoe paddle) and the draft: est. Kelo paddles solo from the stern seat, facing the bow.
const CANOE_DIM = { len: 4.775, beam: 0.90, depth: 0.34, bowH: 0.55, rocker: 0.03, keel: -0.02, floorY: 0.07, seatX: -1.62, seatY: 0.27, bowSeatX: 1.45, paddle: 1.45, blade: 0.5, bladeW: 0.2 };
// Kayak: Wilderness Systems Pungo 120 (Wilderness Systems / Paddling Magazine buyer's guide, REI): 12 ft 2 in (3.71 m)
// long, 29 in (0.74 m) wide, 13 in (0.33 m) deck height, a 57 x 22 in (1.47 x 0.56 m) cockpit. Sheer and end heights,
// cockpit position, seat, rocker, the paddle (230 cm, the usual length for a 29 in beam) and the draft: est.
const KAYAK_DIM = { len: 3.71, beam: 0.74, sheer: 0.24, deckH: 0.33, endH: 0.26, rocker: 0.02, keel: -0.02, floorY: 0.07, cockX: -0.12, cockLen: 1.47, cockW: 0.56, seatX: -0.5, seatY: 0.11, paddle: 2.3, blade: 0.46, bladeW: 0.17 };

// A hull station (t -1 stern .. 1 bow): x, half beam at the sheer, sheer height and bottom height (metres over the keel
// datum; the model adds D.keel). The same numbers as tools/blender/vehicles/boatkit.py station().
function paddleHullStation(D, t) {
      const a = Math.abs(t);
      const w = Math.max(0.005, (D.beam / 2) * Math.pow(Math.max(0, 1 - Math.pow(a, 2.2)), 0.6));
      const top = D.bowH ? D.depth + (D.bowH - D.depth) * a * a * a : D.sheer + 0.02 * a * a;
      return { x: t * D.len / 2, w, top, bottom: D.rocker * t * t };
    }
// A point on the hull skin: station s, girth angle g (0 port sheer .. PI starboard sheer)
function paddleHullPoint(D, s, g) {
      const k = D.bowH ? 0.6 : 0.8;
      return [s.x, D.keel + s.top - (s.top - s.bottom) * Math.pow(Math.sin(g), k), s.w * Math.cos(g)];
    }
function paddleHullGeometry(D) {
      const nx = 32, nu = 12, pos = [], idx = [];
      for (let i = 0; i <= nx; i++) {
        const s = paddleHullStation(D, (i / nx) * 2 - 1);
        for (let j = 0; j <= nu; j++) pos.push(...paddleHullPoint(D, s, Math.PI * j / nu));
      }
      for (let i = 0; i < nx; i++) for (let j = 0; j < nu; j++) {
        const a = i * (nu + 1) + j, c = a + nu + 1;
        idx.push(a, a + 1, c, c, a + 1, c + 1);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      return geo;
    }
// The kayak's deck height at (x, z) (metres, with D.keel), and whether the point is in the cockpit opening
function kayakDeckY(D, x, z) {
      const t = Math.max(-1, Math.min(1, 2 * x / D.len)), s = paddleHullStation(D, t);
      const crown = D.endH + (D.deckH - D.endH) * (1 - t * t);
      return D.keel + s.top + (crown - s.top) * Math.cos(Math.min(1, Math.abs(z) / s.w) * Math.PI / 2);
    }
function kayakInCockpit(D, x, z) {
      const u = (x - D.cockX) / (D.cockLen / 2), v = z / (D.cockW / 2);
      return u * u + v * v < 1;
    }
// The floor laid in the hull at D.floorY (over the water line, so the lake does not show inside): its outline is the
// inside of the hull at that height (the same as tools/blender/vehicles/boatkit.py floor_outline)
function paddleHullFloor(D, color) {
      const k = D.bowH ? 0.6 : 0.8, side = [];
      for (let i = 0; i <= 32; i++) {
        const s = paddleHullStation(D, (i / 32) * 2 - 1), f = (D.keel + s.top - D.floorY) / (s.top - s.bottom);
        if (f >= 1 || f <= 0) continue;
        side.push([s.x, s.w * Math.cos(Math.asin(Math.pow(f, 1 / k))) * 0.97]);
      }
      const outline = new THREE.Shape([...side.map(([x, w]) => new THREE.Vector2(x, w)), ...side.slice().reverse().map(([x, w]) => new THREE.Vector2(x, -w))]);
      const floor = mesh(new THREE.ShapeGeometry(outline), color, { side: THREE.DoubleSide, roughness: 0.8 });
      floor.rotation.x = -Math.PI / 2;
      return at(floor, 0, D.floorY, 0);
    }
// The paddle's own frame: origin at the top grip (canoe) or the shaft's middle (kayak); rest = in his hands
// (restPos, rotation zero), stowed = laid in the boat (stowPos/stowQuat); js/gearmodels.js rowboatOarPose sets either
function paddleCanoeAxes() {
      const dir = new THREE.Vector3(0.2, -1, -0.6).normalize();
      const width = dir.clone().cross(new THREE.Vector3(1, 0, 0)).normalize(), thick = width.clone().cross(dir).normalize();
      return { dir, width, thick };
    }
// Where his hands hold a paddle, in its own frame: two points that go with it, for js/kelo-clips.js keloClipRideReach
function paddleGrips(paddle, l, r) {
      [['gripL', l], ['gripR', r]].forEach(([k, p]) => { const g = at(new THREE.Object3D(), ...p); g.userData.gripOffset = new THREE.Vector3(); paddle.add(g); paddle.userData[k] = g; });
    }
function canoeBoatModel() {
      const D = CANOE_DIM, b = group();
      const geo = paddleHullGeometry(D);
      b.add(gMatSet(mesh(geo, 0x2f6b3a, { side: THREE.FrontSide, roughness: 0.5 }), null, { top: 0.6, dirt: 0.2, wear: 0.3 }));
      b.add(gMatSet(mesh(geo, 0x3d7a48, { side: THREE.BackSide, roughness: 0.7 }), null, { top: 0.6, dirt: 0.25, wear: 0.3 }));
      b.add(paddleHullFloor(D, 0x3d7a48));
      // black vinyl gunwales along the sheer, both sides
      [0, Math.PI].forEach(g => {
        const pts = [];
        for (let i = 0; i <= 32; i++) pts.push(new THREE.Vector3(...paddleHullPoint(D, paddleHullStation(D, (i / 32) * 2 - 1), g)));
        b.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.018, 6), new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.6 })));
      });
      // two web seats hung under the gunwales, the centre yoke, end grab handles
      const seatAt = (x, y) => { const s = paddleHullStation(D, 2 * x / D.len); return at(gMatSet(mesh(gRBox(0.26, 0.04, 2 * s.w * 0.9, 0.01), 0x111827, { roughness: 0.8 }), null, { top: 0.5, dirt: 0.2, wear: 0.3 }), x, D.keel + y - 0.02, 0); };
      b.add(seatAt(D.seatX, D.seatY));
      b.add(seatAt(D.bowSeatX, D.seatY));
      b.add(at(mesh(gRBox(0.08, 0.03, 2 * paddleHullStation(D, 0).w, 0.01), 0x111827), 0, D.keel + D.depth - 0.01, 0));
      [-1, 1].forEach(e => b.add(at(mesh(gRBox(0.14, 0.03, 0.12, 0.01), 0x111827), e * (D.len / 2 - 0.2), D.keel + D.bowH - 0.04, 0)));
      // the paddle: T-grip on top, the blade in the water on the -z side (the rowboat's oarR side). Built along its own
      // x (the shaft), turned to the stroke by its rest rotation, so its meshes measure tight in either pose
      const { dir, width, thick } = paddleCanoeAxes(), G = new THREE.Vector3(D.seatX + 0.3, D.keel + D.seatY + 0.6, -0.1);
      const paddle = at(group(), G.x, G.y, G.z), wood = 0xc8a06a;
      paddle.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(dir, thick, width));
      paddle.add(rod([0, 0, 0], [D.paddle - D.blade + 0.02, 0, 0], 0.015, wood));
      paddle.add(rod([0, 0, -0.06], [0, 0, 0.06], 0.016, wood));
      paddle.add(at(mesh(new THREE.BoxGeometry(D.blade, 0.012, D.bladeW), wood), D.paddle - D.blade / 2, 0, 0));
      // (held a hand lower than it is built: its grip was before his face)
      paddle.userData.builtPos = paddle.position.clone();
      paddle.userData.restPos = paddle.position.clone().add(new THREE.Vector3(0, -0.1, 0.02));
      paddle.userData.restQuat = paddle.quaternion.clone();
      // stowed: beside his knee, its grip on the edge of his seat and its blade on the floor ahead (flat on the floor the grip
      // was out of his reach)
      // (as it comes to rest on the two, tests/vehicle-rest.test.js)
      paddle.userData.stowQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -0.1309));
      paddle.userData.stowPos = new THREE.Vector3(D.seatX + 0.1, 0.2636, -0.2);
      paddle.userData.shaft = { tip: new THREE.Vector3(D.paddle, 0, 0), along: new THREE.Vector3(-1, 0, 0), row: [D.paddle - 0.42, D.paddle - 0.02] };
      paddleGrips(paddle, [0.02, 0, 0], [0.42, 0, 0]);   // (his left hand on the T-grip, his right on the shaft above the blade)
      b.add(paddle);
      b.scale.setScalar(1.6);
      rowboatOarPose({ paddle }, true);
      return miniature(b, { seat: { x: D.seatX * 1.6, y: (D.keel + D.seatY) * 1.6 - KELO_SIT_OFFSET, z: 0 }, paddle });
    }
function kayakBoatModel() {
      const D = KAYAK_DIM, b = group();
      const geo = paddleHullGeometry(D);
      b.add(gMatSet(mesh(geo, 0xe8742c, { side: THREE.FrontSide, roughness: 0.45 }), null, { top: 0.6, dirt: 0.2, wear: 0.3 }));
      b.add(gMatSet(mesh(geo, 0xd9692a, { side: THREE.BackSide, roughness: 0.7 }), null, { top: 0.6, dirt: 0.25, wear: 0.3 }));
      b.add(paddleHullFloor(D, 0xd9692a));
      // the deck: an arch from sheer to sheer, open over the cockpit
      const nx = 32, nz = 8, pos = [], idx = [];
      for (let i = 0; i <= nx; i++) {
        const s = paddleHullStation(D, (i / nx) * 2 - 1);
        for (let j = 0; j <= nz; j++) { const z = s.w * (j / nz * 2 - 1); pos.push(s.x, kayakDeckY(D, s.x, z), z); }
      }
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const a = i * (nz + 1) + j, c = a + nz + 1, cx = (pos[a * 3] + pos[c * 3]) / 2, cz = (pos[a * 3 + 2] + pos[a * 3 + 5]) / 2;
        if (!kayakInCockpit(D, cx, cz)) idx.push(a, a + 1, c, c, a + 1, c + 1);
      }
      const deck = new THREE.BufferGeometry();
      deck.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      deck.setIndex(idx);
      deck.computeVertexNormals();
      b.add(gMatSet(mesh(deck, 0xe8742c, { side: THREE.DoubleSide, roughness: 0.45 }), null, { top: 0.6, dirt: 0.2, wear: 0.3 }));
      // the coaming round the cockpit, the seat pad and backrest inside it
      const rim = [];
      for (let k = 0; k <= 40; k++) { const a = 2 * Math.PI * k / 40, x = D.cockX + Math.cos(a) * D.cockLen / 2, z = Math.sin(a) * D.cockW / 2; rim.push(new THREE.Vector3(x, kayakDeckY(D, x, z) + 0.015, z)); }
      b.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim, true), 60, 0.02, 6, true), new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.6 })));
      b.add(at(mesh(gRBox(0.42, 0.04, 0.4, 0.015), 0x111827, { roughness: 0.8 }), D.seatX, D.keel + D.seatY - 0.02, 0));
      const back = at(mesh(gRBox(0.05, 0.3, 0.38, 0.015), 0x111827, { roughness: 0.8 }), D.seatX - 0.24, D.keel + D.seatY + 0.16, 0);
      back.rotation.z = 0.2;
      b.add(back);
      // the paddle: across in front of his chest, a blade each side (Kelo's left is +z)
      const paddle = at(group(), D.seatX + 0.42, D.keel + D.seatY + 0.42, 0), wood = 0x334155;
      paddle.add(rod([0, 0, -D.paddle / 2 + D.blade - 0.02], [0, 0, D.paddle / 2 - D.blade + 0.02], 0.016, wood));
      [-1, 1].forEach(s => paddle.add(at(mesh(new THREE.BoxGeometry(0.012, D.bladeW, D.blade), 0xfacc15), 0, 0, s * (D.paddle - D.blade) / 2)));
      paddle.userData.restPos = paddle.position.clone();
      // stowed: fore and aft beside the cockpit, its shaft on the coaming, as it comes to rest (tests/vehicle-rest.test.js)
      paddle.userData.stowQuat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 0.0046)
        .multiply(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0))));
      paddle.userData.stowPos = new THREE.Vector3(D.cockX, 0.3109, -0.24);   // (on the side he takes it up on: over from the other it went through his waist)
      paddle.userData.shaft = { tip: new THREE.Vector3(0, 0, -D.paddle / 2), along: new THREE.Vector3(0, 0, 1), row: [D.paddle / 2 - 0.3, D.paddle / 2 + 0.3] };
      paddleGrips(paddle, [0, 0, 0.3], [0, 0, -0.3]);   // (either side of the middle, a little more than his shoulders)
      b.add(paddle);
      b.scale.setScalar(1.6);
      rowboatOarPose({ paddle }, true);
      return miniature(b, { seat: { x: D.seatX * 1.6, y: (D.keel + D.seatY) * 1.6 - KELO_SIT_OFFSET, z: 0 }, paddle });
    }

// The bicycle: a Trek FX 2 Disc, size M (Trek's geometry chart, also on bikeinsights.com): 700x35c wheels (0.692 m
// across), 1.06 m wheelbase (here 1.0625), chainstays 450 mm, bottom bracket 281 mm up (65 mm drop), frame stack
// 557 mm and reach 397 mm, head tube 130 mm at 71.5 degrees, 170 mm cranks. Drawn units (1.6 a metre).
// Sized to him: the seat tube is 375 mm (a small's; the M's is 445) and the saddle 0.745 m up, its lowest: at the M's
// 0.94 m his feet hung 24 cm over the pedals. It runs from the bottom bracket up at 78.8 degrees (the FX's is 74).
const BIKE_R = 0.346 * 1.6;
const BIKE_GEO = (() => {
      const U = 1.6, rear = [-0.85, BIKE_R], front = [0.85, BIKE_R];
      const bb = [rear[0] + Math.sqrt(0.45 * 0.45 - 0.065 * 0.065) * U, BIKE_R - 0.065 * U];
      const headTop = [bb[0] + 0.397 * U, bb[1] + 0.557 * U];
      const ha = 71.5 * Math.PI / 180, headLow = [headTop[0] + Math.cos(ha) * 0.13 * U, headTop[1] - Math.sin(ha) * 0.13 * U];
      const sd = [-0.33 - bb[0], 1.42 - bb[1]], sl = Math.hypot(sd[0], sd[1]);
      const seatTop = [bb[0] + sd[0] / sl * 0.375 * U, bb[1] + sd[1] / sl * 0.375 * U];
      const saddleY = 0.745 * U, saddleX = bb[0] + sd[0] / sd[1] * (saddleY - 0.08 - bb[1]);
      const c = 0.17 * U, crankR = [bb[0] + 0.6 * c, bb[1] - 0.8 * c], crankL = [bb[0] - 0.6 * c, bb[1] + 0.8 * c];
      return { rear, front, bb, headTop, headLow, seatTop, saddleX, saddleY, crankR, crankL };
    })();
function bicycleModel() {
      const frameColor = 0x0d9488, dark = 0x111827, silver = 0xcbd5e1;
      const b = group();
      [-0.85, 0.85].forEach(x => {
        const tyre = gMatSet(mesh(new THREE.TorusGeometry(BIKE_R - 0.057, 0.057, 10, 32), dark, { roughness: 0.95 }), 'rubber:111827@0.8');
        const rim = gMatSet(mesh(new THREE.TorusGeometry(BIKE_R - 0.117, 0.025, 6, 32), silver, { metalness: 0.8 }), 'alu:cbd5e1');
        const w = group(tyre, rim);
        w.userData.wheelRadius = BIKE_R; // its rolling radius: js/vehicles.js spins it to match the ground speed
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI;
          w.add(gMatSet(rod([Math.cos(a) * (BIKE_R - 0.13), Math.sin(a) * (BIKE_R - 0.13), 0], [-Math.cos(a) * (BIKE_R - 0.13), -Math.sin(a) * (BIKE_R - 0.13), 0], 0.008, silver), 'alu:cbd5e1'));
        }
        const hub = gMatSet(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.16, 10), silver, { metalness: 0.8 }), 'alu:cbd5e1');
        hub.rotation.x = Math.PI / 2;
        w.add(hub);
        b.add(at(w, x, BIKE_R, 0));
      });
      const { rear, bb, seatTop, saddleX, saddleY, headTop, headLow, front, crankR, crankL } = BIKE_GEO;
      const tube = (a, c, r = 0.04, z = 0) => b.add(gMatSet(rod([a[0], a[1], z], [c[0], c[1], z], r, frameColor, { metalness: 0.4, roughness: 0.4 }), 'paint:0d9488@1.4'));
      tube(seatTop, headTop);
      tube(headLow, bb, 0.05);
      tube(bb, seatTop);
      [-0.08, 0.08].forEach(z => {
        tube(bb, rear, 0.025, z);
        tube(seatTop, rear, 0.025, z);
        b.add(gMatSet(rod([headLow[0], headLow[1], z], [front[0], front[1], z], 0.025, silver, { metalness: 0.8 }), 'alu:cbd5e1'));
      });
      tube(headLow, headTop, 0.045);
      // Stem, handlebar and grips; seatpost and saddle
      b.add(gMatSet(rod([headTop[0], headTop[1], 0], [0.6, 1.5, 0], 0.035, silver, { metalness: 0.8 }), 'alu:cbd5e1'));
      b.add(gMatSet(rod([0.6, 1.5, -0.38], [0.6, 1.5, 0.38], 0.03, silver, { metalness: 0.8 }), 'alu:cbd5e1'));
      [-0.38, 0.38].forEach(z => b.add(gMatSet(rod([0.6, 1.5, z], [0.6, 1.5, z + Math.sign(z) * 0.12], 0.045, dark), 'rubber:111827@1.5')));
      b.add(gMatSet(rod([seatTop[0], seatTop[1], 0], [saddleX, saddleY - 0.08, 0], 0.03, silver, { metalness: 0.8 }), 'alu:cbd5e1'));
      const saddle = gMatSet(slab([[-0.2, 0], [0.25, 0.01], [0.28, 0.05], [-0.18, 0.08], [-0.25, 0.05]], 0.2, dark), 'seat:111827');
      b.add(at(saddle, saddleX, saddleY - 0.08, 0));
      // Crank, chainring and pedals
      const ring = gMatSet(mesh(new THREE.TorusGeometry(0.13, 0.02, 6, 20), silver, { metalness: 0.9 }), 'alu:cbd5e1');
      b.add(at(ring, bb[0], bb[1], 0.11));
      b.add(gMatSet(rod([bb[0], bb[1], 0.13], [crankR[0], crankR[1], 0.13], 0.025, silver), 'alu:cbd5e1'));
      b.add(gMatSet(rod([bb[0], bb[1], -0.13], [crankL[0], crankL[1], -0.13], 0.025, silver), 'alu:cbd5e1'));
      b.add(at(gMatSet(mesh(gRBox(0.16, 0.04, 0.14, 0.012), dark), 'rubber:111827@0.8'), crankR[0], crankR[1], 0.22));
      b.add(at(gMatSet(mesh(gRBox(0.16, 0.04, 0.14, 0.012), dark), 'rubber:111827@0.8'), crankL[0], crankL[1], -0.22));
      return miniature(b, { seat: { x: saddleX, y: saddleY - KELO_SIT_OFFSET, z: 0 } });
    }

function electricScooterModel() {
      const dark = 0x111827, slate = 0x1e293b, silver = 0xcbd5e1, accent = 0x0ea5e9;
      const b = group();
      // Front & rear pneumatic wheels with brake discs and fenders
      const rearWheel = group();
      const frontWheel = group();
      [[-0.56, rearWheel], [0.58, frontWheel]].forEach(([wx, wg]) => {
        const tyre = gMatSet(mesh(new THREE.TorusGeometry(0.16, 0.045, 10, 24), dark, { roughness: 0.92 }), 'rubber:111827@0.4');
        const rim = gMatSet(mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.06, 14), slate, { metalness: 0.75, roughness: 0.35 }), 'alu:cbd5e1');
        rim.rotation.x = Math.PI / 2;
        const rotor = gMatSet(mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.014, 14), silver, { metalness: 0.9, roughness: 0.25 }), 'steel:cbd5e1');
        rotor.rotation.x = Math.PI / 2;
        rotor.position.z = 0.042;
        wg.add(tyre, rim, rotor);
        wg.userData.wheelRadius = 0.205;
        b.add(at(wg, wx, 0.205, 0));
      });
      // Rear fender + integrated brake taillight
      const rearFender = gMatSet(mesh(new THREE.BoxGeometry(0.24, 0.03, 0.11), slate, { roughness: 0.5 }), 'paint:1e293b@0.5');
      rearFender.position.set(-0.58, 0.41, 0);
      rearFender.rotation.z = 0.22;
      b.add(rearFender);
      // (each lamp in a group of its own: assets/models/vehicles/scooter.glb hangs its lens there)
      const taillight = group(), headlight = group(), ledL = group(), ledR = group();
      taillight.add(mesh(new THREE.BoxGeometry(0.03, 0.045, 0.08), 0xef4444, { emissive: 0xef4444, emissiveIntensity: 0.65, roughness: 0.3 }));
      taillight.position.set(-0.71, 0.37, 0);
      b.add(taillight);

      // Battery deck + anti-slip rubber grip pad + side LED strips
      const batteryDeck = gMatSet(mesh(gRBox(0.92, 0.075, 0.28, 0.02), slate, { metalness: 0.55, roughness: 0.4 }), 'paint:1e293b@0.3');
      batteryDeck.position.set(-0.04, 0.165, 0);
      b.add(batteryDeck);
      const gripPad = gMatSet(mesh(gRBox(0.84, 0.016, 0.24, 0.006), dark, { roughness: 0.96 }), 'rubber:111827@0.3');
      gripPad.position.set(-0.04, 0.208, 0);
      b.add(gripPad);
      [[ledL, -0.145], [ledR, 0.145]].forEach(([led, z]) => {
        const strip = mesh(new THREE.BoxGeometry(0.76, 0.016, 0.012), accent, { emissive: accent, emissiveIntensity: 0.7, roughness: 0.25 });
        led.position.set(-0.04, 0.165, z);
        led.add(strip); b.add(led);
      });
      // Angled neck gusset connecting deck to steering head
      b.add(gMatSet(rod([0.36, 0.18, 0], [0.50, 0.42, 0], 0.042, slate, { metalness: 0.6, roughness: 0.35 }), 'paint:1e293b@0.5'));

      // Pivoting kickstand on left side (flipped down when parked, up when riding)
      const kickstand = group();
      kickstand.position.set(-0.22, 0.14, 0.14);
      const standLeg = gMatSet(rod([0, 0, 0], [-0.08, -0.13, 0.06], 0.012, silver, { metalness: 0.8 }), 'steel:cbd5e1');
      kickstand.add(standLeg);
      b.add(kickstand);

      // Steered front assembly (rotates around Y on turns)
      const steerPivot = group();
      steerPivot.position.set(0.52, 0.36, 0);
      // Lower fork legs down to front wheel axle (world y=0.205, x=0.58 => local y=-0.155, x=0.06)
      [-0.06, 0.06].forEach(z => {
        steerPivot.add(gMatSet(rod([0, 0.04, z], [0.06, -0.155, z], 0.018, slate, { metalness: 0.7 }), 'alu:cbd5e1'));
      });
      const frontFender = gMatSet(mesh(new THREE.BoxGeometry(0.2, 0.025, 0.1), slate), 'paint:1e293b@0.5');
      frontFender.position.set(0.05, 0.02, 0);
      frontFender.rotation.z = -0.22;
      steerPivot.add(frontFender);
      // Tall folding stem angled slightly back toward rider
      steerPivot.add(gMatSet(rod([0, 0.04, 0], [-0.08, 1.02, 0], 0.028, slate, { metalness: 0.65, roughness: 0.35 }), 'alu:cbd5e1'));
      const foldClamp = gMatSet(mesh(gRBox(0.075, 0.08, 0.075, 0.012), accent, { metalness: 0.4, roughness: 0.4 }), 'paint:0ea5e9@0.5');
      foldClamp.position.set(-0.01, 0.14, 0);
      steerPivot.add(foldClamp);
      // Wide T-bar handlebar & ergonomic grips
      steerPivot.add(gMatSet(rod([-0.08, 1.02, -0.26], [-0.08, 1.02, 0.26], 0.018, silver, { metalness: 0.85 }), 'alu:cbd5e1'));
      [-0.23, 0.23].forEach(z => {
        steerPivot.add(gMatSet(rod([-0.08, 1.02, z], [-0.08, 1.02, z + Math.sign(z) * 0.11], 0.026, dark), 'rubber:111827@1.4'));
      });
      // Center LCD display + front LED headlight
      const dash = mesh(new THREE.BoxGeometry(0.07, 0.03, 0.1), 0x0f172a, { emissive: 0x38bdf8, emissiveIntensity: 0.5, roughness: 0.2 });
      dash.position.set(-0.06, 1.045, 0);
      steerPivot.add(dash);
      headlight.add(mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.05, 10).rotateZ(Math.PI / 2), 0xf8fafc, { emissive: 0xfef9c3, emissiveIntensity: 0.85 }));
      headlight.position.set(-0.01, 0.94, 0);
      steerPivot.add(headlight);
      // IK hand grip anchors
      const gripL = new THREE.Object3D();
      gripL.position.set(-0.08, 1.02, 0.28);
      const gripR = new THREE.Object3D();
      gripR.position.set(-0.08, 1.02, -0.28);
      steerPivot.add(gripL, gripR);
      b.add(steerPivot);

      return miniature(b, {
        standRide: true,
        deck: { x: -0.06, y: 0.215, z: 0 },
        seat: { x: -0.06, y: 0.215, z: 0 },
        steerPivot,
        gripL,
        gripR,
        kickstand,
        taillight,
        headlight,
        ledL,
        ledR,
        frontWheel,
        rearWheel
      });
    }

// A trail snowmobile at real size (1.6 units a metre). Reference: Ski-Doo MXZ (BRP): 2.925 m long, 1.211 m wide,
// 1.267 m high, ski stance 1.09 m. Laid out like assets/models/vehicles/snowmobile.glb (js/vehicleglb.js), which
// is drawn over it; the seat top 0.69 m up.
function snowmobileModel() {
      const red = 0xdc2626, dark = 0x111827, silver = 0x94a3b8, M = 1.6, SZ = 0.545;
      const b = group();
      // Skis with upturned tips, on spindles
      [-SZ, SZ].forEach(z => {
        b.add(at(gMatSet(mesh(gRBox(0.95 * M, 0.04 * M, 0.13 * M, 0.01 * M), dark), 'steel:111827@0.6'), 0.66 * M, 0.02 * M, z * M));
        const tip = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
          new THREE.Vector3(1.12 * M, 0.02 * M, z * M), new THREE.Vector3(1.32 * M, 0.08 * M, z * M), new THREE.Vector3(1.44 * M, 0.22 * M, z * M)]), 8, 0.03 * M, 6), new THREE.MeshStandardMaterial({ color: dark }));
        gMatSet(tip, 'steel:111827@0.6');
        b.add(tip);
        b.add(gMatSet(rod([0.78 * M, 0.04 * M, z * M], [0.55 * M, 0.45 * M, z * 0.4 * M], 0.025 * M, silver, { metalness: 0.8 }), 'alu:94a3b8'));
      });
      // Track under the tunnel, running boards
      b.add(at(gMatSet(mesh(new THREE.BoxGeometry(1.75 * M, 0.36 * M, 0.38 * M), 0x0b0f17, { roughness: 1 }), 'rubber:0b0f17@0.6'), -0.52 * M, 0.24 * M, 0));
      for (let i = 0; i < 12; i++) b.add(at(gMatSet(mesh(new THREE.BoxGeometry(0.04 * M, 0.035 * M, 0.38 * M), 0x374151), 'steel:374151@0.6'), (-1.38 + i * 0.15) * M, 0.02 * M, 0));
      b.add(at(gMatSet(mesh(gRBox(1.85 * M, 0.36 * M, 0.56 * M, 0.02 * M), dark), 'steel:111827@1.0'), -0.52 * M, 0.36 * M, 0));
      [-1, 1].forEach(s => b.add(at(gMatSet(mesh(new THREE.BoxGeometry(1.1 * M, 0.025 * M, 0.22 * M), silver, { metalness: 0.7 }), 'alu:94a3b8'), -0.25 * M, 0.30 * M, s * 0.40 * M)));
      // Hood, windshield, handlebar and the long padded seat
      const hood = gMatSet(slab([[0.10, 0.45], [1.00, 0.42], [1.22, 0.55], [1.08, 0.80], [0.70, 0.95], [0.30, 0.98], [0.10, 0.85]].map(([x, y]) => [x * M, y * M]), 0.86 * M, red, { metalness: 0.3 }), 'paint:dc2626@1.2');
      b.add(hood);
      b.add(at(gMatSet(mesh(new THREE.BoxGeometry(0.9 * M, 0.2 * M, 0.62 * M), dark), 'steel:111827@1.0'), 0.55 * M, 0.28 * M, 0));
      const shield = glass(new THREE.BoxGeometry(0.02 * M, 0.36 * M, 0.62 * M));
      shield.rotation.z = 0.75;
      b.add(at(shield, 0.48 * M, 1.10 * M, 0));
      b.add(gMatSet(rod([0.22 * M, 1.02 * M, -0.38 * M], [0.22 * M, 1.02 * M, 0.38 * M], 0.016 * M, silver, { metalness: 0.8 }), 'alu:94a3b8'));
      b.add(at(gMatSet(mesh(gRBox(1.05 * M, 0.15 * M, 0.46 * M, 0.06 * M), dark), 'seat:111827'), -0.48 * M, 0.615 * M, 0));
      const light = gMatSet(mesh(gRBox(0.03 * M, 0.06 * M, 0.24 * M, 0.01 * M), 0xef4444, { emissive: 0xef4444, emissiveIntensity: 0.5 }), 'lamp:ef4444');
      b.add(at(light, -1.44 * M, 0.58 * M, 0));
      return miniature(b, { seat: { x: -0.32, y: 1.11 - KELO_SIT_OFFSET, z: 0 } });   // 0.52 m behind the bars (est.)
    }

// A two-seat light helicopter at real size (1.6 units a metre). Reference: Robinson R22 Beta II: main rotor 7.67 m
// across, tail rotor 1.07 m (EASA type certificate, Robinson handbook), 8.76 m long with the rotors turning and
// 2.72 m high (AOPA). Here: the rotor hub 2.62 m up, the tail rotor 4.39 m behind the mast at 1.55 m, skids 1.9 m
// apart, a bubble cabin 1.2 m wide with two seats side by side (Kelo-1 in the left one, cushion 0.85 m up, so
// adult Kelo, about 1.03 m tall seated, fits under the 2.15 m cabin top). assets/models/vehicles/helicopter.glb
// (js/vehicleglb.js) is drawn over it.
const HELI_DIM = { hubY: 2.62, rotorR: 3.835, tailX: -4.39, tailY: 1.55, tailR: 0.535, tailZ: 0.22, skidZ: 0.95, seatX: 0.15, seatZ: 0.28, cushion: 0.85, doorX: 0.556, doorZ: 0.585, doorW: 0.89 };   // the right seat: the R22 is flown solo from the right (POH)
function helicopterModel() {
      const body = 0x2563eb, dark = 0x1f2937, silver = 0xcbd5e1, M = 1.6, D = HELI_DIM;
      const b = group();
      // Skids on struts
      [-D.skidZ * M, D.skidZ * M].forEach(z => {
        const skid = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
          new THREE.Vector3(-1.3 * M, 0.04 * M, z), new THREE.Vector3(1.1 * M, 0.04 * M, z), new THREE.Vector3(1.35 * M, 0.18 * M, z)]), 16, 0.035 * M, 6), new THREE.MeshStandardMaterial({ color: silver, metalness: 0.8 }));
        gMatSet(skid, 'alu:cbd5e1');
        b.add(skid);
        [-0.75, 0.55].forEach(x => b.add(gMatSet(rod([x * M, 0.04 * M, z], [x * 0.8 * M, 0.62 * M, z * 0.55], 0.03 * M, silver, { metalness: 0.8 }), 'alu:cbd5e1')));
      });
      // Cabin: painted belly and a glass bubble round the two seats
      const belly = gMatSet(mesh(new THREE.SphereGeometry(1, 24, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), body, { metalness: 0.3 }), 'paint:2563eb@2.2');
      belly.scale.set(1.15 * M, 0.3 * M, 0.6 * M);
      b.add(at(belly, 0.2 * M, 0.95 * M, 0));
      const bubble = glass(new THREE.SphereGeometry(1, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2));
      bubble.scale.set(1.15 * M, 1.0 * M, 0.6 * M);
      b.add(at(bubble, 0.2 * M, 1.15 * M, 0));
      b.add(at(gMatSet(mesh(gRBox(0.9 * M, 0.75 * M, 0.9 * M, 0.12 * M), body), 'paint:2563eb@2.8'), -0.85 * M, 1.35 * M, 0));
      [-1, 1].forEach(s => b.add(at(gMatSet(mesh(gRBox(0.5 * M, 0.1 * M, 0.45 * M, 0.04 * M), dark), 'black:1f2937'), D.seatX * M, (D.cushion - 0.05) * M, s * Math.abs(D.seatZ) * M)));
      // Tail boom, fin, stabiliser and the tail rotor (axle along z, on the right of the fin)
      b.add(gMatSet(rod([-1.2 * M, 1.4 * M, 0], [D.tailX * M, (D.tailY - 0.05) * M, 0], 0.09 * M, body, { metalness: 0.3 }), 'paintc:2563eb@3.2'));
      const fin = gMatSet(slab([[(D.tailX - 0.2) * M, (D.tailY - 0.6) * M], [(D.tailX + 0.25) * M, (D.tailY - 0.1) * M], [(D.tailX + 0.05) * M, (D.tailY + 0.55) * M], [(D.tailX - 0.25) * M, (D.tailY + 0.55) * M]], 0.04 * M, body), 'paintc:2563eb@3.2');
      b.add(fin);
      b.add(at(gMatSet(mesh(gRBox(0.45 * M, 0.03 * M, 0.75 * M, 0.015 * M), body), 'paintc:2563eb@3.2'), (D.tailX + 0.35) * M, (D.tailY - 0.05) * M, 0));
      const tailRotor = at(group(), D.tailX * M, D.tailY * M, D.tailZ * M);
      [0, Math.PI / 2].forEach(a => {
        const blade = gMatSet(mesh(gRBox(2 * D.tailR * M, 0.08 * M, 0.02 * M, 0.01), dark), 'black:1f2937');
        blade.rotation.z = a;
        tailRotor.add(blade);
      });
      b.add(tailRotor);
      // Mast and the main rotor (two blades)
      b.add(at(gMatSet(mesh(new THREE.CylinderGeometry(0.06 * M, 0.09 * M, 0.6 * M, 10), silver, { metalness: 0.8 }), 'alu:cbd5e1'), 0, (D.hubY - 0.3) * M, 0));
      const rotor = at(group(), 0, D.hubY * M, 0);
      rotor.add(gMatSet(mesh(new THREE.CylinderGeometry(0.12 * M, 0.12 * M, 0.08 * M, 12), dark), 'black:1f2937'));
      [0, Math.PI].forEach(a => {
        const blade = at(gMatSet(mesh(gRBox((D.rotorR - 0.15) * M, 0.03 * M, 0.18 * M, 0.01 * M), dark), 'black:1f2937'), Math.cos(a) * (D.rotorR + 0.15) / 2 * M, 0, -Math.sin(a) * (D.rotorR + 0.15) / 2 * M);
        blade.rotation.y = a;
        rotor.add(blade);
      });
      b.add(rotor);
      // His door, on the right: hinged in front (the file's whole door is drawn over it), a panel with its handle
      const door = at(group(), D.doorX * M, 0, D.doorZ * M);
      door.add(at(gMatSet(mesh(gRBox(D.doorW * M, 0.5 * M, 0.03 * M, 0.01 * M), body), 'paint:2563eb@2.2'), -D.doorW / 2 * M, 0.98 * M, 0.02 * M), at(gMatSet(mesh(gRBox(0.09 * M, 0.02 * M, 0.02 * M, 0.004 * M), silver), 'alu:cbd5e1'), -0.77 * M, 0.94 * M, 0.045 * M));
      b.add(door);
      return miniature(b, { seat: { x: D.seatX * M, y: D.cushion * M - KELO_SIT_OFFSET, z: D.seatZ * M }, rotor, tailRotor, door, doorHinge: 'front' });
    }

// A hot-air balloon at real size (1.6 units a metre). Reference: Cameron O-77, about 2,195 m³ (Cameron flight
// manual); 55 ft (16.8 m) across and 80 ft (24.4 m) from the basket to the crown (all-aero.com, an older listing).
// Here: the wicker basket Cameron builds for a 77 (Aristocrat 77/84, cameronballoons.co.uk): 1.37 m long (basket,
// along x) by 0.97 m wide (basketW), 1.195 m high (Kelo-1 stands in it); the burner 2.6 m up on its flexi-poles
// (est.: its blast valve handles where a standing pilot reaches them), the envelope's mouth 4.5 m up and its crown
// 24.4 m, 16.8 m across at the equator. flame: the burners' flames (balloonFlameTick).
// assets/models/vehicles/balloon.glb (js/vehicleglb.js) is drawn over it.
const BALLOON_DIM = { basket: 1.37, basketW: 0.97, wall: 1.195, burnerY: 2.6, mouthY: 4.5, crownY: 24.4, equatorR: 8.4,
  profile: [[1.6, 0], [2.6, 1.2], [5.5, 4.0], [7.6, 7.0], [8.4, 10.0], [8.1, 12.5], [6.6, 15.5], [3.6, 18.6], [0.01, 19.9]] };
// The flames of the double burner: one from the middle of each coil, narrow and see-through, blue where the gas comes out,
// yellow above and gone at the tip. Drawn only while they burn (balloonFlameTick); no lamp.
const BALLOON_FLAME = { x: 0.15, len: 2.3, profile: [[0.034, 0], [0.062, 0.06], [0.088, 0.18], [0.094, 0.34], [0.078, 0.56], [0.046, 0.8], [0.002, 1]] };
function balloonFlameModel(D, M) {
      const F = BALLOON_FLAME, geo = new THREE.LatheGeometry(F.profile.map(([r, h]) => new THREE.Vector2(r * M, h * F.len * M)), 12), time = { value: 0 }, g = new THREE.Group();
      const mat = new THREE.ShaderMaterial({ uniforms: { time, tall: { value: F.len * M } }, transparent: true, depthWrite: false, toneMapped: false,
        vertexShader: `uniform float time, tall; varying float vH; varying vec3 vN, vV;
void main() {
  vH = position.y / tall; vec3 p = position;
  p.x += sin(vH * 9.0 - time * 17.0) * 0.05 * vH * vH; p.z += sin(vH * 7.0 - time * 13.0 + 1.0) * 0.05 * vH * vH;
  vec4 at = modelViewMatrix * vec4(p, 1.0); vN = normalMatrix * normal; vV = -at.xyz; gl_Position = projectionMatrix * at;
}`,
        fragmentShader: `varying float vH; varying vec3 vN, vV;
void main() {
  float deep = abs(dot(normalize(vN), normalize(vV)));   // how much of the flame one looks through
  vec3 c = mix(vec3(0.10, 0.28, 1.0), vec3(1.0, 0.80, 0.34), smoothstep(0.07, 0.24, vH)); c = mix(c, vec3(1.0, 0.36, 0.05), smoothstep(0.45, 1.0, vH));
  gl_FragColor = vec4(c, pow(deep, 1.5) * mix(0.62, 0.86, smoothstep(0.1, 0.3, vH)) * (1.0 - smoothstep(0.5, 1.0, vH)));
  #include <colorspace_fragment>
}` });
      [-1, 1].forEach(s => { const o = new THREE.Mesh(geo, mat); o.position.x = s * F.x * M; o.castShadow = o.receiveShadow = false; o.userData.noShadow = o.userData.realModel = true; g.add(o); });
      g.visible = false; g.userData.time = time;
      return g;
    }
// It burns all the way up, in short bursts to stay up there, and not at all on the way down or on the ground
function balloonFlameTick(u, want, t) {
      const f = u.flame, alt = u.alt || 0, dt = Math.min(0.1, Math.max(0, t - (u.flameAt || 0))); u.flameAt = t;
      const on = want > 0 && (alt < want - 0.2 || (alt > 0.5 && t % 9 < 1.8));
      u.burn = on ? Math.min(1, (u.burn || 0) + dt * 7) : Math.max(0, (u.burn || 0) - dt * 7);
      f.visible = u.burn > 0.02;
      if (!f.visible) return;
      const w = 0.6 + 0.4 * u.burn, h = u.burn * (1 + Math.sin(t * 23) * 0.06 + Math.sin(t * 37) * 0.04);
      f.scale.set(w, Math.max(0.02, h), w);
      if (f.userData.time) f.userData.time.value = t % 1000;
    }
function hotAirBalloonModel() {
      const b = group(), M = 1.6, D = BALLOON_DIM, hx = D.basket / 2, hz = D.basketW / 2;
      // Wicker basket with a padded rim
      b.add(at(gMatSet(mesh(gRBox(D.basket * M, D.wall * M, D.basketW * M, 0.08 * M), 0x9a6b3f, { roughness: 1 }), null, { top: 1.2, dirt: 0.3, wear: 0.35 }), 0, D.wall / 2 * M, 0));
      for (let i = 0; i < 6; i++) b.add(at(gMatSet(mesh(gRBox((D.basket + 0.02) * M, 0.03 * M, (D.basketW + 0.02) * M, 0.01 * M), 0x7c5230), null, { top: 1.2, dirt: 0.25, wear: 0.3 }), 0, (0.1 + i * 0.2) * M, 0));
      [[[-hx, -hz], [hx, -hz]], [[hx, -hz], [hx, hz]], [[hx, hz], [-hx, hz]], [[-hx, hz], [-hx, -hz]]].forEach(([a, c]) =>
        b.add(gMatSet(rod([a[0] * M, D.wall * M, a[1] * M], [c[0] * M, D.wall * M, c[1] * M], 0.05 * M, 0x5b3a1e), 'seat:5b3a1e')));
      // Burner frame on its poles, the burner, and the cables up to the envelope's mouth
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
        const x = sx * hx, z = sz * hz, fx = sx * 0.3, fz = sz * 0.3, mr = D.profile[0][0] * 0.7 / Math.SQRT2;
        b.add(gMatSet(rod([x * 0.9 * M, D.wall * M, z * 0.9 * M], [fx * M, (D.burnerY - 0.1) * M, fz * M], 0.02 * M, 0x94a3b8, { metalness: 0.8 }), 'alu:94a3b8'));
        b.add(gMatSet(rod([fx * M, (D.burnerY - 0.1) * M, fz * M], [sx * mr * M, D.mouthY * M, sz * mr * M], 0.012 * M, 0x334155), 'steel:334155@1.0'));
      });
      b.add(at(gMatSet(mesh(new THREE.CylinderGeometry(0.25 * M, 0.2 * M, 0.35 * M, 14), 0x94a3b8, { metalness: 0.9, roughness: 0.25 }), 'alu:94a3b8'), 0, D.burnerY * M, 0));
      const flame = at(balloonFlameModel(D, M), 0, (D.burnerY + 0.02) * M, 0);
      b.add(flame);
      // Envelope: alternating coloured gores spun from one profile
      const profile = D.profile.map(([r, y]) => new THREE.Vector2(r * M, y * M));
      const gores = 12;
      for (let i = 0; i < gores; i++) {
        const geo = new THREE.LatheGeometry(profile, 3, (i / gores) * Math.PI * 2, (Math.PI * 2) / gores);
        b.add(at(gMatSet(mesh(geo, i % 2 ? 0xfacc15 : 0xdc2626, { side: THREE.DoubleSide }), null, { top: 2.0, dirt: 0.12, wear: 0.2, mottle: 0.12 }), 0, D.mouthY * M, 0));
      }
      return miniature(b, { seat: { x: 0, y: 0.75 - KELO_SIT_OFFSET, z: 0 }, flame });
    }

// A ring of keys: what Kelo-1 carries home when a vehicle arrives
function keysModel() {
      const ring = mesh(new THREE.TorusGeometry(0.08, 0.012, 6, 20), 0xcbd5e1, { metalness: 0.9 });
      ring.rotation.x = Math.PI / 2;
      const key = slab([[0, -0.03], [0.22, -0.03], [0.22, 0.0], [0.26, 0.0], [0.26, -0.02], [0.3, -0.02], [0.3, 0.02], [0.08, 0.02], [0.08, 0.05], [0, 0.05]], 0.012, 0xfacc15, { metalness: 0.85, roughness: 0.3 });
      key.rotation.x = -Math.PI / 2;
      const fob = mesh(new THREE.BoxGeometry(0.1, 0.03, 0.16), 0x111827);
      return group(at(ring, 0, 0.02, 0), at(key, 0.06, 0.02, 0), at(fob, -0.12, 0.02, 0));
    }

// --- Tools (item units: about a metre) ---------------------------------------------------------
function clawHammerModel() {
      const handle = mesh(new THREE.LatheGeometry([[0.0, 0], [0.022, 0.0], [0.025, 0.05], [0.02, 0.2], [0.016, 0.3], [0.0, 0.31]].map(([r, y]) => new THREE.Vector2(r, y)), 14), 0xa16207);
      const grip = mesh(new THREE.CylinderGeometry(0.027, 0.026, 0.12, 14), 0x111827, { roughness: 0.9 });
      const steel = { metalness: 0.85, roughness: 0.3 };
      const face = mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.07, 14), 0x94a3b8, steel);
      face.rotation.z = Math.PI / 2;
      const neck = mesh(new THREE.BoxGeometry(0.07, 0.05, 0.035), 0x94a3b8, steel);
      const claw = slab([[0, 0.025], [-0.05, 0.03], [-0.1, 0.0], [-0.13, -0.05], [-0.1, -0.035], [-0.06, -0.01], [0, -0.02]], 0.03, 0x94a3b8, steel);
      return group(handle, at(grip, 0, 0.07, 0), at(face, 0.06, 0.32, 0), at(neck, 0.0, 0.32, 0), at(claw, -0.03, 0.32, 0));
    }

function wrenchModel() {
      const steel = { metalness: 0.9, roughness: 0.25 };
      const outline = [[-0.13, -0.012], [0.1, -0.012], [0.12, -0.03], [0.17, -0.03], [0.19, -0.012], [0.155, -0.008], [0.155, 0.008], [0.19, 0.012], [0.17, 0.03], [0.12, 0.03], [0.1, 0.012], [-0.13, 0.012]];
      const body = slab(outline, 0.012, 0xcbd5e1, steel);
      const ringEnd = mesh(new THREE.TorusGeometry(0.026, 0.01, 8, 18), 0xcbd5e1, steel);
      const w = group(body, at(ringEnd, -0.15, 0, 0));
      w.rotation.x = -Math.PI / 2;
      w.position.y = 0.01;
      return group(w);
    }

function handSawModel() {
      const teeth = [];
      for (let x = 0.55; x >= 0.0; x -= 0.025) teeth.push([x, -0.06 + (Math.round(x / 0.025) % 2 ? -0.012 : 0)]);
      const blade = slab([[0, 0.06], [0.55, 0.02], ...teeth], 0.004, 0xcbd5e1, { metalness: 0.9, roughness: 0.2 });
      const handle = slab([[-0.17, 0.08], [0.02, 0.08], [0.02, -0.07], [-0.1, -0.07], [-0.19, -0.02]], 0.035, 0xa16207, {}, [circlePath(-0.08, 0.01, 0.035)]);
      const g = group(blade, handle);
      g.rotation.z = Math.PI / 2;
      g.position.set(0, 0.2, 0);
      return group(g);
    }

function axeModel() {
      const haft = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.03, 0.25, 0), new THREE.Vector3(-0.01, 0.5, 0), new THREE.Vector3(0.0, 0.72, 0)]), 16, 0.022, 8), new THREE.MeshStandardMaterial({ color: 0xc8955a, roughness: 0.7 }));
      haft.castShadow = true;
      const head = slab([[-0.04, 0.035], [0.05, 0.03], [0.17, 0.09], [0.19, 0.0], [0.17, -0.09], [0.05, -0.04], [-0.04, -0.035]], 0.035, 0x475569, { metalness: 0.8, roughness: 0.35 });
      const edge = slab([[0.15, 0.085], [0.19, 0.0], [0.15, -0.085], [0.165, 0.0]], 0.036, 0xe2e8f0, { metalness: 0.95, roughness: 0.15 });
      return group(haft, at(head, 0, 0.66, 0), at(edge, 0, 0.66, 0));
    }

function pliersModel() {
      const steel = { metalness: 0.85, roughness: 0.3 };
      const half = (s) => {
        const jaw = slab([[0, 0], [0.08, s * 0.012], [0.1, s * 0.004], [0, -s * 0.01]], 0.014, 0x94a3b8, steel);
        const arm = rod([0, 0, 0], [-0.17, s * 0.045, 0], 0.01, 0x94a3b8, steel);
        const grip = rod([-0.06, s * 0.016, 0], [-0.19, s * 0.05, 0], 0.016, 0xdc2626, { roughness: 0.8 });
        return group(jaw, arm, grip);
      };
      const g = group(half(1), half(-1), mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.03, 10), 0x64748b));
      g.children[2].rotation.x = Math.PI / 2;
      g.rotation.x = -Math.PI / 2;
      g.position.y = 0.02;
      return group(g);
    }

function screwdriverModel() {
      const handle = mesh(new THREE.LatheGeometry([[0, 0], [0.018, 0.0], [0.024, 0.02], [0.024, 0.09], [0.016, 0.11], [0.008, 0.115], [0, 0.115]].map(([r, y]) => new THREE.Vector2(r, y)), 12), 0xf59e0b, { transparent: true, opacity: 0.9 });
      const shaft = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.13, 8), 0xcbd5e1, { metalness: 0.9 });
      const tip = mesh(new THREE.BoxGeometry(0.012, 0.015, 0.002), 0xcbd5e1, { metalness: 0.9 });
      return group(handle, at(shaft, 0, 0.18, 0), at(tip, 0, 0.25, 0));
    }

function knifeModel() {
      const blade = slab([[0, 0.012], [0.12, 0.012], [0.17, 0.0], [0.14, -0.012], [0, -0.014]], 0.003, 0xe2e8f0, { metalness: 0.95, roughness: 0.15 });
      const handle = slab([[-0.11, 0.013], [0, 0.015], [0, -0.016], [-0.11, -0.012], [-0.12, 0]], 0.02, 0x3f2a14);
      const g = group(blade, handle);
      g.rotation.x = -Math.PI / 2;
      g.position.y = 0.01;
      return group(g);
    }

function cordlessDrillModel() {
      const body = slab([[-0.09, 0.0], [0.08, 0.0], [0.1, 0.03], [0.1, 0.06], [-0.09, 0.07], [-0.11, 0.035]], 0.06, 0xf59e0b);
      const grip = slab([[-0.04, 0], [0.01, 0], [0.0, -0.13], [-0.05, -0.13]], 0.045, 0x111827, { roughness: 0.85 });
      const battery = at(mesh(new THREE.BoxGeometry(0.1, 0.045, 0.075), 0x111827), -0.025, -0.155, 0);
      const chuck = mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.05, 12), 0x1f2937, { metalness: 0.6 });
      chuck.rotation.z = -Math.PI / 2;
      const bit = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.08, 8), 0xcbd5e1, { metalness: 0.9 });
      bit.rotation.z = -Math.PI / 2;
      const trigger = at(mesh(new THREE.BoxGeometry(0.012, 0.03, 0.02), 0xdc2626), 0.012, -0.025, 0);
      const g = group(body, grip, battery, at(chuck, 0.125, 0.035, 0), at(bit, 0.19, 0.035, 0), trigger);
      g.position.y = 0.18;
      return group(g);
    }

function toolboxModel() {
      const red = 0xdc2626;
      const box = at(mesh(new THREE.BoxGeometry(0.5, 0.22, 0.24), red, { metalness: 0.4 }), 0, 0.11, 0);
      const lid = at(mesh(new THREE.BoxGeometry(0.52, 0.05, 0.26), 0xb91c1c, { metalness: 0.4 }), 0, 0.245, 0);
      const handle = rod([-0.12, 0.3, 0], [0.12, 0.3, 0], 0.012, 0x111827);
      const posts = [-0.12, 0.12].map(x => rod([x, 0.27, 0], [x, 0.31, 0], 0.01, 0x111827));
      const latches = [-0.17, 0.17].map(x => at(mesh(new THREE.BoxGeometry(0.04, 0.05, 0.01), 0xcbd5e1, { metalness: 0.9 }), x, 0.21, 0.125));
      return group(box, lid, handle, ...posts, ...latches);
    }

function telescopeModel() {
      const g = group();
      // Tripod and mount
      [0, 2.1, 4.2].forEach(a => g.add(rod([0, 0.75, 0], [Math.cos(a) * 0.32, 0, Math.sin(a) * 0.32], 0.018, 0x334155, { metalness: 0.6 })));
      g.add(at(mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.12, 12), 0x1f2937), 0, 0.8, 0));
      // Tube with dew shield, focuser, eyepiece and a little finder scope
      const tube = group(
        at(mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.8, 18), 0xf8fafc, { metalness: 0.2 }), 0, 0, 0),
        at(mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.18, 18), 0x111827), 0, 0.46, 0),
        at(mesh(new THREE.CircleGeometry(0.07, 18), 0x60a5fa, { metalness: 0.5, roughness: 0.05 }), 0, 0.42, 0),
        at(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 10), 0x1f2937), 0, -0.45, 0),
        at(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.07, 10), 0x111827), 0, -0.54, 0),
        at(mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.22, 10), 0x1f2937), 0.1, 0.1, 0)
      );
      tube.children[2].rotation.x = -Math.PI / 2;
      tube.rotation.z = -1.0;
      tube.position.set(0, 0.92, 0);
      g.add(tube);
      return g;
    }

function skisModel() {
      const g = group();
      [-0.06, 0.06].forEach(z => {
        const geo = new THREE.BoxGeometry(1.6, 0.02, 0.09, 24, 1, 1);
        const p = geo.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i);
          if (x > 0.62) p.setY(i, p.getY(i) + Math.pow((x - 0.62) / 0.18, 2) * 0.05);
        }
        geo.computeVertexNormals();
        g.add(at(mesh(geo, 0x2563eb), 0, 0.02, z));
        g.add(at(mesh(new THREE.BoxGeometry(0.2, 0.06, 0.1), 0x111827), -0.05, 0.06, z));
      });
      [-0.2, 0.2].forEach(z => g.add(rod([-0.4, 0.04, z], [0.6, 0.12, z], 0.01, 0x94a3b8, { metalness: 0.8 })));
      return g;
    }

function snowshoesModel() {
      const g = group();
      [-0.16, 0.16].forEach(z => {
        const frame = mesh(new THREE.TorusGeometry(0.14, 0.012, 6, 24), 0x334155, { metalness: 0.6 });
        frame.scale.set(1.9, 1, 1);
        frame.rotation.x = Math.PI / 2;
        const deck = mesh(new THREE.CircleGeometry(0.14, 24), 0x1d4ed8, { side: THREE.DoubleSide });
        deck.scale.set(1.9, 1, 1);
        deck.rotation.x = -Math.PI / 2;
        const binding = mesh(new THREE.BoxGeometry(0.12, 0.05, 0.1), 0x111827);
        g.add(at(frame, 0, 0.015, z), at(deck, 0, 0.012, z), at(binding, 0.03, 0.04, z));
      });
      return g;
    }
