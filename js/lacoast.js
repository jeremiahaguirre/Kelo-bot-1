// Kelo-bot-1 — js/lacoast.js
// The coast (sheets C-102, L-102, A-105, A-106, I-101): the beach with volleyball courts, lifeguard
// towers, shade cabanas and umbrellas; the string-lit promenade; the amusement pier with its Ferris wheel
// (he can ride it), the roller coaster and the carousel; the arcade hall (he can play a game), the food
// stalls (corn dogs, funnel cake, seafood) with outdoor seating; and the four beach shops in a row facing
// the beach: Pacific Surf Co., Boardwalk Ice Cream, Coastal Beach Gear & Souvenirs, Surfside Bike &
// Skate Rental. Made-up names only.

const LA_PIER_Y = 1.0;               // the pier's deck height
const LA_WHEEL_STEP = 0.095;         // the wheel's loading platform above it

// --- The beach -----------------------------------------------------------------------------------------
// A spot on the beach at sheet row py, a fraction f of the way from the top of the sand (f 0) to the waterline
// (f 1), on L-102's diagonal coast; and the way out to sea there (yaw, for things that face the water)
function laBeachSpot(py, f) { const px = LA_PLAN.sandEnd + (laShorePx(py) - LA_PLAN.sandEnd) * f; return laSheet(px, py); }
function laBeachSeaYaw(py) { const th = py > LA_COAST.pivotPy ? Math.atan(LA_COAST.slope) : 0; return Math.atan2(-Math.cos(th), -Math.sin(th)); }
// Is a spot (LA-local) on or by the turned pier (its walkway and square, js/lacoast.js; margin m)?
function laNearPier(x, z, m) {
      const T = LA_PIER_TURN, dx = x - T.px, dz = z - T.pz, lx = T.px + dx * T.c - dz * T.s, lz = T.pz + dx * T.s + dz * T.c;
      const r = [[laSheet(60, 615), laSheet(298, 835)]];
      return r.some(([a, b]) => lx > a.x - m && lx < b.x + m && lz > a.z - m && lz < b.z + m);
    }
// The beach promenade (L-102: along the sand, parallel to the water, a little above it): its line, north and
// south of the pier, each end joined up to the promenade on the top of the sand by an angled path (walking only)
function laBeachWalkPlan() {
      const f = 0.55, pts = [];
      for (let py = 400; py <= 1470; py += 15) { const q = laBeachSpot(py, f); pts.push({ x: q.x, z: q.z, py, pier: laNearPier(q.x, q.z, 6) }); }
      const runs = [];
      let cur = [];
      pts.forEach(q => { if (q.pier) { if (cur.length > 1) runs.push(cur); cur = []; } else cur.push(q); });
      if (cur.length > 1) runs.push(cur);
      // (each run's links up to the top of the sand: from its ends, at 35 degrees off square to the water)
      // (their top at the boardwalk's west edge (sheet x 318, js/lacity.js), where they step up on to it: not on
      // the boardwalk or across its bike path)
      const top = laPromenadePlan().x0, links = [];
      runs.forEach(r => [r[0], r[r.length - 1]].forEach((e, k) => {
        const dz = (top - e.x) * Math.tan(35 * Math.PI / 180) * (k === 0 ? 1 : -1);
        if (!laNearPier(top, e.z + dz, 4)) links.push([{ x: e.x, z: e.z }, { x: top, z: e.z + dz }]);
      }));
      return { runs, links, w: 4.8, lw: 3.2 };   // (the walk 3 m wide, its links 2 m)
    }

// The points (about every 5 units) on the sand's surface strictly between x0 and x1 along z: a walk over the sand
// following its curve, not one straight chord sunk into it (the sand is concave from the top down to the water)
function laSandWay(x0, x1, z) {
      const n = Math.max(1, Math.round(Math.abs(x1 - x0) / 5)), out = [];
      for (let k = 1; k < n; k++) { const x = x0 + (x1 - x0) * k / n; out.push({ x, z, y: laGroundLocal(x, z) }); }
      return out;
    }
// How far a spot (LA-local) is from the segment a-b
function laSegDist(x, z, a, b) {
      const ax = b.x - a.x, az = b.z - a.z, l2 = ax * ax + az * az || 1, t = Math.max(0, Math.min(1, ((x - a.x) * ax + (z - a.z) * az) / l2));
      return Math.hypot(x - a.x - ax * t, z - a.z - az * t);
    }
// How far a spot is from the beach walk's nearest edge (its runs BW.w wide, its links BW.lw); negative on it
function laBeachWalkGap(BW, x, z) {
      let d = Infinity;
      BW.runs.forEach(r => { for (let i = 1; i < r.length; i++) d = Math.min(d, laSegDist(x, z, r[i - 1], r[i]) - BW.w / 2); });
      BW.links.forEach(([a, b]) => { d = Math.min(d, laSegDist(x, z, a, b) - BW.lw / 2); });
      return d;
    }
// A walk slab between two points on the sand at heights ya and yb: its middle and its turn (rotation order YXZ:
// ry along a to b, rx tipping its b end up when yb is higher), its top 0.09 above the sand at each end
function laWalkSlabPose(a, b, ya, yb) {
      const l = Math.hypot(b.x - a.x, b.z - a.z);
      return { l, x: (a.x + b.x) / 2, y: (ya + yb) / 2 + 0.04, z: (a.z + b.z) / 2, rx: -Math.atan2(yb - ya, l), ry: Math.atan2(b.x - a.x, b.z - a.z) };
    }
// The slab itself, in g: 0.1 thick, w wide, from a to b on the sand (laWalkSlabPose), a little longer so slabs overlap
function laWalkSlab(g, a, b, w, mat) {
      const P = laWalkSlabPose(a, b, laGroundLocal(a.x, a.z), laGroundLocal(b.x, b.z));
      const m = laBox(g, w, 0.1, P.l + 0.4, mat, P.x, P.y, P.z, { shadow: false });
      m.rotation.order = 'YXZ'; m.rotation.set(P.rx, P.ry, 0);
      return m;
    }
// Where the beach's props stand (laBuildBeach): the volleyball courts, the lifeguard towers, the surfboard racks and
// the umbrellas, each with the radius it takes up on the sand. None is on the beach walk or its links (laBeachWalkGap
// at least LA_BEACH_PROP_GAP past its radius), none on the boardwalk at the top of the sand (laBeachSpot measures from
// the sand's top, sheet x 345, but the boardwalk covers it from 318: at the narrow north end a spot a fifth of the way
// down is still on it), none on the pier
const LA_BEACH_PROP_GAP = 1.0;
// Is a prop of radius r at x, z clear: of the beach walk and its links, of the boardwalk, of the pier?
function laBeachPropClear(BW, x, z, r) {
      return laBeachWalkGap(BW, x, z) >= r + LA_BEACH_PROP_GAP && x + r <= laPromenadePlan().x0 - LA_BEACH_PROP_GAP && !laNearPier(x, z, r + 2);
    }
function laBeachPropPlan(BW) {
      const clear = (x, z, r) => laBeachPropClear(BW, x, z, r);
      // (the courts: 13.6 by 25.6 with their long sides along the water; their corners and sides tested)
      const courts = [930, 1010].map(py => { const c = laBeachSpot(py, 0.3); return { py, x: c.x, z: c.z, yaw: laBeachSeaYaw(py) + Math.PI / 2, hw: 6.8, hl: 12.8 }; });
      const towers = [[0.82, 470, 1], [0.85, 1080, 2], [0.85, 1330, 3]].map(([f, py, num]) => { const c = laBeachSpot(py, f); return { f, py, num, x: c.x, z: c.z, r: 6.5 }; });
      // (the racks near the beach access, moved along the sand off its links where one would stand on one)
      const racks = [540, 1180].map(py0 => {
        for (let k = 0; k < 12; k++) { const py = py0 + k * 6, c = laSheet(308, py); if (clear(c.x, c.z, 1.6)) return { py, x: c.x, z: c.z, r: 1.6 }; }
        return null;
      }).filter(Boolean);
      const umbrellas = [];
      for (let i = 0; i < 22; i++) {
        const py = 420 + i * 48 + ((i * 37) % 20), f = [0.18, 0.4, 0.72][i % 3] + ((i * 53) % 10) * 0.006;
        // (the lines he walks down to the water at sheet rows 1100 and 1120, and the courts, kept clear)
        if (Math.abs(py - 1100) < 14 || Math.abs(py - 1120) < 14 || (py > 905 && py < 1040 && f < 0.5)) continue;
        const c = laBeachSpot(py, f);
        // (its pole and the towel beside it, 1.4 by 2.8 with its middle 1.5 east of the pole: its far corners 2.61 from
        // the pole, so 2.7 round it)
        if (!clear(c.x, c.z, 2.7)) continue;
        umbrellas.push({ i, x: c.x, z: c.z, r: 2.7 });
      }
      return { courts, towers, racks, umbrellas };
    }
// The points round a court's edge (every 2 units), for testing it against the walk
function laCourtEdge(ct) {
      const out = [], c = Math.cos(ct.yaw), s = Math.sin(ct.yaw);
      for (let u = -ct.hw; u <= ct.hw + 1e-9; u += 2) for (const v of [-ct.hl, ct.hl]) out.push({ x: ct.x + u * c + v * s, z: ct.z - u * s + v * c });
      for (let v = -ct.hl; v <= ct.hl + 1e-9; v += 2) for (const u of [-ct.hw, ct.hw]) out.push({ x: ct.x + u * c + v * s, z: ct.z - u * s + v * c });
      return out;
    }

function laBuildBeach(W) {
      const M = laMaterials(), g = new THREE.Group();
      g.name = 'la-beach';
      // two volleyball courts on the sand south of the pier
      const sandNet = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8, transparent: true, opacity: 0.8, side: THREE.DoubleSide });
      // (their long sides along the water, as on L-102; a third of the way down the sand: laBeachPropPlan)
      const BW = laBeachWalkPlan(), PP = laBeachPropPlan(BW);
      W.beachWalk = BW;
      PP.courts.forEach(C => {
        const y = laGroundLocal(C.x, C.z), ct = new THREE.Group();
        ct.position.set(C.x, y, C.z); ct.rotation.y = C.yaw;
        // court lines (a blue rope rectangle) and the net across the middle
        [[0, -12.8, 12.8, 0.1], [0, 12.8, 12.8, 0.1]].forEach(([dx, dz, w, d]) => laBox(ct, w, 0.03, d, M.canopy, dx, 0.02, dz, { shadow: false }));
        [-6.4, 6.4].forEach(dx => laBox(ct, 0.1, 0.03, 25.6, M.canopy, dx, 0.02, 0, { shadow: false }));
        [-6.8, 6.8].forEach(dx => laCyl(ct, 0.08, 0.08, 4.1, M.steel, dx, 2.05, 0, 8));
        const net = new THREE.Mesh(new THREE.PlaneGeometry(13.6, 1.6), sandNet);
        net.position.set(0, 3.2, 0); ct.add(net);
        g.add(ct);
      });
      // lifeguard towers near the water: a hut on legs with cross-bracing, balcony railing, rescue ring, and ramp
      const orange = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 });
      // (near the water, facing out to sea square to it)
      const tower = (f, py, num) => {
        const c = laBeachSpot(py, f), y = laGroundLocal(c.x, c.z), t = new THREE.Group();   // (laBeachPropPlan's towers)
        t.position.set(c.x, y, c.z); t.rotation.y = laBeachSeaYaw(py);
        const blue = new THREE.MeshStandardMaterial({ color: 0x7cc4e8, roughness: 0.6 }), wood = new THREE.MeshStandardMaterial({ color: 0xd8c3a0, roughness: 0.8 });
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => laBox(t, 0.24, 4.2, 0.24, wood, a * 1.8, 2.1, b * 1.8));
        // under-deck cross-bracing
        [-1.8, 1.8].forEach(z => laBox(t, 3.8, 0.12, 0.12, wood, 0, 2.2, z, { rz: 0.55 }));
        laBox(t, 4.8, 0.2, 4.8, wood, 0, 4.2, 0);
        // balcony railing
        [-2.25, 2.25].forEach(x => laBox(t, 0.08, 0.9, 4.5, M.white, x, 4.75, 0));
        laBox(t, 4.5, 0.08, 0.08, M.white, 0, 5.2, -2.25);
        [-2.25, 2.25].forEach(x => laBox(t, 0.08, 0.08, 4.5, M.white, x, 5.2, 0));
        laBox(t, 3.8, 3.2, 3.6, blue, 0, 4.2 + 1.6, -0.15);
        laBox(t, 3.2, 1.2, 0.06, M.glass, 0, 4.2 + 2.0, 1.68, { shadow: false });
        [-1, 1].forEach(sd => laBox(t, 0.06, 1.1, 2.4, M.glass, sd * 1.92, 4.2 + 2.0, -0.15, { shadow: false }));
        // slanted sun-visor roof overhang
        laBox(t, 4.8, 0.18, 5.0, M.white, 0, 7.55, 0.1, { rx: 0.06 });
        // orange rescue ring on the side
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.09, 8, 16), orange);
        ring.rotation.y = Math.PI / 2; ring.position.set(1.96, 5.4, -0.2); t.add(ring);
        const sg = laSignPlane(`TOWER ${num}`, 1.6, 0.45, { bg: '#0284c7', fg: '#ffffff' });
        sg.position.set(0, 7.0, 1.68); t.add(sg);
        laBox(t, 1.6, 0.15, 5.6, wood, 0, 2.1, 4.2, { rx: 0.75 });
        g.add(t);
      };
      PP.towers.forEach(T => tower(T.f, T.py, T.num));
      // surfboard racks near the beach access (off its links)
      PP.racks.forEach(c => {
        const y = laGroundLocal(c.x, c.z);
        [-1.1, 1.1].forEach(dz => laBox(g, 0.12, 1.8, 0.12, M.boardwalk, c.x, y + 0.9, c.z + dz));
        laBox(g, 0.12, 0.12, 2.4, M.boardwalk, c.x, y + 1.5, c.z);
        [0xf59e0b, 0x38bdf8, 0xef4444].forEach((col, k) => {
          const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 2.2, 4, 8), new THREE.MeshStandardMaterial({ color: col, roughness: 0.4 }));
          b.scale.z = 0.25; b.position.set(c.x + 0.15, y + 1.25, c.z - 0.65 + k * 0.65); b.rotation.z = -0.15; g.add(b);
        });
      });
      // shade cabanas and umbrellas dotted over the sand
      const cols = [0xef4444, 0x3b82f6, 0xfacc15, 0x22c55e, 0xf472b6];
      // (over the sand either side of the beach promenade, clear of the pier, the courts, the beach walk and its links
      // and the lines he walks down to the water: laBeachPropPlan)
      PP.umbrellas.forEach(({ i, x, z }) => {
        const c = { x, z }, y = laGroundLocal(c.x, c.z);
        laCyl(g, 0.06, 0.06, 3.8, M.white, c.x, y + 1.9, c.z, 6);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(2.2, 0.8, 10), new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.7, side: THREE.DoubleSide }));
        cone.position.set(c.x, y + 3.9, c.z); cone.castShadow = true; g.add(cone);
        laBox(g, 1.4, 0.04, 2.8, new THREE.MeshStandardMaterial({ color: cols[(i + 2) % cols.length], roughness: 0.9 }), c.x + 1.5, y + 0.03, c.z, { shadow: false });
      });
      // the beach promenade along the sand (L-102) and its angled paths up to the promenade at the top: 3 m concrete
      // on the sand, following its fall
      const walkMat = laFloor('concrete', { size: null, color: 0xbdb5a5 });
      const seg = (a, b, w) => laWalkSlab(g, a, b, w, walkMat);
      BW.runs.forEach(r => { for (let i = 1; i < r.length; i++) seg(r[i - 1], r[i], BW.w); });
      BW.links.forEach(([a, b]) => seg(a, b, BW.lw));
      laMergeStatic(g);
      W.group.add(g);
      laBuildSouthGroin(W);
    }

// The rock groin at the south end of the beach (Jeremiah, 2026-12-14, "choose what is best"): the visible end of the
// walkable beach, south of the beach walk's last stretch and short of the map's edge, a line of granite boulders
// square across the sand from the top of the beach, down past the waterline and 40 units out to sea, its crest about
// 1 m above the sand and a little above the water out to its end. Boulders 0.9-1.8 m across, three abreast on a
// 5.6-unit (3.5 m) crest, laid every 2 units, from a fixed sequence (the same groin every visit). Each crest boulder
// stands on the sand or on more boulders stacked under it down to the sea floor (each overlapping the one above by
// 0.3): none floats. A boulder (laGroinRockMatrix) is a dodecahedron of radius 1 scaled r, r*sy, r*1.1 and turned
// about the vertical: its lowest point LA_GROIN_LOW * r * sy below its middle
const LA_GROIN_LOW = 0.9341723;
function laSouthGroinPlan() {
      const z = laSheet(0, 1493).z - 4.8, x0 = laSheet(LA_PLAN.sandEnd, 0).x, xw = laBeachEdge(z), x1 = xw - 40, w = 5.6;
      let seed = 1013904223;
      const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
      const rocks = [];
      let col = 0;
      for (let x = x0 - 1; x >= x1; x -= 2) {
        for (let k = -1; k <= 1; k++, col++) {
          const r = (0.9 + rnd() * 0.9) * 1.6 / 2, rx = x + (rnd() - 0.5) * 1.2, rz = z + k * w / 3 + (rnd() - 0.5) * 0.8, sy = 0.7 + rnd() * 0.25, yaw = rnd() * Math.PI * 2;
          // (on the sand, sunk a third; over the water, its top a little above the water)
          const g = laGroundLocal(rx, rz), top = Math.max(g + r * 1.3, LA_SEA_Y + 0.5 + (k === 0 ? 0.4 : 0));
          let rock = { x: rx, z: rz, r, y: top - r * 0.65, sy, yaw, col, k: 0 };
          rocks.push(rock);
          // (and under it, down to the sea floor: each next one's top 0.3 into the bottom of the one above)
          for (let n = 1; rock.y - LA_GROIN_LOW * rock.r * rock.sy > laGroundLocal(rock.x, rock.z) + 0.05 && n < 12; n++) {
            const r2 = (0.9 + rnd() * 0.9) * 1.6 / 2, sy2 = 0.7 + rnd() * 0.25, h2 = LA_GROIN_LOW * r2 * sy2;
            const bottom = rock.y - LA_GROIN_LOW * rock.r * rock.sy;
            rock = { x: rock.x + (rnd() - 0.5) * 0.6, z: rock.z + (rnd() - 0.5) * 0.6, r: r2, y: bottom + 0.3 - h2, sy: sy2, yaw: rnd() * Math.PI * 2, col, k: n };
            rocks.push(rock);
          }
        }
      }
      return { z, x0, x1, xw, w, rocks };
    }
// A boulder's matrix (into m4; q, v, sc scratch objects, nothing new made)
function laGroinRockMatrix(rk, m4, q, v, sc) {
      q.setFromAxisAngle(v.set(0, 1, 0), rk.yaw);
      return m4.compose(v.set(rk.x, rk.y, rk.z), q, sc.set(rk.r, rk.r * rk.sy, rk.r * 1.1));
    }
function laBuildSouthGroin(W) {
      const G = laSouthGroinPlan(), geo = new THREE.DodecahedronGeometry(1, 0);
      const mat = new THREE.MeshStandardMaterial({ color: 0xa39d92, roughness: 0.92, metalness: 0, flatShading: true });   // (weathered granite)
      const im = new THREE.InstancedMesh(geo, mat, G.rocks.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
      G.rocks.forEach((rk, i) => im.setMatrixAt(i, laGroinRockMatrix(rk, m4, q, v, sc)));
      // (on Low the boulders cast no shadow, as the small props: js/latrain.js laLowShadows)
      im.castShadow = !(typeof laLowShadows === 'function' && laLowShadows()); im.receiveShadow = true;
      im.name = 'la-south-groin';
      W.group.add(im);
      W.southGroin = G;
    }

// --- String lights: bulbs hanging in loops between posts -------------------------------------------------
function laStringLights(W, pts, h = 4.6, sag = 0.7) {
      const bulbs = [];
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i], n = Math.max(4, Math.round(Math.hypot(b.x - a.x, b.z - a.z) / 1.1));
        for (let k = 0; k <= n; k++) { const t = k / n; bulbs.push([a.x + (b.x - a.x) * t, (a.y || 0) + h - Math.sin(Math.PI * t) * sag, a.z + (b.z - a.z) * t]); }
      }
      const pools = W.poolSpots = W.poolSpots || [];
      for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z) / 6)); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; pools.push({ x: a.x + (b.x - a.x) * t, y: Math.max(LA_CURB, a.y || 0), z: a.z + (b.z - a.z) * t, size: 12, k: 0.75 }); } }
      const mat = new THREE.MeshStandardMaterial({ color: 0xfff1c2, emissive: 0xffd27a, emissiveIntensity: 1.2 });
      W.nightMats = W.nightMats || [];
      W.nightMats.push({ mat, on: 2.4, day: 0.6 });   // (at 3.2 every bulb was a ball of light as big as his head, BUG-754)
      const im = new THREE.InstancedMesh(new THREE.SphereGeometry(laM(0.04), 8, 6), mat, bulbs.length);
      const m4 = new THREE.Matrix4();
      // the cable they hang from (they hung in the air one by one)
      const cable = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 4, 1, true).translate(0, 0.5, 0), laMaterials().steel, bulbs.length - 1), up = new THREE.Vector3(0, 1, 0), at = new THREE.Vector3(), to = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
      for (let i = 1; i < bulbs.length; i++) { at.set(...bulbs[i - 1]); to.set(...bulbs[i]).sub(at); const l = to.length(); at.y += laM(0.04); q.setFromUnitVectors(up, l > 1e-4 ? to.divideScalar(l) : up); cable.setMatrixAt(i - 1, m4.compose(at, q, s.set(1, Math.max(l, 1e-4), 1))); }
      cable.castShadow = false; cable.userData.noShadow = true; cable.name = 'la-string-cable'; W.group.add(cable);
      bulbs.forEach(([x, y, z], i) => { m4.makeTranslation(x, y, z); im.setMatrixAt(i, m4); });
      W.group.add(im);
      // the posts
      const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.08, h + 0.4, 6).translate(0, (h + 0.4) / 2, 0), laMaterials().steel, pts.length);
      pts.forEach((p, i) => { m4.makeTranslation(p.x, p.y || 0, p.z); posts.setMatrixAt(i, m4); });
      W.group.add(posts);
    }

// --- The pier ----------------------------------------------------------------------------------------------
// The pier turned to sheet L-102's angle (Jeremiah, 2026-12-08, option B): 16 degrees north of west, about the
// north-east corner of its walkway (sheet 298, 700), so the whole land end swings away from the promenade and the
// ramp up to it stays 1 in 12 or gentler. Everything on the pier is
// laid out square in its own frame (as C-102 drew it, due west) and the frame is turned; these carry its places
// and headings out on to the map.
const LA_PIER_TURN = (() => { const p = laSheet(298, 700), a = -16 * Math.PI / 180; return { px: p.x, pz: p.z, a, c: Math.cos(a), s: Math.sin(a) }; })();
// A pier-frame point (LA-local) on the map: into out, or a new { x, z, y }
function laPierPt(p, out) {
      const T = LA_PIER_TURN, dx = p.x - T.px, dz = p.z - T.pz, o = out || {};
      o.x = T.px + dx * T.c + dz * T.s; o.z = T.pz - dx * T.s + dz * T.c;
      if (p.y !== undefined) o.y = p.y;
      return o;
    }
// A heading in the pier's frame, on the map
function laPierYaw(yaw) { return yaw + LA_PIER_TURN.a; }
// Him at a pier-frame spot and heading (each frame, nothing new made)
const laPierTmp = {};
function laPierSetHim(x, z, y, yaw) {
      laPierTmp.x = x; laPierTmp.z = z; laPierTmp.y = undefined;
      laPierPt(laPierTmp, laPierTmp);
      indoorTrip.pos.x = laPierTmp.x + LA_ORIGIN.x; indoorTrip.pos.z = laPierTmp.z + LA_ORIGIN.z; indoorTrip.pos.y = y;
      if (yaw !== undefined) indoorTrip.rotY = yaw + LA_PIER_TURN.a;
    }
// A pier-frame point as a world-space vector (where a thing is handed to him from)
function laPierV3(x, y, z) { const p = laPierPt({ x, z }); return new THREE.Vector3(p.x + LA_ORIGIN.x, y, p.z + LA_ORIGIN.z); }
// Walks and headings given in the pier's frame
function laWalkPier(pts, speed) { return laWalkLocal(pts.map(q => laPierPt(q)), speed); }
function laFacePier(yaw) { laFace(laPierYaw(yaw)); }
// The ramp from the promenade up to the pier: its head the walkway's land end (sheet x 298, rows 715-775) as the
// pier's turn puts it, its foot straight across the promenade's west edge (sheet x 318) level with the promenade;
// a slab sloping between them (two triangles, so its four corners are exact), and the same as the floor he walks on
function laPierRampPlan() {
      const a = laPierPt(laSheet(298, 715)), b = laPierPt(laSheet(298, 775)), x0 = laPromenadePlan().x0;
      const yTop = LA_PIER_Y, yFoot = laGroundLocal(x0 + 0.5, 0) + 0.2;
      return { head: [a, b], foot: [{ x: x0, z: a.z }, { x: x0, z: b.z }], yTop, yFoot, mid: { x: x0, z: (a.z + b.z) / 2 }, headMid: { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 } };
    }
function laPierRamp(W, mat, proxy) {
      const R = laPierRampPlan(), [a, b] = R.head, [c, d] = R.foot;
      const v = [a.x, R.yTop, a.z, b.x, R.yTop, b.z, d.x, R.yFoot, d.z, c.x, R.yFoot, c.z];
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      geo.setIndex([0, 1, 2, 0, 2, 3]);   // (head north, head south, foot south, foot north: facing up)
      geo.computeVertexNormals();
      if (mat && mat.userData && mat.userData.laTile) laTileUVs(geo, geo.attributes.position, geo.attributes.normal, mat.userData.laTile);
      const top = new THREE.Mesh(geo, mat); top.receiveShadow = true; top.castShadow = true;
      W.group.add(top);
      const fl = new THREE.Mesh(geo, proxy); W.floors.add(fl);
      // its sides: a board down each edge to the sand
      [[a, c], [b, d]].forEach(([h, f]) => { const l = Math.hypot(f.x - h.x, f.z - h.z), m = laBox(W.group, 0.12, 0.3, l, mat, (h.x + f.x) / 2, (R.yTop + R.yFoot) / 2 - 0.15, (h.z + f.z) / 2); m.rotation.order = 'YXZ'; m.rotation.set(Math.atan2(R.yTop - R.yFoot, l), Math.atan2(f.x - h.x, f.z - h.z), 0); });   // (its foot end down)
      W.pierRamp = R;
    }
// The pier's frame as a group (and its floors' twin): what is built in pier-frame coordinates goes in it
function laPierGroup(parent, name) {
      const T = LA_PIER_TURN, outer = new THREE.Group(), inner = new THREE.Group();
      outer.name = name; outer.position.set(T.px, 0, T.pz); outer.rotation.y = T.a;
      inner.position.set(-T.px, 0, -T.pz);
      outer.add(inner); parent.add(outer);
      return inner;
    }

// The pier's layout in its own frame (laPierPt puts it on the map): the walkway from the land, the amusement square
// at its sea end, the observation deck off the walkway's north side at the land end, and the walk out west to the
// far end (extZ, js/lapier.js laPierEndPlan); the deck's height Y
function laPierPlan() {
      const S = laSheet, walk = { a: S(180, 700), b: S(298, 790) }, sq = { a: S(60, 615), b: S(180, 835) };
      const obs = { x0: walk.b.x - 13, x1: walk.b.x - 1, z0: walk.a.z - 9, z1: walk.a.z };
      return { walk, sq, obs, extZ: { z0: sq.a.z + 14 - 3.2, z1: sq.a.z + 14 + 3.2 }, Y: LA_PIER_Y };
    }
function* laBuildPier(W) {
      const M = laMaterials(), g = new THREE.Group();
      g.name = 'la-pier';
      const S = laSheet, Y = LA_PIER_Y, PF = laPierGroup(W.floors, 'la-pier-floors');
      const deck = M.deckPier, pile = new THREE.MeshStandardMaterial({ color: 0x4a3b2c, roughness: 0.9 });
      // (the deck ends on the sand west of the promenade; a ramp runs up to it from the promenade)
      const PL = laPierPlan(), walk = PL.walk, sq = PL.sq;
      const plank = (a, b) => {
        laBox(g, b.x - a.x, 0.3, b.z - a.z, deck, (a.x + b.x) / 2, Y - 0.15, (a.z + b.z) / 2);
        laBox(PF, b.x - a.x, 0.1, b.z - a.z, M.proxy, (a.x + b.x) / 2, Y - 0.05, (a.z + b.z) / 2, { shadow: false });
        for (let x = a.x + 2; x < b.x - 1; x += 4.5) for (let z = a.z + 1.5; z < b.z - 1; z += 5) laCyl(g, 0.25, 0.25, Y + 3.4, pile, x, (Y - 4) / 2, z, 8);
      };
      plank(walk.a, walk.b);
      plank(sq.a, sq.b);
      // the ramp up from the promenade: square to the promenade's edge at its foot and to the turned walkway at its
      // head, so it meets both cleanly (laPierRamp; built on the map, not in the pier's frame)
      laPierRamp(W, deck, M.proxy);
      // railings round the edges (open at the land end)
      const rail = M.white;
      const railRun = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), yaw = Math.atan2(-(z1 - z0), x1 - x0); laBox(g, l, 0.09, 0.09, rail, (x0 + x1) / 2, Y + 1.7, (z0 + z1) / 2, { ry: yaw }); for (let k = 0; k <= l; k += 2.0) laBox(g, 0.08, 1.7, 0.08, rail, x0 + (x1 - x0) * k / l, Y + 0.85, z0 + (z1 - z0) * k / l, { shadow: false }); };
      // (the north side open at the land end on to the observation deck)
      const obs = PL.obs;
      railRun(walk.a.x, walk.a.z, obs.x0, walk.a.z); railRun(obs.x1, walk.a.z, walk.b.x, walk.a.z); railRun(walk.a.x, walk.b.z, walk.b.x, walk.b.z);
      // the observation deck (L-102, beside the carousel at the land end): planks on piles, railings round its three
      // open sides, two benches facing the sea, two coin binoculars, its sign
      plank({ x: obs.x0, z: obs.z0 }, { x: obs.x1, z: obs.z1 });
      railRun(obs.x0, obs.z0, obs.x1, obs.z0); railRun(obs.x0, obs.z0, obs.x0, obs.z1); railRun(obs.x1, obs.z0, obs.x1, obs.z1);
      [obs.x0 + 3, obs.x0 + 7].forEach(x => { laBox(g, 2.6, 0.08, 0.7, deck, x, Y + 0.72, obs.z0 + 1.6); laBox(g, 2.6, 0.7, 0.12, deck, x, Y + 1.05, obs.z0 + 1.95); [-1, 1].forEach(e => laBox(g, 0.08, 0.72, 0.6, M.steel, x + e * 1.2, Y + 0.36, obs.z0 + 1.6)); });   // (their legs: they hung in the air)
      [obs.x0 + 1.2, obs.x1 - 2.2].forEach(x => { laCyl(g, 0.08, 0.1, 1.7, M.steel, x, Y + 0.85, obs.z0 + 0.8, 8); laBox(g, 0.6, 0.3, 0.45, new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.4, metalness: 0.5 }), x, Y + 1.75, obs.z0 + 0.8); });
      const obsSg = laPolSignNight(W, 'OBSERVATION DECK', 4.4, 0.6, { bg: '#1e3a5f', fg: '#fde68a', on: 0.6, day: 0.1 }); laSignBack(obsSg); obsSg.position.set((obs.x0 + obs.x1) / 2, Y + 3.75, obs.z1 - 0.1); obsSg.rotation.y = Math.PI; g.add(obsSg);
      // (2.16 m clear under it, hung from a beam between its two posts: it hung 1.4 m over the deck, held by nothing, and people walked through it)
      [obs.x0 + 0.3, obs.x1 - 0.3].forEach(x => laBox(g, 0.12, 4.18, 0.12, M.steel, x, Y + 2.09, obs.z1 - 0.1));
      laBox(g, obs.x1 - obs.x0 - 0.48, 0.12, 0.12, M.steel, (obs.x0 + obs.x1) / 2, Y + 4.11, obs.z1 - 0.1);
      // (the west side open where the walk out to the observation deck starts, js/lapier.js)
      const extZ = PL.extZ;
      railRun(sq.a.x, sq.a.z, sq.b.x, sq.a.z); railRun(sq.a.x, sq.b.z, sq.b.x, sq.b.z); railRun(sq.a.x, sq.a.z, sq.a.x, extZ.z0); railRun(sq.a.x, extZ.z1, sq.a.x, sq.b.z);
      railRun(sq.b.x, sq.a.z, sq.b.x, walk.a.z); railRun(sq.b.x, walk.b.z, sq.b.x, sq.b.z);
      // pier entrance welcome arch at the top of the ramp
      const archX = walk.b.x - 0.5, archZ = (walk.a.z + walk.b.z) / 2;
      [walk.a.z + 1.2, walk.b.z - 1.2].forEach(z => laBox(g, 0.45, 5.8, 0.45, M.white, archX, Y + 2.9, z));
      laBox(g, 0.55, 0.7, walk.b.z - walk.a.z - 1.4, M.canopy, archX, Y + 5.8, archZ);
      const pArch = laPolSignNight(W, 'KELO BEACH PIER', 10.5, 1.1, { bg: '#1e3a5f', fg: '#fde68a', on: 1.5, day: 0.15, family: 'Arial Black, Arial, sans-serif' });
      pArch.position.set(archX + 0.3, Y + 5.8, archZ); pArch.rotation.y = Math.PI / 2; g.add(pArch);
      // food and retail stalls along the walkway (north side), benches (south side)
      const stallCols = [0xef4444, 0x3b82f6, 0x22c55e, 0xfacc15];
      const stallLamp = laPolNightMat(W, { color: 0xfff3d6, emissive: 0xffe2b0, on: 1.8, day: 0.05 });
      const stallNames = ['PRETZELS', 'TACKLE & BAIT', 'LEMONADE'];
      W.pierStalls = {};
      const RP = laPierRidesPlan(PL);
      const stands = [];
      RP.stalls.forEach((st, i) => {
        const x = st.x, z = st.stallZ, col = new THREE.MeshStandardMaterial({ color: stallCols[i], roughness: 0.6 });
        stands.push({ file: i === 1 ? 'tackle-stand.glb' : 'pier-stand.glb', color: stallCols[i], x, y: Y, z, w: 8, h: 4.8, d: 4.5 });
        { const q = laPierPt({ x: x + 0.7, y: Y + 0.13, z: z + 1.35 }); (W.servers = W.servers || []).push({ x: q.x, y: Y + 0.13, z: q.z, yaw: laPierYaw(0), k: [5, 10, 0][i], lamp: laStandLamp(g, stands[stands.length - 1], true) }); }
        { const q = laPierPt({ x, y: Y, z: z + 4.4 }); (W.poolSpots = W.poolSpots || []).push({ x: q.x, y: Y, z: q.z, size: 10, k: 1 }); }
        const stSg = laPolSignNight(W, stallNames[i], 5.2, 0.65, { bg: '#ffffff', fg: '#1e293b', on: 0.9, day: 0 }); stSg.position.set(x, Y + 5.46, z + 2.6); g.add(stSg);
        laBox(g, 5.4, 0.78, 0.07, col, x, Y + 5.46, z + 2.55);   // (its board up on the roof's front edge: between roof and awning half of the name was hidden)
        W.pierStalls[st.id] = { id: st.id, title: st.title, label: stallNames[i], x, z: st.z, stallZ: z, y: Y };
      });
      laStands(W, g, stands, stallLamp);
      for (const x of LA_PIER_BENCH.at) laBox(g, LA_PIER_BENCH.half * 2, 0.72, 0.75, deck, walk.a.x + x, Y + 0.36, walk.b.z - 1.2);
      yield;
      // The Ferris wheel on the square: two A-frames holding the axle, a lit rim and spokes that turn,
      // sixteen gondolas that hang level; a loading platform at the bottom
      const wc = RP.wc, R = 18.0, hang = 3.8, hubY = Y + 0.05 + hang + R;
      const frame = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.55, metalness: 0.1 }); frame.userData.surface = 'paint';   // (painted white: as bare steel a spoke mirrored the sun into the lens, BUG-670)
      [-2.4, 2.4].forEach(dz => [-1, 1].forEach(sd => { const leg = laBox(g, 0.55, hubY + 1.0, 0.55, frame, wc.x + sd * 5.5, (Y + hubY) / 2, wc.z + dz, { rz: sd * 0.24 }); }));
      laCyl(g, 0.45, 0.45, 5.2, frame, wc.x, hubY, wc.z, 12, { rx: Math.PI / 2 });
      const wheel = new THREE.Group();
      wheel.position.set(wc.x, hubY, wc.z);
      wheel.userData.laKeep = true;
      const rimMat = laPolNightMat(W, { color: 0xf8fafc, emissive: 0xffc05a, on: 1.6, day: 0.25, roughness: 0.4, metalness: 0.5 });
      [-1.4, 1.4].forEach(dz => { const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.16, 6, 64), rimMat); rim.position.z = dz; wheel.add(rim); const inner = new THREE.Mesh(new THREE.TorusGeometry(R * 0.55, 0.11, 6, 48), rimMat); inner.position.z = dz; wheel.add(inner); });
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; [-1.4, 1.4].forEach(dz => { const sp = new THREE.Mesh(new THREE.BoxGeometry(R, 0.1, 0.1), frame); sp.position.set(Math.cos(a) * R / 2, Math.sin(a) * R / 2, dz); sp.rotation.z = a; wheel.add(sp); }); }
      laMergeStatic(wheel);
      g.add(wheel);
      const gondolas = [];
      const gCols = [0xef4444, 0xfacc15, 0x3b82f6, 0x22c55e];
      for (let i = 0; i < 16; i++) {
        const gd = new THREE.Group(), col = new THREE.MeshStandardMaterial({ color: gCols[i % 4], roughness: 0.5 });
        gd.userData.laKeep = true;
        // pivot at the group's origin; the cab hangs below it: floor at -hang
        // (the hanger rod stops at the cabin roof)
        laBox(gd, 0.12, 0.4, 0.12, frame, 0, -0.2, 0);
        laBox(gd, 2.6, 0.12, 2.0, col, 0, -hang + 0.06, 0);
        // (open on the +z side: that is where he steps in)
        laBox(gd, 2.6, 1.3, 0.1, col, 0, -hang + 0.71, -0.95);
        [-1, 1].forEach(sd => laBox(gd, 0.1, 1.3, 2.0, col, sd * 1.25, -hang + 0.71, 0));
        laBox(gd, 2.8, 0.14, 2.2, col, 0, -0.4, 0);
        [-1.24, 1.24].forEach(x => [-0.95, 0.95].forEach(z => laBox(gd, 0.09, hang - 1.83, 0.09, col, x, (0.89 - hang) / 2, z)));   // (four posts from the tub to its roof: the roof hung over it on nothing)
        laBox(gd, 2.2, 0.1, 0.6, M.white, 0, -hang + 0.12 + 0.55, -0.65);
        laMergeStatic(gd);
        g.add(gd);
        gondolas.push(gd);
      }
      // the loading platform
      laBox(g, 6.0, 0.15, 4.4, laFloor('concrete', { size: null, color: 0xb4afa4 }), wc.x, Y + 0.02, wc.z + 0.0, { shadow: false });
      // (and the floor he walks on there, js/kelo-ik.js: without it his feet went to the deck below, through the platform)
      laBox(PF, 6.0, 0.1, 4.4, M.proxy, wc.x, Y + LA_WHEEL_STEP - 0.05, wc.z, { shadow: false });
      const wl = laSignPlane('THE WHEEL', 4.6, 0.9, { bg: '#7c2d12', fg: '#fde68a' }); laSignBack(wl, true); wl.position.set(wc.x + 5.2, Y + 3.6, wc.z + 3.2); g.add(wl);
      laBox(g, 0.14, 3.2, 0.14, M.steel, wc.x + 5.2, Y + 1.6, wc.z + 3.18);
      // the bar across each opening, on a hinge at its left post: all sixteen in one drawing, put in place every frame (laWheelBars)
      const bars = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 0.1, 0.1).translate(1.3, 0, 0), new THREE.MeshStandardMaterial({ roughness: 0.5 }), 16);
      bars.name = 'la-wheel-bars'; bars.userData.laKeep = true; bars.castShadow = true;
      bars.boundingSphere = new THREE.Sphere(new THREE.Vector3(wc.x, hubY - hang / 2, wc.z), R + hang + 4);   // (all round the wheel, wherever they are: seen only when the wheel is)
      gondolas.forEach((gd, i) => bars.setColorAt(i, new THREE.Color(gCols[i % 4])));
      g.add(bars);
      gondolas.forEach(gd => { gd.userData.solidWith = [bars]; });   // (js/solid.js: his while he gets in and out; it swings faster than the index looks round)
      W.wheel = { bars, barOpen: gondolas.map(() => 0), group: wheel, gondolas, R, hubY, c: wc, angle: 0, phase: 'turn', t: 0, step: Math.PI * 2 / 16, rider: null, hang, base: 0 };
      W.ticks.push(laWheelTick);
      // The roller coaster round the square: a looping track on white supports, a little train on it
      const cp = [];
      const cx = (sq.a.x + sq.b.x) / 2, cz = (sq.a.z + sq.b.z) / 2, rx = (sq.b.x - sq.a.x) / 2 - 2.6, rz = (sq.b.z - sq.a.z) / 2 - 2.6;
      for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; cp.push(new THREE.Vector3(cx + Math.cos(a) * rx, Y + 10.0 + Math.sin(a * 2) * 5.0 + Math.cos(a * 3) * 2.0, cz + Math.sin(a) * rz)); }
      const curve = new THREE.CatmullRomCurve3(cp, true);
      const trackMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4, metalness: 0.5 });
      [-0.75, 0.75].forEach(o => {
        const pts = curve.getSpacedPoints(240).map((p, i, arr) => { const q = arr[(i + 1) % arr.length], t = new THREE.Vector3().subVectors(q, p).normalize(), side = new THREE.Vector3(-t.z, 0, t.x).normalize(); return p.clone().addScaledVector(side, o); });
        const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 240, 0.12, 6, true), trackMat);
        tube.castShadow = true; g.add(tube);
      });
      // (no support on the walk from the pier walkway to the wheel, which runs at walk.b.z - 2.6)
      curve.getSpacedPoints(26).forEach(p => { if (Math.abs(p.z - (walk.b.z - 2.6)) < laM(1.2) && p.x < walk.a.x + 3) return; laBox(g, 0.35, p.y - Y, 0.35, M.white, p.x, (p.y + Y) / 2, p.z); });
      const coaster = new THREE.Group(); coaster.userData.laKeep = true;
      const carMats = [0xdc2626, 0x2563eb, 0xdc2626, 0x2563eb].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, metalness: 0.3 }));
      const cars = carMats.map(m => {
        const c = new THREE.Group();
        laBox(c, 2.4, 1.0, 1.8, m, 0, 0.55, 0);
        laBox(c, 0.45, 0.8, 1.6, m, -0.9, 1.2, 0);
        laBox(c, 0.14, 0.28, 1.5, M.white, 0.55, 1.12, 0);
        laBox(c, 1.6, 0.25, 1.5, M.dark, 0, 0.15, 0);
        coaster.add(c);
        return c;
      });
      g.add(coaster);
      laCoasterCars(cars, carMats);
      // Coaster boarding station at the lowest point on the loop
      let stationU = 0.875, minY = Infinity;
      for (let i = 0; i < 200; i++) {
        const u = i / 200, pt = curve.getPointAt(u);
        if (pt.y < minY) { minY = pt.y; stationU = u; }
      }
      const stPt = curve.getPointAt(stationU), stNext = curve.getPointAt((stationU + 0.003) % 1);
      const stTan = new THREE.Vector3().subVectors(stNext, stPt).setY(0).normalize();
      const stSide = new THREE.Vector3(-stTan.z, 0, stTan.x).normalize();
      if ((stPt.x - cx) * stSide.x + (stPt.z - cz) * stSide.z < 0) stSide.negate();
      // Keep local +X aligned with stTan and local +Z aligned with stSide (away from track)
      const stYaw = Math.atan2(-stTan.z, stTan.x);
      const stationY = stPt.y + 0.5;   // (level with the cars' floor, 0.54 over the rail: from 0.15 he had 53 cm to climb over their side)
      const stDeck = { x: stPt.x + stSide.x * 2.4, z: stPt.z + stSide.z * 2.4, y: stationY };
      const stRampTop = { x: stDeck.x + stTan.x * 2.6, z: stDeck.z + stTan.z * 2.6, y: stationY };
      const stFoot = { x: stDeck.x + stTan.x * 9.4, z: stDeck.z + stTan.z * 9.4, y: Y };
      const stGrp = new THREE.Group();
      stGrp.position.set(stDeck.x, Y, stDeck.z);
      stGrp.rotation.y = stYaw;
      const stH = stationY - Y, zs = Math.sign(-stTan.z * stSide.x + stTan.x * stSide.z) || 1;   // (+Z may point at the track: the rail stood between the deck and the train, the gate on the far side, and he went through the rail)
      laBox(stGrp, 5.2, 0.25, 2.8, deck, 0, stH - 0.125, 0);
      [[-2.2, -1.1], [2.2, -1.1], [-2.2, 1.1], [2.2, 1.1]].forEach(([px, pz]) => laBox(stGrp, 0.24, stH, 0.24, M.white, px, stH / 2, pz));
      // Back & end safety rails + boarding gate on the track side (-Z in stGrp)
      laBox(stGrp, 5.2, 0.08, 0.08, M.white, 0, stH + 1.0, 1.32 * zs);
      [-2.5, -1.2, 0, 1.2, 2.5].forEach(px => laBox(stGrp, 0.08, 1.0, 0.08, M.white, px, stH + 0.5, 1.32 * zs, { shadow: false }));
      laBox(stGrp, 0.08, 0.08, 2.6, M.white, -2.5, stH + 1.0, 0);
      [-1.4, 1.4].forEach(px => laBox(stGrp, 0.16, 2.9, 0.16, M.white, px, stH + 1.45, -1.25 * zs));
      laBox(stGrp, 3.0, 0.24, 0.18, M.canopy, 0, stH + 2.9, -1.25 * zs);
      const cSign = laPolSignNight(W, 'COASTER', 2.8, 0.65, { bg: '#991b1b', fg: '#fde68a', on: 1.6, day: 0.25, family: 'Arial Black, Arial, sans-serif' });
      cSign.position.set(0, stH + 2.9, -1.14 * zs);
      if (zs < 0) cSign.rotation.y = Math.PI;
      stGrp.add(cSign);
      // A stair along +X from the platform's edge (x = 2.6) down to the pier's deck (x = 9.1): 13 rises of 17 cm, treads 34 cm deep. (It was
      // a ramp, 28 degrees steep, nearly seven times what a ramp may be: his shins went into it)
      const stRise = stH / 13, stRun = 6.5 / 12, stPitch = -Math.atan2(stH, 6.5), stHyp = Math.hypot(6.5, stH), stMid = 2.6 + 6.5 / 2, railH = laM(0.9);
      for (let i = 1; i <= 12; i++) laBox(stGrp, stRun + 0.03, 0.09, 2.2, deck, 9.1 - (i - 0.5) * stRun, i * stRise - 0.045, 0);
      [-1.06, 1.06].forEach(pz => {
        laBox(stGrp, stHyp, 0.42, 0.1, M.white, stMid, stH / 2 - 0.12, pz, { rz: stPitch });                          // the string the treads are let into
        laBox(stGrp, stHyp, 0.08, 0.08, M.white, stMid, stH / 2 + stRise / 2 + railH, pz, { rz: stPitch });               // the handrail, 0.9 m over the treads
        [0.2, 3.2, 6.3].forEach(d => laBox(stGrp, 0.08, railH + 0.2, 0.08, M.white, 2.6 + d, stH * (1 - d / 6.5) + stRise / 2 + railH / 2 - 0.1, pz, { shadow: false }));
      });
      g.add(stGrp);
      const coasterLen = curve.getLength();
      // the track's highest point: the train's speed anywhere is what it gains falling from there (the lift
      // hill's chain takes it up at 2 m/s)
      let topY = -Infinity; for (let i = 0; i < 400; i++) topY = Math.max(topY, curve.getPointAt(i / 400).y);
      W.coaster = { curve, len: coasterLen, cars, u: 0, v: 0, topY, stationU, stationPos: stPt, stationSide: stSide, stationDeck: stDeck, stationRampTop: stRampTop, stationFoot: stFoot, rider: false, hold: false, wantStop: false, lapDist: 0, boardK: 1 };
      const _cp0 = new THREE.Vector3(), _cp1 = new THREE.Vector3(), _cp = new THREE.Vector3(), _cq = new THREE.Vector3(), _cm = new THREE.Matrix4(), _cu = new THREE.Vector3(0, 1, 0);
      // Real speeds (units/s, LA_U 1.6 a metre): g 9.81 m/s², 2 m/s on the lift, 15 m/s at most; away from the
      // station at 1.5 m/s², braking into it at 3 m/s² to a stand at the platform
      const CG = 9.81 * LA_U, CLIFT = 2 * LA_U, CMAX = 15 * LA_U, CGO = 1.5 * LA_U, CBRAKE = 3 * LA_U;
      W.ticks.push((t, dt) => {
        const C = W.coaster, len = C.len;
        dt = Math.min(dt, 0.25);
        if (C.hold) { C.v = 0; C.braking = false; }
        else {
          C.curve.getPointAt(C.u, _cp0);
          const vE = Math.min(CMAX, Math.sqrt(CLIFT * CLIFT + 2 * CG * Math.max(0, C.topY - _cp0.y)));
          let v = Math.min(vE, C.v + CGO * dt);
          if (C.v > vE) v = vE;
          // called to the station: brake steadily (about 3 m/s²) to stop at the platform; called too late to stop
          // there gently, it goes round once more
          const toStation = (((C.stationU - C.u) % 1 + 1) % 1) * len;
          if (C.wantStop) {
            const need = C.v * C.v / (2 * Math.max(toStation, 1e-3));
            if (C.braking || (need >= CBRAKE * 0.95 && need <= CBRAKE * 1.15)) { C.braking = true; v = Math.max(0, C.v - need * dt); }
          }
          const ds = (C.v + v) / 2 * dt;
          C.v = v;
          if (C.rider) C.lapDist += ds / len;
          if (C.braking && (ds >= toStation || v === 0)) { C.u = C.stationU; C.v = 0; C.hold = true; C.wantStop = false; C.braking = false; }
          else C.u = (C.u + ds / len) % 1;
        }
        // (he is drawn before this runs, where he was put a frame ago: the cars stand where they were then too, and he is put where they come to. At 10 m/s he sat half a metre behind his seat)
        const shown = C.shown === undefined ? C.u : C.shown; C.shown = C.u;
        for (let i = 0; i < C.cars.length; i++) {
          const c = C.cars[i];
          const u = (shown - i * 2.6 / len + 1) % 1;
          C.curve.getPointAt(u, _cp);
          C.curve.getPointAt((u + 0.003) % 1, _cq);
          c.position.copy(_cp);
          // (turned in the pier's own frame. Object3D.lookAt takes a point of the world: every car looked at one far spot all the way round, level on the lift hill
          // and in the drops, and he sat askew in his, up to straight across it)
          c.quaternion.setFromRotationMatrix(_cm.lookAt(_cq, _cp, _cu)); c.rotateY(-Math.PI / 2);
          if (i === 0 && C.rider) {
            C.curve.getPointAt(C.u, _cp); C.curve.getPointAt((C.u + 0.003) % 1, _cq);
            // in his seat; while boarding or getting off (boardK 0..1) he steps between the deck and it
            const dx = _cq.x - _cp.x, dz = _cq.z - _cp.z, hLen = Math.hypot(dx, dz) || 1, k = C.boardK, D = C.stationDeck;
            // (his seat in the car's own frame: it climbs and drops with him in it)
            const seat = laCoasterSeat(_cq.sub(_cp).normalize(), LA_COASTER_SEAT.on, LA_COASTER_SEAT.up - (KELO_LEG_Y - KELO_THIGH_R)), sx = _cp.x + seat.x, sy = _cp.y + seat.y, sz = _cp.z + seat.z;
            laPierSetHim(D.x + (sx - D.x) * k, D.z + (sz - D.z) * k, D.y + (sy - D.y) * k + Math.sin(k * Math.PI) * 0.25, Math.atan2(dx, dz));
            indoorTrip.lean = seat.lean * k;
          }
        }
      });
      yield;
      // The tilting-arm ride (A-105's green ride): a tower 7.7 m tall (at 6 m its cars came down to 0.6 m over the deck, and his way back from the
      // pier's end runs under them: 2.3 m clear now) on the square's north side, an arm 9 m across on
      // a pivot at its top swinging up and over, a four-seat car at each end that stays level; turning slowly on its
      // base. It runs for show (he watches it).
      const tc = { x: (sq.a.x + sq.b.x) / 2, z: wc.z - 22 }, tH = 12.3, green = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.45, metalness: 0.3 });
      laCyl(g, 3.2, 3.6, 0.5, M.steel, tc.x, Y + 0.25, tc.z, 16);
      const tilt = new THREE.Group(); tilt.position.set(tc.x, Y + 0.5, tc.z); tilt.userData.laKeep = true;
      laCyl(tilt, 0.6, 0.85, tH, green, 0, tH / 2, 0, 12);
      const arm = new THREE.Group(); arm.position.y = tH; arm.userData.laKeep = true;
      laBox(arm, 14.4, 0.6, 0.6, green, 0, 0, 0);
      const seats = [-1, 1].map(sd => {
        const sg = new THREE.Group(); sg.position.x = sd * 7.2; sg.userData.laKeep = true;
        laBox(sg, 0.2, 1.6, 0.2, M.steel, 0, -0.8, 0);
        laBox(sg, 2.4, 0.9, 1.8, new THREE.MeshStandardMaterial({ color: sd > 0 ? 0xfacc15 : 0xef4444, roughness: 0.5 }), 0, -1.9, 0);
        arm.add(sg); return sg;
      });
      tilt.add(arm); g.add(tilt);
      const tSign = laSignPlane('THE TILT', 3.0, 0.6, { bg: '#14532d', fg: '#fde68a' }); laSignBack(tSign, true); tSign.position.set(tc.x, Y + 2.2, tc.z + 3.7); g.add(tSign);
      W.tiltRide = { c: tc, tilt, arm, seats };
      W.ticks.push((t) => {
        const T = W.tiltRide, a = Math.sin(t * 0.55) * 1.25;
        T.tilt.rotation.y = t * 0.18;
        T.arm.rotation.z = a;
        for (let i = 0; i < T.seats.length; i++) T.seats[i].rotation.z = -a;   // (the cars stay level)
      });
      // The carousel near the pier's land end: a striped canopy over horses that rise and fall as it turns
      const cc = RP.cc;
      // (house: its platform, column, posts and roof in plain shapes, until the Blender one is there: laCarouselHouse)
      const house = new THREE.Group(); house.userData.laKeep = true; g.add(house);
      laCyl(house, 7.2, 7.2, 0.4, new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.5 }), cc.x, Y + 0.2, cc.z, 24);
      laCyl(PF, 7.2, 7.2, 0.4, M.proxy, cc.x, Y + 0.2, cc.z, 24);   // (what he walks on there: he waded through it, his feet on the deck)
      // (L-102's historic carousel at the land end: an octagonal pavilion, eight posts, an octagonal roof with a dome
      // and lantern on top)
      const roofMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 }), domeMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.4, metalness: 0.3 });
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(8.7, 2.6, 8), roofMat);
      canopy.position.set(cc.x, Y + 7.9, cc.z); canopy.rotation.y = Math.PI / 8; canopy.castShadow = true; house.add(canopy);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(2.6, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
      dome.position.set(cc.x, Y + 8.9, cc.z); dome.castShadow = true; house.add(dome);
      laCyl(house, 0.5, 0.5, 1.2, M.white, cc.x, Y + 11.7, cc.z, 8);
      for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * Math.PI * 2; laCyl(house, 0.16, 0.16, 6.4, M.white, cc.x + Math.cos(a) * 8.0, Y + 3.4, cc.z + Math.sin(a) * 8.0, 8); }
      const carRim = laPolNightMat(W, { color: 0xfef3c7, emissive: 0xffd27a, on: 2.0, day: 0.2 });
      const carEave = new THREE.Mesh(new THREE.TorusGeometry(8.4, 0.12, 6, 8).rotateX(Math.PI / 2).rotateY(Math.PI / 8), carRim);
      carEave.position.set(cc.x, Y + 6.5, cc.z); house.add(carEave);
      laCyl(house, 0.08, 0.2, 1.4, new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.7 }), cc.x, Y + 12.9, cc.z, 8);
      laCyl(house, 0.6, 0.6, 6.8, M.white, cc.x, Y + 3.6, cc.z, 12);
      const carSign = laPolSignNight(W, 'CAROUSEL', 3.4, 0.72, { bg: '#991b1b', fg: '#fde68a', on: 0.55, day: 0.2, family: 'Arial Black, Arial, sans-serif' });
      laSignBack(carSign); carSign.position.set(cc.x + 3.6, Y + 3.0, cc.z + 7.6); g.add(carSign);
      laBox(house, 0.12, 2.7, 0.12, M.steel, cc.x + 3.6, Y + 1.35, cc.z + 7.58);
      laMergeStatic(house);
      const spin = new THREE.Group(); spin.position.set(cc.x, Y + 0.4, cc.z); spin.userData.laKeep = true;
      const horses = [];
      for (let i = 0; i < 10; i++) {
        const a = i / 10 * Math.PI * 2, h = new THREE.Group(), body = new THREE.Group();
        h.position.set(Math.cos(a) * 5.4, 0, Math.sin(a) * 5.4); h.rotation.y = -a; body.position.y = 1.8;
        h.add(body); spin.add(h); horses.push(body);   // (body: where the horse is, up and down; the pictures of all ten hang on it)
      }
      const drawn = laCarouselDrawn(spin, horses, rail);
      g.add(spin);
      W.carousel = { c: cc, spin, horses, rider: null, Y, hold: false, wantStop: false, mountK: 1, w: 0 };
      laCarouselCarved(W.carousel, drawn); laCarouselHouse(W, W.carousel, g, house, carSign);
      // (it stops for boarding with horse 0 due south, at the gate: spin angle 3/2 pi, mod 2 pi)
      const boardTheta = Math.PI * 1.5;
      W.ticks.push((t, dt) => {
        const cr = W.carousel;
        // about 5 turns a minute (0.5 rad/s); it winds up and slows down at 0.15 rad/s² (0.8 m/s² at the outer
        // horses), and when called to the gate it slows to a stand there (called too late, it goes round again)
        const dtc = Math.min(dt, 0.25), TAU = Math.PI * 2;
        if (cr.hold) { cr.w = 0; cr.braking = false; }
        else {
          const prev = cr.spin.rotation.y, toGate = ((boardTheta - prev) % TAU + TAU) % TAU;
          let w = Math.min(0.5, (cr.w || 0) + 0.15 * dtc);
          if (cr.wantStop) {
            const need = (cr.w || 0) * (cr.w || 0) / (2 * Math.max(toGate, 1e-4));
            if (cr.braking || (need >= 0.14 && need <= 0.2)) { cr.braking = true; w = Math.max(0, (cr.w || 0) - need * dtc); }
          }
          const dth = ((cr.w || 0) + w) / 2 * dtc;
          cr.w = w;
          if (cr.braking && (dth >= toGate || w === 0)) { cr.spin.rotation.y = prev + toGate; cr.hold = true; cr.wantStop = false; cr.braking = false; cr.w = 0; }
          else cr.spin.rotation.y = prev + dth;
        }
        for (let i = 0; i < cr.horses.length; i++) {
          // (geared to its turning, as a real one: they went up and down while it stood, with him getting on. Horse 0 is low at the gate)
          cr.horses[i].position.y = 1.8 + Math.sin((cr.spin.rotation.y - boardTheta) * LA_HORSE.laps - Math.PI / 2 + i) * 0.38;
        }
        if (cr.carved) cr.carved(); if (cr.house) cr.house();
        if (cr.rider !== null) {
          const theta = cr.spin.rotation.y;
          const b = cr.horses[cr.rider];
          const a = cr.rider / cr.horses.length * Math.PI * 2;
          const hx = Math.cos(a) * 5.4, hz = Math.sin(a) * 5.4;
          const cosT = Math.cos(theta), sinT = Math.sin(theta);
          // on the horse; while mounting or getting down (mountK 0..1) between it and the platform beside it
          const k = cr.mountK, ox = 1 + (1 - k) * LA_HORSE.beside;
          laPierSetHim(cr.c.x + (hx * cosT + hz * sinT) * ox, cr.c.z + (-hx * sinT + hz * cosT) * ox, cr.Y + 0.4 + (b.position.y + 0.4 - (KELO_LEG_Y - KELO_THIGH_R)) * k, theta - a);
        }
      });
      // the observation deck at the far end (with twin viewers and life-ring)
      const od = S(70, 725);
      [-2, 0, 2].forEach(dz => laBox(g, 0.75, 0.72, 2.8, deck, od.x + 1.5, Y + 0.36, od.z + dz * 4));
      [-11, 11].forEach(dz => {
        laCyl(g, 0.08, 0.08, 2.1, M.steel, od.x + 0.6, Y + 1.05, od.z + dz, 6);
        laBox(g, 0.75, 0.32, 0.32, M.steel, od.x + 0.6, Y + 2.15, od.z + dz, { rz: 0.4 });
      });
      const pierRing = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.1, 8, 16), new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 }));
      pierRing.rotation.y = Math.PI / 2; pierRing.position.set(sq.a.x + 0.15, Y + 1.0, od.z); g.add(pierRing);
      // string lights along the pier walkway
      laMergeStatic(g);
      laPierGroup(W.group, 'la-pier-frame').add(g);
      const lightPts = [];
      for (let x = walk.a.x; x <= walk.b.x + 0.1; x += 8) lightPts.push(laPierPt({ x, y: Y, z: walk.b.z - 0.3 }));
      laStringLights(W, lightPts, 4.2, 0.6);
      W.pier = laPierRecord(PL, W.pierRamp);
    }
// Where the rides and stalls stand on the pier (its own frame): the wheel's middle, the carousel's middle and the
// three stalls along the walkway's north side (their counters' fronts at z; stallZ their middles)
function laPierRidesPlan(PL) {
      const walk = PL.walk, ids = ['pierPretzels', 'pierTackle', 'pierLemonade'], titles = ['the Pier Pretzel Stand', 'Pier Tackle & Bait', 'the Pier Lemonade Stand'];
      const stalls = ids.map((id, i) => { const x = walk.a.x + 7 + i * 11.0, z = walk.a.z + 3.0; return { id, title: titles[i], x, z: z + 3.6, stallZ: z, y: PL.Y }; });
      return { wc: laSheet(118, 742), cc: { x: walk.b.x - 11.5, z: (walk.a.z + walk.b.z) / 2 + 0.3 }, stalls };
    }
// What the world keeps of the pier (W.pier): its layout (walk, sq, extZ and obs in the pier's own frame: local, so
// laPierPt puts them on the map) and the ramp's box (built square to the promenade, on the map already: the box round
// its four corners)
function laPierRecord(PL, R) {
      const rc = R.head.concat(R.foot);
      const ramp = { a: { x: Math.min(...rc.map(q => q.x)), z: Math.min(...rc.map(q => q.z)) }, b: { x: Math.max(...rc.map(q => q.x)), z: Math.max(...rc.map(q => q.z)) } };
      return { walk: PL.walk, sq: PL.sq, Y: PL.Y, extZ: PL.extZ, obs: PL.obs, ramp, local: true };
    }

// The wheel turns a sixteenth at a time and pauses at the bottom to load (shorter with him aboard). Each step
// moves the gondolas 4.4 m round at an average 0.4 m/s (about 0.6 m/s at most), a big wheel's slow pace
function laWheelTick(t, dt) {
      const W = laWorld, wh = W && W.wheel;
      if (!wh) return;
      wh.t += dt;
      const homing = Boolean(wh.rider && typeof laCalledHome === 'function' && laCalledHome());
      // (called home up there: the operator brings him round without the stops, at twice the pace, 0.8 m/s)
      if (!wh.turnS || (wh.phase === 'turn' && wh.t <= dt)) wh.turnS = wh.R * wh.step / LA_U / (homing ? 0.8 : 0.4);
      const turnS = wh.turnS, pauseS = homing ? 0 : wh.rider ? 0.6 : 2.4;
      if (wh.phase === 'turn') {
        const k = Math.min(1, wh.t / turnS), e = k * k * (3 - 2 * k);
        wh.angle = wh.base + wh.step * e;
        if (k >= 1) { wh.phase = 'pause'; wh.t = 0; wh.base = wh.angle; wh.stops = (wh.stops || 0) + 1; }
      } else if (wh.t >= pauseS && !wh.hold) { wh.phase = 'turn'; wh.t = 0; }
      wh.group.rotation.z = wh.angle;
      wh.gondolas.forEach((gd, i) => {
        const a = wh.angle + i * wh.step - Math.PI / 2;
        gd.position.set(wh.c.x + Math.cos(a) * wh.R, wh.hubY + Math.sin(a) * wh.R, wh.c.z);
      });
      laWheelBars(wh);
      // a rider sits in his gondola
      if (wh.rider) {
        const gd = wh.gondolas[wh.rider.i];
        laPierSetHim(gd.position.x, gd.position.z - 0.65, gd.position.y - wh.hang + 0.12 + 0.55 + 0.05 - (KELO_LEG_Y - KELO_THIGH_R));
      }
    }
// How far the bar swings (0.9: his hand stays on it all the way) and where he stands meanwhile, from the gondola's middle: outside its swing
const LA_WHEEL_SWING = 0.9, LA_WHEEL_STAND = { x: 1.4, z: 2.1 };
const laWheelBarM = new THREE.Matrix4(), laWheelBarT = new THREE.Matrix4();
function laWheelBars(wh) {
      wh.gondolas.forEach((gd, i) => { laWheelBarM.makeTranslation(gd.position.x - 1.3, gd.position.y - wh.hang + 1.35, gd.position.z + 0.95).multiply(laWheelBarT.makeRotationY(-wh.barOpen[i] * LA_WHEEL_SWING)); wh.bars.setMatrixAt(i, laWheelBarM); });
      wh.bars.instanceMatrix.needsUpdate = true;
    }
// He swings the bar of gondola i open or shut, his right hand on its free end (where he can reach it)
async function laWheelBar(wh, i, open) {
      const a0 = wh.barOpen[i], a1 = open ? 1 : 0, end = new THREE.Vector3(), gd = wh.gondolas[i];
      const reach = () => { const t = wh.barOpen[i] * LA_WHEEL_SWING, h = 2.5, q = laPierPt({ x: gd.position.x - 1.3 + Math.cos(t) * h, z: gd.position.z + 0.95 + Math.sin(t) * h, y: gd.position.y - wh.hang + 1.4 }); end.set(q.x + LA_ORIGIN.x, q.y, q.z + LA_ORIGIN.z); return { l: null, r: Math.hypot(end.x - indoorTrip.pos.x, end.z - indoorTrip.pos.z) < 1.5 ? end : null }; };
      if (typeof setKeloReach === 'function') setKeloReach(reach);
      await laTween(800, k => { wh.barOpen[i] = a0 + (a1 - a0) * k * k * (3 - 2 * k); });
      if (typeof clearKeloReach === 'function') clearKeloReach(reach);
    }
// Which gondola is at the bottom (to board)
function laWheelBottom(wh) {
      let best = 0, by = Infinity;
      wh.gondolas.forEach((gd, i) => { if (gd.position.y < by) { by = gd.position.y; best = i; } });
      return best;
    }

// Ride the wheel: wait for a stop, step into the gondola at the bottom, sit, go round once, get off
async function laRideWheel(W) {
      const wh = W.wheel, Y = LA_PIER_Y;
      const P = (x, z, y = Y) => laPierPt({ x, z, y });   // (pier-frame spots, on the map)
      if (!walletCanAfford(5)) return;
      if (!(await laGoTo('wheel', W))) return;
      await laWalkLocal([P(wh.c.x + 4.0, wh.c.z + 2.8), P(wh.c.x + 2.2, wh.c.z + 2.4)]);
      state.speechBubble = 'One ticket for the wheel, please!';
      if (!walletSpend(5, 'Ride on the wheel (pier)', 'la-fun')) {
        state.speechBubble = 'Not enough in my wallet for the wheel. Another time!';
        await laWalkLocal([P(wh.c.x + 4.0, wh.c.z + 2.8)]);
        return;
      }
      // wait for the wheel to stop with a gondola at the bottom
      for (let i = 0; i < 200 && wh.phase !== 'pause'; i++) await laWait(100);
      wh.hold = true;
      const gi = laWheelBottom(wh), gd = wh.gondolas[gi];
      // up to it; he swings the bar open past him, steps in and pulls it shut
      await laWalkLocal([P(gd.position.x + LA_WHEEL_STAND.x, gd.position.z + LA_WHEEL_STAND.z, Y + LA_WHEEL_STEP)], 1.2);
      laFacePier(Math.PI);
      indoorTrip.into = gd;
      await laWheelBar(wh, gi, true);
      await laWalkLocal([P(gd.position.x, gd.position.z - 0.02, Y + 0.12)], 1.2);
      laFacePier(0);
      await laWheelBar(wh, gi, false);
      await laWait(300);
      indoorTrip.pose = () => keloAction('sit');
      wh.rider = { i: gi };
      wh.hold = false;
      state.moodTitle = 'On the Ferris wheel';
      state.speechBubble = 'Whoa, I can see the whole city from up here!';
      const stops0 = wh.stops || 0;
      // once round: sixteen steps
      for (let i = 0; i < 3000 && (wh.stops || 0) - stops0 < 16; i++) await laWait(100);
      for (let i = 0; i < 200 && wh.phase !== 'pause'; i++) await laWait(100);
      wh.hold = true;
      wh.rider = null;
      indoorTrip.pose = null;
      // he stands up and steps out of the gondola
      const x0 = indoorTrip.pos.x, z0 = indoorTrip.pos.z, y0 = indoorTrip.pos.y, out = laPierPt({ x: gd.position.x, z: gd.position.z - 0.3, y: Y + 0.12 }); out.x += LA_ORIGIN.x; out.z += LA_ORIGIN.z;
      await laTween(900, k => { const e = k * k * (3 - 2 * k); indoorTrip.pos.x = x0 + (out.x - x0) * e; indoorTrip.pos.z = z0 + (out.z - z0) * e; indoorTrip.pos.y = y0 + (out.y - y0) * e + Math.sin(k * Math.PI) * 0.12; });
      laLeaving(W, 'wheel');
      await laWait(600);
      await laWheelBar(wh, gi, true);
      await laWalkLocal([P(gd.position.x + LA_WHEEL_STAND.x, gd.position.z + LA_WHEEL_STAND.z, Y + LA_WHEEL_STEP)], 1.2);
      laFacePier(Math.PI);
      await laWheelBar(wh, gi, false);
      indoorTrip.into = null;
      wh.hold = false;
      state.speechBubble = 'That was amazing.';
      if (Array.isArray(state.diaryEntries)) state.diaryEntries.unshift({ time: 'In LA', location: 'the pier, Los Angeles', mood: '🎡 On the wheel', vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
        text: 'Dear Diary, I rode the big wheel on the pier. From the top I could see the ocean on one side and the whole city on the other, all the way up to the sign on the hills.' });
      await laWalkLocal([P(wh.c.x + 4.0, wh.c.z + 2.8)]);
    }

// Ride the pier roller coaster: walk up to the boarding station, wait for the train, ride one full lap
// A point in a coaster car that goes the way f (a unit vector): `on` ahead of its middle and `up` over the rail, from the rail; and how far he leans with it (nose down: ahead)
const _csOut = { x: 0, y: 0, z: 0, lean: 0 };
function laCoasterSeat(f, on, up) {
      const h = Math.hypot(f.x, f.z) || 1e-6, ux = -f.x / h * f.y, uz = -f.z / h * f.y; _csOut.x = f.x * on + ux * up; _csOut.y = f.y * on + h * up; _csOut.z = f.z * on + uz * up; _csOut.lean = -Math.asin(Math.max(-1, Math.min(1, f.y))); return _csOut;
    }
// His hands on the lap bar of the front car (coaster_car.py: the bar across, metres .33 ahead, .885 over the rail; u here), told in his own frame: he and the car go together
const LA_LAPBAR = { x: 0.528, y: 1.416, z: 0.36 }, LA_COASTER_SEAT = { on: 0.15, up: 1.05 };
function laCoasterHands() {
      const l = new THREE.Vector3(), r = new THREE.Vector3(), al = new THREE.Vector3(), out = { l, r, al, ar: al, gl: 0.75, gr: 0.75, own: true }, B = LA_LAPBAR, y = B.y + 0.03 - (LA_COASTER_SEAT.up - (KELO_LEG_Y - KELO_THIGH_R));
      return () => { keloGroup.updateWorldMatrix(true, false); keloGroup.localToWorld(l.set(-B.z, y, B.x - LA_COASTER_SEAT.on)); keloGroup.localToWorld(r.set(B.z, y, B.x - LA_COASTER_SEAT.on)); al.set(1, 0, 0).transformDirection(keloGroup.matrixWorld); return out; };
    }
// Over the car's low side on to the bench, and back (js/boarding.js): one foot in, down on the seat, the other after it. He went in through its side and stood through its floor
function laCoasterStep(C, dir) {
      if (typeof keloStepOverStart !== 'function') return null;
      const c = C.cars[0], w = new THREE.Vector3(), f = new THREE.Vector3(), deck = C.stationDeck.y, D = laPierV3(C.stationDeck.x, deck, C.stationDeck.z), U = 1.6;
      const frame = () => { c.updateWorldMatrix(true, false); c.getWorldPosition(w); f.set(1, 0, 0).transformDirection(c.matrixWorld); return { x: w.x, y: deck, z: w.z, yaw: Math.atan2(f.x, f.z) }; }, F = frame(), rail = w.y;
      const at = dir === 'in' ? { x: indoorTrip.pos.x, z: indoorTrip.pos.z, yaw: keloGroup.rotation.y } : { x: D.x, z: D.z, yaw: F.yaw };
      const seat = () => ({ hips: [LA_COASTER_SEAT.on / U, (rail + LA_COASTER_SEAT.up + KELO_THIGH_R - deck) / U, 0], out: [0.4, 0.17, 0.12], in: [0.4, 0.17, -0.12], lean: 0.04 });
      return keloStepOverStart({ id: 'coaster', kind: 'coaster', dir, frame, seat, at, floor: () => deck, grips: () => [-1, 1].map(s => c.localToWorld(new THREE.Vector3(LA_LAPBAR.x, LA_LAPBAR.y + 0.03, s * LA_LAPBAR.z))), off: () => laTrip.abort || !indoorTrip.active });
    }
async function laRideCoaster(W) {
      const C = W && W.coaster;
      if (!C || !walletCanAfford(7)) return;
      if (!await laGoTo('coaster', W)) return;
      let hands = null;
      try {
        await laWalkPier([C.stationRampTop, C.stationDeck]);
        laFacePier(Math.atan2(-C.stationSide.x, -C.stationSide.z));
        state.speechBubble = 'One ticket for the roller coaster, please!';
        if (!walletSpend(7, 'Roller coaster ride (pier)', 'la-fun')) {
          await laWalkPier([C.stationRampTop, C.stationFoot]);
          return;
        }
        C.wantStop = true;
        state.moodTitle = 'Waiting for the roller coaster';
        // (the train always comes round to the station within a lap: wait for it, never jump it there)
        await laCoasterInStation(C);
        await laWait(350);
        C.lapDist = 0;
        // step over into the front car and sit down, then off it goes
        C.boardK = 0;
        C.rider = true;
        indoorTrip.into = C.cars[0].isObject3D ? C.cars[0] : C.cars[0].g || C.cars[0].group;
        indoorTrip.pose = () => keloAction('sit');
        const up = laCoasterStep(C, 'in');
        await laTween(up ? up.T * 1000 : 900, k => { C.boardK = k; });
        // (both hands on the bar before it goes: he said "hold on" with his arms hanging)
        if (typeof setKeloReach === 'function') setKeloReach(hands = laCoasterHands(), 10 * 60000, { held: true });
        state.moodTitle = 'Riding the roller coaster';
        state.speechBubble = 'Hold on — here we go!';
        await laWait(900);
        C.hold = false; indoorTrip.carries = true;
        let cheered = false;
        for (let i = 0; i < 400 && C.lapDist < 0.85; i++) {
          if (!cheered && C.lapDist >= 0.35) {
            cheered = true;
            state.speechBubble = 'Wheee!! Look at that drop!';
          }
          await laWait(100);
        }
        C.wantStop = true;
        await laCoasterInStation(C);
        // stand up and step back out on to the station deck
        indoorTrip.carries = false; if (hands) clearKeloReach(hands); hands = null; await laWait(300);
        const down = laCoasterStep(C, 'out');
        await laTween(down ? down.T * 1000 : 900, k => { C.boardK = 1 - k; });
        indoorTrip.pose = null;
        C.rider = false; indoorTrip.into = null; indoorTrip.lean = 0;
        C.boardK = 1;
        await laWait(800);
        C.hold = false; laLeaving(W, 'coaster');
        state.happiness = Math.min(100, (state.happiness || 0) + 10);
        if (typeof state.wonderLevel === 'number') state.wonderLevel = Math.min(100, state.wonderLevel + 8);
        else state.wonderLevel = 8;
        state.speechBubble = 'Whoa, what a rush!';
        if (Array.isArray(state.diaryEntries)) state.diaryEntries.unshift({
          time: 'In LA', location: 'the pier, Los Angeles', mood: '🎢 On the roller coaster',
          vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: 'Dear Diary, I rode the roller coaster out over the end of the pier! Swooping down over the ocean with the wind rushing past was thrilling.'
        });
        await laWalkPier([C.stationRampTop, C.stationFoot]);
      } finally {
        if (hands) clearKeloReach(hands); indoorTrip.carries = false;
        C.rider = false; indoorTrip.into = null; indoorTrip.lean = 0;
        C.boardK = 1;
        C.hold = false;
        C.wantStop = false;
        indoorTrip.pose = null;
      }
    }

// The coaster's cars (assets/models/la-vehicles/coaster-car.glb, tools/blender/la-vehicles/coaster_car.py): an open tub with a bench, its top where he sits, in
// place of the closed blocks he stuck out of; the blocks stay only if the file does not come
function laCoasterCars(cars, mats) {
      if (typeof laLoadVehicleGlb !== 'function') return;
      laLoadVehicleGlb('coaster-car.glb').then(root => {
        if (!root || !laIsLive(cars[0])) return;
        cars.forEach((c, i) => {
          const own = new Map(), m = laCloneVehicleGlb(root, 'Body', 1.6, null, own); if (!m) return;
          own.forEach(q => { if (q.name === 'CoasterPaint') q.color.copy(mats[i].color); });
          m.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
          c.children.slice().forEach(o => { c.remove(o); if (o.geometry) o.geometry.dispose(); });
          c.add(m); if (typeof laOnLayers === 'function') laOnLayers(m);
        });
      });
    }

// Wait for the coaster train to stop in the station. The rides move in the frame loop; with no frames for a
// minute (a hidden tab) the train is brought in along its own track over a few seconds instead
async function laCoasterInStation(C) {
      const t0 = Date.now();
      while (!C.hold && Date.now() - t0 < 60000) await laWait(100);
      if (C.hold) return;
      C.hold = true; C.wantStop = false;
      const u0 = C.u, du = ((C.stationU - u0) % 1 + 1) % 1;
      await laTween(4000, k => { const e = k * k * (3 - 2 * k); C.u = (u0 + du * e) % 1; });
      C.u = C.stationU;
    }
// The same for the carousel: it turns on to the gate (rotation boardTheta, 3/2 pi, mod 2 pi) and stops
async function laCarouselAtGate(cr) {
      const t0 = Date.now();
      while (!cr.hold && Date.now() - t0 < 60000) await laWait(100);
      if (cr.hold) return;
      cr.hold = true; cr.wantStop = false;
      const TAU = Math.PI * 2, r0 = cr.spin.rotation.y, d = ((Math.PI * 1.5 - r0) % TAU + TAU) % TAU;
      await laTween(3000, k => { cr.spin.rotation.y = r0 + d * (k * k * (3 - 2 * k)); });
    }

// A carousel horse: the middle of each stirrup's tread from the middle of its body (units), how often it goes up and down a turn, and how
// high its middle is over the deck at its lowest; beside: he stands so far out from it (of its circle's radius);
// step: the low step beside it, for short riders, from its middle
const LA_HORSE = { x: 0.46, y: -0.5, z: 0.02, laps: 6, low: 1.42, beside: 0.295, step: { x0: 0.62, x1: 1.24, z0: -0.52, z1: 0.38, h: 0.32 } };
// The carousel's horses until their file is there (and if it never comes): plain shapes on the same spots (LA_HORSE)
function laCarouselDrawn(spin, horses, rail) {
      const horseMat = [0xf8fafc, 0xfacc15, 0x93c5fd].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 }));
      const tackMat = new THREE.MeshStandardMaterial({ color: 0x5b3420, roughness: 0.7 }), HORSE = LA_HORSE, still = new THREE.Group();   // (still: the poles and the steps, one mesh of each for all ten)
      horses.forEach((body, i) => {
        const own = new THREE.Group(); own.position.copy(body.parent.position); own.rotation.copy(body.parent.rotation); still.add(own);
        laCyl(own, 0.06, 0.06, 6.8, rail, 0, 3.4, 0.46, 6);
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1.7, 12, 1, true).rotateX(Math.PI / 2).scale(0.185, 0.38, 1), horseMat[i % 3]); body.add(barrel);
        [-0.85, 0.85].forEach(z => { const e = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 6).scale(0.185, 0.38, 0.26), horseMat[i % 3]); e.position.z = z; body.add(e); });
        const saddle = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.62, 14, 1, false, -Math.PI * 0.42, Math.PI * 0.84).rotateX(-Math.PI / 2).scale(0.2, 0.4, 1), tackMat); saddle.position.z = -0.05; body.add(saddle);
        body.children.forEach(o => { o.castShadow = o.receiveShadow = true; });   // (as laBox's: or they are not joined with them)
        [-1, 1].forEach(sd => { laBox(body, 0.02, 0.62, 0.07, tackMat, sd * 0.285, -0.2, HORSE.z, { rz: sd * 0.26 }); laBox(body, 0.2, 0.035, 0.16, tackMat, sd * HORSE.x, HORSE.y, HORSE.z); });
        laBox(body, 0.3, 0.9, 0.45, horseMat[i % 3], 0, 0.65, 0.85); laBox(body, 0.27, 0.38, 0.7, horseMat[i % 3], 0, 1.1, 1.15);
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a2, b]) => laBox(body, 0.16, 0.95, 0.16, horseMat[i % 3], a2 * 0.13, -0.78, b * 0.75));
        laMergeStatic(body);
        const P = HORSE.step; laBox(own, P.x1 - P.x0, P.h, P.z1 - P.z0, tackMat, (P.x0 + P.x1) / 2, P.h / 2, (P.z0 + P.z1) / 2);
      });
      laMergeStatic(still); spin.add(still);
      return [still, ...horses.flatMap(b => b.children.slice())];
    }
// What gives a spot no light (a lamp too far off or out, the sun behind it or in the shade) is left out there, instead of working out its shadow and how it
// would shine: the very same picture, for less. (three.js works out every lamp for every dot)
function laDarkLightsOut(sh) {
      const C = THREE.ShaderChunk.lights_fragment_begin.replace(/get(Point|Spot|Sun|Directional)LightInfo\([^;]*directLight \);/g, q => q + ' directLight.visible = directLight.visible && dot( geometryNormal, directLight.direction ) > 0.0;')
        .replace(/RE_Direct\( directLight,/g, 'if ( directLight.visible && directLight.color != vec3( 0.0 ) ) RE_Direct( directLight,');
      sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', () => C);
    }
// Matt paint: its faint shine from the sky is taken from the sky's even light, which it has worked out already, not looked up once more (gold and mirrors do that)
function laMattPaint(sh) {
      laDarkLightsOut(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_maps>', () => THREE.ShaderChunk.lights_fragment_maps.replace('getIBLRadiance( geometryViewDir, geometryNormal, material.roughness )', 'iblIrradiance * RECIPROCAL_PI'));
    }
// The carousel round the horses (assets/models/la-vehicles/carousel.glb, tools/blender/la-vehicles/carousel.py): planks, drum with its pictures and mirrors, ceiling and
// rounding boards turn with them, posts, canopy and dome stand. No lamps: the bulbs glow after dark. Its name hangs on the crest over the gate
function laCarouselHouse(W, cr, g, house, sign) {
      if (typeof laLoadVehicleGlb !== 'function') return;
      laLoadVehicleGlb('carousel.glb').then(root => {
        if (!root || !laIsLive(cr.spin)) return;
        const own = new Map(), [turn, stay, turnFar, stayFar, turnDist, stayDist, turnShade, stayShade] = ['Turn', 'Stay', 'TurnFar', 'StayFar', 'TurnDist', 'StayDist', 'TurnShade', 'StayShade'].map(n => laCloneVehicleGlb(root, n, 1.6, null, own)); if (!turn || !stay || !turnFar || !stayFar || !turnDist || !stayDist) return;
        own.forEach(m => { m.side = THREE.FrontSide; const matt = m.name === 'Paint'; m.onBeforeCompile = matt ? laMattPaint : laDarkLightsOut; m.customProgramCacheKey = () => (matt ? 'laMattPaint' : 'laDarkLightsOut'); if (m.name !== 'Bulb') return; m.emissive.setHex(0xffa646); m.emissiveIntensity = 0.12; W.nightMats = W.nightMats || []; W.nightMats.push({ mat: m, on: 1.15, day: 0.12, prop: 'emissiveIntensity' }); });
        // (the shadow by a plain shape of each, js/vehiclebudget.js KeloVehicleShadowLayers; by its far side, so it throws none on what it stands for)
        const dim = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, colorWrite: false, depthWrite: false, side: THREE.DoubleSide }); dim.shadowSide = THREE.BackSide;
        // (drawn before the town, and the horses before it, laCarouselCarved: near things first, so that what they hide is not painted for nothing)
        const forms = [[turn, stay], [turnFar, stayFar], [turnDist, stayDist]];
        forms.flat().forEach(q => q.traverse(o => { if (o.isMesh) { o.castShadow = false; o.renderOrder = -1; } }));
        [turnShade, stayShade].forEach(q => q && q.traverse(o => { if (o.isMesh) { o.material = dim; o.name = 'shadow'; o.receiveShadow = false; o.raycast = () => {}; o.layers = new KeloVehicleShadowLayers(o); Object.assign(o.userData, { vehicleShadow: true, solidPass: true }); } }));
        const T = new THREE.Group(), S = new THREE.Group(); T.userData.laKeep = S.userData.laKeep = true; T.add(turn, turnFar, turnDist); S.add(stay, stayFar, stayDist); if (turnShade) T.add(turnShade); if (stayShade) S.add(stayShade);
        T.position.set(0, -0.4, 0); cr.spin.add(T); S.position.set(cr.c.x, cr.Y, cr.c.z); g.add(S); cr.pavilion = S;
        // from LA_CAROUSEL_FAR of its middle on with flat carving and fewer sides, from LA_CAROUSEL_DIST on without what is smaller than a dot or two
        const sight = laSightBox(g, cr.c.x, cr.Y + 7, cr.c.z, 17.4, 15, 17.4); if (typeof laOnLayers === 'function') laOnLayers(sight.box);
        let form = -1; cr.house = () => {
          const far = camera.position.distanceTo(_laHorseAt.setFromMatrixPosition(S.matrixWorld)), hid = sight.look(far) && cr.rider === null;
          cr.spin.visible = S.visible = sign.visible = !hid;
          const d = _laHorseCam.setFromMatrixPosition(camera.matrixWorld).distanceTo(_laHorseAt.setFromMatrixPosition(S.matrixWorld)) * LA_HORSE_LENS / camera.projectionMatrix.elements[5], f = laCarouselForm(d, form);
          if (f !== form) { form = f; forms.forEach((q, k) => q.forEach(o => { o.visible = k === f; })); }
        };
        S.updateWorldMatrix(true, false); cr.house();
        sign.position.set(cr.c.x, cr.Y + 7.24, cr.c.z + 8.175);
        house.parent.remove(house); house.traverse(q => { if (q.isMesh && q.geometry) q.geometry.dispose(); });
        if (typeof laOnLayers === 'function') { laOnLayers(T); laOnLayers(S); }
      });
    }
// The carved horses (assets/models/la-vehicles/carousel-horse.glb, tools/blender/la-vehicles/carousel_horse.py): each surface once for all ten, coat, mane
// and cloth in each horse's own colours; pole and horse go up and down, the block and the rod under the pole stay on the platform. [coat, hair, cloth]
const LA_HORSE_COLOURS = [[0xf4ead6, 0x6b4a2c, 0xb3202e], [0x8a4218, 0xf0dfb8, 0x1f4fa3], [0xb4bac3, 0x3a3634, 0x6d2a8c], [0x3a3230, 0xd9d3c8, 0x147a4b], [0xd99e45, 0xfaf0da, 0xb3202e]];
// From further off each is one skin with its carving on pictures (carousel-horse-far.glb, tools/blender/la-vehicles/carousel_horse_far.py): the carved one within
// LA_HORSE_NEAR of the camera and for the one he rides, the middle one to LA_HORSE_FAR, then the far one (units; [comes in, goes out again], so none flutters)
const LA_CAROUSEL_FAR = [13, 14], LA_CAROUSEL_DIST = [37, 39];   // ([comes in, goes out again], units)
// Far off, and behind the town: not drawn (BUG-552: from the street it is behind the studio, and was 22,000 triangles there all the same). The graphics
// card says whether one dot of a box round it is to be seen; the answer comes a frame or two later, so the box is LA_SIGHT.wide units wider than what
// it stands for. Nearer than LA_SIGHT.near, out of the picture, or without an answer: drawn as ever
const LA_SIGHT = { near: 60, wide: 15 };
function laSightBox(on, x, y, z, w, h, d) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(w + 2 * LA_SIGHT.wide, h, d + 2 * LA_SIGHT.wide), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, colorWrite: false, depthWrite: false }));
      const S = { box, hidden: false, asked: null, open: false, gl: null, q: null, idle: 0 };
      box.name = 'sight'; box.position.set(x, y, z); box.renderOrder = 900; box.raycast = () => {}; box.castShadow = box.receiveShadow = false; Object.assign(box.userData, { solidPass: true, laKeep: true });
      box.onBeforeRender = (r, sc, cam) => {
        S.idle = 0; const gl = r.getContext(); if (S.asked || cam !== camera || !gl.beginQuery) return;
        if (S.gl !== gl) { S.gl = gl; S.q = gl.createQuery(); }
        gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, S.q); S.open = true;
      };
      box.onAfterRender = () => { if (!S.open) return; S.open = false; S.gl.endQuery(S.gl.ANY_SAMPLES_PASSED_CONSERVATIVE); S.asked = S.q; };
      // Every frame, before it is drawn: is what it stands for hidden? d: how far off it is
      S.look = d => {
        if (S.asked && S.gl.isContextLost()) { S.asked = null; S.gl = null; S.hidden = false; }
        if (S.asked && S.gl.getQueryParameter(S.asked, S.gl.QUERY_RESULT_AVAILABLE)) { S.hidden = !S.gl.getQueryParameter(S.asked, S.gl.QUERY_RESULT); S.asked = null; }
        box.visible = d > LA_SIGHT.near;
        if (!box.visible || ++S.idle > 2) S.hidden = false;   // (close by, or the box was not in the picture: as it turns into it all of it is there)
        return S.hidden;
      };
      on.add(box); return S;
    }
function laCarouselForm(d, was) { return d > LA_CAROUSEL_DIST[was === 2 ? 0 : 1] ? 2 : d > LA_CAROUSEL_FAR[was >= 1 ? 0 : 1] ? 1 : 0; }
const LA_HORSE_NEAR = [5.5, 6], LA_HORSE_FAR = [10.6, 11.3], LA_HORSE_LENS = 1 / Math.tan(Math.PI / 8);   // (at the game camera's 45 degrees; a longer lens comes nearer)
function laHorseLevel(d, was) { const n = LA_HORSE_NEAR[was === 0 ? 1 : 0], f = LA_HORSE_FAR[was === 2 ? 0 : 1]; return d < n ? 0 : d < f ? 1 : 2; }
// Its pictures: colour; mask, how much is coat, hair and cloth, which take the horse's own colours; the way it faces, and in blue how much of it is brass
function laHorseSkin(from) {
      const m = new THREE.MeshStandardMaterial({ map: from.map, normalMap: from.normalMap, metalness: 0, roughness: from.roughness }), mask = { value: from.roughnessMap }; m.name = from.name; m.userData.laNoShare = true;
      if (typeof matchRendererEncoding === 'function') matchRendererEncoding(m);
      m.onBeforeCompile = sh => {
        laDarkLightsOut(sh); sh.uniforms.laMask = mask;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 laCoat;\nattribute vec3 laHair;\nattribute vec3 laCloth;\nvarying vec3 vLaCoat;\nvarying vec3 vLaHair;\nvarying vec3 vLaCloth;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLaCoat = laCoat; vLaHair = laHair; vLaCloth = laCloth;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D laMask;\nvarying vec3 vLaCoat;\nvarying vec3 vLaHair;\nvarying vec3 vLaCloth;')
          .replace('#include <map_fragment>', '#include <map_fragment>\nvec3 laM = texture2D(laMask, vMapUv).rgb; float laB = texture2D(normalMap, vNormalMapUv).b;\ndiffuseColor.rgb *= vec3(max(0.0, 1.0 - laM.r - laM.g - laM.b)) + laM.r * vLaCoat + laM.g * vLaHair + laM.b * vLaCloth;')
          .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness - 0.06 * laM.r + 0.04 * laM.g + 0.17 * laM.b - 0.04 * laB;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = 0.85 * laB;')
          .replace('#include <normal_fragment_maps>', 'vec2 laN = texture2D(normalMap, vNormalMapUv).xy * 2.0 - 1.0;\nnormal = normalize(tbn * vec3(laN, sqrt(max(0.0, 1.0 - dot(laN, laN)))));');
      };
      m.customProgramCacheKey = () => 'laHorse';
      return m;
    }
// The old carousel in the pavilion at the pier's end (js/lapier.js): its horses are these, the plain far ones, standing still. spots: Matrix4 each
function laCarouselOld(W, g, spots) {
      if (typeof laLoadVehicleGlb !== 'function') return;
      laLoadVehicleGlb('carousel-horse-far.glb').then(root => {
        const o = root && root.getObjectByName('Far'); if (!o || !o.isMesh || !laIsLive(g)) return;
        const n = spots.length, geo = o.geometry.clone().scale(1.6, 1.6, 1.6), c = new THREE.Color(), tint = LA_HORSE_COLOURS.map(q => q.map(h => c.setHex(h).convertSRGBToLinear().toArray()));
        ['laCoat', 'laHair', 'laCloth'].forEach((k, j) => geo.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(spots.flatMap((q, i) => tint[(i * 2) % tint.length][j])), 3)));
        const m = new THREE.InstancedMesh(geo, laHorseSkin(o.material), n); m.name = 'old carousel horses'; spots.forEach((q, i) => m.setMatrixAt(i, q)); m.computeBoundingSphere(); m.computeBoundingBox();
        m.receiveShadow = true; m.castShadow = false; Object.assign(m.userData, { laKeep: true, realModel: true }); g.add(m); if (typeof laOnLayers === 'function') laOnLayers(m);
      });
    }
function laCarouselCarved(cr, drawn) {
      if (typeof laLoadVehicleGlb !== 'function') return;
      Promise.all(['carousel-horse.glb', 'carousel-horse-far.glb'].map(laLoadVehicleGlb)).then(([root, rootFar]) => {
        if (!root || !laIsLive(cr.spin)) return;
        const n = cr.horses.length, own = new Map(), c = new THREE.Color(), M = new THREE.Matrix4(), made = [], places = () => { const q = new THREE.InstancedBufferAttribute(new Float32Array(n * 16), 16); q.setUsage(THREE.DynamicDrawUsage); return q; };
        const tint = LA_HORSE_COLOURS.map(q => q.map(h => c.setHex(h).convertSRGBToLinear().toArray())), tints = () => [0, 1, 2].map(() => new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3));
        // [the carved one, the middle one, the far one]: the horses that are drawn so now, their places and [coat, hair, cloth]
        const levels = [0, 1, 2].map(() => ({ at: places(), tint: tints(), drawn: [] })), shade = places(), block = places(), was = new Int8Array(n).fill(1), P = new THREE.Vector3(), row = cr.horses.map((b, i) => i), dist = new Float32Array(n);
        const keep = (m, lift) => { Object.assign(m.userData, { laKeep: true, realModel: true, castLocked: true, sharedGeometry: true }); m.computeBoundingSphere(); m.computeBoundingBox(); m.boundingSphere.radius += lift; m.boundingBox.min.y -= lift; m.boundingBox.max.y += lift; m.renderOrder = -2; made.push(m); return m; };
        const shadow = (geometry, matrix, lift, plain) => {
          const m = new THREE.InstancedMesh(geometry, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, colorWrite: false, depthWrite: false, side: THREE.DoubleSide }), n);
          m.name = 'shadow'; m.instanceMatrix = matrix; m.castShadow = true; m.receiveShadow = false; m.raycast = () => {}; m.layers = new KeloVehicleShadowLayers(m); Object.assign(m.userData, { vehicleShadow: true, solidPass: true });
          if (plain) m.material.shadowSide = THREE.BackSide;   // (a plain shape sticks out of the finer one here and there: by its far side it throws no shadow on what it stands for)
          return keep(m, lift);
        };
        const show = (name, matrix, lift, level) => {
          const one = laCloneVehicleGlb(root, name, 1.6, null, own), S = vehicleShadowsOf(root.getObjectByName(name), 1.6); let lead = null;
          one.updateMatrixWorld(true);
          one.traverse(o => {
            if (!o.isMesh || o.keloShadow) return;
            const w = new THREE.InstancedMesh(o.geometry, o.material, n), k = ['Coat', 'Hair', 'Cloth'].indexOf(o.material.name), L = vehicleLists.get(o.geometry);
            w.name = 'carousel ' + o.material.name; w.receiveShadow = true; w.castShadow = !S; w.instanceMatrix = matrix; lead = lead || w;
            // (its size on the screen by the nearest horse that can be, not by the middle of them all; what is right for a vehicle is more than right for ten of them, most further off)
            if (L) { L.dots = (r, q, cam) => vehicleDotsAt(r, cam, _laHorseAt.setFromMatrixPosition(q.matrixWorld).distanceTo(_laHorseCam.setFromMatrixPosition(cam.matrixWorld)) - 6.5) * 0.6; w.onBeforeRender = vehicleDrawBefore; w.onAfterRender = vehicleDrawAfter; }
            if (k >= 0) w.instanceColor = level.tint[k];
            if (!/Coat|Brass|Still/.test(o.material.name)) w.userData.solidPass = true;   // (it lies on the coat)
            if (o.material.name === 'Brass') o.material.envMapIntensity = 0.6;   // (under a roof it sees half the sky)
            keep(w, lift); if (level) level.drawn.push(w);
          });
          if (S && lead) {
            const m = shadow(S.geometry, matrix, lift); if (level) level.drawn.push(m);
            m.onBeforeShadow = (r, o, cam, sun, q) => { q.index = S.lists[level && level.drawn[0].count < 2 ? 1 : 2]; };   // (soft: never the finest)
            m.onAfterShadow = (r, o, cam, sun, q) => { q.index = S.lists[0]; };
          }
        };
        const still = new THREE.InstancedBufferAttribute(new Float32Array(n * 16), 16); let y = null, plain = 0;
        cr.horses.forEach((b, i) => { b.parent.updateMatrix(); b.parent.matrix.toArray(still.array, i * 16); [levels[0].at, levels[1].at, levels[2].at, shade].forEach(q => q.array.set(still.array.subarray(i * 16, i * 16 + 16), i * 16)); });
        show('Horse', levels[0].at, 2.6, levels[0]); 
        const far = rootFar && ['Mid', 'Far', 'Shade', 'Block'].map(q => rootFar.getObjectByName(q));
        const all = far && far.every(o => o && o.isMesh), near = places(), stood = { tint: [], drawn: [] }; block.array.set(still.array); near.array.set(still.array);
        show('Stand', all ? near : still, 0, all ? stood : null);
        if (all) {
          const parts = far.map(o => o.geometry.clone().scale(1.6, 1.6, 1.6));
          [1, 2].forEach(k => {
            ['laCoat', 'laHair', 'laCloth'].forEach((q, j) => parts[k - 1].setAttribute(q, levels[k].tint[j]));
            const w = new THREE.InstancedMesh(parts[k - 1], laHorseSkin(far[k - 1].material), n); w.name = 'carousel horse ' + far[k - 1].name; w.receiveShadow = true; w.castShadow = false; w.instanceMatrix = levels[k].at;
            levels[k].drawn.push(keep(w, 2.6));
          });
          const q = new THREE.InstancedMesh(parts[3], laHorseSkin(far[3].material), n); q.name = 'carousel step'; q.receiveShadow = true; q.castShadow = false; q.instanceMatrix = block; ['laCoat', 'laHair', 'laCloth'].forEach(k => parts[3].setAttribute(k, parts[3].attributes.position));   // (none of it takes a colour)
          stood.far = keep(q, 0); made.splice(made.indexOf(stood.drawn.pop()), 1); shadow(parts[3], still, 0);   // (one shadow for all ten)
          plain = 1; cr.shade = shadow(parts[2], shade, 2.6, true);
        }
        // (none of them to draw: out of the picture, it cost as much as a draw. Not before its shader is there, or it would be made as he walks up to it)
        const some = (m, k) => { m.count = k; m.visible = k > 0 || !(typeof renderer !== 'undefined' && renderer && renderer.properties && renderer.properties.get(m.material).currentProgram); };
        // Every frame: who is drawn how, and where they are
        cr.carved = () => {
          const moved = y !== cr.horses[0].position.y; let other = y === null; y = cr.horses[0].position.y;
          if (plain) {
            cr.spin.updateWorldMatrix(true, false); cr.spin.worldToLocal(P.setFromMatrixPosition(camera.matrixWorld)); const lens = LA_HORSE_LENS / camera.projectionMatrix.elements[5], low = typeof graphicsLevel !== 'undefined' && graphicsLevel === 'fast' ? 1.6 : 1;
            cr.horses.forEach((b, i) => { const q = b.parent.position, d = Math.hypot(P.x - q.x, P.y - b.position.y, P.z - q.z) * lens * low, l = cr.rider === i ? 0 : laHorseLevel(d, was[i]); dist[i] = d; if (l !== was[i]) { was[i] = l; other = true; } });
            // (the nearest first: what stands behind it is not painted)
            for (let i = 1; i < n; i++) { const q = row[i]; let k = i; while (k > 0 && dist[row[k - 1]] > dist[q]) { row[k] = row[k - 1]; k--; } if (k !== i) { row[k] = q; other = true; } }
          } else was.fill(0);
          if (!moved && !other) return;   // (it stands: nothing to send)
          const count = [0, 0, 0]; let s = 0;
          row.forEach(i => {
            const b = cr.horses[i], l = was[i], L = levels[l], k = count[l]++; b.updateMatrix(); M.fromArray(still.array, i * 16).multiply(b.matrix).toArray(L.at.array, k * 16); if (l) { M.toArray(shade.array, 16 * s); if (other) block.array.set(still.array.subarray(i * 16, i * 16 + 16), s * 16); s++; }
            else if (other) near.array.set(still.array.subarray(i * 16, i * 16 + 16), k * 16);
            if (other) L.tint.forEach((q, j) => q.array.set(tint[i % tint.length][j], k * 3));
          });
          levels.forEach((L, l) => { L.at.needsUpdate = true; L.drawn.forEach(m => some(m, count[l])); if (other) L.tint.forEach(q => { q.needsUpdate = true; }); });
          if (plain) { cr.shade.count = stood.far.count = s; stood.drawn.forEach(m => some(m, count[0])); shade.needsUpdate = true; if (other) block.needsUpdate = near.needsUpdate = true; }
        };
        cr.carved();
        made.forEach(m => { cr.spin.add(m); if (typeof laOnLayers === 'function') laOnLayers(m); });
        drawn.forEach(o => { if (o.parent) o.parent.remove(o); o.traverse(q => { if (q.isMesh && q.geometry) q.geometry.dispose(); }); });
      });
    }
const _laHorseAt = new THREE.Vector3(), _laHorseCam = new THREE.Vector3();
// A leg over horse 0 from the deck, or back down (js/boarding.js); up there he keeps his seat, his feet in the stirrups, both hands on the pole
function laHorseStep(cr, dir) {
      const H = cr.horses[0], w = new THREE.Vector3(), yawOf = () => Math.atan2(H.matrixWorld.elements[8], H.matrixWorld.elements[10]);
      if (typeof keloStepOverStart !== 'function') return null;
      const frame = () => { H.updateWorldMatrix(true, false); H.getWorldPosition(w); return { x: w.x, y: w.y - LA_HORSE.low, z: w.z, yaw: yawOf() }; }, F = frame(), deck = F.y;
      const at = dir === 'in' ? { x: indoorTrip.pos.x, z: indoorTrip.pos.z, yaw: keloGroup.rotation.y } : (() => { const p = H.localToWorld(new THREE.Vector3(5.4 * LA_HORSE.beside, 0, 0)); return { x: p.x, z: p.z, yaw: F.yaw }; })();
      const foot = (LA_HORSE.low + LA_HORSE.y + 0.02 + KELO_IK.ankle) / 1.6, seat = () => ({ hips: [-0.03, (LA_HORSE.low + 0.4 + KELO_THIGH_R - 0.02) / 1.6, 0], out: [-0.04, foot, LA_HORSE.x / 1.6], in: [-0.04, foot, -LA_HORSE.x / 1.6], lean: 0.08, splay: 0.8 }), S = LA_HORSE.step, q = new THREE.Vector3();
      const floor = (x, z) => { H.worldToLocal(q.set(x, deck, z)); return deck + (q.x > S.x0 && q.x < S.x1 && q.z > S.z0 && q.z < S.z1 ? S.h : 0); };
      return keloStepOverStart({ id: 'horse', kind: 'horse', dir, frame, seat, stay: dir === 'in', at, floor,
        grips: () => [-1, 1].map(s => H.localToWorld(new THREE.Vector3(s * 0.03, 0.78 + s * 0.12, 0.4))), off: () => laTrip.abort || !indoorTrip.active });
    }

// Ride the pier carousel: walk to the edge, mount horse 0, ride for as long as js/jobtimes.js gives it (it was 9 seconds, all it was paid for), dismount cleanly
async function laRideCarousel(W) {
      const cr = W && W.carousel;
      if (!cr || !walletCanAfford(4)) return;
      if (!await laGoTo('carousel', W)) return;
      try {
        await laWalkPier([{ x: cr.c.x, z: cr.c.z + 9.6, y: cr.Y }]);   // (before its round platform, 7.2 out and 0.4 high)
        laFacePier(Math.PI);
        state.speechBubble = 'One ride on the carousel, please!';
        const t0 = Date.now();
        if (!walletSpend(4, 'Carousel ride (pier)', 'la-fun')) {
          await laWalkPier([{ x: cr.c.x, z: cr.c.z + 9.8, y: cr.Y }]);
          return;
        }
        // it stops with horse 0 at the gate; he steps up on to the platform beside it and climbs on
        cr.wantStop = true;
        await laCarouselAtGate(cr);   // (within a turn it stops at the gate)
        await laWalkPier([{ x: cr.c.x, z: cr.c.z + 7.6, y: cr.Y }, { x: cr.c.x, z: cr.c.z + 7.05, y: cr.Y + 0.4 }], 1.2);
        indoorTrip.into = cr.spin;
        await laWalkPier([{ x: cr.c.x, z: cr.c.z + 5.4 * (1 + LA_HORSE.beside), y: cr.Y + 0.4 }], 1.2);
        cr.mountK = 0;
        cr.rider = 0;
        indoorTrip.pose = () => {};
        const up = laHorseStep(cr, 'in');
        await laTween(up ? up.T * 1000 : 800, k => { cr.mountK = k; });
        cr.hold = false;
        state.moodTitle = 'Riding the carousel';
        state.speechBubble = 'Up and down! This is so relaxing.';
        await laWait(9000);
        if (typeof laJobFill === 'function') await laJobFill('la.ride.carousel', t0, async k => { laSayOnce(['Round we go again.', 'There goes the sea… and the wheel… and the sea.', 'Good horse.'], k); await laWait(6000 + Math.random() * 5000); });
        // round to the gate again, stop, and down he gets
        cr.wantStop = true;
        await laCarouselAtGate(cr);   // (within a turn it stops at the gate)
        const down = laHorseStep(cr, 'out');
        await laTween(down ? down.T * 1000 : 800, k => { cr.mountK = 1 - k; });
        indoorTrip.pose = null;
        await laWait(350);
        cr.rider = null;
        cr.mountK = 1; laLeaving(W, 'carousel');
        await laWalkPier([{ x: cr.c.x, z: cr.c.z + 7.0, y: cr.Y + 0.4 }, { x: cr.c.x, z: cr.c.z + 7.6, y: cr.Y }, { x: cr.c.x, z: cr.c.z + 9.3, y: cr.Y }], 1.2);
        indoorTrip.into = null;
        cr.hold = false;
        await laWait(600);
        state.happiness = Math.min(100, (state.happiness || 0) + 6);
        if (typeof state.calmLevel === 'number') state.calmLevel = Math.min(100, state.calmLevel + 8);
        else state.calmLevel = 8;
        state.speechBubble = 'That was lovely.';
        const pz = W.pier ? W.pier.walk.b.z - 2.6 : cr.c.z + 15.8;
        await laWalkPier([{ x: cr.c.x, z: cr.c.z + 9.6, y: cr.Y }, { x: cr.c.x, z: pz, y: cr.Y }]);
      } finally {
        cr.rider = null; indoorTrip.into = null;
        if (keloStepOver && keloStepOver.id === 'horse' && keloStepOver.stay) keloStepOver = null;
        cr.mountK = 1;
        cr.hold = false;
        cr.wantStop = false;
        indoorTrip.pose = null;
      }
    }

// Out on the observation deck at the pier's land end: the binoculars, the sea, the tilt ride swinging
async function laVisitPierObs(W) {
      const OB = W && W.pier && W.pier.obs;
      if (!OB || !await laGoTo('pierObs', W)) return;
      const t0 = Date.now();   // js/jobtimes.js la.viewpoint
      await laWalkPier([{ x: OB.x0 + 1.2, z: OB.z0 + 1.6, y: LA_PIER_Y }]);
      laFacePier(Math.PI);
      state.moodTitle = 'On the observation deck';
      state.speechBubble = 'You can see the whole beach from here, and the Tilt swinging away!';
      const c = laPierPt({ x: OB.x0 + 1.2, z: OB.z0 + 0.8 }), glass = new THREE.Vector3(c.x + LA_ORIGIN.x, LA_PIER_Y + 1.75, c.z + LA_ORIGIN.z); let n = 0;
      await laCoinLook(glass, 0.3, 5000);
      if (typeof laJobFill === 'function') await laJobFill('la.viewpoint', t0, async k => { laSayOnce(['Whales out there?', 'The whole bay.', 'Gulls riding the wind.'], k); const ms = 4000 + Math.random() * 4000; if (n++ % 2) await laCoinLook(glass, 0.3, ms); else await laWait(ms); });
      await laWalkPier([{ x: (OB.x0 + OB.x1) / 2, z: OB.z0 + 3.2, y: LA_PIER_Y }]);
    }

// --- The arcade hall and the food stalls on the land end of the pier -----------------------------------------
function laBuildAmusements(W) {
      const M = laMaterials(), g = new THREE.Group();
      g.name = 'la-amusements';
      const S = laSheet;
      const lot = laLot('pierShops');
      // the arcade hall: a big shed with a neon sign, open front facing south onto the seating plaza
      const A = { x0: lot.x0 + 2, x1: lot.x1 - 2, z0: lot.z0 + 2, z1: lot.z0 + 34 }, H = 8.5;
      const wall = new THREE.MeshStandardMaterial({ color: 0x3b2a5a, roughness: 0.6 });
      const sh = laShopShell(W, { id: 'arcade', name: 'Arcade Hall', Wd: A.x1 - A.x0, D: A.z1 - A.z0, H, x: (A.x0 + A.x1) / 2, z: A.z1, wall, inner: new THREE.MeshStandardMaterial({ color: 0x1e1b3a, roughness: 0.8 }) });
      const aw = sh.Wd;
      const front = new THREE.Group();
      laFrontWall(front, aw, H, [{ x0: -6, x1: 6, y0: 0, y1: 5.2 }, { x0: -18, x1: -9, y0: 1.1, y1: 4.8, glass: true }, { x0: 9, x1: 18, y0: 1.1, y1: 4.8, glass: true }], wall);
      laPolDoor(W, front, 0, 0, -0.15, 0, { w: 5.6, h: 4.8, double: true, slide: true, frameMat: M.steel });
      const neon = laPolSignNight(W, 'ARCADE', 11, 2.2, { bg: null, fg: '#f472b6', on: 2.6, day: 0.6, family: 'Arial Black, Arial, sans-serif' }); neon.position.set(0, 6.8, 0.12); front.add(neon);
      const arcTrim = laPolNightMat(W, { color: 0x22d3ee, emissive: 0x22d3ee, on: 1.3, day: 0.4 });
      laBox(front, aw - 2, 0.12, 0.12, arcTrim, 0, 5.45, 0.12, { shadow: false });
      laBox(front, aw - 2, 0.12, 0.12, arcTrim, 0, H - 0.15, 0.12, { shadow: false });
      sh.g.add(front);
      laPolRooftopUnits(sh.roof, aw, sh.D, H + 0.35, { count: 2, hatch: true });
      // game cabinets in rows, screens glowing
      const inner = laInteriorGroup(sh.g, sh.F);
      const scr = [0x22d3ee, 0xf472b6, 0xa3e635, 0xfacc15].map(c => new THREE.MeshStandardMaterial({ color: 0x0b1220, emissive: c, emissiveIntensity: 1.1 }));
      const machines = [];
      for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) {
        const x = -aw / 2 + 4 + i * ((aw - 8) / 6), z = -7 - r * 7.5;
        if (Math.abs(x) < 2.2) continue;
        // (the cabinet: a Blender one at real size, tools/blender/items/models/arcade-cabinet.py; its screen glows here)
        laBox(inner, 1.0, 0.9, 0.06, scr[(i + r) % 4], x, 2.1, z + 0.3, { rx: -0.15, shadow: false });
        machines.push({ x, z, slot: { kind: 'cabinet', color: [0x2563eb, 0xdc2626, 0x7c3aed, 0x0d9488, 0xd97706][(i * 2 + r) % 5], x, y: 0, z, ry: 0 } });
      }
      const cabStock = laGarmentStock(inner, machines.map(m => m.slot));
      // prize counter at the back
      laCounter(inner, 0, -sh.D + 2.6, 10, 1.06, 0, new THREE.MeshStandardMaterial({ color: 0xdb2777, roughness: 0.5 }), M.white);
      laMergeStatic(sh.g);
      const arcade = { id: 'arcade', name: 'Arcade Hall', g: sh.g, machines, cabStock, F: sh.F, door: { x: 0, z: 0.8 }, entryIn: { x: 0, z: -2.5 } };
      W.arcade = arcade;
      // the food stalls (corn dogs, funnel cake, seafood) in a row with their counters facing south, and
      // outdoor seating (tables with umbrellas and chairs) on the plaza in front
      const stalls = [['CORN DOGS', 0xfacc15, 'corn dog', 6], ['FUNNEL CAKE', 0xf472b6, 'funnel cake', 7], ['SEAFOOD', 0x38bdf8, 'fish tacos', 11]];
      const sz = A.z1 + 5.0;
      W.stalls = []; const stands = [];
      const doorX = (A.x0 + A.x1) / 2;
      stalls.forEach(([label, col, food, price], i) => {
        // (two west of the arcade's door, one east of it: the way in stays open)
        const x = i < 2 ? doorX - 13 - (1 - i) * 12 : doorX + 13, c = new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 });
        stands.push({ file: 'food-stall.glb', color: col, x, y: 0.1, z: sz, w: 10, h: 5, d: 5 });
        (W.servers = W.servers || []).push({ x: x + 0.8, y: 0.23, z: sz + 1.55, yaw: 0, k: [2, 7, 6][i], lamp: laStandLamp(g, stands[stands.length - 1], true) });
        laBox(g, 7.4, 1.05, 0.07, c, x, 5.88, sz + 2.76);
        const sg = laPolSignNight(W, label, 7, 0.9, { bg: '#ffffff', fg: '#' + ((col >> 1) & 0x7f7f7f).toString(16).padStart(6, '0'), family: 'Arial Black, Arial, sans-serif', on: 0.9, day: 0 }); sg.position.set(x, 5.88, sz + 2.81); g.add(sg);   // (its board on the roof's edge, over the awning)
        W.stalls.push({ x, z: sz + 4.1, label, food, price });
      });
      laStands(W, g, stands, laPolNightMat(W, { color: 0xfff3d6, emissive: 0xffe2b0, on: 1.8, day: 0.4 }));
      W.tables = [];
      for (let i = 0; i < 6; i++) {
        const x = lot.x0 + 7 + (i % 3) * 13, z = sz + 10 + Math.floor(i / 3) * 7.5;
        laCyl(g, 0.04, 0.04, 3.5, M.steel, x, 2.0, z, 6);
        const um = new THREE.Mesh(new THREE.ConeGeometry(2.0, 0.65, 10), new THREE.MeshStandardMaterial({ color: [0x0ea5e9, 0xf97316, 0x10b981][i % 3], roughness: 0.6, side: THREE.DoubleSide }));
        um.position.set(x, 3.8, z); um.castShadow = true; g.add(um);
        [-1, 1].forEach(sd => intChairLA(g, x + sd * LA_TABLE.cafe.at, z, sd > 0 ? -Math.PI / 2 : Math.PI / 2));
        W.tables.push({ x, y: LA_CURB + 0.06, z });
      }
      laMergeStatic(g);
      laBeachTables(W, W.tables);
      W.group.add(g);
      // string lights over the plaza (its posts either side of the arcade's door)
      const pts = []; for (let x = doorX - 4 - 8 * Math.floor((doorX - 5 - lot.x0) / 8); x <= lot.x1 - 1; x += 8) pts.push({ x, y: 0, z: sz + 7.5 });
      laStringLights(W, pts, 5.8, 0.9);
      W.done.pierShops = true;
      // places on the walking network
      const doorA = laShopToLocal(arcade, 0, 3.0);
      laPlace(W, 'arcade', 'the Arcade Hall', { x: doorA.x, z: doorA.z, y: LA_CURB }, [{ x: doorA.x + 27, z: A.z1 + 11.5, y: LA_CURB }, { x: doorA.x, z: A.z1 + 11.5, y: LA_CURB }]);
      laPlace(W, 'foodStalls', 'the food stalls', { x: W.stalls[1].x, z: W.stalls[1].z + 2.8, y: LA_CURB });
    }

// Pieces of models ({ g: geometry, m: where, rgb, glow: 1 a lamp, 2 what shines a little }) as one drawing in g, each its own colour in it if colours
function laJoinParts(g, name, parts, mat, colours, shadow = false) {
      const pos = [], nor = [], col = [], idx = [], shine = [], v = new THREE.Vector3(), N = new THREE.Matrix3();
      parts.forEach(({ g: geo, m, rgb, glow = 0 }) => { const p = geo.attributes.position, n = geo.attributes.normal, b = pos.length / 3; N.getNormalMatrix(m);
        for (let k = 0; k < p.count; k++) { v.fromBufferAttribute(p, k).applyMatrix4(m); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(n, k).applyMatrix3(N).normalize(); nor.push(v.x, v.y, v.z); if (colours) col.push(...rgb); shine.push(glow); }
        if (geo.index) for (let k = 0; k < geo.index.count; k++) idx.push(b + geo.index.getX(k)); else for (let k = 0; k < p.count; k++) idx.push(b + k); });
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); if (colours) G.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); if (parts.some(q => q.glow)) G.setAttribute('laShine', new THREE.Float32BufferAttribute(shine, 1)); G.setIndex(idx);
      const o = new THREE.Mesh(G, mat); o.name = name; o.userData.laKeep = o.userData.realModel = true; o.castShadow = shadow && !(typeof laLowShadows === 'function' && laLowShadows()); o.receiveShadow = true; o.layers.enable(LA_LAYER); g.add(o); return o;
    }
// The tables people eat at out of doors (tools/blender/buildings/la_tables.py), plain ones where they stand until the file is in, then all of one place in one
// drawing (p.row: laTableSeat keeps the lens from fading the one he sits at). kind 'picnic' (lies along x) or 'cafe'; spots: [{ x, y (the ground there), z }]. LA_TABLE, in units from the ground and the middle: the top, the half
// of it towards him, the bench or chair, and how far along a picnic bench he sits (near its open end)
const LA_TABLE = { picnic: { top: 0.762 * 1.6, half: 0.3556 * 1.6, bench: 0.457 * 1.6, at: 0.66 * 1.6, end: 0.9145 * 1.6, along: 0.78 * 1.6 }, cafe: { top: 0.75 * 1.6, half: 0.441 * 1.6, bench: 0.69, at: 1.1, by: 0.85 } };
let laTablePaint = null;
function laTables(g, kind, spots) {
      const T = LA_TABLE[kind], M = laMaterials(), old = new THREE.Group(); old.userData.laKeep = true; g.add(old);
      spots.forEach(p => {
        if (kind === 'cafe') { laCyl(old, T.half, T.half, 0.05, M.white, p.x, p.y + T.top - 0.025, p.z, 16); laCyl(old, 0.05, 0.05, T.top, M.steel, p.x, p.y + T.top / 2, p.z, 8); return; }
        laBox(old, T.end * 2, 0.06, T.half * 2, M.boardwalk, p.x, p.y + T.top - 0.03, p.z);
        [-1, 1].forEach(s => { laBox(old, T.end * 2, 0.06, 0.44, M.boardwalk, p.x, p.y + T.bench - 0.03, p.z + s * 0.622 * LA_U); laBox(old, 0.1, T.top, T.half * 2, M.boardwalk, p.x + s * 0.9, p.y + T.top / 2, p.z); });
      });
      if (typeof laItemGlb !== 'function') return;
      laItemGlb(`../la-stands/${kind}-table.glb`).then(root => {
        if (!root || !old.parent || !laIsLive(old)) return;
        const parts = [], at = new THREE.Matrix4(); root.updateMatrixWorld(true); at.makeScale(LA_U, LA_U, LA_U);
        root.traverse(o => { if (o.isMesh) parts.push({ g: o.geometry, m: new THREE.Matrix4().multiplyMatrices(at, o.matrixWorld), rgb: o.material.color.toArray() }); });
        if (!laTablePaint) { laTablePaint = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.7 }); if (typeof matchRendererEncoding === 'function') matchRendererEncoding(laTablePaint); }
        g.remove(old); old.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
        const one = laJoinParts(g, 'la-tables', parts, laTablePaint, true, true), row = new THREE.InstancedMesh(one.geometry, laTablePaint, spots.length); g.remove(one);
        spots.forEach((p, i) => { row.setMatrixAt(i, at.makeTranslation(p.x, p.y, p.z)); p.row = row; }); row.instanceMatrix.needsUpdate = true;
        row.name = one.name; Object.assign(row.userData, one.userData); row.castShadow = one.castShadow; row.receiveShadow = true; row.layers.mask = one.layers.mask; row.computeBoundingSphere(); g.add(row);
      });
    }

// (the food stalls' and the ice cream shop's, a street apart, in one drawing: once both are built)
function laBeachTables(W, list) {
      const all = W.beachTables = [...(W.beachTables || []), list]; if (all.length < 2) return;
      const g = new THREE.Group(); W.group.add(g); laTables(g, 'cafe', all.flat());
    }

// After dark the light of the lamps over a hatch, on what is painted with mat: worked out in its own colouring (how near, how it faces the lamp), no lamp of the
// renderer's. lamps: up to three { g, a, b }, each a tube from a to b in the frame of g, where the lamp is drawn. (Counters and cooks stood black before a wall
// that shone by itself)
const LA_HATCH = { on: 2.2, truck: 0.9, near: 1.5, far: 5.5, color: [1.0, 0.80, 0.55] };
function laHatchLight(W, mat, lamps, on = LA_HATCH.on, day = 0) {   // (day: how much of it by day, in a deep room behind a hatch)
      const n = lamps.length, V = () => Array.from({ length: n }, () => new THREE.Vector3()), U = { laHatchA: { value: V() }, laHatchB: { value: V() }, laHatchO: { value: new THREE.Vector3() }, laHatchOn: { value: 0 } }; let placed = false;
      const place = () => { lamps.forEach((l, i) => { l.g.updateWorldMatrix(true, false); U.laHatchA.value[i].fromArray(l.a).applyMatrix4(l.g.matrixWorld); U.laHatchB.value[i].fromArray(l.b).applyMatrix4(l.g.matrixWorld); }); const o = U.laHatchO.value.copy(U.laHatchA.value[0]); [...U.laHatchA.value, ...U.laHatchB.value].forEach(v => v.sub(o)); placed = true; };
      const was = mat.onBeforeCompile, key = mat.customProgramCacheKey ? mat.customProgramCacheKey.bind(mat) : () => '', of = key();
      mat.onBeforeCompile = function (sh, r) {
        if (was) was.call(this, sh, r); Object.assign(sh.uniforms, U);
        sh.vertexShader = 'uniform vec3 laHatchO;\nvarying vec3 vHatch;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n\tvec4 hP = vec4( transformed, 1.0 );\n#ifdef USE_INSTANCING\n\thP = instanceMatrix * hP;\n#endif\n\tvHatch = ( modelMatrix * hP ).xyz - laHatchO;');
        sh.fragmentShader = `uniform vec3 laHatchA[ ${n} ];\nuniform vec3 laHatchB[ ${n} ];\nuniform float laHatchOn;\nvarying vec3 vHatch;\n` + sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
	if ( laHatchOn > 0.01 ) { vec3 hN = inverseTransformDirection( normal, viewMatrix ); float hL = 0.0;
		for ( int i = 0; i < ${n}; i ++ ) { vec3 hD = laHatchB[ i ] - laHatchA[ i ]; hD = laHatchA[ i ] + hD * clamp( dot( vHatch - laHatchA[ i ], hD ) / dot( hD, hD ), 0.0, 1.0 ) - vHatch; float hR = length( hD ); hL += max( dot( hN, hD ) / max( hR, 0.05 ), 0.0 ) * ( 1.0 - smoothstep( ${LA_HATCH.far.toFixed(1)} * 0.4, ${LA_HATCH.far.toFixed(1)}, hR ) ) / ( 1.0 + hR * hR / ${(LA_HATCH.near * LA_HATCH.near).toFixed(3)} ); }
		reflectedLight.directDiffuse += laHatchOn * hL * vec3( ${LA_HATCH.color.map(c => c.toFixed(2)).join(', ')} ) * BRDF_Lambert( diffuseColor.rgb ); }`);
      };
      mat.customProgramCacheKey = () => `laHatch${n}|${of}`;
      (W.nightMats = W.nightMats || []).push({ mat: { set night(v) { if (v > 0 && !placed) place(); U.laHatchOn.value = v; } }, on: on * Math.PI, day: day * Math.PI, prop: 'night' });
      return mat;
    }

// The kiosks with their hatches (tools/blender/buildings/food_stall.py): plain boxes where they stand until the files are in, then all of one place
// joined into two drawings: what is painted, its lamps and its lit lining (every part its own colour), and the small things inside, from near. list: [{ file, color, x, y, z, w, h, d }]
// (the lamps in a stand's own drawing: they shine as the lamp material given would, the lining a little)
function laStandShine(W, mat, lamp) {
      const U = { laLampOn: { value: 0 } }; mat.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, U); sh.vertexShader = 'attribute float laShine;\nvarying float vShine;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvShine = laShine;');
        sh.fragmentShader = 'uniform float laLampOn;\nvarying float vShine;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\tif ( vShine > 0.5 ) totalEmissiveRadiance += vShine < 1.5 ? diffuseColor.rgb * laLampOn : diffuseColor.rgb * 0.12;');
      };
      mat.customProgramCacheKey = () => 'laStand'; W.ticks.push(() => { U.laLampOn.value = lamp.emissiveIntensity; });
    }
const LA_STAND_NEAR = 40;   // units past the last of them (25 m)
// (its two lamps, as drawn: the tube under the roof, and front: the one over the counter, which falls on the face of who serves)
const laStandLamp = (g, q, front = false) => { const y = q.y + (front ? 2.27 * LA_U : q.h - 0.2 * LA_U), z = q.z + q.d / 2 + (front ? 0.05 : -0.55) * LA_U; return { g, a: [q.x - 0.33 * q.w, y, z], b: [q.x + 0.33 * q.w, y, z] }; };
function laStands(W, g, list, lamp) {
      const old = new THREE.Group(), white = laMaterials().white; old.userData.laKeep = true; g.add(old);
      list.forEach(q => { laBox(old, q.w, q.h, q.d, white, q.x, q.y + q.h / 2, q.z); laBox(old, q.w + 0.6, 0.2, q.d + 0.6, white, q.x, q.y + q.h + 0.1, q.z); });
      const lamps = list.map(q => laStandLamp(g, q));
      if (typeof laItemGlb !== 'function') return;
      Promise.all(list.map(q => laItemGlb('../la-stands/' + q.file))).then(roots => {
        if (roots.some(r => !r) || !old.parent || !laIsLive(old)) return;
        const P = { paint: [], fit: [] }, tint = new THREE.Color(), M = new THREE.Matrix4(), at = new THREE.Matrix4();
        roots.forEach((root, i) => { const q = list[i]; root.updateMatrixWorld(true); at.makeScale(LA_U, LA_U, LA_U).setPosition(q.x, q.y, q.z); root.traverse(o => {
          if (!o.isMesh) return; const n = o.material.name, own = n === 'StallColour';
          // (the file's colours are as light is, a colour given here is as a screen shows it, js/lamotors.js laJoinRest)
          if (own) tint.set(q.color).convertSRGBToLinear(); else tint.copy(o.material.color);
          // (the lines between the boards are as thin as a pencil's: with the small things, from near only)
          const glow = n === 'StallGlow' ? 1 : n === 'StallInside' ? 2 : 0; if (glow === 1) tint.setHex(0xffe2b0).convertSRGBToLinear();
          P[!glow && (n === 'StallJoint' || o.parent && o.parent.name === 'fit') ? 'fit' : 'paint'].push({ g: o.geometry, m: M.clone().multiplyMatrices(at, o.matrixWorld), rgb: tint.toArray(), glow });
        }); });
        const add = (parts, mat, colours, shadow) => laJoinParts(g, 'la-stands', parts, mat, colours, shadow);
        const paint = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.65 }); if (typeof matchRendererEncoding === 'function') matchRendererEncoding(paint); const matt = paint.clone(); matt.defines = { ...paint.defines }; laStandShine(W, paint, lamp); laHatchLight(W, paint, lamps); laHatchLight(W, matt, lamps);
        g.remove(old); old.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
        add(P.paint, paint, true, true);
        // (the jars, the drawers' lines, the board's letters: shown from near only)
        const fit = add(P.fit, matt, true), S = fit.geometry.boundingSphere || (fit.geometry.computeBoundingSphere(), fit.geometry.boundingSphere), mid = S.center.clone(); g.updateWorldMatrix(true, false); mid.applyMatrix4(g.matrixWorld);
        fit.castShadow = false; fit.userData.noShadow = fit.userData.castLocked = true; fit.visible = false; W.ticks.push(() => { fit.visible = camera.position.distanceTo(mid) - S.radius < LA_STAND_NEAR; });
      });
    }

// Play a game in the arcade: in, to a free machine, coin in, both hands on the controls, a few rounds
// The arcade cabinet's controls, metres in its own frame (tools/blender/items/models/arcade-cabinet.py): the stick's pivot,
// its ball over that, the first of the front row of buttons; and how far from the cabinet's middle he stands
const LA_ARCADE = { stick: [-0.17, 0.97, 0.42], ball: 0.07, button: [0.08, 0.977, 0.45], stand: 0.86 };
// What he plays: a ship at the foot of the screen goes the way his stick leans and shoots when he presses, stars and saucers come down. (He played before a blank yellow
// screen.) step(dt, lean, fire): lean -1 to 1; hits count, one that comes through costs a life, three lost and it begins anew
function laArcadeGame(rnd = Math.random) {
      const G = { x: 0.5, shots: [], foes: [], score: 0, lives: 3, next: 0.6, t: 0, boom: [], best: 0 };
      G.step = (dt, lean, fire) => {
        G.t += dt; G.x = Math.max(0.07, Math.min(0.93, G.x + lean * 0.75 * dt)); if (fire) G.shots.push({ x: G.x, y: 0.86 });
        for (const q of G.shots) q.y -= 1.1 * dt; for (const f of G.foes) { f.y += f.v * dt; f.x = Math.max(0.08, Math.min(0.92, f.x + Math.sin(G.t * 2 + f.w) * 0.12 * dt)); } for (const b of G.boom) b.t += dt;
        for (const f of G.foes) for (const q of G.shots) if (!f.gone && !q.gone && Math.abs(f.x - q.x) < 0.075 && Math.abs(f.y - q.y) < 0.05) { f.gone = q.gone = true; G.score += 10; G.best = Math.max(G.best, G.score); G.boom.push({ x: f.x, y: f.y, t: 0 }); }
        for (const f of G.foes) if (!f.gone && f.y > 0.95) { f.gone = true; if (--G.lives < 1) { G.lives = 3; G.score = 0; G.foes.length = 0; } }
        if ((G.next -= dt) < 0) { G.next = 0.55 + rnd() * 0.5; G.foes.push({ x: 0.1 + rnd() * 0.8, y: 0.12, v: 0.16 + 0.08 * rnd(), w: rnd() * 6 }); }
        G.shots = G.shots.filter(q => !q.gone && q.y > 0.08); G.foes = G.foes.filter(f => !f.gone); G.boom = G.boom.filter(b => b.t < 0.3); return G;
      };
      G.draw = (c, w, h) => {
        c.fillStyle = '#050816'; c.fillRect(0, 0, w, h); c.fillStyle = '#64748b'; for (let i = 0; i < 26; i++) c.fillRect((i * 53) % w, (i * 37 + G.t * (8 + i % 5 * 5)) % h, 2, 2);
        const px = (x, y, a, b, col) => { c.fillStyle = col; c.fillRect(x * w - a / 2, y * h - b / 2, a, b); }, sx = G.x;
        px(sx, 0.92, 34, 8, '#22d3ee'); px(sx, 0.89, 14, 10, '#22d3ee'); px(sx, 0.86, 4, 10, '#e0f2fe'); for (const q of G.shots) px(q.x, q.y, 4, 14, '#fde047');
        for (const f of G.foes) { px(f.x, f.y, 34, 10, '#f472b6'); px(f.x, f.y - 0.03, 18, 8, '#fbcfe8'); px(f.x - 0.05, f.y + 0.035, 5, 7, '#f472b6'); px(f.x + 0.05, f.y + 0.035, 5, 7, '#f472b6'); } for (const b of G.boom) { const r = 14 + b.t * 90; px(b.x, b.y, r, 4, '#fb923c'); px(b.x, b.y, 4, r, '#fb923c'); }
        c.fillStyle = '#f8fafc'; c.font = 'bold 20px monospace'; c.fillText(String(G.score).padStart(4, '0'), 8, 22); for (let i = 0; i < G.lives; i++) { c.fillStyle = '#22d3ee'; c.fillRect(w - 18 - i * 18, 10, 12, 8); }
      };
      return G;
    }
// ...on the screen of machine m, over its glow, as long as he plays (js/lacoast.js laBuildCoast: the screen, 1.0 by 0.9, leaning back 0.15)
function laArcadeScreen(a, m) {
      const G = laArcadeGame(), cv = document.createElement('canvas'); cv.width = 256; cv.height = 230; const c = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
      const p = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.88), new THREE.MeshBasicMaterial({ map: tex })); p.name = 'arcade game screen'; p.userData.popOk = 'the picture on a screen'; p.rotation.x = -0.15; p.position.set(m.x, 2.1 + 0.036 * Math.sin(0.15), m.z + 0.3 + 0.036 * Math.cos(0.15));
      G.draw(c, cv.width, cv.height); a.cabStock.group.parent.add(p); if (typeof laOnLayers === 'function') laOnLayers(p); let since = 0;
      return { G, step(dt, lean, fire) { G.step(dt, lean, fire); if ((since += dt) > 0.06) { since = 0; G.draw(c, cv.width, cv.height); tex.needsUpdate = true; } }, off() { if (p.parent) p.parent.remove(p); p.geometry.dispose(); p.material.dispose(); tex.dispose(); } };
    }
async function laPlayArcade(W) {
      const a = W.arcade;
      if (!walletCanAfford(2)) return;
      if (!(await laGoTo('arcade', W))) return;
      const t0 = Date.now();   // js/jobtimes.js la.arcade
      const S = (x, z, y) => { const p = laShopToLocal(a, x, z); return { x: p.x, z: p.z, y: y !== undefined ? y : LA_CURB + 0.05 }; };
      laShowRoomOf(a, true);
      const m = a.machines[Math.floor(Math.random() * a.machines.length)];
      await laWalkLocal([S(0, 1.8, LA_CURB), S(0, -2.5), S(0, m.z + 2.0), S(m.x, m.z + 2.0)]);
      laFace(laShopYaw(a, Math.PI));
      if (!walletSpend(2, 'Arcade game tokens', 'la-fun')) {
        state.speechBubble = 'Out of money for tokens. Just looking today.';
        await laWalkLocal([S(0, m.z + 2.0), S(0, -2.5), S(0, 1.8, LA_CURB)]);
        laShowRoomOf(a, false);
        return;
      }
      // he steps up to the panel; the left hand holds the stick's ball and the stick tilts with it, the right one goes from
      // button to button (metres in the cabinet's frame, as modelled: arcade-cabinet.py)
      await laWalkLocal([S(m.x, m.z + LA_ARCADE.stand * LA_U)]);
      laFace(laShopYaw(a, Math.PI));
      const U = LA_U, Fy = (a.F || LA_CURB + 0.05), sticks = ((a.cabStock && a.cabStock.meshes.cabinet) || []).filter(im => im.userData.node === 'Stick');
      const at = (x, y, z, v) => { const p = laShopToLocal(a, m.x + x * U, m.z + z * U); return v.set(p.x + LA_ORIGIN.x, Fy + y * U, p.z + LA_ORIGIN.z); };
      const tilt = { x: 0, z: 0, tx: 0, tz: 0, next: 0, b: 0, last: performance.now() }, L = new THREE.Vector3(), R = new THREE.Vector3(), out = { l: L, r: R };
      const m0 = new THREE.Matrix4(), m1 = new THREE.Matrix4(), eul = new THREE.Euler();
      const game = a.cabStock && a.cabStock.group && a.cabStock.group.parent ? laArcadeScreen(a, m) : null; let down = false;
      const setStick = () => sticks.forEach(im => {
        const pv = im.userData.pivot;
        m0.makeRotationFromEuler(eul.set(tilt.x, 0, tilt.z)).setPosition(m.x + pv.x, pv.y, m.z + pv.z).multiply(m1.makeTranslation(-pv.x, -pv.y, -pv.z));
        im.setMatrixAt(m.slot.k, m0); im.instanceMatrix.needsUpdate = true;
      });
      const reach = () => {
        const t = performance.now(), dt = Math.min(0.1, (t - tilt.last) / 1000), e = 1 - Math.exp(-dt * 16); tilt.last = t;
        if (t > tilt.next) { tilt.next = t + 220 + Math.random() * 500; const d = Math.floor(Math.random() * 5); tilt.tx = d === 1 ? 0.2 : d === 2 ? -0.2 : 0; tilt.tz = d === 3 ? 0.2 : d === 4 ? -0.2 : 0; tilt.b = Math.floor(Math.random() * 3); }
        tilt.x += (tilt.tx - tilt.x) * e; tilt.z += (tilt.tz - tilt.z) * e;
        setStick();
        const A = LA_ARCADE, press = Math.sin(t * 0.013) < 0; if (game && dt > 0) game.step(dt, -tilt.z / 0.2, press && !down); down = press;
        at(A.stick[0] - Math.sin(tilt.z) * A.ball, A.stick[1] + A.ball, A.stick[2] + Math.sin(tilt.x) * A.ball, L);
        at(A.button[0] + tilt.b * 0.065, A.button[1] + Math.max(0, Math.sin(t * 0.013)) * 0.02, A.button[2], R);
        return out;
      };
      const scrP = laShopToLocal(a, m.x, m.z + 0.3), scr = new THREE.Vector3(scrP.x + LA_ORIGIN.x, LA_CURB + 2.1, scrP.z + LA_ORIGIN.z);
      if (typeof setKeloFocus === 'function') setKeloFocus(() => scr);
      if (typeof setKeloReach === 'function') setKeloReach(reach);
      state.moodTitle = 'Playing an arcade game';
      state.speechBubble = 'Come on, come on… yes!';
      try {
        await laWait(9000);
        if (typeof laJobFill === 'function') await laJobFill('la.arcade', t0, async k => { laSayOnce(['Another round!', 'One more go.', 'Left, left… got it!'], k); await laWait(4000 + Math.random() * 4000); });
      } finally {
        if (typeof clearKeloReach === 'function') clearKeloReach(reach);
        if (game) game.off();
      }
      if (typeof clearKeloFocus === 'function') clearKeloFocus();
      tilt.x = tilt.z = 0; setStick();   // (let go, the stick springs upright)
      state.happiness = Math.min(100, (state.happiness || 0) + 6);
      const best = game ? game.G.best : 0, high = best > (a.best || 0); if (high) a.best = best;
      state.speechBubble = high ? `High score! ${best} points.` : 'So close. One more time next visit.'; laLeaving(W, 'arcade');
      await laWalkLocal([S(0, m.z + 2.0), S(0, -2.5), S(0, 1.8, LA_CURB)]);
      laShowRoomOf(a, false);
    }

// A snack from a food stall, eaten sitting at one of the tables
async function laSnack(W) {
      const st = W.stalls[Math.floor(Math.random() * W.stalls.length)];
      if (!walletCanAfford(st.price)) return;
      if (!(await laGoTo('foodStalls', W))) return;
      const t0 = Date.now();   // js/jobtimes.js la.stall.meal
      await laWalkLocal([{ x: st.x, z: st.z }]);
      laFace(Math.PI);
      state.speechBubble = laOneFood(st.food);
      await laWait(1200);
      if (!walletSpend(st.price, `${st.food} (pier food stall)`, 'la-food')) {
        state.speechBubble = 'Not enough in my wallet. Maybe later.';
        await laWalkLocal([{ x: st.x, z: st.z + 2.8 }]);
        return;
      }
      await laTake(await laMeal({ name: st.food, model: st.food, color: 0xd97706 }), new THREE.Vector3(st.x + LA_ORIGIN.x, 1.7, st.z - 1.0 + LA_ORIGIN.z), { served: true });
      const tb = W.tables[Math.floor(Math.random() * W.tables.length)];
      // (along the stalls' row, then straight down beside the table column: clear of the chairs)
      await laWalkLocal([{ x: tb.x - 2.3, z: st.z }, { x: tb.x - 2.3, z: tb.z + LA_TABLE.cafe.by }, { x: tb.x - LA_TABLE.cafe.at, z: tb.z + LA_TABLE.cafe.by }]);
      // (on and off the chair from beside it: from behind he went through its back)
      const seat = await laTableSeat(laChairAt(tb, Math.PI / 2));
      await laWait(700);
      await laEatIt(st.food, { seated: true, table: seat, key: 'la.stall.meal', t0, lines: [`Mmm, ${st.food} by the ocean.`, 'Mm.', 'A bite, a look at the sea.', 'Good stuff.'], done: () => laEatTreat({ fill: 18 }) });
      await seat.up();
      // (out between the table columns to the stalls' row, then along it: never across the chairs)
      const fd = W.places.foodStalls.door;
      await laWalkLocal([{ x: tb.x - 2.3, z: tb.z + 0.85 }, { x: tb.x - 2.3, z: fd.z }, { x: fd.x, z: fd.z }]);
    }

// Pier Pretzel Stand: warm salted pretzel on the pier walkway (paid or free sample fallback)
// Where he stands to eat what a stall on the pier sold him: right by the rail opposite it, beside a bench where one stands there (the one before the pretzel stall shut
// him out: he went off with the pretzel in his hand, came back and bought the next)
const LA_PIER_BENCH = { at: [6, 16, 26], half: 1.4, by: 0.9 };
function laPierRail(W, x) {
      const w = W.pier.walk, off = LA_PIER_BENCH.half + LA_PIER_BENCH.by, b = LA_PIER_BENCH.at.map(d => w.a.x + d).find(q => Math.abs(x - q) < off);
      return { x: b === undefined ? x : b + (x < b ? -off : off), z: w.b.z - 1.3, y: LA_PIER_Y };
    }
async function laPierPretzels(W) {
      const st = W.pierStalls && W.pierStalls.pierPretzels;
      if (!st) return;
      if (!(await laGoTo('pierPretzels', W))) return;
      const t0 = Date.now();   // js/jobtimes.js la.snack
      laFacePier(Math.PI);
      state.moodTitle = 'At the Pier Pretzel Stand';
      state.speechBubble = 'Warm salted pretzels! One pretzel, please.';
      await laWait(1200);
      const paid = walletCanAfford(4) && walletSpend(4, 'Salted pretzel (pier stand)', 'la-food');
      if (!paid) state.speechBubble = 'A free sample bite of warm pretzel—thank you!';
      await laTake(await laMeal({ name: 'Salted pretzel', model: 'Pretzel', color: 0xd97706 }), laPierV3(st.x, LA_PIER_Y + 1.62, st.stallZ + 2.8), { served: true });
      await laWalkPier([laPierRail(W, st.x)]);
      laFacePier(0);
      await laEatIt('Salted pretzel', { key: 'la.snack', t0, lines: ['Salty.', 'Mm.', 'Still warm.'], done: () => laEatTreat({ fill: paid ? 16 : 8 }) });
      state.happiness = Math.min(100, (state.happiness || 0) + 4);
      state.speechBubble = paid ? 'Crispy outside, soft inside, and sea breeze!' : 'That warm pretzel sample hit the spot.';
      await laWait(2400);
    }

// A clear 16 oz cup of lemonade: about 9.7 cm across the rim, 6 cm at the foot, 12 cm high, ice, a slice of lemon and a straw. (It came in a dark
// blue mug.) userData.sip(k): what is left in it, k from 0 to 1 drunk
function laLemonadeCup() {
      const u = 1.6, g = new THREE.Group(), H = 0.12 * u, B = 0.03 * u, T = 0.0485 * u, add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.layers.enable(LA_LAYER); g.add(m); return m; };
      const std = o => new THREE.MeshStandardMaterial({ roughness: 0.15, ...o }), clear = std({ color: 0xffffff, transparent: true, opacity: 0.26, side: THREE.DoubleSide, depthWrite: false }), rAt = y => B + (T - B) * y / H, full = H * 0.84, foot = 0.006;
      const drink = add(new THREE.CylinderGeometry(rAt(full) - 0.004, B - 0.003, full, 24).translate(0, full / 2, 0), std({ color: 0xf7e27c, transparent: true, opacity: 0.86 }), 0, foot);
      const top = new THREE.Group(), ice = std({ color: 0xf3fbff, transparent: true, opacity: 0.7 }); g.add(top);
      [[0.022, 0.012, 0.4], [-0.026, 0.004, 1.1], [0.002, -0.028, 0.2]].forEach(([x, z, r]) => { const m = add(new THREE.BoxGeometry(0.034, 0.03, 0.034), ice, x, 0.002, z); m.rotation.set(r * 0.4, r, 0.2); top.add(m); });
      const slice = add(new THREE.CylinderGeometry(0.037, 0.037, 0.007, 20), std({ color: 0xffe14d, roughness: 0.5 }), 0.014, 0.012, 0.03); slice.rotation.set(1.15, 0, 0.35); top.add(slice);
      add(new THREE.CylinderGeometry(T, B, H, 28, 1, true).translate(0, H / 2, 0), clear); add(new THREE.CylinderGeometry(B, B, 0.004, 24), clear, 0, 0.002); add(new THREE.TorusGeometry(T, 0.0035, 6, 28).rotateX(Math.PI / 2), clear, 0, H);
      const straw = add(new THREE.CylinderGeometry(0.0055, 0.0055, 0.2 * u, 8), std({ color: 0xffffff, roughness: 0.4 }), -0.012, 0.1 * u + 0.008, -0.012); straw.rotation.set(-0.16, 0, 0.16);
      g.userData.itemName = 'Fresh lemonade'; g.userData.ownSize = true;
      g.userData.sip = k => { const y = Math.max(0.06, 1 - k); drink.scale.set(0.62 + 0.38 * y, y, 0.62 + 0.38 * y); top.position.y = foot + full * y; }; g.userData.sip(0);
      return g;
    }
// The root beer float in its glass mug (tools/blender/items/models/root-beer-float.py): the drink sinks in it, the foam and the ice cream go down with it and get
// less, k from 0 to 1 drunk. (It was as full after the last sip, and went into his pack like that)
const LA_FLOAT = { foot: 0.016, full: 0.124 };
function laFloatSip(o, k) {
      const left = Math.max(0.03, 1 - k), down = (LA_FLOAT.full - LA_FLOAT.foot) * (1 - left);
      o.traverse(m => {
        const n = (m.isMesh && m.material && m.material.name) || '', b = /^(foam|vanilla)$/.test(n); if (!b && n !== 'root-beer') return;
        if (!b) { m.scale.y = left; m.position.y = LA_FLOAT.foot * (1 - left); return; }
        const s = n === 'foam' ? Math.max(0.05, 1 - k * 0.9) : Math.max(0.02, 1 - k); m.visible = k < 0.99;
        m.scale.set(n === 'foam' ? 1 : s, s, n === 'foam' ? 1 : s); m.position.y = LA_FLOAT.full * (1 - s) - down;
      });
    }
// By its handle, in his right hand (it hung between his two palms, and at the table one of them went up to his mouth beside it)
function laMugByHandle(o) {
      const q = o.quaternion.clone(), p = o.position.clone(); o.quaternion.identity(); o.position.set(0, 0, 0); o.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(o), S = o.scale.x || 1; o.quaternion.copy(q); o.position.copy(p);
      if (b.isEmpty() || b.max.x - b.min.x < 1.2 * (b.max.z - b.min.z)) return;   // (a stand-in without a handle)
      o.userData.fist = { at: [(b.max.x - 0.006 * LA_U) / S, (b.min.y + 0.083 * LA_U) / S, (b.min.z + b.max.z) / 2 / S], thick: 0.01, tilt: [0, 0] };
    }
// The empty mug is the shop's: down on the table, and it stays there as he goes
async function laMugDown(tb, reach) {
      if (typeof carriedObject === 'undefined' || !carriedObject || laTrip.abort) return;
      const at = new THREE.Vector3(tb.x + LA_ORIGIN.x, tb.y + LA_TABLE.cafe.top, tb.z - 0.42 + LA_ORIGIN.z);
      clearKeloReach(reach); await new Promise(done => { setCarriedObject(null, 0, { to: at, placed: done }); setTimeout(done, 4000); }); await keloHandoffSettled();
      setKeloReach(reach, 20 * 60000, { held: true });
    }
// The ice cream in its paper cup: the cup stands on the table before him and he eats out of it with its wooden spoon (he lifted the whole cup to his
// mouth). Gives what clears the cup away again
const LA_SPOON = { long: 0.11, every: 4.6 };   // m; s a spoonful
async function laCupAndSpoon(tb) {
      const at = new THREE.Vector3(tb.x + LA_ORIGIN.x, tb.y + LA_TABLE.cafe.top, tb.z - 0.42 + LA_ORIGIN.z), cup = carriedObject; if (!cup) return null;
      await new Promise(done => { setCarriedObject(null, 0, { to: at.clone(), placed: done }); setTimeout(done, 4000); });
      if (typeof keloHandoffSettled === 'function') await keloHandoffSettled();
      const u = 1.6, ice = [], wood = []; cup.traverse(o => { const n = (o.isMesh && o.material && o.material.name) || ''; if (/mint|chip/.test(n)) ice.push([o, o.scale.y]); else if (/spoon/.test(n)) wood.push(o); });
      const L = LA_SPOON, spoon = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: 0xcc9e66, roughness: 0.8 }), stick = new THREE.Mesh(new THREE.BoxGeometry(0.009 * u, 0.002 * u, L.long * u), mat), blade = new THREE.Mesh(new THREE.CylinderGeometry(0.011 * u, 0.011 * u, 0.002 * u, 18), mat);
      const dab = new THREE.Mesh(new THREE.SphereGeometry(0.0105 * u, 12, 8), new THREE.MeshStandardMaterial({ color: 0xa8ebcc, roughness: 0.55 })); stick.position.z = L.long * u / 2; blade.scale.z = 1.4; blade.position.z = L.long * u; dab.scale.y = 0.7; dab.position.set(0, 0.006 * u, L.long * u);
      spoon.name = 'la-spoon'; spoon.add(stick, blade, dab); spoon.traverse(laSeen); spoon.visible = false; scene.add(spoon);
      // (the cup's ice, the way there and back: down into it, up to his mouth, a moment there, down again. His hand goes there; the spoon lies in it and
      // points at what it is going to, turned after his arm is where it goes)
      const ran = keloClock(), M = new THREE.Vector3(), T = new THREE.Vector3(), H = new THREE.Vector3(), dir = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), ease = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
      let left = 1, full = false; const reachR = new THREE.Vector3(), dip = at.clone(); dip.y += 0.1 * u * 0.6;
      const reach = () => {
        const t = (ran() / 1000) % L.every, up = ease((t - 1.0) / 0.8) * (1 - ease((t - 2.5) / 0.8)); full = t > 0.9 && t < 2.3;
        keloMouth.getWorldPosition(M); const y = keloGroup.rotation.y, fx = Math.sin(y), fz = Math.cos(y);
        M.x += fx * 0.05; M.z += fz * 0.05; T.copy(dip); if (t < 0.9 || t > 3.3) T.x += Math.sin(t * 5) * 0.03; T.y -= 0.03 * (1 - left);
        T.lerp(M, up); T.y += 0.05 * Math.sin(Math.PI * up);
        // (his hand: to the right of the cup and over it; before his chin, a little to the right)
        const side = 0.09 + 0.03 * up, ahead = -0.07 + 0.19 * up; reachR.set(T.x + fz * side + fx * ahead, T.y + 0.17 - 0.29 * up, T.z - fx * side + fz * ahead);
        return { l: null, r: reachR };
      };
      const lay = () => {
        spoon.visible = true; dab.visible = full && left > 0; keloRightHand.localToWorld(H.set(0, -KELO_PALM, 0.02)); 
        spoon.position.copy(H); dir.copy(T).sub(H); if (dir.lengthSq() < 1e-6) return; spoon.quaternion.setFromUnitVectors(Z, dir.normalize());
      };
      wood.forEach(o => { o.visible = false; }); setKeloReach(reach, 10 * 60000, { held: true }); laWorld.ticks.push(lay);
      const sip = k => { left = 1 - k; ice.forEach(([o, s]) => { o.scale.y = s * (1 - 0.6 * k); }); };
      // (eaten: the empty cup up from the table into his hands again, and into his pack once he is up, js/latrip.js laPackRest. It shrank away on the table)
      const clear = async next => { clearKeloReach(reach); const i = laWorld ? laWorld.ticks.indexOf(lay) : -1; if (i >= 0) laWorld.ticks.splice(i, 1); if (spoon.parent) spoon.parent.remove(spoon); [stick, blade, dab].forEach(o => o.geometry.dispose()); mat.dispose(); dab.material.dispose(); wood.forEach(o => { o.visible = true; }); if (cup.parent && !carriedObject && !laTrip.abort) { setCarriedObject(cup, 0, { lies: true }); await keloHandoffSettled(); } else if (cup.parent && cup !== carriedObject) keloHandoffStow(cup); if (next) setKeloReach(next, 20 * 60000, { held: true }); };
      return { sip, clear };
    }
// Pier Lemonade Stand: fresh-squeezed lemonade for hydration + happiness
async function laPierLemonade(W) {
      const st = W.pierStalls && W.pierStalls.pierLemonade;
      if (!st) return;
      if (!(await laGoTo('pierLemonade', W))) return;
      const t0 = Date.now();   // js/jobtimes.js la.snack
      laFacePier(Math.PI);
      state.moodTitle = 'At the Pier Lemonade Stand';
      state.speechBubble = 'Fresh-squeezed lemonade! One tall cup, please.';
      await laWait(1100);
      const paid = walletCanAfford(3.5) && walletSpend(3.5, 'Fresh lemonade (pier stand)', 'la-food');
      if (!paid) state.speechBubble = 'Ooh, a tiny tasting cup of lemonade—thanks!';
      await laTake(laLemonadeCup(), laPierV3(st.x, LA_PIER_Y + 1.62, st.stallZ + 2.8), { served: true });
      // (over to the rail with it: at the stall his hand and the cup went into the counter as he lowered it. Right by the rail: he stood on the line everybody walks along)
      await laWalkPier([laPierRail(W, st.x)]);
      laFacePier(0);
      await laEatIt('Fresh lemonade', { drink: true, key: 'la.snack', t0, lines: ['Cold.', 'Refreshing.'], done: () => { state.hydration = Math.min(100, (state.hydration || 0) + (paid ? 28 : 12)); } });
      state.happiness = Math.min(100, (state.happiness || 0) + (paid ? 6 : 3));
      state.speechBubble = paid ? 'Tart, icy, and refreshing on the pier!' : 'A little sip of sunshine on the boardwalk.';
      await laWait(2200);
    }

// Pier Tackle & Bait: browse lures & gear, optionally pick up a brass pier lure souvenir
async function laPierTackle(W) {
      const st = W.pierStalls && W.pierStalls.pierTackle;
      if (!st) return;
      if (!(await laGoTo('pierTackle', W))) return;
      const t0 = Date.now();   // js/jobtimes.js la.shop.tackle
      laFacePier(Math.PI);
      state.moodTitle = 'Browsing Pier Tackle & Bait';
      state.speechBubble = 'Shiny lures, bobbers, and pier fishing gear…';
      await laWait(1600);
      if (typeof laJobFill === 'function') await laJobFill('la.shop.tackle', t0, async k => { state.speechBubble = ['Look at this reel.', 'Squid jigs…', 'Pier rods, long ones.', 'What do you catch here? Mackerel, he says.', 'Bobbers in every colour.', 'Sinkers. Heavier than they look.', 'And that brass lure…'][k]; laFacePier(Math.PI + [0.5, -0.5, 0.25, 0, -0.35, 0.4, 0][k]); await laWait(6000 + Math.random() * 7000); }, 7);
      laFacePier(Math.PI);
      if (walletCanAfford(6) && walletSpend(6, 'Brass pier lure souvenir (Tackle & Bait)', 'la-shop')) {
        laTillSound();
        await laTake(laItemModel({ name: 'Pier lure souvenir', model: 'Souvenir', color: 0x38bdf8 }), laPierV3(st.x, LA_PIER_Y + 1.62, st.stallZ + 2.8), { served: true });
        state.speechBubble = 'Got a shiny brass pier lure for my collection!';
        await laWait(2000);
        if (typeof setCarriedObject === 'function') { setCarriedObject(null, 0, { pack: true }); await keloHandoffSettled(); }
        if (typeof laDeliverPurchase === 'function') laDeliverPurchase({ id: 'pier-lure', name: 'Brass pier lure souvenir', kind: 'thing', category: 'souvenir', price: 6, shop: 'Pier Tackle & Bait' });
        state.happiness = Math.min(100, (state.happiness || 0) + 7);
      } else {
        state.speechBubble = 'Just admiring the lures and watching the tide roll in.';
        state.happiness = Math.min(100, (state.happiness || 0) + 4);
        await laWait(1800);
      }
    }

// --- The four beach shops (A-106, I-101): a row facing the beach, fronts on the promenade plaza ----------------
function* laBuildBeachShops(W) {
      const M = laMaterials(), Wd = 22.0, D = 28.0, fx = laSheet(425, 0).x;
      const zStart = laSheet(0, 905).z;
      const shops = [laBeachSurf, laBeachIceCream, laBeachGear, laBeachBikes];
      for (const [i, fn] of shops.entries()) {
        yield;
        const z = zStart + Wd / 2 + i * (Wd + 0.6);
        try {
          const shop = fn(W, fx, z, Wd, D);
          W.shops = W.shops || {};
          W.shops[shop.id] = shop;
          const door = laShopToLocal(shop, shop.door.x, shop.door.z + 2.6);
          laPlace(W, shop.id, shop.name, { x: door.x, z: door.z, y: LA_CURB });
          if (shop.catalog && shop.catalog.length && !shop.custom) laShopActivity(shop.id, 1);
        } catch (e) { console.warn('LA beach shop', i, e); }
      }
      yield;
      // the plaza in front (concrete promenade) with palms in planters and string lights
      const g = new THREE.Group(), x0 = laSheet(345, 0).x, z1 = zStart + 4 * (Wd + 0.6);
      laBox(g, fx - x0, LA_CURB, z1 - zStart + 4, laFloor('concrete', { color: 0xc2bcb0 }, fx, z1), (x0 + fx) / 2, LA_CURB / 2, (zStart + z1) / 2, { shadow: false });
      W.group.add(g);
      const pts = []; for (let k = 0; k <= 4; k++) pts.push({ x: fx - 9.5, y: LA_CURB, z: zStart - 0.3 + k * (Wd + 0.6) });
      laStringLights(W, pts, 5.4, 0.8);
      W.palmExtra = (W.palmExtra || []).concat([0, 1, 2, 3, 4].map(k => ({ x: LA_ORIGIN.x + fx - 12.0, z: LA_ORIGIN.z + zStart + k * (Wd + 0.6) - 0.3 })));
      W.done.beachShops = true;
    }

// Pacific Surf Co.: weathered wood siding, a sign board, fabric awnings, surfboards on the front
const LA_SURF_HOLES = [{ x0: -9.5, x1: -4.0, y0: 1.2, y1: 5.0 }, { x0: -1.8, x1: 1.8, y0: 0, y1: 4.8 }, { x0: 4.0, x1: 9.5, y0: 1.2, y1: 5.0 }];   // (the front of Pacific Surf Co.: window, door, window)
const laSurfBattens = (x, H) => { const h = LA_SURF_HOLES.find(o => x > o.x0 - 0.04 && x < o.x1 + 0.04); return h ? [[0, h.y0], [h.y1, H]].filter(([a, b]) => b > a) : [[0, H]]; };
const LA_RENTAL_RY = Math.PI;   // (how the rental boards stand: their rail to the aisle)
function laBeachSurf(W, fx, z, Wd, D) {
      const M = laMaterials(), H = 9.0;
      const wood = new THREE.MeshStandardMaterial({ color: 0x8a7a68, roughness: 0.95 }), canvas = new THREE.MeshStandardMaterial({ color: 0xf1e6cc, roughness: 0.9, side: THREE.DoubleSide });
      const sh = laShopShell(W, { id: 'pacificSurf', name: 'Pacific Surf Co.', Wd, D, H, x: fx, z, ry: -Math.PI / 2, wall: wood, inner: new THREE.MeshStandardMaterial({ color: 0xf3ead8, roughness: 0.9 }) });
      const g = sh.g, f = new THREE.Group();
      laFrontWall(f, Wd, H, LA_SURF_HOLES.map((o, i) => ({ ...o, glass: i !== 1 })), wood);
      const doorCtrl = laPolDoor(W, f, 0, 0, -0.15, 0, { w: 3.5, h: 4.5, double: true, wood: true, woodMat: wood, frameMat: M.steel });
      // the battens on its boards: over and under what is open in the front, never across it (they stood in the doorway, and he walked through them)
      const batten = new THREE.MeshStandardMaterial({ color: 0x6b5d4f });
      for (let x = -Wd / 2 + 0.4; x < Wd / 2; x += 0.85) for (const [y0, y1] of laSurfBattens(x, H)) laBox(f, 0.06, y1 - y0, 0.06, batten, x, (y0 + y1) / 2, 0.03, { shadow: false });
      const sign = laPolSignNight(W, 'PACIFIC SURF CO.', 9.6, 1.4, { bg: '#b8683a', fg: '#fff7ed', on: 1.3, day: 0.1, family: 'Arial Black, Arial, sans-serif' }); sign.position.set(0, 7.0, 0.08); f.add(sign);
      [-2.6, 2.6].forEach(sx => laPolSconce(W, f, sx, 3.8, 0.05));
      [-6.8, 0, 6.8].forEach(x => { const aw = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.8), canvas); aw.position.set(x, 5.5, 0.75); aw.rotation.x = -0.9; f.add(aw); });
      [[0xf59e0b, -0.65], [0x38bdf8, 0.65]].forEach(([c, o], k) => { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 3.6, 4, 10), new THREE.MeshStandardMaterial({ color: c, roughness: 0.4 })); b.scale.z = 0.25; b.position.set(-10.2, 2.7 + o, 0.4); b.rotation.z = 0.08; f.add(b); });
      // (A-106) the surfboard display: three longboards (2.7 m) lying on brackets in front of the left window
      [[0xf59e0b, 1.5], [0xfbbf24, 2.6], [0x7dd3fc, 3.7]].forEach(([c, y]) => {
        const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 4.32 - 0.8, 4, 12), new THREE.MeshStandardMaterial({ color: c, roughness: 0.35 }));
        b.rotation.z = Math.PI / 2; b.scale.z = 0.22; b.position.set(-6.75, y, 0.45); f.add(b);
        [-8.4, -5.1].forEach(x => laBox(f, 0.12, 0.1, 0.5, M.steel, x, y - 0.12, 0.3, { shadow: false }));
      });
      // outdoor apparel: a rail of tees on two posts right of the door
      [4.4, 9.4].forEach(x => laBox(f, 0.08, 2.6, 0.08, M.steel, x, 1.3, 1.6, { shadow: false }));
      laClothesRun(f, 4.4, 1.6, 9.4, 1.6, 2.6, [0x38bdf8, 0xf97316, 0xffffff, 0x22c55e, 0xfacc15].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 })));
      // the shaka emblems either side of the sign
      const shaka = laShakaTexture(), shakaMat = new THREE.MeshStandardMaterial({ map: shaka, transparent: true, roughness: 0.7 });
      [-7.6, 7.6].forEach(x => { const e = new THREE.Mesh(new THREE.CircleGeometry(1.1, 32), shakaMat); e.position.set(x, 7.0, 0.1); f.add(e); });
      g.add(f);
      laPolRooftopUnits(sh.roof, Wd, D, H + 0.35, { count: 1, hatch: true });
      const inner = laInteriorGroup(g, sh.F);
      // surfboard showcase in the middle, wetsuits on the right wall, apparel racks, the rental desk
      // real goods (js/lahollywood.js laGarmentStock, the models in tools/blender/items/models/): four 9 ft longboards and
      // two bodyboards standing on their tails on the plinth, decks to the aisle; youth fullsuits on a high rail on the
      // right wall (1.75 m: on show), shop tees on a rail on the left wall at 1.35 m (in his reach), wax by the till
      const U = LA_U, slots = [];
      laBox(inner, 7.0, 0.2, 0.9, M.steel, 0, 0.1, -12.5);
      [[-2.6, 0xfef3c7], [-1.5, 0x7dd3fc], [-0.4, 0xfda4af], [0.7, 0xbef264]].forEach(([x, c]) => slots.push({ kind: 'surfboard', id: 'ps-board', color: c, x, y: 0.2 + 1.37 * U, z: -12.5, ry: Math.PI / 2, rz: Math.PI / 2, rack: 'plinth' }));
      [[1.9, 0x2563eb], [2.9, 0xf97316]].forEach(([x, c]) => slots.push({ kind: 'boogie', id: 'ps-boogie', color: c, x, y: 0.2 + 0.525 * U, z: -12.5, ry: Math.PI / 2, rz: Math.PI / 2, rack: 'plinth' }));
      const sx = Wd / 2 - 0.9;
      laBox(inner, 0.05, 0.05, 9.0, M.steel, sx, 1.75 * U, -12.0);
      [-1, 1].forEach(e => laBox(inner, 0.6, 0.05, 0.05, M.steel, sx + 0.3, 1.75 * U, -12.0 + e * 4.5));
      for (let k = 0; k < 14; k++) slots.push({ kind: 'wetsuit', id: 'ps-wetsuit-show', color: [0x0ea5e9, 0xf97316, 0x22c55e, 0x94a3b8][k % 4], x: sx, y: 1.75 * U + 0.04, z: -16.0 + k * 0.6, ry: 0, rack: 'wetsuits' });
      const tx = -Wd / 2 + 1.1;
      laBox(inner, 0.05, 0.05, 11.0, M.steel, tx, 1.35 * U, -11.5);
      [-1, 1].forEach(e => laBox(inner, 0.6, 0.05, 0.05, M.steel, tx - 0.3, 1.35 * U, -11.5 + e * 5.5));
      for (let k = 0; k < 40; k++) slots.push({ kind: 'tee', id: 'ps-tee', color: [0x38bdf8, 0xf97316, 0xffffff, 0x22c55e][Math.floor(k / 5) % 4], x: tx, y: 1.35 * U + 0.04, z: -17.0 + 0.11 + k * 0.27, ry: 0, rack: 'tees' });
      // the wax tray at the left end of the counter
      laBox(inner, 0.6, 0.04, 0.4, new THREE.MeshStandardMaterial({ color: 0x8a6a48, roughness: 0.8 }), 0.4, LA_CURB + 0.05 + 1.08, -20.0, { shadow: false });
      for (let k = 0; k < 12; k++) slots.push({ kind: 'wax', id: 'ps-wax', color: 0xffffff, x: 0.2 + (k % 4) * 0.13, y: LA_CURB + 0.05 + 1.1, z: -20.13 + Math.floor(k / 4) * 0.13, ry: k * 0.7, rack: 'tray' });
      // the rental boards: three white longboards in a floor rack right of the counter, edge on to him: he holds one so, a palm on either face, and draws it
      // straight out by its rail with no turn between its neighbours (face on they stood 7 cm apart and it had to turn in the rack)
      laBox(inner, 3.2, 0.25, 1.0, M.steel, 8.0, LA_CURB + 0.05 + 0.12, -21.8);
      [7.0, 8.0, 9.0].forEach(x => slots.push({ kind: 'surfboard', id: 'ps-rental', color: 0xf8fafc, x, y: LA_CURB + 0.05 + 0.25 + 1.37 * U, z: -21.8, ry: LA_RENTAL_RY, rz: Math.PI / 2, rack: 'rental', leash: true }));
      const stock = laGarmentStock(inner, slots);
      laCounter(inner, 2.5, -20.0, 6.5, 1.06, 0, new THREE.MeshStandardMaterial({ color: 0xc8a27a, roughness: 0.7 }), M.white);
      laBox(inner, Wd - 1.5, 4.5, 0.2, wood, 0, 2.25, -23.0);
      laMergeStatic(g);
      return { id: 'pacificSurf', name: 'Pacific Surf Co.', g, doorCtrl, door: { x: 0, z: 1.0 }, entryIn: { x: 0, z: -3.2 }, crossZ: -8.5, counter: { x: 2.5, z: -18.2, faceY: Math.PI, via: [{ x: 5.2, z: -8.5 }, { x: 5.2, z: -18.2 }] },
        browse: [
          { x: 0, z: -10.0, faceY: Math.PI, via: [{ x: 0, z: -8.5 }], reach: { x: 0, y: 1.8, z: -12.2 }, items: ['ps-board'] },
          { x: 2.4, z: -10.0, faceY: Math.PI, via: [{ x: 0, z: -8.5 }, { x: 2.4, z: -8.5 }], reach: { x: 2.4, y: 1.2, z: -12.3 }, items: ['ps-boogie'] },
          { x: -7.5, z: -11.5, faceY: -Math.PI / 2, via: [{ x: -5.2, z: -8.5 }, { x: -5.2, z: -11.5 }], reach: { x: -Wd / 2 + 1.1, y: 1.35 * LA_U, z: -11.5 }, items: ['ps-tee'] },
          { x: 0.4, z: -18.2, faceY: Math.PI, via: [{ x: 5.2, z: -8.5 }, { x: 5.2, z: -18.2 }], reach: { x: 0.4, y: LA_CURB + 1.3, z: -20.0 }, items: ['ps-wax'] }
        ],
        stock,
        catalog: [
          { id: 'ps-board', name: 'Pacific Surf Co. longboard', price: 420, kind: 'thing', model: 'Surfboard' },
          { id: 'ps-boogie', name: 'Boogie board', price: 45, kind: 'toy', model: 'Bodyboard' },
          { id: 'ps-tee', name: 'Pacific Surf Co. T-shirt', price: 24, kind: 'thing', category: 'clothing', model: 'T-shirt' },
          { id: 'ps-wax', name: 'Bar of surf wax', price: 4, kind: 'thing', model: 'Wax' }
        ] };
    }

// Boardwalk Ice Cream: pastel pink and blue, an arched pediment, a striped awning, walk-up windows and
// tables with umbrellas outside. He orders at the window and eats at a table.
function laBeachIceCream(W, fx, z, Wd, D) {
      const M = laMaterials(), H = 8.4;
      const pink = new THREE.MeshStandardMaterial({ color: 0xf9c6d3, roughness: 0.7 }), blue = new THREE.MeshStandardMaterial({ color: 0x9fd8ec, roughness: 0.7 }), white = M.white;
      const sh = laShopShell(W, { id: 'iceCream', name: 'Boardwalk Ice Cream', Wd, D, H, x: fx, z, ry: -Math.PI / 2, wall: pink, inner: new THREE.MeshStandardMaterial({ color: 0xfdf2f8, roughness: 0.8 }) });
      const g = sh.g, f = new THREE.Group();
      laFrontWall(f, Wd, H, [{ x0: -8.5, x1: -1.0, y0: 1.15, y1: 4.5, glass: true }, { x0: 1.0, x1: 8.5, y0: 1.15, y1: 4.5, glass: true }], pink);
      [-Wd / 2 + 0.45, Wd / 2 - 0.45].forEach(x => laBox(f, 1.0, H + 1.8, 0.7, blue, x, (H + 1.8) / 2, 0.2));
      const ped = new THREE.Shape(); ped.moveTo(-7.2, 0); ped.lineTo(7.2, 0); ped.quadraticCurveTo(0, 4.8, -7.2, 0);
      const pm = new THREE.Mesh(new THREE.ExtrudeGeometry(ped, { depth: 0.45, bevelEnabled: false }), white); pm.position.set(0, H, -0.2); f.add(pm);
      const sign = laPolSignNight(W, 'BOARDWALK ICE CREAM', 9.5, 1.3, { bg: '#fbcfe8', fg: '#9d174d', on: 1.4, day: 0.15, family: 'Arial Black, Arial, sans-serif' }); sign.position.set(0, H + 1.1, 0.28); f.add(sign);
      [-9.5, 9.5].forEach(sx => laPolSconce(W, f, sx, 3.6, 0.05, 0, { emissive: 0xfbcfe8 }));
      for (let k = 0; k < 14; k++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(Wd / 14 - 0.03, 1.8), k % 2 ? white : new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.8, side: THREE.DoubleSide })); s.position.set(-Wd / 2 + (k + 0.5) * Wd / 14, 5.4, 0.75); s.rotation.x = -0.85; f.add(s); }
      laBox(f, Wd - 2.0, 0.12, 0.7, white, 0, 1.1, 0.35);
      const menu = laSignPlane('CONES · CUPS · FLOATS', 3.6, 1.2, { bg: '#1f2937', fg: '#fde68a' }); laSignBack(menu); menu.position.set(-6.8, 3.2, 0.08); f.add(menu);
      g.add(f);
      laPolRooftopUnits(sh.roof, Wd, D, H + 0.35, { count: 1 });
      // inside: the L-shaped freezer display cases, waffle cone makers, prep area
      const inner = laInteriorGroup(g, sh.F);
      laBox(inner, 13, 1.2, 1.4, white, 0, 0.6, -2.5); laBox(inner, 13, 0.6, 1.4, M.glass, 0, 1.5, -2.5, { shadow: false });
      laProducts(inner, -5.8, -2.5, 5.8, -2.5, 1.1, 1, [0xfbcfe8, 0xfef3c7, 0x86efac, 0x7c2d12, 0xfde68a], [0.7, 0.16, 0.8], 0.9);
      laBox(inner, Wd - 1.6, 1.1, 1.2, M.steel, 0, 0.55, -12);
      laBox(inner, Wd - 1.6, 4.5, 0.2, pink, 0, 2.25, -15);
      laMergeStatic(g);
      // outdoor tables with umbrellas on the plaza in front
      const tables = [];
      [-6, 6].forEach((dz, k) => {
        const tp = laShopToLocal({ g }, dz, 5.4), tg = new THREE.Group();
        laCyl(tg, 0.04, 0.04, 3.0, M.steel, tp.x, 1.75, tp.z, 6);
        const um = new THREE.Mesh(new THREE.ConeGeometry(1.7, 0.5, 10), new THREE.MeshStandardMaterial({ color: k ? 0x7dd3fc : 0xf9a8d4, roughness: 0.6, side: THREE.DoubleSide }));
        um.position.set(tp.x, 3.3, tp.z); tg.add(um);
        intChairLA(tg, tp.x, tp.z - LA_TABLE.cafe.at, 0); intChairLA(tg, tp.x, tp.z + LA_TABLE.cafe.at, Math.PI);
        W.group.add(tg);
        tp.y = LA_CURB + 0.06; tables.push(tp);
      });
      laBeachTables(W, tables);
      return { id: 'iceCream', name: 'Boardwalk Ice Cream', window: { x: -3.6, z: 2.0, faceY: Math.PI }, lightAt: { x: 0, z: -7, y: 5.4 }, g, custom: true, door: { x: 0, z: 1.0 }, entryIn: { x: 0, z: 1.0 }, tables,
        catalog: [
          { id: 'bi-cone', name: 'strawberry waffle cone', price: 6.5, kind: 'food', fill: 14 },
          { id: 'bi-mint', name: 'mint chip cup', price: 5.5, kind: 'food', fill: 12 },
          { id: 'bi-float', name: 'root beer float', price: 7, kind: 'food', fill: 10 }
        ] };
    }
// Ice cream: at the walk-up window, then a table outside
async function laEatIceCream(W) {
      const s = W.shops.iceCream, it = s.catalog[Math.floor(Math.random() * s.catalog.length)];
      if (!walletCanAfford(it.price)) return;
      if (!(await laGoTo('iceCream', W))) return;
      const t0 = Date.now();   // js/jobtimes.js la.snack
      const P = (x, zz, y = LA_CURB) => { const p = laShopToLocal(s, x, zz); return { x: p.x, z: p.z, y }; };
      await laWalkLocal([P(-3.6, 2.0)]);
      laFace(laShopYaw(s, Math.PI));
      state.speechBubble = `A ${it.name}, please!`;
      await laWait(1500);
      if (!walletSpend(it.price, `${it.name} (Boardwalk Ice Cream)`, 'la-food')) {
        state.speechBubble = 'Not enough in my wallet for ice cream today.';
        await laWalkLocal([P(-3.6, 4.0)]);
        return;
      }
      // (the thing itself at its real size: a strawberry cone, a paper cup of mint chip, a root beer float in its mug)
      const treat = await laMeal(it);
      if (it.id === 'bi-float') { treat.userData.sip = k => laFloatSip(treat, k); await Promise.race([treat.userData.realModelPending, laWait(1500)]); laMugByHandle(treat); }   // (once its model is there)
      const win = P(-3.6, 0.3, 1.1);
      await laTake(treat, new THREE.Vector3(win.x + LA_ORIGIN.x, 1.1, win.z + LA_ORIGIN.z), { served: true });
      const tb = s.tables[Math.floor(Math.random() * s.tables.length)];
      // to the chair on the north side of the table (it faces the table, +z), then sit
      const before = { x: tb.x - LA_TABLE.cafe.by, z: tb.z - LA_TABLE.cafe.at };
      await laWalkLocal([{ x: before.x, z: before.z, y: LA_CURB }]);
      const seat = await laTableSeat(laChairAt(tb, 0));
      const cup = it.id === 'bi-mint' ? await laCupAndSpoon(tb) : null;
      state.speechBubble = 'Cold! Sweet! Perfect.';
      try { await laEatIt(it.name, { seated: true, table: seat, drink: it.id === 'bi-float', key: 'la.snack', t0, cup, lines: ['Before it melts…', it.id === 'bi-mint' ? 'Mm, mint.' : it.id === 'bi-float' ? 'Fizzy!' : 'Mm, strawberry.'], done: () => laEatTreat(it) }); } finally { if (cup) await cup.clear(seat.reach); }
      if (it.id === 'bi-float') await laMugDown(tb, seat.reach);
      await seat.up();
      // back the way he came (round the chair), to the shop's door on the walk
      await laWalkLocal([P(-3.6, 2.0), P(0, 3.6)]);
    }

// What stands on Coastal Beach Gear's shelves (js/lahollywood.js laGarmentStock slots, in the shop's frame): each kind on its own
// shelf of a bay, side by side at its real size, faces to the aisle
const LA_BEACH_SHELF = { x: 4.0, y: [0.32, 1.12, 1.92], z0: -8.0, bay: 3.0, tub: { x: 4.0, z: -6.6, w: 0.95, h: 0.75 } };
function laBeachGoods() {
      const S = LA_BEACH_SHELF, out = [];
      // [kind, id, side, bay, shelf, how far apart, turned to face +x, colours, up (its lowest point under its origin)]
      const row = (kind, id, sd, bay, r, gap, ry, cols, up = 0) => { const n = Math.floor((S.bay - 0.1) / gap); [-1, 1].forEach(face => { for (let i = 0; i < n; i++) out.push({ kind, id, color: cols[i % cols.length], x: sd * S.x + face * 0.5, y: S.y[r] + up, z: S.z0 - bay * S.bay - S.bay / 2 + (i - (n - 1) / 2) * gap, ry: ry + (face < 0 ? Math.PI : 0), rack: 'shelf' }); }); };
      const W = [0xffffff], caps = [0x1e3a5f];
      row('ball', 'cb-ball', -1, 0, 0, 0.7, 0, W); row('ball', 'cb-ball', -1, 0, 1, 0.7, 0, W); row('bucket', 'cb-bucket', -1, 0, 2, 0.46, 0, W);
      row('ball', 'cb-ball', -1, 1, 0, 0.7, 0, W); row('bucket', 'cb-bucket', -1, 1, 1, 0.46, 0, W); row('shades', 'cb-shades', -1, 1, 2, 0.4, Math.PI / 2, [0x60a5fa]);
      row('bucket', 'cb-bucket', -1, 2, 0, 0.46, 0, W); row('visor', 'cb-visor', -1, 2, 1, 0.42, 0, W); row('cap', 'cb-cap', -1, 2, 2, 0.42, 0, caps, 0.024 * LA_U);
      for (let b = 1; b < 3; b++) { row('cooler', 'cb-cooler', 1, b, 0, 0.9, Math.PI / 2, W); row('cooler', 'cb-cooler', 1, b, 1, 0.9, Math.PI / 2, W); }
      row('bucket', 'cb-bucket', 1, 1, 2, 0.46, 0, W); row('visor', 'cb-visor', 1, 2, 2, 0.42, 0, W);
      // towels lie along the shelf, three deep and two on those
      [-1, 1].forEach(face => [0, 1].forEach(r => { for (let c = 0; c < 2; c++) for (let k = 0; k < 5; k++) { const up = k > 2 ? 1 : 0; out.push({ kind: 'towel', id: 'cb-towel', color: 0xffffff, x: S.x + face * (0.24 + (up ? k - 2.5 : k) * 0.256), y: S.y[r] + up * 0.222, z: S.z0 - 0.8 - c * 1.35, ry: Math.PI / 2, rack: 'shelf' }); } }));
      row('ball', 'cb-ball', 1, 0, 2, 0.7, 0, W);
      for (let i = 0; i < 9; i++) out.push({ kind: 'umbrella', id: 'cb-umbrella', color: 0xffffff, x: S.tub.x + (i % 3 - 1) * 0.27 - 0.03, y: 0.06, z: S.tub.z + (Math.floor(i / 3) - 1) * 0.27, ry: 0, rack: 'tub' });
      return out;
    }

// Coastal Beach Gear & Souvenirs: sandy stucco, a blue sign board, a big open canopy front with racks
function laBeachGear(W, fx, z, Wd, D) {
      const M = laMaterials(), H = 9.0;
      const sand = new THREE.MeshStandardMaterial({ color: 0xf2d9a2, roughness: 0.9 });
      const sh = laShopShell(W, { id: 'beachGear', name: 'Coastal Beach Gear & Souvenirs', Wd, D, H, x: fx, z, ry: -Math.PI / 2, wall: sand, inner: new THREE.MeshStandardMaterial({ color: 0xfaf3e3, roughness: 0.9 }) });
      const g = sh.g, f = new THREE.Group();
      laFrontWall(f, Wd, H, [{ x0: -9.0, x1: 9.0, y0: 0, y1: 5.6 }], sand);
      const sign = laPolSignNight(W, 'COASTAL BEACH GEAR', 11.0, 1.2, { bg: '#bae6fd', fg: '#0c4a6e', on: 1.3, day: 0.1, family: 'Arial Black, Arial, sans-serif' }); sign.position.set(0, 7.5, 0.08); f.add(sign);
      const sub = laSignPlane('& SOUVENIRS', 4.8, 0.7, { bg: '#bae6fd', fg: '#0c4a6e' }); sub.position.set(0, 6.5, 0.08); f.add(sub);
      laBox(f, Wd - 1.5, 0.25, 2.6, M.white, 0, 5.9, 1.3);
      // out front, under the canopy, all real goods (laGarmentStock, models in tools/blender/items/models/): balls and sand
      // buckets in bins, tees along the canopy's edge, rolled towels on a stand, bodyboards in a rack, an umbrella put up
      const U = LA_U, blue = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.6 }), wood = new THREE.MeshStandardMaterial({ color: 0xd8b98a, roughness: 0.7 });
      const cols = [0xef4444, 0x3b82f6, 0xfacc15, 0x22c55e, 0xf472b6], out = [];
      const bin = (x, z, w, d, h, bed, m) => { laBox(f, w, bed, d, m, x, bed / 2, z); [-1, 1].forEach(e => { laBox(f, w, h, 0.05, m, x, h / 2, z + e * (d / 2 - 0.025)); laBox(f, 0.05, h, d, m, x + e * (w / 2 - 0.025), h / 2, z); }); };
      [-6.8, 6.8].forEach(x => { bin(x, 2.0, 2.4, 1.5, 1.05, 0.7, blue); for (let i = 0; i < 6; i++) out.push({ kind: 'ball', id: 'cb-show', color: 0xffffff, x: x - 0.76 + (i % 3) * 0.76, y: 0.71, z: 1.64 + Math.floor(i / 3) * 0.7, ry: i * 1.3, rack: 'bin' }); });
      laBox(f, 16.8, 0.04, 0.04, M.steel, 0, 5.4, 2.3); [-8.3, -2.8, 2.8, 8.3].forEach(x => laBox(f, 0.03, 0.4, 0.03, M.steel, x, 5.6, 2.3, { shadow: false }));
      for (let i = 0; i < 15; i++) out.push({ kind: 'tee', id: 'cb-show', color: cols[i % 5], x: -7.7 + i * 1.1, y: 5.42, z: 2.3, ry: 0, rack: 'canopy' });
      laBox(f, 2.8, 0.7, 0.9, wood, -2.8, 0.35, 1.8);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) for (let k = 0; k < 3 - r; k++) out.push({ kind: 'towel', id: 'cb-show', color: 0xffffff, x: -3.45 + c * 1.3, y: 0.7 + r * 0.222, z: 1.544 + (k + r / 2) * 0.256, ry: 0, rack: 'stand' });
      laBox(f, 2.6, 0.2, 0.9, M.steel, 2.6, 0.1, 1.9);
      for (let i = 0; i < 6; i++) out.push({ kind: 'boogie', id: 'cb-show', color: cols[(i + 1) % 5], x: 1.6 + i * 0.4, y: 0.2 + 0.525 * U, z: 1.9, ry: 0, rz: Math.PI / 2, rack: 'rack' });
      laCyl(f, 0.36, 0.42, 0.24, M.concrete, 9.6, 0.27, 2.8, 16); out.push({ kind: 'umbrellaUp', id: 'cb-show', color: 0xffffff, x: 9.6, y: 0.2, z: 2.8, ry: 0.3, rack: 'ground' });
      bin(4.9, 2.2, 1.2, 0.9, 0.6, 0.45, new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.6 }));
      for (let i = 0; i < 6; i++) out.push({ kind: 'bucket', id: 'cb-show', color: 0xffffff, x: 4.52 + (i % 3) * 0.38, y: 0.46, z: 2.0 + Math.floor(i / 3) * 0.4, ry: i, rack: 'bin' });
      const rackStock = laGarmentStock(f, out);
      g.add(f);
      laPolRooftopUnits(sh.roof, Wd, D, H + 0.35, { count: 1 });
      const inner = laInteriorGroup(g, sh.F);
      // two gondolas either side of the aisle: a base and two shelves (0.2, 0.7 and 1.2 m) on each face, 0.55 m deep, a lip along each
      const goods = laBeachGoods(), SH = LA_BEACH_SHELF;
      [-1, 1].forEach(sd => {
        laBox(inner, 0.08, 2.7, 9.4, wood, sd * SH.x, 1.35, -12.5);
        [-1, 1].forEach(e => laBox(inner, 1.9, 2.2, 0.06, wood, sd * SH.x, 1.1, -12.5 + e * 4.7));
        SH.y.forEach((y, r) => { laBox(inner, 1.88, r ? 0.05 : y, 9.34, M.white, sd * SH.x, r ? y - 0.025 : y / 2, -12.5, { shadow: !r }); [-1, 1].forEach(e => laBox(inner, 0.03, 0.12, 9.34, M.steel, sd * SH.x + e * 0.94, y + 0.04, -12.5, { shadow: false })); });
      });
      // the umbrellas stand rolled up in a tub at the end of the right-hand one
      const T = SH.tub; laBox(inner, T.w, 0.06, T.w, blue, T.x, 0.03, T.z); [-1, 1].forEach(e => { laBox(inner, T.w, T.h, 0.05, blue, T.x, T.h / 2, T.z + e * (T.w / 2 - 0.025)); laBox(inner, 0.05, T.h, T.w, blue, T.x + e * (T.w / 2 - 0.025), T.h / 2, T.z); });
      // shop tees on a rail along the left wall, on show
      laBox(inner, 0.05, 0.05, 13.0, M.steel, -Wd / 2 + 1.1, 1.35 * U, -12.0);
      [-1, 1].forEach(e => laBox(inner, 0.6, 0.05, 0.05, M.steel, -Wd / 2 + 0.8, 1.35 * U, -12.0 + e * 6.45));
      for (let k = 0; k < 34; k++) goods.push({ kind: 'tee', id: 'cb-show', color: cols[Math.floor(k / 5) % 5], x: -Wd / 2 + 1.1, y: 1.35 * U + 0.04, z: -18.2 + k * 0.375, ry: 0, rack: 'tees' });
      const stock = laGarmentStock(inner, goods);
      laCounter(inner, 5.5, -20.5, 5.5, 1.06, 0, new THREE.MeshStandardMaterial({ color: 0xc8a27a, roughness: 0.7 }), M.white).position.y = 0;   // (inner stands on the shop's floor already)
      laBox(inner, Wd - 1.5, 4.5, 0.2, sand, 0, 2.25, -23.2);
      laMergeStatic(g);
      // (he stands before the shelf a thing is on, and takes it from there)
      const at = (id, sd, z) => { const g0 = goods.filter(q => q.id === id && Math.sign(q.x) === sd).sort((p, q) => Math.abs(p.x) - Math.abs(q.x) || Math.abs(p.z - z) - Math.abs(q.z - z) || q.y - p.y)[0]; return { x: sd * 2.15, z: g0.z, faceY: sd * Math.PI / 2, reach: { x: g0.x, y: LA_CURB + 0.05 + g0.y + 0.15, z: g0.z }, items: [id] }; };
      return { id: 'beachGear', name: 'Coastal Beach Gear & Souvenirs', g, stock, rackStock, door: { x: 0, z: 1.0 }, entryIn: { x: 0, z: -3.2 }, counter: { x: 5.5, z: -18.6, faceY: Math.PI },
        browse: [at('cb-ball', -1, -9.4), at('cb-bucket', -1, -12.5), at('cb-shades', -1, -12.5), at('cb-cap', -1, -15.6), at('cb-visor', -1, -15.6), at('cb-towel', 1, -9.4), at('cb-cooler', 1, -12.5),
          { x: T.x - 1.5, z: T.z, faceY: Math.PI / 2, reach: { x: T.x - 0.3, y: LA_CURB + 1.3, z: T.z }, items: ['cb-umbrella'] }],   // (one at the front: out of the middle it went through the others)
        catalog: [
          { id: 'cb-umbrella', name: 'Striped beach umbrella', price: 35, kind: 'thing', model: 'Beach umbrella' },
          { id: 'cb-towel', name: 'Big beach towel', price: 18, kind: 'thing', model: 'Towel' },
          { id: 'cb-ball', name: 'Beach ball', price: 5, kind: 'toy', model: 'Beach ball' },
          { id: 'cb-bucket', name: 'Sand bucket and spade', price: 9, kind: 'toy', model: 'Bucket' },
          { id: 'cb-shades', name: 'Mirrored sunglasses', price: 15, kind: 'wear', category: 'clothing', wear: { slot: 'eyes', kind: 'sunglasses', color: 0x60a5fa, metal: 1 }, model: 'Sunglasses' },
          { id: 'cb-cap', name: "Pier captain's cap", price: 22, kind: 'wear', category: 'clothing', wear: { slot: 'head', kind: 'cap', color: 0x1e3a5f }, model: 'Baseball cap' },
          { id: 'cb-visor', name: 'Boardwalk sun visor', price: 16, kind: 'wear', category: 'clothing', wear: { slot: 'head', kind: 'sunvisor', color: 0x1a80bf }, model: 'Sun visor' },
          { id: 'cb-cooler', name: 'Little cooler', price: 40, kind: 'thing', model: 'Cooler' }
        ] };
    }

// Surfside Bike & Skate Rental: grey-blue, a metal roll-up service bay standing open, cruisers on racks
function laBeachBikes(W, fx, z, Wd, D) {
      const M = laMaterials(), H = 9.0;
      const grey = new THREE.MeshStandardMaterial({ color: 0x9fb2c4, roughness: 0.7 });
      const sh = laShopShell(W, { id: 'bikeRental', name: 'Surfside Bike & Skate Rental', Wd, D, H, x: fx, z, ry: -Math.PI / 2, wall: grey, inner: new THREE.MeshStandardMaterial({ color: 0xeef2f6, roughness: 0.8 }), floor: M.concrete });
      const g = sh.g, f = new THREE.Group();
      laFrontWall(f, Wd, H, [{ x0: -6.0, x1: -1.8, y0: 1.2, y1: 4.8, glass: true }, { x0: 0, x1: 9.0, y0: 0, y1: 5.6 }], grey);
      laBox(f, 9.2, 1.1, 0.6, M.steel, 4.5, 6.2, 0.15);
      const sign = laPolSignNight(W, 'SURFSIDE BIKE & SKATE RENTAL', 13.0, 1.2, { bg: '#e0e7ef', fg: '#1e3a5f', on: 1.3, day: 0.1, family: 'Arial Black, Arial, sans-serif' }); sign.position.set(0, 7.6, 0.08); f.add(sign);
      [-1.0, 9.6].forEach(sx => laPolSconce(W, f, sx, 3.8, 0.05));
      g.add(f);
      laPolRooftopUnits(sh.roof, Wd, D, H + 0.35, { count: 1 });
      // (real goods, js/lahollywood.js laGarmentStock, models in tools/blender/items/models/): four 24 in beach cruisers
      // to rent on a floor rack outside (beach-cruiser.py), skateboards on the board wall (skateboard.py), youth helmets
      // on a shelf (bike-helmet.py)
      const U = LA_U, FL = LA_CURB + 0.05, rackSlots = [];
      laBox(f, 4.7, 0.08, 0.5, M.steel, -7.78, 0.04, 2.6, { shadow: false });   // (it ends beside the last bicycle: that one he takes, standing next to it)
      [0x0ea5e9, 0xf97316, 0x10b981, 0xf43f5e].forEach((c, i) => rackSlots.push({ kind: 'cruiser', id: 'sb-rental', color: c, x: -9.4 + i * 1.25, y: 0, z: 2.6, ry: Math.PI / 2, rack: 'bikes' }));
      const rackStock = laGarmentStock(f, rackSlots);
      const inner = laInteriorGroup(g, sh.F);
      laBox(inner, 6.8, 1.06, 1.2, new THREE.MeshStandardMaterial({ color: 0xc8a27a, roughness: 0.7 }), 4.5, 0.53, -16.5);
      const wallX = -Wd / 2 + 0.7, face = wallX + 0.125, slots = [];
      laBox(inner, 0.25, 3.0, 8.0, M.white, wallX, 1.8, -9.5);
      // skateboards stood on end against the wall, wheels to the aisle, the deck's bottom at 0.35 m
      for (let i = 0; i < 6; i++) slots.push({ kind: 'skate', id: 'sb-skate', color: [0xef4444, 0x3b82f6, 0xfacc15][i % 3], x: face + 0.142 * U + 0.01, y: FL + 0.75 * U, z: -6.5 - i * 1.1, ry: 0, rz: Math.PI / 2, rack: 'board-wall' });
      // the helmet shelf (0.9 m) in the back left corner, helmets facing the aisle
      const shelfTop = FL + 0.9 * U;
      laBox(inner, 0.7, 0.9 * U, 3.2, new THREE.MeshStandardMaterial({ color: 0x8a6a48, roughness: 0.8 }), wallX + 0.3, FL + 0.45 * U, -15.6);
      for (let i = 0; i < 4; i++) slots.push({ kind: 'helmet', id: 'sb-helmet', color: [0x2563eb, 0xf43f5e, 0x10b981, 0xfacc15][i], x: wallX + 0.42, y: shelfTop, z: -14.4 - i * 0.8, ry: 0, rack: 'shelf' });
      const stock = laGarmentStock(inner, slots);
      laBox(inner, 6.5, 1.1, 1.4, M.steel, 0, 0.55, -20.5);
      laBox(inner, Wd - 1.5, 4.5, 0.2, grey, 0, 2.25, -23.2);
      laMergeStatic(g);
      return { id: 'bikeRental', name: 'Surfside Bike & Skate Rental', g, stock, rackStock, door: { x: 4.5, z: 1.0 }, entryIn: { x: 4.5, z: -3.2 }, counter: { x: 4.5, z: -14.8, faceY: Math.PI },
        browse: [
          { x: -8.6, z: -9.5, faceY: -Math.PI / 2, via: [{ x: -8.6, z: -3.2 }], reach: { x: face + 0.2, y: FL + 0.75 * U, z: -9.5 }, items: ['sb-skate'] },
          { x: -8.4, z: -15.4, faceY: -Math.PI / 2, via: [{ x: -8.6, z: -3.2 }], reach: { x: wallX + 0.42, y: shelfTop + 0.1 * U, z: -15.4 }, items: ['sb-helmet'] }],
        catalog: [
          { id: 'sb-skate', name: 'Surfside skateboard', price: 85, kind: 'vehicle', model: 'Skateboard' },
          { id: 'sb-helmet', name: 'Youth bike helmet', price: 39, kind: 'thing', model: 'Helmet' }
        ] };
    }
// A beach cruiser (simple, readable)
function laCruiser(col) {
      const g = new THREE.Group(), M = laMaterials(), fr = new THREE.MeshStandardMaterial({ color: col, roughness: 0.4, metalness: 0.4 }), tyre = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.8 });
      [-0.55, 0.55].forEach(x => { const w = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.05, 6, 18), tyre); w.position.set(x, 0.4, 0); g.add(w); });
      laBox(g, 1.1, 0.06, 0.06, fr, 0, 0.62, 0, { rz: 0.1 });
      laBox(g, 0.06, 0.55, 0.06, fr, -0.15, 0.7, 0); laBox(g, 0.32, 0.08, 0.16, M.dark, -0.18, 1.0, 0);
      laBox(g, 0.06, 0.5, 0.06, fr, 0.5, 0.75, 0); laBox(g, 0.06, 0.06, 0.6, M.steel, 0.5, 1.02, 0);
      return g;
    }

// Rent a beach cruiser, ride it along the promenade and back, return it. The bike is one of the real ones on the
// rack outside (s.rackStock): he lifts it off the rack, sets it down on the plaza, gets on where it stands, rides,
// gets off, and puts it back in its place on the rack.
// The cruiser's wheels roll with the ground it covers (turned by the distance along the bike over the wheel's
// radius, measured from the model) and the crank turns with them at the gear ratio (single speed, 44 teeth to 22 = 2.0)
const LA_CRUISER_GEAR = 2.0, LA_CHAIN = { pair: 0.0254, sprocket: 22 * 0.0127 / (2 * Math.PI) };   // (44 teeth to 22; metres: two links, and the sprocket to the chain's pins)
function laBikeSpinner(bike) {
      const F = bike.getObjectByName('FrontWheel'), R = bike.getObjectByName('RearWheel'), C = bike.getObjectByName('Crank');
      if (!F || !R) return () => {};
      let chain = null; bike.traverse(o => { if (o.isMesh && o.material && o.material.name === 'chain' && o.material.map) chain = o.material.map; });
      const last = new THREE.Vector3(), now = new THREE.Vector3(), fw = new THREE.Vector3(), rw = new THREE.Vector3();
      bike.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(F), r = (box.max.y - box.min.y) / 2;
      bike.getWorldPosition(last);
      const tick = () => {
        bike.updateMatrixWorld(true);
        bike.getWorldPosition(now); F.getWorldPosition(fw); R.getWorldPosition(rw);
        const f = fw.sub(rw); f.y = 0; if (f.lengthSq() < 1e-9) return;
        const d = now.clone().sub(last).dot(f.normalize()); last.copy(now);
        if (!(r > 0) || Math.abs(d) > 5 * r) return;   // (a jump, not a roll)
        // (the model's front is +x, axles along z: rolling forward turns them clockwise about z)
        const a = d / r; F.rotation.z -= a; R.rotation.z -= a; if (chain) chain.offset.x = (chain.offset.x - a * LA_CHAIN.sprocket / LA_CHAIN.pair) % 1;   // (it runs with the teeth of the rear wheel, so with the chainwheel's)
        if (C) { C.rotation.z -= a / LA_CRUISER_GEAR; if (typeof bikePedalsLevel === 'function') bikePedalsLevel(C, C.rotation.z); }
        tick.turned = (tick.turned || 0) + a; tick.dist = (tick.dist || 0) + d;
      };
      tick.radius = r;
      return tick;
    }
// --- Riding it: seated on its saddle, hands on its grips, feet on its pedals as the crank turns them ----------------
// The cruiser's own points (beach-cruiser.py, metres, front +x, up +y, its left -z): the saddle top's middle, each
// grip's middle on the Steer node (about the head tube), each pedal's top on the Crank node (about the bottom
// bracket), the saddle on the SeatPost node (pivot: the seat tube's top, the post slides along the tube). Model metres
// are turned into the node's own units by the bike's wheelbase (1.06 m) as drawn.
// Saddle height: the post goes from 0.67 to 0.86 m (est., beach-cruiser.py), exported at 0.80. Kelo sets it to `fit`
// before he gets on: at 0.67 m both his feet stay on the pedals through the whole stroke (tests/la-cruiser-ride.test.js;
// at 0.80 m the forward-low pedal is out of his legs' reach).
const LA_CRUISE = { wb: 1.06, saddle: [-0.2494, 0.80, 0], seatTop: [-0.1496, 0.56], seatAxis: [-0.40794, 0.91301], post: [0.67, 0.86], postAt: 0.80, fit: 0.67, grip: [0.105, 0.975, 0.31], bb: [-0.02, 0.27], pedal: [0.165, 0.01, 0.12], lean: 0.3, mountS: 0.8, ball: 0.1, gripK: 0.9 };
const laCruise = { spin: null, bike: null, w: 0, want: 0, k: 0, rise: 0, pelvis: null, p0: null, q0: null, p1: null, q1: null, last: null };
const _lcV = new THREE.Vector3(), _lcW = new THREE.Vector3(), _lcQ = new THREE.Quaternion(), _lcQ2 = new THREE.Quaternion(), _lcE = new THREE.Euler(), _lcP = new THREE.Vector3();
// a point of the model (metres) on one of its nodes, world
function laCruisePoint(bike, node, m, out) {
      // (the frame's parts sit straight on the bike's own group in the game, js/lahollywood.js laGarmentModel: no Frame node)
      const F = bike.getObjectByName('FrontWheel'), R = bike.getObjectByName('RearWheel'), N = bike.getObjectByName(node) || (node === 'Frame' ? bike : null);
      if (!F || !R || !N) return null;
      bike.updateMatrixWorld(true);
      const wb = F.getWorldPosition(_lcV).distanceTo(R.getWorldPosition(_lcW)), sc = N.getWorldScale(_lcP).x || 1;
      const k = wb / LA_CRUISE.wb / sc;
      // (a node's origin is its pivot: the model point less the pivot, in the node's own units)
      const piv = node === 'Crank' ? [LA_CRUISE.bb[0], LA_CRUISE.bb[1], 0] : node === 'Steer' ? [0.38, 0.68, 0] : node === 'SeatPost' ? [LA_CRUISE.seatTop[0], LA_CRUISE.seatTop[1], 0] : [0, 0, 0];
      return N.localToWorld(out.set((m[0] - piv[0]) * k, (m[1] - piv[1]) * k, (m[2] - piv[2]) * k));
    }
// The saddle top's middle, world (on its seat post, wherever that is set)
function laCruiseSaddle(bike, out) {
      return laCruisePoint(bike, bike.getObjectByName('SeatPost') ? 'SeatPost' : 'Frame', LA_CRUISE.saddle, out);
    }
// Where the saddle's top is now (metres above the ground under the tyres), from the post's slide
function laCruisePostTop(bike) {
      const N = bike.getObjectByName('SeatPost');
      return N ? N.userData.postTop || LA_CRUISE.postAt : LA_CRUISE.postAt;
    }
// Slide the seat post so the saddle's top is `top` metres up (kept to the post's range). Returns the height set.
function laCruiseSetPost(bike, top) {
      const N = bike.getObjectByName('SeatPost');
      if (!N) return LA_CRUISE.postAt;
      const R = LA_CRUISE.post, A = LA_CRUISE.seatAxis, h = Math.max(R[0], Math.min(R[1], top));
      if (!N.userData.postBase) N.userData.postBase = N.position.clone();
      const F = bike.getObjectByName('FrontWheel'), Rw = bike.getObjectByName('RearWheel');
      // (metres into the post's parent's units: the wheelbase as it is in that frame)
      const k = F.position.distanceTo(Rw.position) / LA_CRUISE.wb, along = (h - LA_CRUISE.postAt) / A[1];
      N.position.copy(N.userData.postBase).add(_lcP.set(A[0] * along * k, A[1] * along * k, 0));
      N.userData.postTop = h;
      return h;
    }
// He sets the saddle to `top` himself: his right hand on it, the quick release open, the post slid over `ms`
async function laCruiseAdjust(bike, top, ms = 1400) {
      if (!bike.getObjectByName('SeatPost')) return;
      const from = laCruisePostTop(bike), to = Math.max(LA_CRUISE.post[0], Math.min(LA_CRUISE.post[1], top));
      if (Math.abs(to - from) < 0.002) return;
      const hand = () => ({ r: laCruiseSaddle(bike, new THREE.Vector3()) });
      if (typeof setKeloReach === 'function') setKeloReach(hand, ms + 2000);
      const title = state.moodTitle, S0 = laCruiseSaddle(bike, new THREE.Vector3());
      state.moodTitle = Math.abs(top - LA_CRUISE.postAt) < 0.002 ? 'Putting the saddle back where it was' : 'Setting the saddle to my height';
      // (up to it and leaning over it: from where he had parked it his hand stayed 33 cm short of the saddle)
      if (S0 && !state.riding) { await laStepNear(S0, 0.45); const out = Math.hypot(S0.x - indoorTrip.pos.x, S0.z - indoorTrip.pos.z), h = S0.y - indoorTrip.pos.y; indoorTrip.pose = () => reachPose(h, out); }
      const posed = indoorTrip.pose;
      try {
        await laWait(500);   // (his hand onto it)
        const ran = keloClock();
        for (;;) {
          const u = Math.min(1, ran() / ms), e = u * u * (3 - 2 * u);
          laCruiseSetPost(bike, from + (to - from) * e);
          if (u >= 1) break;
          await laWait(30);
        }
        await laWait(300);
      } finally {
        if (typeof clearKeloReach === 'function') clearKeloReach(hand);
        if (posed && indoorTrip.pose === posed) { indoorTrip.pose = null; indoorTrip.crouchTarget = 0; }
        state.moodTitle = title;
      }
    }
// A pedal's top (sd +1 or -1: the crank arm toward the front or the back at rest), world. LA_CRUISE.pedal is from the
// bottom bracket (LA_CRUISE.bb, the Crank node's pivot)
function laCruisePedal(bike, sd, out) {
      const B = LA_CRUISE.bb, P = LA_CRUISE.pedal, C = bike.getObjectByName('Crank');
      if (C && typeof bikePedals === 'function') bikePedals(C, LA_CRUISE.pedal[2] + 0.04, 0.0795, [[P[0], 0, -P[2]], [-P[0], 0, P[2]]]);
      // (the model's pedal on the arm ahead is on its left, -z: told on the other side his feet went round with the crank straight across from their pedals. The top of it, level)
      laCruisePoint(bike, 'Crank', [B[0] + sd * P[0], B[1], -sd * P[2]], out); out.y += P[1] * 1.6; if (C && typeof bikePedalsLevel === 'function') bikePedalsLevel(C, C.rotation.z); return out;
    }
// His seat: the bottom of his upper body (not his arms or what they hold) and its middle, keloGroup's space, leaning
function laCruisePelvis(lean) {
      const B = keloBody, p = B.position.clone(), r = B.rotation.clone();
      B.position.set(0, KELO_HIP_Y, 0); B.rotation.set(lean, 0, 0);
      keloGroup.updateMatrixWorld(true);
      const pts = [], arms = new Set([keloLeftArm, keloRightArm]);
      const walk = o => { if (arms.has(o) || o.visible === false) return; if (o.isMesh && o.geometry.attributes.position) { const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i += 2) pts.push(keloGroup.worldToLocal(_lcV.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld)).clone()); } o.children.forEach(walk); };
      walk(B);
      B.position.copy(p); B.rotation.copy(r);
      // (the seat is straight under his hip joints: only the column of him there counts, not a pack on his back or
      // anything worn in front that hangs as low)
      const hx = (keloLeftLeg.position.x + keloRightLeg.position.x) / 2, hz = (keloLeftLeg.position.z + keloRightLeg.position.z) / 2;
      const span = Math.abs(keloLeftLeg.position.x - keloRightLeg.position.x) / 2 + 0.08;
      let low = Infinity; pts.forEach(q => { if (Math.abs(q.x - hx) < span && Math.abs(q.z - hz) < 0.1 && q.y < low) low = q.y; });
      if (!Number.isFinite(low)) pts.forEach(q => { if (q.y < low) low = q.y; });
      return { low, x: hx, z: hz };
    }
// Getting on (he holds the bike, which he faces along): where the bike goes under him and how high his feet come up
// (seated: he is up on it already, a leg over it, js/boarding.js)
function laCruiseMount(bike, seated = false) {
      const C = laCruise;
      if (!['FrontWheel', 'RearWheel', 'Crank', 'Steer'].every(n => bike.getObjectByName(n))) return null;   // (not a bike it knows)
      if (bike.parent !== keloGroup) keloGroup.attach(bike);
      C.bike = null; C.w = 0; C.want = 1; C.k = 0;
      C.pelvis = laCruisePelvis(LA_CRUISE.lean);
      C.p0 = bike.position.clone(); C.q0 = bike.quaternion.clone();
      // (front along his facing: the model's +x to his +z)
      C.q1 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2);
      // the saddle and the ground under it in the bike's own space, then turned his way
      bike.updateMatrixWorld(true);
      const sad = bike.worldToLocal(laCruiseSaddle(bike, new THREE.Vector3())).multiply(bike.scale).applyQuaternion(C.q1);
      const gnd = bike.worldToLocal(laCruisePoint(bike, 'Frame', [0, 0, 0], new THREE.Vector3())).multiply(bike.scale).applyQuaternion(C.q1);
      C.rise = (sad.y - gnd.y) - C.pelvis.low;
      // (the saddle's middle right under his seat's, its top at his seat's bottom: wheels on the ground once he is up)
      C.p1 = new THREE.Vector3(C.pelvis.x - sad.x, C.pelvis.low - sad.y, C.pelvis.z - sad.z);
      C.was = null; C.wasS = 0;
      if (seated) { C.w = C.k = 1; C.was = stepOverSnap(); keloStepOver = null; }
      C.bike = bike;   // (only now: laCruisePose runs once everything it needs is there)
      return C;
    }
// The crank turned until the pedal on his side (sd as in js/boarding.js) is down, over ms: with his foot on it, or before it
async function laCruiseCrank(bike, sd, ms) {
      const C = bike.getObjectByName('Crank'); if (!C) return;
      const a = C.rotation.z, to = -sd * Math.PI / 2, d = Math.atan2(Math.sin(to - a), Math.cos(to - a));
      const set = z => { C.rotation.z = z; if (typeof bikePedalsLevel === 'function') bikePedalsLevel(C, z); }; if (!ms) { set(a + d); bike.updateMatrixWorld(true); return; }
      await laTween(ms, k => set(a + d * k * k * (3 - 2 * k)));
    }
// A leg over it (js/boarding.js): from beside it into the saddle, or back; the bike stands. to: where his place is after it
async function laCruiseStep(bike, dir, to) {
      const f = laBikeForward(bike), g = laCruisePoint(bike, 'Frame', [0, 0, 0], new THREE.Vector3()), P = indoorTrip.pos, x0 = P.x, z0 = P.z;
      if (!f || !g || typeof keloStepOverStart !== 'function') { P.x = to.x; P.z = to.z; return; }
      const F = { x: g.x, y: P.y, z: g.z, yaw: Math.atan2(f.x, f.z) }, v = () => new THREE.Vector3(), low = laCruisePelvis(LA_CRUISE.lean).low, crank = bike.getObjectByName('Crank');
      const seat = (F, sd) => {
        const z0 = crank ? crank.rotation.z : 0; laCruiseCrank(bike, sd, 0);
        const h = laCruiseSaddle(bike, v()), a = KELO_IK.ankle, b = LA_CRUISE.ball, th = 0.2; h.y += KELO_LEG_Y - low;
        const at = [1, -1].map(q => { const p = laCruisePedal(bike, q, v()); p.y += a * Math.cos(th) + b * Math.sin(th); p.addScaledVector(f, a * Math.sin(th) - b * Math.cos(th)); return stepOverIn(F, sd, p); }), i = at[0][2] > at[1][2] ? 0 : 1; if (crank) crank.rotation.z = z0;
        return { hips: stepOverIn(F, sd, h), out: at[i], in: at[1 - i], lean: LA_CRUISE.lean, toe: th, tip: th };
      };
      const S = keloStepOverStart({ id: 'la', kind: 'cruiser', dir, frame: () => F, seat: dir === 'in' ? seat : stepOverDrawn, floor: () => F.y, at: dir === 'in' ? { x: x0, z: z0, yaw: keloGroup.rotation.y } : { ...to, yaw: F.yaw },
        grips: () => [1, -1].map(q => laCruisePoint(bike, 'Steer', [LA_CRUISE.grip[0], LA_CRUISE.grip[1], q * LA_CRUISE.grip[2]], v())), off: () => laTrip.abort || !indoorTrip.active });
      if (dir === 'in') laCruiseCrank(bike, S.sd, 500);
      await laTween(S.T * 1000, k => { const e = k * k * (3 - 2 * k); P.x = x0 + (to.x - x0) * e; P.z = z0 + (to.z - z0) * e; });
      for (let i = 0; i < 40 && S.on && keloStepOver === S; i++) await laWait(50);
    }
function laCruiseDismount() { laCruise.want = 0; }
// Pedalling along LA-local points (not walking: no stride, the bike carries him): he speeds up to `speed` units/s,
// slows for corners sharper than 45 degrees and to a stop at the end, and turns toward the way he goes
// The short way back to where he got on, when he is called home out there: on the side of the path that goes that way
function laCruiseTurnBack(pos, home, lanes) {
      const dz = home.z - pos.z, dir = Math.sign(dz), x = dir < 0 ? lanes.xn : lanes.xs, way = [];
      if (Math.abs(dz) > 3) way.push({ x, z: pos.z + 3 * dir, y: lanes.y }, { x, z: home.z, y: lanes.y });
      way.push({ x: lanes.xn, z: home.z, y: lanes.y }, home);
      return way;
    }
async function laCruiseRide(pts, speed, W = laWorld, lanes = null) {
      const path = pts.map(p => ({ x: p.x + LA_ORIGIN.x, z: p.z + LA_ORIGIN.z, y: p.y !== undefined ? p.y : LA_CURB }));
      indoorTrip.path = null;
      let v = 0, done = null, stuck = 0, turned = false;
      const end = new Promise(r => { done = r; });
      const tick = (t, dt) => {
        if (laTrip.abort) { done(); return; }
        const pos = indoorTrip.pos;
        if (!path.length || !pos) { done(); return; }
        if (lanes && !turned && typeof laCalledHome === 'function' && laCalledHome()) {
          turned = true;
          const way = laCruiseTurnBack({ x: pos.x - LA_ORIGIN.x, z: pos.z - LA_ORIGIN.z }, pts[pts.length - 1], lanes);
          path.splice(0, path.length, ...way.map(p => ({ x: p.x + LA_ORIGIN.x, z: p.z + LA_ORIGIN.z, y: p.y !== undefined ? p.y : LA_CURB })));
        }
        dt = Math.min(0.25, dt || 1 / 60);
        let rem = 0, px = pos.x, pz = pos.z;
        for (const p of path) { rem += Math.hypot(p.x - px, p.z - pz); px = p.x; pz = p.z; }
        const want = Math.max(0.4, Math.min(speed, Math.sqrt(2 * 2.5 * rem), path.length > 1 ? Math.sqrt(1.5 * 1.5 + 2 * 2.5 * Math.hypot(path[0].x - pos.x, path[0].z - pos.z)) : speed));
        v = want > v ? Math.min(want, v + 2.0 * dt) : Math.max(want, v - 3.0 * dt);
        let move = v * dt;
        while (move > 0 && path.length) {
          const p = path[0], dx = p.x - pos.x, dz = p.z - pos.z, h = Math.hypot(dx, dz);
          if (h > 0.001) { const a = Math.atan2(dx, dz), d = Math.atan2(Math.sin(a - indoorTrip.rotY), Math.cos(a - indoorTrip.rotY)); indoorTrip.rotY += Math.max(-2.5 * dt, Math.min(2.5 * dt, d)); }
          if (h <= move) { pos.x = p.x; pos.y = p.y; pos.z = p.z; move -= h; path.shift(); }
          else { pos.x += dx / h * move; pos.z += dz / h * move; pos.y += (p.y - pos.y) * (move / h); move = 0; }
        }
        if (++stuck > 60 * 600) done();
        if (!path.length) done();
      };
      W.ticks.push(tick);
      try { await end; } finally { const i = W.ticks.indexOf(tick); if (i >= 0) W.ticks.splice(i, 1); }
      if (laTrip.abort) throw new Error('aborted');
    }
// Every frame after his pose (and the IK) is done: bike under him, seated, hands and feet on it
function laCruisePose() {
      const C = laCruise, bike = C.bike;
      if (!bike || !keloGroup) return;
      if (bike.parent !== keloGroup) { C.bike = null; C.w = 0; return; }
      const dt = Math.min(0.1, (typeof keloAnim !== 'undefined' && keloAnim.dt) || 1 / 60);
      C.w = C.want ? Math.min(1, C.w + dt / LA_CRUISE.mountS) : Math.max(0, C.w - dt / LA_CRUISE.mountS);
      const k = C.k = C.w * C.w * (3 - 2 * C.w);
      // the bike under him (it keeps to the ground while he comes up off it)
      bike.position.lerpVectors(C.p0, C.p1, k);
      bike.quaternion.copy(C.q0).slerp(C.q1, k);
      // (on the ground he stands on, not bobbed by the pose's own lift: the bike's wheels stay on it)
      if (Number.isFinite(state.botAltitudeY)) keloGroup.position.y = state.botAltitudeY;
      keloGroup.position.y += C.rise * k;
      // his body leans in over the bars from where it sits on the saddle
      keloBody.position.lerp(_lcV.set(0, KELO_HIP_Y, 0), k);
      keloBody.rotation.set(keloBody.rotation.x + (LA_CRUISE.lean - keloBody.rotation.x) * k, keloBody.rotation.y * (1 - k), keloBody.rotation.z * (1 - k));
      keloGroup.updateMatrixWorld(true);
      bike.updateMatrixWorld(true);
      if (C.spin) { C.spin(); bike.updateMatrixWorld(true); }
      // feet: the ball of each foot on its pedal, toes pointed as far as the stroke needs
      const L = KELO_THIGH + KELO_SHIN, a = KELO_IK.ankle, f = LA_CRUISE.ball;
      const legs = [[keloLeftLeg, keloLeftKnee, keloLeftFoot], [keloRightLeg, keloRightKnee, keloRightFoot]];
      const pedals = [1, -1].map(sd => keloGroup.worldToLocal(laCruisePedal(bike, sd, new THREE.Vector3())));
      const out = C.last || (C.last = { feet: [new THREE.Vector3(), new THREE.Vector3()], hands: [new THREE.Vector3(), new THREE.Vector3()], pitch: [0, 0] });
      legs.forEach(([hip, knee, foot], i) => {
        // (each foot to the pedal on its own side)
        const ped = Math.sign(pedals[0].x - pedals[1].x) === Math.sign(hip.position.x) ? pedals[0] : pedals[1];
        out.feet[i].copy(ped);
        // (the ball of his foot on the pedal: of the ankle angles he can make, heel down 0.35 rad to toes down 1.0, the one
        // nearest his easy 0.2 that his leg reaches; if none does, the one that comes closest. Eased, so it never flicks)
        const T = _lcW, at = th => T.set(ped.x, ped.y + a * Math.cos(th) + f * Math.sin(th), ped.z + a * Math.sin(th) - f * Math.cos(th));
        let best = null, near = 0.2, nd = Infinity;
        for (let th = -0.35; th <= 1.0001; th += 0.05) {
          const d = at(th).distanceTo(hip.position);
          if (d <= L * 0.985 && Math.abs(th - 0.2) < Math.abs((best === null ? 99 : best) - 0.2)) best = th;
          if (d < nd) { nd = d; near = th; }
        }
        const want = best === null ? near : best, was = out.pitch[i] || 0.2;
        const th = C.k < 1 ? want : was + Math.max(-12 * dt, Math.min(12 * dt, want - was));
        at(th);
        out.pitch[i] = th;
        const kneeX = keloIkSolve(hip.position, T, KELO_THIGH, KELO_SHIN, _lcP.set(0, 1, 1).normalize(), 1, _lcQ);
        hip.quaternion.slerp(_lcQ, k);
        knee.rotation.set(knee.rotation.x + (kneeX - knee.rotation.x) * k, knee.rotation.y * (1 - k), knee.rotation.z * (1 - k));
        _lcQ2.copy(hip.quaternion).multiply(knee.quaternion).invert().multiply(_lcQ.setFromEuler(_lcE.set(th, 0, 0)));
        foot.quaternion.slerp(_lcQ2, k);
      });
      // hands: each palm round its grip
      keloBody.updateMatrixWorld(true);
      const grips = [1, -1].map(sd => laCruisePoint(bike, 'Steer', [LA_CRUISE.grip[0], LA_CRUISE.grip[1], sd * LA_CRUISE.grip[2]], new THREE.Vector3()));
      [[keloLeftArm, keloLeftElbow, keloLeftHand], [keloRightArm, keloRightElbow, keloRightHand]].forEach(([sh, el, hand], i) => {
        const gl = grips.map(g => keloBody.worldToLocal(g.clone()));
        const T = Math.sign(gl[0].x - gl[1].x) === Math.sign(sh.position.x) ? gl[0] : gl[1];
        out.hands[i].copy(keloBody.localToWorld(T.clone()));
        const s = Math.sign(sh.position.x) || 1;
        const elX = keloIkSolve(sh.position, T, KELO_UPPER_ARM, KELO_FOREARM + KELO_PALM, _lcP.set(s * 0.55, -0.35, -1), -1, _lcQ);
        sh.quaternion.slerp(_lcQ, k);
        el.rotation.set(el.rotation.x + (Math.min(-0.08, elX) - el.rotation.x) * k, el.rotation.y * (1 - k), el.rotation.z * (1 - k));
        hand.rotation.set(hand.rotation.x * (1 - k), hand.rotation.y * (1 - k), hand.rotation.z * (1 - k));
        if (typeof setKeloGrip === 'function') setKeloGrip(hand, LA_CRUISE.gripK * k);
      });
      // (out of how he sat down into this, over a moment)
      if (C.was) { const q = 1 - smoothstep(Math.min(1, C.wasS / 0.3)); C.wasS += dt; if (q <= 0) C.was = null; else stepOverJoints().forEach((o, i) => o.quaternion.slerp(C.was.j[i], q)); }
      keloGroup.updateMatrixWorld(true);
      if (!C.want && C.w <= 0) { C.bike = null; }
    }
// (after the pose of every frame: js/kelo-clips.js keloClipEndFrame is the last thing finishKeloPose does)
if (typeof keloClipEndFrame === 'function' && !keloClipEndFrame.laCruise) {
  const laCruiseBaseEnd = keloClipEndFrame;
  keloClipEndFrame = function () { const r = laCruiseBaseEnd.apply(this, arguments); laCruisePose(); return r; };
  keloClipEndFrame.laCruise = true;
}
// which way the bike's front points (from its rear axle to its front one, level), world
function laBikeForward(bike) {
      const F = bike.getObjectByName('FrontWheel'), R = bike.getObjectByName('RearWheel');
      if (!F || !R) return null;
      bike.updateMatrixWorld(true);
      const f = F.getWorldPosition(new THREE.Vector3()).sub(R.getWorldPosition(new THREE.Vector3())); f.y = 0;
      return f.lengthSq() > 1e-9 ? f.normalize() : null;
    }
// A bicycle at his hand: he walks beside it, one hand on its near grip and the other on its saddle, and it rolls on its wheels where he goes. (He carried it
// before his face, both wheels in the air, 12 to 28 cm from either palm.) side: which side of it he is on (+1: its right, as its axle runs along its z)
const LA_WHEEL = { off: 0.64, back: 0.26, rate: 1.2 };   // units: so far beside its line, and behind its middle, he walks; rate: how fast it comes to that as he goes
function laWheelStand(mid, f, sd) { return { x: mid.x - f.z * sd * LA_WHEEL.off - f.x * LA_WHEEL.back, z: mid.z + f.x * sd * LA_WHEEL.off - f.z * LA_WHEEL.back }; }
function laWheelBike(bike, sd) {
      const V = () => new THREE.Vector3(), q0 = keloGroup.quaternion.clone().invert(), rel = bike.position.clone().sub(keloGroup.position).applyQuaternion(q0), want = V().set(0, 0, 0), qr = q0.clone().multiply(bike.quaternion), qn = V();
      const spin = laBikeSpinner(bike), l = V(), r = V(), a = V(), was = keloGroup.position.clone(), end = { k: 0, near: null, left: V(), p: V(),   // (left: how far he still has to go: it comes on to the line of its place in the rack, no faster than he walks)
        q: new THREE.Quaternion() }, e = new THREE.Euler();
      // (as he faces the way it points: it beside him, its middle a little ahead)
      const yaw0 = Math.PI / 2, qWant = new THREE.Quaternion().setFromEuler(e.set(0, -yaw0, 0)), other = keloLeftArm.position.x;
      want.set(sd * LA_WHEEL.off, 0, LA_WHEEL.back);
      const place = () => {
        const go = Math.min(0.2, Math.hypot(keloGroup.position.x - was.x, keloGroup.position.z - was.z)); was.copy(keloGroup.position);
        const k = 1 - Math.exp(-LA_WHEEL.rate * go * 2); rel.lerp(want, k); qr.slerp(qWant, k);
        qn.copy(rel).applyQuaternion(keloGroup.quaternion).add(keloGroup.position); qn.y = Number.isFinite(state.botAltitudeY) ? state.botAltitudeY : indoorTrip.pos.y;
        bike.position.copy(qn); bike.quaternion.copy(keloGroup.quaternion).multiply(qr);
        if (end.near) end.k = end.near();
        if (end.k > 0) { bike.position.lerp(qn.copy(end.p).add(end.left), end.k); bike.quaternion.slerp(end.q, end.k); }
        spin(); bike.updateMatrixWorld(true);
      };
      const hold = () => {
        place();
        const grip = s => laCruisePoint(bike, 'Steer', [LA_CRUISE.grip[0], LA_CRUISE.grip[1], s * LA_CRUISE.grip[2]], V()), sg = grip(1).distanceTo(keloGroup.position) < grip(-1).distanceTo(keloGroup.position) ? 1 : -1, g = grip(sg);
        // (the way that grip runs, swept back: his fist turns round it)
        const run = laCruisePoint(bike, 'Steer', [LA_CRUISE.grip[0] - 0.09, LA_CRUISE.grip[1] + 0.01, sg * (LA_CRUISE.grip[2] + 0.02)], V()).sub(g).normalize();
        const S = laCruisePoint(bike, bike.getObjectByName('SeatPost') ? 'SeatPost' : 'Frame', [LA_CRUISE.saddle[0] + 0.02, LA_CRUISE.saddle[1] + 0.01, 0], V());
        const left = keloGroup.worldToLocal(a.copy(S)).x * other > 0;   // (the saddle for the hand on its side)
        l.copy(left ? S : g); r.copy(left ? g : S);
        return { l, r, own: true, gl: left ? 0.35 : 0.88, gr: left ? 0.88 : 0.35, al: left ? null : run, ar: left ? run : null };
      };
      return { bike, end, hold, async take() { setKeloReach(hold, 10 * 60000); await laWait(700); keloReach.held = keloReach.walk = true; }, let() { clearKeloReach(hold); keloReach.walk = false; } };
    }
async function laRentBike(W) {
      const s = W.shops.bikeRental;
      if (!walletCanAfford(12)) return;
      const st = s.rackStock;
      if (!st || !st.ready || !laGarmentSlotFor(st, 'sb-rental', { x: -7.5, z: 2.6 })) return;   // (no bike on the rack)
      if (!(await laGoTo('bikeRental', W))) return;
      const P = (x, zz, y = LA_CURB) => { const p = laShopToLocal(s, x, zz); return { x: p.x, z: p.z, y }; };
      await laWalkLocal([P(4.5, 2.2), P(4.5, -3.2, LA_CURB + 0.05), P(4.5, -13.5, LA_CURB + 0.05)]);
      laFace(laShopYaw(s, Math.PI));
      state.speechBubble = 'One beach cruiser, please.';
      await laWait(1500);
      if (!walletSpend(12, 'Beach cruiser rental (Surfside)', 'la-fun')) {
        await laWalkLocal([P(4.5, -3.2, LA_CURB + 0.05), P(4.5, 2.2)]);
        return;
      }
      // out to the rack: he steps in beside the bike at its end, takes it by the grip and the saddle, and wheels it backwards out on to the plaza
      const slot = laGarmentSlotFor(st, 'sb-rental', { x: -5.65, z: 2.6 }), U = LA_U, half = LA_GARMENT_SIZE.cruiser.d / 2 * U;
      if (!slot) return;
      const outZ = slot.z + half * 2 + 1.0, beside = laWheelStand(slot, { x: 0, z: -1 }, 1), aside = z => P(beside.x, z);
      await laWalkLocal([P(4.5, -3.2, LA_CURB + 0.05), P(4.5, outZ), aside(outZ), aside(beside.z)]);
      laFace(laShopYaw(s, Math.PI)); await laWait(500);
      const bike = await laGarmentModel(slot.kind, slot.color), inner = st.group.parent, slotAt = new THREE.Matrix4();
      const slotNow = () => { inner.updateMatrixWorld(true); return slotAt.multiplyMatrices(inner.matrixWorld, slot.m ? new THREE.Matrix4().fromArray(slot.m) : new THREE.Matrix4().compose(new THREE.Vector3(slot.x, slot.y, slot.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, slot.ry || 0, 0)), new THREE.Vector3(1, 1, 1))); };
      slotNow().decompose(bike.position, bike.quaternion, bike.scale); scene.add(bike); bike.userData.popOk = 'the very one off its rack'; bike.updateMatrixWorld(true);
      laGarmentSlotShow(st, slot, false);
      indoorTrip.into = bike;   // (js/solid.js: it goes with him)
      const back = async (to, v) => { const yaw = indoorTrip.rotY, face = () => yaw; indoorTrip.back = true; indoorTrip.faceFn = face; try { await tripWalk([to], v); } finally { if (indoorTrip.faceFn === face) { indoorTrip.faceFn = null; indoorTrip.back = false; } } };
      const inWorld = p => ({ x: p.x + LA_ORIGIN.x, y: p.y, z: p.z + LA_ORIGIN.z });
      const turned = async () => { for (let i = 0; i < 60 && Math.cos(keloGroup.rotation.y - indoorTrip.rotY) < 0.999; i++) await laWait(50); };
      let W1 = laWheelBike(bike, 1);
      try {
        await W1.take();
        await back(inWorld(aside(outZ)), 1.6);
        await laWait(300);
        for (let i = 1; i <= 6; i++) { laFace(laShopYaw(s, Math.PI - Math.PI / 2 * i / 6)); await laWait(180); }   // (round to the way he rides off, a step at a time)
        await turned(); await laWait(300);
      } finally { W1.let(); }
      delete bike.userData.popOk;
      const yaw = keloGroup.rotation.y, fwd = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
      // on: he steps in over the frame to the saddle (0.25 m behind the bike's middle), turns to face the way its
      // front wheel points, and it rides with him (front first)
      if (bike.parent !== scene) scene.attach(bike);
      const bf = laBikeForward(bike) || fwd, mid = new THREE.Box3().setFromObject(bike).getCenter(new THREE.Vector3());
      const seat = mid.addScaledVector(bf, -0.25 * U);
      // (beside the saddle, on his own side of the bike, while he sets its height; then a leg over)
      const nx = bf.z, nz = -bf.x, sd = (keloGroup.position.x - seat.x) * nx + (keloGroup.position.z - seat.z) * nz < 0 ? -1 : 1;
      await laWalkLocal([{ x: seat.x + nx * sd * 0.62 - LA_ORIGIN.x, z: seat.z + nz * sd * 0.62 - LA_ORIGIN.z, y: LA_CURB }]);
      // the saddle down to his height first (the rack's bikes are set for a bigger rider), then up onto it, hands to
      // the grips, feet to the pedals (laCruisePose, every frame)
      await laCruiseAdjust(bike, LA_CRUISE.fit);
      await laWalkLocal([{ x: seat.x + nx * sd * 0.76 - LA_ORIGIN.x, z: seat.z + nz * sd * 0.76 - LA_ORIGIN.z, y: LA_CURB }]);   // (his arm clear of it)
      // (he has turned all the way before he takes it: it rides with him as it is when he gets on. After the saddle, which he turns to
      // while he sets it: it swung a quarter round under him, stood across his way at the end, and he got off along its frame, BUG-485)
      laFace(Math.atan2(bf.x, bf.z));
      for (let i = 0; i < 40; i++) { const kf = new THREE.Vector3(0, 0, 1).applyQuaternion(keloGroup.getWorldQuaternion(new THREE.Quaternion())); kf.y = 0; if (kf.normalize().dot(bf) > 0.996) break; await laWait(100); }
      indoorTrip.into = bike;
      indoorTrip.pose = () => {};
      await laCruiseStep(bike, 'in', seat);
      laCruiseMount(bike, true);
      await laWait(200);
      // (the wheels and crank turn in laCruisePose, just before his feet go to the pedals: turned in an LA tick after
      // his pose, his feet trailed the pedals by a frame's turn, 17 cm live at 3 fps)
      const spin = laBikeSpinner(bike); laCruise.spin = spin;
      state.moodTitle = 'Riding a beach cruiser';
      state.speechBubble = 'Wheee! Sea breeze!';
      const pr = W.promenade, x = (pr.x0 + pr.x1) / 2;
      const here = laHere();
      // on the bike path (js/laboulevard.js) where there is one, keeping right: north in its east lane, south in its west
      const py = laGroundLocal(pr.x1, 0) + 0.2, B = W.bikePath, xn = B ? B.laneN : x, xs = B ? B.laneS : x;
      try {
        await laCruiseRide([{ x: xn, z: here.z, y: py }, { x: xn, z: pr.z0 + 30, y: py }, { x: xs, z: pr.z0 + 33, y: py }, { x: xs, z: pr.z1 - 20, y: py }, { x: xn, z: pr.z1 - 23, y: py }, { x: xn, z: here.z, y: py }, here], 5, W, { xn, xs, y: py });
      } finally {
        // off where he got on, the bike left standing; then he lifts it back onto its place on the rack
        await laCruiseCrank(bike, sd, 450);   // (the pedal on his side down, his feet still on them)
        laCruiseDismount();
        laCruise.bike = null;
        laCruise.spin = null;
        scene.attach(bike);
        indoorTrip.pose = null;
      }
      // (a leg back over it: he stands beside it on the side he got on from)
      { const f = keloGroup.rotation.y; await laCruiseStep(bike, 'out', { x: indoorTrip.pos.x + Math.cos(f) * sd * 0.76, z: indoorTrip.pos.z - Math.sin(f) * sd * 0.76 }); }
      indoorTrip.into = null;
      await laWait(500);
      // (the saddle back up where the shop keeps it, so it goes back on the rack as it came off)
      state.moodTitle = 'Bringing the beach cruiser back';
      await laCruiseAdjust(bike, LA_CRUISE.postAt);
      // (beside it again, and back into the rack front wheel first, the way he took it out)
      { const f = laBikeForward(bike), m = new THREE.Box3().setFromObject(bike).getCenter(new THREE.Vector3()), at = laWheelStand(m, f, -sd); indoorTrip.into = bike;
        await laWalkLocal([{ x: at.x - LA_ORIGIN.x, z: at.z - LA_ORIGIN.z, y: LA_CURB }]); laFace(Math.atan2(f.x, f.z)); await turned(); }
      W1 = laWheelBike(bike, -sd);
      try {
        await W1.take();
        await laWalkLocal([aside(outZ)], 2);
        laFace(laShopYaw(s, Math.PI)); await turned();
        const far = Math.max(0.5, outZ - beside.z), E = W1.end; slotNow().decompose(E.p, E.q, new THREE.Vector3());
        E.near = () => { const p = keloGroup.position, w = inWorld(aside(beside.z)); E.left.set(p.x - w.x, 0, p.z - w.z); return smoothstep(Math.max(0, Math.min(1, 1.15 - Math.hypot(p.x - w.x, p.z - w.z) / far))); };
        await laWalkLocal([aside(beside.z)], 1.6);
        await laWait(400);
      } finally { W1.let(); indoorTrip.into = null; }
      laGarmentSlotShow(st, slot, true);
      if (bike.parent) bike.parent.remove(bike);
      bike.traverse(c => { if (c.isMesh) { c.geometry.dispose(); if (c.material.dispose) c.material.dispose(); } });
      await laWait(400);
      await back(inWorld(aside(outZ)), 1.6);
      state.speechBubble = 'Back in one piece. Thank you!';
      await laWait(800);
    }

// The round "SHAKA COASTAL" emblem on Pacific Surf Co.'s front (A-106): one canvas for both
let laShakaTex = null;
function laShakaTexture() {
      if (laShakaTex) return laShakaTex;
      const c = document.createElement('canvas'); c.width = c.height = 256;
      const x = c.getContext('2d');
      x.fillStyle = '#efe3c6'; x.beginPath(); x.arc(128, 128, 124, 0, Math.PI * 2); x.fill();
      x.strokeStyle = '#3f2e1f'; x.lineWidth = 8; x.beginPath(); x.arc(128, 128, 112, 0, Math.PI * 2); x.stroke();
      x.fillStyle = '#3f2e1f'; x.font = 'bold 34px Arial Black, Arial, sans-serif'; x.textAlign = 'center';
      x.fillText('SHAKA', 128, 70); x.fillText('COASTAL', 128, 214);
      // the shaka hand: a fist with the thumb and little finger out
      x.beginPath(); x.ellipse(128, 132, 34, 28, 0, 0, Math.PI * 2); x.fill();
      x.save(); x.translate(100, 112); x.rotate(-0.9); x.fillRect(-9, -40, 18, 42); x.restore();
      x.save(); x.translate(158, 112); x.rotate(0.9); x.fillRect(-8, -36, 16, 38); x.restore();
      laShakaTex = new THREE.CanvasTexture(c);
      laShakaTex.colorSpace = THREE.SRGBColorSpace;
      return laShakaTex;
    }

// Helper: build a surfboard mesh (uses buildItemModel3D when available, with a simple fallback)
function laSurfboardModel() {
      let m = null;
      try { if (typeof buildItemModel3D === 'function') m = buildItemModel3D('Surfboard', { label: false }); } catch (e) { m = null; }
      if (!m) {
        m = new THREE.Group();
        const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.4, 4, 10), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 }));
        b.rotation.z = Math.PI / 2;
        b.scale.set(1, 1, 0.25);
        m.add(b);
      }
      m.traverse(o => o.layers.enable(LA_LAYER));
      return m;
    }

// What he carries laid flat on the water across in front of him (js/kelo-handoff.js). A handle to move it by its middle comes
// back: set { position, rotation }, then userData.go(); userData.top: the deck he lies on, .y the middle's height at rest. floor: what it lies on, when that is not
// what he stands on (the water: his feet are on the sand under it)
const laSeen = o => o.layers.enable(LA_LAYER);
async function laBoardOnWater(floor) {
      const b = carriedObject || laSurfboardModel();
      setCarriedObject(null, 0, { placed: () => {}, floor });
      await keloHandoffSettled();
      if (b.parent !== scene) scene.attach(b);   // (it could not be laid down: it lies there all the same)
      b.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(b, true), g = new THREE.Group();
      g.name = 'la-surfboard-afloat';
      box.getCenter(g.position);
      g.userData.board = b; g.userData.y = g.position.y;
      g.updateMatrixWorld(true);
      const rel = g.matrixWorld.clone().invert().multiply(b.matrixWorld);
      g.userData.go = () => { g.updateMatrix(); b.matrix.multiplyMatrices(g.matrix, rel).decompose(b.position, b.quaternion, b.scale); b.updateMatrixWorld(true); b.traverse(laSeen); };   // (laSeen: its real model may come in only now, and was not to be seen in LA)
      // (the deck in the middle: its nose and tail are turned up)
      const ray = new THREE.Raycaster(new THREE.Vector3(g.position.x, box.max.y + 1, g.position.z), new THREE.Vector3(0, -1, 0)); ray.layers.enableAll();
      const hit = ray.intersectObject(b, true)[0];
      g.userData.top = hit ? hit.point.y : box.max.y;
      return g;
    }

// Into the water with the board, and out: under his arm to where it is knee deep, there it goes down on the water beside him (js/longtools.js KELO_WADE) and swims along,
// his hand on it. LA_WADE.out: how far out he lies down on it, and gets off it again
const LA_WADE = { out: 7.6 };
const laWadeDeep = () => {
      const q = laSurfSD(keloGroup.position.x - LA_ORIGIN.x, keloGroup.position.z - LA_ORIGIN.z, {}), h = laSurfNow.k > 0 ? laSurfWater(q.s, laSurfQ(q.s, q.d), {}).h : 0;
      return LA_SEA_Y + h - keloGroup.position.y;
    };
const laWadeAt = (x, z) => ({ x, z, y: laGroundLocal(x, z) });
async function laWadeOut(shoreX, z) {
      const b = carriedObject; if (!b) return;
      b.userData.wade = laWadeDeep;
      await laWalkLocal([laWadeAt(shoreX, z), laWadeAt(shoreX - 3.3, z), laWadeAt(shoreX - LA_WADE.out, z)]);
      for (let i = 0; i < 30 && carriedObject === b && (b.userData.wadeAt || 0) < 0.999; i++) await laWait(100);
    }
// The board that swims beside him out of his hands, just where it is: the same handle as laBoardOnWater's
function laBoardAfloat() {
      const b = carriedObject, u = b.userData, g = new THREE.Group(), S = keloLongShape(b);
      carriedObject = null; scene.attach(b); u.wade = u.wadeFrom = null; u.wadeAt = 0; b.updateMatrixWorld(true);
      // (its nose is the end ahead of him, as he carries it. S.pt(0), taken for it, is the tail: he surfed with the fins before him)
      const ends = [S.pt(0), S.pt(S.len)].map(p => b.localToWorld(p.clone())), ahead = p => keloGroup.worldToLocal(p.clone()).z, [tail, nose] = ahead(ends[1]) > ahead(ends[0]) ? ends : ends.reverse();
      g.name = 'la-surfboard-afloat';
      new THREE.Box3().setFromObject(b, true).getCenter(g.position);
      g.rotation.y = Math.atan2(nose.x - tail.x, nose.z - tail.z) + Math.PI / 2;
      g.userData.board = b; g.userData.y = g.position.y; g.userData.yaw = g.rotation.y - Math.PI / 2;
      g.updateMatrixWorld(true);
      const rel = g.matrixWorld.clone().invert().multiply(b.matrixWorld);
      g.userData.go = () => { g.updateMatrix(); b.matrix.multiplyMatrices(g.matrix, rel).decompose(b.position, b.quaternion, b.scale); b.updateMatrixWorld(true); b.traverse(laSeen); };
      const ray = new THREE.Raycaster(new THREE.Vector3(g.position.x, g.position.y + 2, g.position.z), new THREE.Vector3(0, -1, 0)); ray.layers.enableAll();
      const hit = ray.intersectObject(b, true)[0];
      g.userData.top = hit ? hit.point.y : g.position.y + 0.06;
      return g;
    }
// He stands beside it in the water: his hand is on it, and it goes with him
function laBoardBeside(b) {
      const G = keloLong, u = b.userData;
      keloGroup.updateMatrixWorld(true); keloGroup.attach(b); b.updateMatrixWorld(true);
      u.underArm = true; u.wade = laWadeDeep; u.wadeAt = 1; u.wadeFrom = { k: 1, p: b.position.clone(), q: b.quaternion.clone() };
      carriedObject = b; carriedUntil = 0;
      Object.assign(G, { obj: b, state: 'arm', was: 'arm', lie: null, fade: 1, half: NaN, inward: NaN, ground: 0, y0: 1e9, over: NaN, out: 0, hasGm: false, fresh: false, fixOf: null });
    }

// He waxes the board on the dry sand: it lies flat across before him, its fins pushed into the sand, he is down on one knee beside it, his left palm holds it
// and his right hand goes over the deck in small rings, from the one end he reaches to the other. Then it is in his hands again
const LA_WAX = { secs: 9, ring: 0.09, turns: 1.5, half: 0.36, hold: 0.42 };   // (ring: how wide, u; turns a second; half: so far to either side of him; hold: his other palm)
async function laWaxBoard() {
      const hold = { l: new THREE.Vector3(), r: new THREE.Vector3(), gr: 0.55 }; let wax = null, rub = 0, w = 0, last = 0, reach = null;
      state.moodTitle = 'Waxing the surfboard';
      try {
        await laBoardOnSand(async (g, yaw) => {
          const s = Math.sin(yaw), c = Math.cos(yaw), palm = (along, over, up, out) => out.set(g.position.x + c * along + s * over, g.userData.top + up, g.position.z - s * along + c * over);
          keloDoing('kneelOver');
          await laWait(1150);
          wax = await laGarmentModel('wax'); wax.name = 'la-surf-wax';
          keloRightHand.add(wax); wax.position.set(0, -KELO_PALM - 0.075, 0.02); wax.traverse(laSeen);
          await laTween(250, k => wax.scale.setScalar(Math.max(0.02, k)));
          reach = () => {
            const now = performance.now(), dt = Math.min(0.1, last ? (now - last) / 1000 : 0); last = now;
            w = Math.min(1, w + dt / 0.5); rub += dt;
            // (slowly along it and back while the rings go round)
            const a = rub * LA_WAX.turns * Math.PI * 2, up = 0.16 * (1 - laSurfSmooth(0, 1, w));
            palm(0.3 + LA_WAX.half * 0.8 * Math.sin(rub * 0.7) + LA_WAX.ring * Math.cos(a), -0.12 + LA_WAX.ring * Math.sin(a), up + 0.146, hold.r);
            palm(-LA_WAX.hold, -0.2, up + 0.131, hold.l);
            return hold;
          };
          setKeloReach(reach);
          state.speechBubble = 'A bit of wax, so I don’t slip.';
          for (let t = 0; t < LA_WAX.secs && !laCalledHome(); t += 0.5) await laWait(500);
          clearKeloReach(reach);
          await laTween(250, k => wax.scale.setScalar(Math.max(0.02, 1 - k)));
          keloRightHand.remove(wax); wax = null;
          keloDoing(null);
          await laWait(1300);
          if (!laSurferHomeward()) await laStrapLeash(g, true);
        });
      } finally {
        if (reach) clearKeloReach(reach);
        keloDoing(null);
        if (wax && wax.parent) wax.parent.remove(wax);
      }
    }
// The leash off the board's tail and round the ankle of his back foot, or off that and coiled on the tail again (js/lasurfmark.js), while the board lies on the sand
// (g: its handle). He goes along it to its tail, kneels beside it, and one hand brings the cuff while the cord runs out of its coil; both close it round his leg
const LA_STRAP = { back: 0.66, side: 0.37 };   // (so far short of the coil's middle he stands; so far from the board's rail)
async function laStrapLeash(g, on) {
      const L = laSurfLeash; if (L.board !== g.userData.board || on === L.cuff > 0) return;
      const yaw = indoorTrip.rotY, home = laHere(), A = laSurfAnkle(), e = L.rings - 1; laSurfLeashBoard();
      const t = new THREE.Vector3(0, 0, -1).applyQuaternion(L.Q).setY(0).normalize(), over = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), c = L.P.clone().addScaledVector(t, -LA_LEASH.at - LA_STRAP.back), off = laSurfDeckAt(L.shape, LA_LEASH.at + LA_STRAP.back).w + LA_STRAP.side;
      const x = c.x - over.x * off - LA_ORIGIN.x, z = c.z - over.z * off - LA_ORIGIN.z, v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion();
      // (his hand on the cuff's front, on the outer side as it closes; the other one leads its end round. Winding the cord up he goes round and round over the coil with the cuff in his hand)
      let both = 0; const R = A.r + LA_LEASH.thick + 0.04, near = t.z * over.x - t.x * over.z > 0 ? 1 : -1;
      const reach = () => {
        laSurfCuffPlace(L.cuff, v, q); const open = laSurfSmooth(0, 1, L.cuff), one = new THREE.Vector3(0, 0, 0.055 + (R * 1.15 - 0.055) * open).applyQuaternion(q).add(v); let two = null;
        if (both) two = w.set(-near * R * 1.1, 0.02, 0.1 - 0.12 * Math.max(0, L.cuff - 2)).applyQuaternion(q).add(v);
        return near > 0 ? { l: two, r: one } : { l: one, r: two };   // (the hand on the board's side)
      };
      state.moodTitle = on ? 'Strapping on the leash' : 'Taking off the leash';
      await laWalkLocal([{ x, z, y: laGroundLocal(x, z) }], 1.4);
      laFace(Math.atan2(t.x, t.z));
      await laWait(500);
      try {
        keloDoing('strapAnkle'); await laWait(1150);
        both = on ? 0 : 1; setKeloReach(reach, 60000, { held: true });
        await laWait(900);
        if (on) {
          const out = k => { const n = Math.floor(k * (e + 1)); for (let i = 0; i < n; i++) L.c[i] = 0; };
          await laTween(1200, k => { L.cuff = Math.max(L.cuff, 2 * k); if (k > 0.4) both = 1; out(Math.min(0.75, 0.35 + k)); });
          await laTween(700, k => { L.cuff = 2 + k; out(0.75 + 0.25 * k); });
          await laWait(600);   // (he presses it closed)
        } else {
          await laTween(600, k => { L.cuff = 3 - k; });
          await laTween(900, k => { L.cuff = 2 - 1.3 * k; if (k > 0.5) both = 0; });
          await laTween(2600, k => {   // (turn upon turn, from the plug on)
            L.cuff = 0.7 - 0.5 * laSurfSmooth(0.6, 1, k); const n = k * (e + 1.5); L.lay = Math.max(0, Math.min(1, 1 - n / e)); L.layK = laSurfSmooth(0, 0.15, k) * (1 - laSurfSmooth(0.88, 1, k));
            for (let i = e; i >= 0; i--) { const c = Math.max(0, Math.min(1, (n - (e - i)) / 1.5)); if (c > 0 && L.c[i] === 0 && L.p) for (let h = 0; h < 3; h++) L.s0[i * 3 + h] = L.p[i * 3 + h]; L.c[i] = Math.max(L.c[i], i ? c : 0); }
          });
          L.layK = 0;
          await laTween(600, k => { L.cuff = 0.2 * (1 - k); });
          L.c[0] = 1; await laWait(250);
        }
      } finally { L.layK = 0; clearKeloReach(reach); keloDoing(null); }
      await laWait(1250);
      await laWalkLocal([home], 1.4); laFace(yaw); await laWait(500);
      state.moodTitle = on ? 'Heading to the surf' : 'Bringing the board back';   // (not the waxing again, or shaking himself dry)
    }
// Turned round with it on already: the board down on the sand, and the leash off his ankle
async function laLeashAway() { if (carriedObject) carriedObject.userData.underArm = false; await laWait(KELO_ARM_CARRY.fade * 1000 + 100); await laBoardOnSand(g => laStrapLeash(g, false)); }
// Out of the water he lays the board on the sand and shakes himself dry: the drops fly off him
async function laShakeDry() {
      state.moodTitle = 'Shaking off the water';
      try {
        await laBoardOnSand(async g => {
          laSurfMarkOn();
          keloDoing('shakeDry');
          const t0 = performance.now(), v = new THREE.Vector3();
          await laTween(2200, k => {
            if (performance.now() - t0 < 250) return;
            for (let i = 0; i < 8; i++) { const a = Math.random() * 6.283, y = 0.5 + 1.6 * Math.random(), out = (1.6 + 1.6 * Math.random()) * (1 - 0.6 * k); keloGroup.getWorldPosition(v); laSurfFanOne(v.x - LA_ORIGIN.x + Math.cos(a) * 0.32, v.y + y, v.z - LA_ORIGIN.z + Math.sin(a) * 0.32, Math.cos(a) * out, 0.6 + 1.6 * Math.random(), Math.sin(a) * out, 0.016 + 0.028 * Math.random(), false, 0.03 * Math.random()); }
          });
          await laWait(1500);
          keloDoing(null);
          await laWait(300);
          await laStrapLeash(g, false);
        });
      } finally { keloDoing(null); laSurfMarkOff(); }
    }
// The board out of his hands on to the sand, flat across before him, its fins pushed in until its belly lies on it; what he does there; and into his hands again.
// Called off half way nothing is left lying there
async function laBoardOnSand(what) {
      if (!carriedObject) return;
      const yaw = indoorTrip.rotY, g = await laBoardOnWater(), b = g.userData.board, fin = laBoardFins(b), y0 = g.position.y, top0 = g.userData.top;
      const sink = k => { g.position.y = y0 - fin * k; g.userData.top = top0 - fin * k; g.userData.go(); };
      let lies = true;
      try {
        await laTween(450, sink);
        await what(g, yaw);
        await laTween(400, k => sink(1 - k));
        lies = false; setCarriedObject(b, 0, { lies: true }); await keloHandoffSettled();
      } finally { if (lies && b.parent) b.parent.remove(b); }
    }
// How far its fins stand out below its belly there
function laBoardFins(b) {
      const all = new THREE.Box3(), box = new THREE.Box3(); let low = Infinity;
      const v = new THREE.Vector3(), mid = all.setFromObject(b, true).getCenter(new THREE.Vector3());
      b.traverse(o => { const P = o.isMesh && o.geometry.attributes.position; if (!P || (o.material && o.material.name === 'fin')) return; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); if (Math.hypot(v.x - mid.x, v.z - mid.z) < 1 && v.y < low) low = v.y; } });
      return Number.isFinite(low) ? Math.max(0, Math.min(0.5, low - box.setFromObject(b, true).min.y)) : 0;
    }

const LA_SURF_RENT = 18;   // dollars
const laSurfPaid = () => { const at = laState().surfPaid; return Boolean(at) && Date.now() - at < 2 * 3600 * 1000; };   // (as long as the note that brings him back to LA holds, js/latrip.js)

// (he does not think of it in the dark, in a storm, on a flat sea or without the money)
// A day of big waves: he wants to surf, and goes to look for a surf shop if he knows of none (once a day: a second time the same day is rare)
const laSurfBig = () => !laSurferNo() && laSurfDay(worldNow(), windNow(), rainShown) >= LA_SURF.day[0] + 0.6 * (LA_SURF.day[1] - LA_SURF.day[0]);
const laSurfWish = () => (laState().surfDay === worldNow().day ? 0.2 : laSurfBig() ? 4 : 0.6);
const LA_COAST_CAN = { pacificSurf: () => (laSurfPaid() || walletCanAfford(LA_SURF_RENT)) && !laSurferHomeward(), beach: () => !laSurferNo() };
// The rental board out of its rack and back into it (js/lahollywood.js laStockTake). P: a place in the shop; got: called as soon as he has it
async function laSurfRackTake(s, slot, P, got) {
      const b = P(slot.x, -19.1);
      await laWalkLocal([P(slot.x - 0.6, s.counter.z), P(slot.x, -20.4)]);   // (round the counter's corner)
      laFace(laShopYaw(s, Math.PI));
      await laStockTake(s.stock, slot); got();
      await laWait(1100);
      await laStepBack({ x: b.x + LA_ORIGIN.x, y: b.y, z: b.z + LA_ORIGIN.z });   // (straight back out of the rack before he turns round with it)
      // (upright under the high ceiling until he is clear of the rack and the wall behind it; then its nose out ahead of him for the door)
      await laWalkLocal([P(slot.x - 0.6, s.counter.z), P(s.counter.x, s.counter.z)]);   // (round the counter's corner)
      if (carriedObject) carriedObject.userData.roomAbove = false;
    }
async function laSurfRackGive(s, slot, P) {
      await laWalkLocal([P(s.counter.x + 1, -17.3), P(slot.x - 0.6, -17.3), P(slot.x, -18.9)]);   // (the board stands ahead of him: well clear of the counter)
      laFace(laShopYaw(s, Math.PI)); await laWait(700);
      await laWalkLocal([P(slot.x, -20.4)]);
      await laStockReturn(s.stock, slot);
    }
// Rent a surfboard at Pacific Surf Co., walk out to the shallow surf, paddle & ride a wave, and return it
const LA_JOG = 5.6;   // units/s (3.5 m/s): to the water and back from it he jogs, board or no board (it was two minutes' slow walk each way)
async function laRentSurfboard(W) {
      const s = W && W.shops && W.shops.pacificSurf;
      if (!s || !(laSurfPaid() || walletCanAfford(LA_SURF_RENT)) || laSurferHomeward()) return;   // (dark, a storm, a flat sea, too tired: no board is rented)
      // (not found yet: he only knows that there are waves and that a beach like this one has a surf shop. He walks there, no car can be told where to)
      const looks = !keloHasDiscovered('la', 'pacificSurf');
      if (looks) { laLifeNow.said = { id: 'pacificSurf', word: 'the beach to find a surf shop' }; state.speechBubble = 'Big waves today! There must be a surf shop down by the beach.'; await laWait(1800); }
      const there = await laGoTo('pacificSurf', W, looks ? { walkOnly: true } : null);
      if (looks) laLifeNow.said = null;
      if (!there) return;
      if (looks) { keloDiscover('la', 'pacificSurf', W.places.pacificSurf.name); if (typeof playEmote === 'function') playEmote('jump', 2200); state.moodTitle = 'Found a surf shop'; state.speechBubble = `${W.places.pacificSurf.name}! They rent boards here.`; await laWait(2400); }
      if (laSurferHomeward()) return;
      const P = (x, zz, y = LA_CURB + 0.05) => { const p = laShopToLocal(s, x, zz); return { x: p.x, z: p.z, y }; };
      const counterWay = (s.counter && s.counter.via ? s.counter.via : []).map(v => P(v.x, v.z));
      const counterOut = counterWay.slice().reverse();
      let inside = false, carrying = false, ride = null, rental = null;
      const dropRide = () => {
        if (!ride) return;
        const b = ride.userData.board;
        if (b.parent) b.parent.remove(b);
        b.traverse(o => { if (o.geometry) o.geometry.dispose(); });
        ride = null;
      };
      try {
        laShowRoomOf(s, true);
        inside = true;
        state.moodTitle = 'Renting a surfboard';
        await laWalkLocal([P(s.door.x, s.door.z + 1.2, LA_CURB), P(s.entryIn.x, s.entryIn.z), ...counterWay, P(s.counter.x, s.counter.z)]);
        laFace(laShopYaw(s, s.counter.faceY));
        state.speechBubble = 'One surfboard rental, please!';
        await laWait(1400);
        // (paid already and never brought back, his day was cut short by a reload: the same rental)
        if (laSurfPaid()) state.speechBubble = 'I’m back for my board!';
        else if (walletSpend(LA_SURF_RENT, 'Surfboard rental (Pacific Surf Co.)', 'la-fun')) { laState().surfPaid = Date.now(); laState().surfDay = worldNow().day; if (typeof savePersistentBrainState === 'function') savePersistentBrainState(); }
        else {
          await laWalkLocal([...counterOut, P(s.entryIn.x, s.entryIn.z), P(s.door.x, s.door.z + 1.2, LA_CURB)]);
          laShowRoomOf(s, false);
          inside = false;
          return;
        }
        // a board off the rental rack right of the counter (where the shop has its real stock)
        const rack = { x: 8.0, z: -20.4 };
        rental = s.stock && s.stock.ready && typeof laGarmentSlotFor === 'function' ? laGarmentSlotFor(s.stock, 'ps-rental', { x: rack.x, z: -21.8 }) : null;
        if (rental) {
          await laSurfRackTake(s, rental, P, () => { carrying = true; });
        } else if (typeof setCarriedObject === 'function') { setCarriedObject(laSurfboardModel(), 0); carrying = true; laSurfLeashOn(carriedObject); }
        await laWalkLocal([...counterOut, P(0, -7.6), P(s.entryIn.x, s.entryIn.z), P(s.door.x, s.door.z + 1.2, LA_CURB)]);   // (straight before the door before he goes for it: the board's nose is far ahead of him)
        laShowRoomOf(s, false);
        inside = false;

        // walk to the promenade, down to the beach south of the volleyball courts, and into the shallow surf
        const pr = W.promenade, pxMid = (pr.x0 + pr.x1) / 2, py = laGroundLocal(pr.x1, 0) + 0.2;
        const doorP = P(s.door.x, s.door.z + 2.6, LA_CURB);
        const zSurf = laSheet(0, 1100).z;
        const sandX = laSheet(305, 0).x, shoreX = laBeachEdge(zSurf), dryX = shoreX + 12, dry = { x: dryX, z: zSurf, y: laGroundLocal(dryX, zSurf) };   // (the waterline where he goes in: L-102's diagonal coast)
        // (off the boardwalk at its west edge, a step down to the sand, then down the sand on its surface)
        const offA = { x: pr.x0 + 0.3, z: zSurf, y: py }, offB = { x: pr.x0 - 0.3, z: zSurf, y: laGroundLocal(pr.x0 - 0.3, zSurf) };
        // (on the sand and into the water it is under his arm; upright before him as he waxes it, and on the boardwalk)
        const tuck = async on => { const b = carriedObject; if (!b) return; b.userData.underArm = on; await laWait(KELO_ARM_CARRY.fade * 1000 + 100); };
        // (called home, or a storm or the dark comes up, he turns round at the next of these and brings the board back)
        let at = 0, tally = null;
        out: {
        if (laSurferHomeward()) break out;
        state.moodTitle = 'Heading to the surf';
        state.speechBubble = 'Time to catch a wave!';
        at = 1; const t0 = Date.now();   // js/jobtimes.js la.surf.session: from the shop's door till the board is back
        await laWalkLocal([
          { x: pxMid, z: doorP.z, y: py },
          { x: pxMid, z: zSurf, y: py }
        ], LA_JOG);
        if (laSurferHomeward()) break out;
        await laWalkLocal([offA, offB]);
        at = 2;
        await tuck(true);
        await laWalkLocal([
          ...laSandWay(offB.x, sandX, zSurf),
          { x: sandX, z: zSurf, y: laGroundLocal(sandX, zSurf) },
          ...laSandWay(sandX, dryX, zSurf),
          dry
        ], LA_JOG);
        await tuck(false);
        if (!laSurferHomeward()) await laWaxBoard();
        if (laSurferHomeward()) break out;
        await tuck(true);
        await laWalkLocal([...laSandWay(dryX, shoreX, zSurf)]);
        // it goes down on the water beside him, its nose out to sea, and that one he surfs on, by himself (js/lasurfer.js)
        state.moodTitle = 'Wading in with the board';
        await laWadeOut(shoreX, zSurf);
        ride = laBoardAfloat();
        carrying = false;
        tally = await laSurfSession(ride, 2, t0);
        // he stands beside it again, his hand on it, and wades in with it
        state.moodTitle = 'Wading out with the board';
        { const b = ride.userData.board; ride = null; carrying = true; laBoardBeside(b); }

        state.happiness = Math.min(100, (state.happiness || 0) + 8);
        state.calmLevel = Math.min(100, (state.calmLevel || 0) + 6);

        // walk back to Pacific Surf Co. and return the board
        await laWalkLocal([laWadeAt(shoreX - 3.3, zSurf), { x: shoreX, z: zSurf, y: LA_SEA_Y }]);
        if (carriedObject) carriedObject.userData.wade = null;
        await laWalkLocal([
          ...laSandWay(shoreX, dryX, zSurf),
          dry
        ]);
        await tuck(false);
        await laShakeDry();
        }
        // (called home with it on his ankle already: off it here)
        state.moodTitle = 'Bringing the board back';   // (it said he was shaking himself dry all the way to the shop)
        if (at > 1 && laSurfLeashWorn()) await laLeashAway();
        // (from wherever he turned round)
        if (at > 1) await tuck(true);
        if (at > 1) await laWalkLocal([
          ...laSandWay(dryX, sandX, zSurf),
          { x: sandX, z: zSurf, y: laGroundLocal(sandX, zSurf) },
          ...laSandWay(sandX, offB.x, zSurf),
          offB
        ], LA_JOG);
        await tuck(false);
        await laWalkLocal([
          ...(at > 1 ? [offA] : []), ...(at ? [{ x: pxMid, z: zSurf, y: py }, { x: pxMid, z: doorP.z, y: py }] : []),
          doorP
        ], LA_JOG);
        laFace(laShopYaw(s, Math.PI)); await laWait(900);   // (round to the door while the board still stands upright: its nose goes over ahead of him only then)
        laShowRoomOf(s, true);
        inside = true;
        await laWait(1300);   // (its nose comes down before he goes in under the door's head)
        await laWalkLocal([P(s.door.x, s.door.z + 1.2, LA_CURB), P(s.entryIn.x, s.entryIn.z), ...counterWay.slice(0, 1)]);
        if (carriedObject) carriedObject.userData.roomAbove = true;   // (upright under the high ceiling: its nose went over the counter into the till)
        await laWait(600);
        await laWalkLocal([...(counterWay.length > 1 ? [P(s.counter.via[1].x, -17.3)] : []), P(s.counter.x, s.counter.z + 0.45)]);   // (a step further off: the board stands between him and the counter)
        laFace(laShopYaw(s, s.counter.faceY));
        state.speechBubble = !tally ? 'No waves for me today. Thanks all the same.' : tally.rode ? 'Awesome waves today! Thanks for the board.' : 'The waves won today. Thanks for the board.';
        // the board back in the rental rack where it came from
        if (rental && carrying) {
          await laSurfRackGive(s, rental, P); carrying = false; rental = null;
          await laWalkLocal([P(8 - 0.6, s.counter.z), P(s.counter.x, s.counter.z)]);
        } else if (carrying && typeof setCarriedObject === 'function') { setCarriedObject(null); carrying = false; }
        laState().surfPaid = 0;   // (the board is back: the next one is a new rental)
        state.moodTitle = 'Leaving the surf shop';   // ("Bringing the board back" stood on the card all the way out, his hands empty)
        await laWait(900);
        await laWalkLocal([...counterOut, P(s.entryIn.x, s.entryIn.z), P(s.door.x, s.door.z + 1.2, LA_CURB)]);
        laShowRoomOf(s, false);
        inside = false;
      } finally {
        indoorTrip.pose = null; indoorTrip.lean = 0;
        if (laSurfer.on) laSurferOff();
        dropRide();
        if (carrying && typeof setCarriedObject === 'function') setCarriedObject(null, 0, { stow: true });   // (called off: never left standing about, here or at home)
        if (inside) laShowRoomOf(s, false);
      }
    }

async function laGoSurfing(W) {
      const p = W && W.places && W.places.beach;
      if (!p || laSurferNo()) return;   // (dark, a storm, a flat sea: he does not go)
      if (!(await laGoTo('beach', W))) return;
      // no board (that is the Pacific Surf Co. rental): down the sand, along the water to the waves, and in the white water (js/lasurfer.js)
      const zIn = p.door.z, edge = laBeachEdge(zIn), t0 = Date.now(), a = laSurfSD(edge, zIn, {}).s, way = [], q = {};
      // (along the wet sand, three units up from the still water)
      for (let k = 0, n = Math.max(1, Math.ceil(Math.abs(a - LA_BODY_SURF.s) / 5)); k <= n; k++) { laSurfXZ(a + (LA_BODY_SURF.s - a) * k / n, -3, q); way.push({ x: q.x, z: q.z, y: laGroundLocal(q.x, q.z) }); }
      const water = laSurfXZ(LA_BODY_SURF.s, 3, {});
      try {
        state.moodEmoji = '🌊';
        state.moodTitle = 'Going for a swim in the surf';
        state.speechBubble = 'Wading out to catch a wave!';
        await laWalkLocal([...laSandWay(p.door.x, way[0].x, zIn), ...way], LA_JOG);
        await laWalkLocal([{ x: water.x, z: water.z, y: laGroundLocal(water.x, water.z) }]);
        laFace(laSurferYaw(0, 1));
        await laWait(500);
        await laBodySurfSession(t0);
        laLeaving(W, 'beach'); state.speechBubble = 'That was good. Salt water in every joint.';
        // back up the sand to where he came down
        await laWalkLocal([
          ...way.slice().reverse(),
          ...laSandWay(way[0].x, p.door.x, zIn),
          { x: p.door.x, z: p.door.z, y: p.door.y !== undefined ? p.door.y : laGroundLocal(p.door.x, p.door.z) }
        ], LA_JOG);
        state.happiness = Math.min(100, (state.happiness || 0) + 8);
        state.calmLevel = Math.min(100, (state.calmLevel || 0) + 6);
        if (typeof awardScrapbookStamp === 'function') awardScrapbookStamp('la_surf', 'Pacific Beach Surfer', '🏄', 'Bodysurfed a wave off Pacific Beach in LA.');
      } finally {
        indoorTrip.pose = null;
        if (laSurfer.on) laSurferOff();
      }
    }

// The coast on the walking network: the promenade's line, the ramp up to the pier and the pier's lines (its walkway,
// the carousel's branch, the way round to the observation deck), the beach walk and its links, and the coaster's
// line (when there is a coaster). Reads W.promenade, W.pier, W.pierRamp, W.wheel.c, W.carousel.c, W.beachWalk and
// W.coaster; gives back the walkway's line (pz, in the pier's frame), Q (a pier-frame spot on the map at deck height)
// and the rides' spots
function laCoastNav(W) {
      const pr = W.promenade, x = (pr.x0 + pr.x1) / 2, py = laGroundLocal(pr.x1, 0) + 0.2, pts = [];
      for (let z = pr.z0 + 2; z <= pr.z1 - 2; z += 6) pts.push({ x, z, y: py });
      laNavAddLine(W, pts, 12);
      const pz = W.pier.walk.b.z - 2.6, wc = W.wheel.c, cc = W.carousel.c, cs = W.coaster ? W.coaster.stationFoot : null;
      const rz = (laSheet(0, 715).z + laSheet(0, 775).z) / 2;
      // (on the pier: its own frame, turned on to the map)
      const Q = (qx, qz) => laPierPt({ x: qx, z: qz, y: LA_PIER_Y }), RP = W.pierRamp;
      laNavAddLine(W, [{ x, z: RP.mid.z, y: py }, { x: RP.mid.x - 0.3, z: RP.mid.z, y: RP.yFoot }, Q(W.pier.walk.b.x - 0.8, rz), Q(W.pier.walk.b.x - 3, pz), Q(cc.x, pz), Q(W.pier.walk.a.x + 2, pz), Q(wc.x + 4, pz)], 6);
      laNavAddLine(W, [Q(cc.x, pz), Q(cc.x, cc.z + 8.0)], 6);
      // to the observation deck: up the walkway's east end, round the carousel's north side between the stalls and the
      // arch, and out on to it
      const OB = W.pier.obs;
      if (OB) laNavAddLine(W, [Q(W.pier.walk.b.x - 0.8, rz), Q(W.pier.walk.b.x - 1.8, rz), Q(W.pier.walk.b.x - 1.8, W.pier.walk.a.z + 2.5), Q((OB.x0 + OB.x1) / 2, W.pier.walk.a.z + 2.5), Q((OB.x0 + OB.x1) / 2, OB.z0 + 3.2)], 1.5);
      // the beach promenade along the sand and its angled paths up to the top (laBeachWalkPlan): joined to the rest only
      // where its paths meet the promenade, never across to the pier beside it (added after the pier's lines, and with a
      // small reach, so no line of the pier's can link down to it through a railing)
      if (W.beachWalk) {
        const gy = (q) => ({ x: q.x, z: q.z, y: laGroundLocal(q.x, q.z) + 0.1 });
        W.beachWalk.runs.forEach(r => laNavAddLine(W, r.map(gy), 0.5));
        // (each link's top at the boardwalk's west edge: a step up on to it there, then across to its walking line)
        W.beachWalk.links.forEach(([a, b]) => laNavAddLine(W, [gy(a), gy({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }), gy(b), { x: b.x + 0.3, z: b.z, y: py }, { x, z: b.z, y: py }], 2.5));
      }
      if (cs) laNavAddLine(W, [Q(W.pier.walk.a.x + 2, pz), Q(W.pier.walk.a.x - 1.5, pz), Q(W.pier.walk.a.x - 1.5, cs.z), laPierPt(cs)], 6);
      return { pz, Q, wc, cc, cs };
    }
// The pier's places: the wheel, the carousel, the coaster (when there is one), the observation deck and the stalls
// (each stall joined to the walkway's line straight across from its counter, not to whichever line is nearest behind
// it: the observation deck's runs past the stalls' backs, and a way in from there would cross the carousel)
function laPierPlaces(W, nav) {
      const { pz, Q, wc, cc, cs } = nav;
      laPlace(W, 'wheel', 'the Ferris wheel', Q(wc.x + 5.5, wc.z + 4.5));
      laPlace(W, 'carousel', 'the carousel', Q(cc.x, cc.z + 9.8));
      if (cs) laPlace(W, 'coaster', 'the roller coaster', laPierPt(cs));
      if (W.pier.obs) {
        const OB = W.pier.obs;
        laPlace(W, 'pierObs', 'the observation deck', Q((OB.x0 + OB.x1) / 2, OB.z0 + 3.2));
        laAddActivity('pier:obs', 'pierObs', 0.4, laVisitPierObs);
      }
      if (W.pierStalls) Object.values(W.pierStalls).forEach(st => laPlace(W, st.id, st.title, Q(st.x, st.z), [Q(st.x, pz)], { joinAt: Q(st.x, pz) }));
    }
LA_BUILDERS.push(function* laCoast(W) {
      laBuildBeach(W);
      yield;
      yield* laBuildPier(W);
      yield;
      laBuildAmusements(W);
      yield;
      yield* laBuildBeachShops(W);
      yield;
      // the promenade, the pier and the beach walk on the walking network (laCoastNav)
      const { pz, Q, wc, cc, cs } = laCoastNav(W);

      // Offshore cruising sailboats (not on the Low setting)
      if (!(typeof graphicsLevel === 'string' && graphicsLevel === 'fast')) {
        const boatHullMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
        const sailMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65, side: THREE.DoubleSide });
        // (their lanes run along the diagonal coast (laShorePx), up it and back 28 units further out, all further out
        // from the waterline than the turned pier's far end reaches (js/lapier.js), so none sails through the pier)
        const th = Math.atan(LA_COAST.slope), dX = -Math.sin(th), dZ = Math.cos(th), nX = -Math.cos(th), nZ = -Math.sin(th);
        const zP = laSheet(0, LA_COAST.pivotPy).z, sP = { x: laBeachEdge(zP + 1), z: zP + 1 };
        const outOf = (q) => (q.x - sP.x) * nX + (q.z - sP.z) * nZ;
        let pierOut = 0;
        if (W.pier) {
          const E = typeof laPierEndPlan === 'function' ? laPierEndPlan(W.pier).deck : null, sq = W.pier.sq;
          [[sq.a.x, sq.a.z], [sq.a.x, sq.b.z]].concat(E ? [[E.x0, E.z0], [E.x0, E.z1]] : []).forEach(([x, z]) => { pierOut = Math.max(pierOut, outOf(laPierPt({ x, z }))); });
        }
        const off0 = Math.max(55, pierOut + 24, typeof LA_SURF !== 'undefined' ? LA_SURF.q1 : 0);   // (and outside the swell where he surfs: js/lasurf.js)
        // (along: from the point on the coast's line level with the map's middle)
        const a0 = { x: sP.x + dX * (0 - sP.z) / dZ, z: 0 };
        const boats = [0, 1, 2].map(i => {
          const bg = new THREE.Group();
          // a 25 ft sloop (Catalina 25: 7.6 m long, 2.4 m beam, the mast about 9.5 m above the deck), bow to +z
          const hull = new THREE.Mesh(new THREE.BoxGeometry(3.84, 1.4, 12.2), boatHullMat);
          hull.position.y = 0.45;
          const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 15.2, 6), laMaterials().steel);
          mast.position.set(0, 1.15 + 7.6, 1.0);
          const sail = new THREE.Mesh(new THREE.ConeGeometry(3.4, 13.6, 3), sailMat);
          sail.position.set(0, 1.15 + 7.2, -1.2);
          sail.scale.set(0.12, 1, 1.0);
          bg.add(hull, mast, sail);
          const off = off0 + i * 38;
          bg.position.set(a0.x + nX * off + dX * (i - 1) * 95, LA_SEA_Y, a0.z + nZ * off + dZ * (i - 1) * 95);
          W.group.add(bg);
          return { g: bg, off, z0: (i - 1) * 95, dir: i % 2 === 0 ? 1 : -1, speed: 3.2 + i * 0.7, phase: i * 1.4, p: {} };
        });
        W.ticks.push((t) => {
          // up and down the coast and back, turning round at each end (never jumping)
          boats.forEach(b => {
            laBoatCourse(b.z0 + t * b.speed * b.dir, 260, 14, b.p);
            // (the course's across is out to sea (its -x), its along is the coast's line)
            const ac = b.off - b.p.x;
            b.g.position.set(a0.x + nX * ac + dX * b.p.z, LA_SEA_Y + Math.sin(t * 1.6 + b.phase) * 0.14, a0.z + nZ * ac + dZ * b.p.z);
            b.g.rotation.y = b.p.yaw - th;
            b.g.rotation.z = Math.sin(t * 1.3 + b.phase) * 0.05;
          });
        });
      }
      // (the gulls' beach centred where the pier's walkway meets the land)
      laBuildGulls(W, laPierPt({ x: W.pier.walk.b.x, z: pz }).z);
      laPierPlaces(W, { pz, Q, wc, cc, cs });
      laPlace(W, 'beach', 'the beach', { x: laSheet(300, 1100).x, z: laSheet(300, 1100).z, y: laGroundLocal(laSheet(300, 1100).x, laSheet(300, 1100).z) });
      // Subtle rising steam puffs over the food stalls on the pier
      const fs = W.places && W.places.foodStalls;
      if (fs && fs.door) {
        const puffs = Array.from({ length: 4 }, (_, i) => {
          const m = steamPuff(0.24);
          m.position.set(fs.door.x - 1.2 + i * 0.4, LA_PIER_Y + 2.8, fs.door.z);
          W.group.add(m);
          return { m, baseX: m.position.x, baseZ: m.position.z, phase: i * 1.35 };
        });
        W.ticks.push(t => puffs.forEach(p => {
          const k = ((t * 0.45 + p.phase) % 1);
          p.m.position.y = LA_PIER_Y + 2.6 + k * 2.2;
          p.m.position.x = p.baseX + Math.sin(t * 1.3 + p.phase) * 0.25;
          steamPuffAt(p.m, 0.6 + k * 1.5, 0.34 * steamFade(k));
        }));
      }
      // Night boardwalk fireworks over the Pacific Ocean past the pier
      {
        const fwCount = 36, fwPos = new Float32Array(fwCount * 3);
        const fwDirs = Array.from({ length: fwCount }, () => {
          const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
          return [Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)];
        });
        const fwGeo = new THREE.BufferGeometry();
        fwGeo.setAttribute('position', new THREE.BufferAttribute(fwPos, 3));
        const fwMat = new THREE.PointsMaterial({ color: 0xfde047, size: 0.75, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
        const fwPts = new THREE.Points(fwGeo, fwMat);
        fwPts.visible = false;
        // (its points move every burst: its bounds, worked out once at the start, would cull a burst in plain view)
        fwPts.frustumCulled = false; fwPts.userData.fx = 'fireworks';
        W.group.add(fwPts);
        const fwColors = [0xfde047, 0x38bdf8, 0xf472b6, 0x4ade80, 0xfb923c];
        let fwNext = 3, fwStart = -10, fwOrigin = [laBeachEdge(pz) - 38, 28, pz - 18];
        W.ticks.push(t => {
          const dark = typeof skyDarkness === 'function' ? skyDarkness() : 0;
          if (dark < 0.65) { fwPts.visible = false; return; }
          if (t >= fwNext) {
            fwStart = t;
            fwNext = t + 7 + Math.random() * 7;
            fwOrigin = [laBeachEdge(pz) - 32 - Math.random() * 24, 24 + Math.random() * 12, pz - 25 + Math.random() * 50];
            W.fireworkAt = fwOrigin;   // (its bang: js/soundwatch.js)
            fwMat.color.setHex(fwColors[Math.floor(Math.random() * fwColors.length)]);
          }
          const age = t - fwStart;
          fwPts.visible = age >= 0 && age < 2.1;
          if (fwPts.visible) {
            const k = age / 2.1, r = k * 11, drop = k * k * 4.5;
            fwMat.opacity = Math.max(0, 1 - k * 1.05);
            const arr = fwGeo.attributes.position.array;
            for (let i = 0; i < fwCount; i++) {
              arr[i * 3] = fwOrigin[0] + fwDirs[i][0] * r;
              arr[i * 3 + 1] = fwOrigin[1] + fwDirs[i][1] * r - drop;
              arr[i * 3 + 2] = fwOrigin[2] + fwDirs[i][2] * r;
            }
            fwGeo.attributes.position.needsUpdate = true;
          }
        });
      }
      [['wheel', 0.8, laRideWheel], ['coaster', 0.65, laRideCoaster], ['carousel', 0.55, laRideCarousel], ['arcade', 0.7, laPlayArcade], ['foodStalls', 0.6, laSnack], ['pierPretzels', 0.55, laPierPretzels], ['pierLemonade', 0.6, laPierLemonade], ['pierTackle', 0.5, laPierTackle], ['iceCream', 1.0, laEatIceCream], ['bikeRental', 0.6, laRentBike], ['pacificSurf', 0.6, laRentSurfboard], ['beach', 0.75, laGoSurfing]].forEach(([place, w, fn]) => {
        const can = LA_COAST_CAN[place], hours = typeof laHours === 'function' && laHours(place);   // (hours: with its lights out nobody plays, buys an ice cream or rents there)
        laAddActivity('coast:' + place, place, can || hours ? () => ((!can || can()) && laFrOpen(place) ? (place === 'pacificSurf' ? laSurfWish() : w) : 0) : w, fn, place === 'pacificSurf' ? laSurfBig : null);
      });
    });

// Western gulls over the beach (recall: 55-66 cm long, about 1.3-1.4 m wingspan; soar at about 8-12 m/s,
// land on the sand to stand and walk, and roost on the beach at night). Lit, real size (1.6 units = 1 m);
// three of them, without shadows, on the Low setting.
const GULL_MIN_R = 20 * 1.6; // the tightest circle a soaring gull flies (20 m radius)
const GULL_PIER_MARGIN = 4;  // units kept clear of the pier's footprint (deck, piles, ramp) when landing or circling
const GULL_PIER_CLEAR = 3.5; // and how far above the tallest thing on the pier under its path a gull flies across it
const GULL_TURN_STAND = 2.0, GULL_TURN_FLY = 1.2; // how fast a gull turns (rad/s) standing and flying
const GULL_UPM = 1.6;

// The pier's footprint on the ground, as boxes {x0, x1, z0, z1}: read from the pier's own data (the walk, the
// amusement square, the observation deck, the ramp, and the far end's walk, deck and landing), so a moved or
// reshaped pier still works. A pier laid out in its own turned frame (P.local) has each box turned onto the map
// and the box round its four turned corners taken (a little larger than the turned box, never smaller)
function laPierFootprint(W) {
      const P = W && W.pier, out = [];
      if (!P) return out;
      const box = (x0, x1, z0, z1, local) => {
        if (!local) { out.push({ x0, x1, z0, z1 }); return; }
        const c = [laPierPt({ x: x0, z: z0 }), laPierPt({ x: x1, z: z0 }), laPierPt({ x: x1, z: z1 }), laPierPt({ x: x0, z: z1 })];
        out.push({ x0: Math.min(c[0].x, c[1].x, c[2].x, c[3].x), x1: Math.max(c[0].x, c[1].x, c[2].x, c[3].x), z0: Math.min(c[0].z, c[1].z, c[2].z, c[3].z), z1: Math.max(c[0].z, c[1].z, c[2].z, c[3].z) });
      };
      const ab = (r, local) => r && r.a && r.b && box(Math.min(r.a.x, r.b.x), Math.max(r.a.x, r.b.x), Math.min(r.a.z, r.b.z), Math.max(r.a.z, r.b.z), local);
      ab(P.walk, P.local); ab(P.sq, P.local); ab(P.ramp, false);
      if (P.obs) box(P.obs.x0, P.obs.x1, P.obs.z0, P.obs.z1, P.local);
      if (typeof laPierEndPlan === 'function' && P.extZ) {
        const E = laPierEndPlan(P);
        for (const k of ['walk', 'deck', 'land']) if (E[k]) box(E[k].x0, E[k].x1, E[k].z0, E[k].z1, P.local);
        if (E.stair) box(E.stair.x - E.stair.w / 2, E.stair.x + E.stair.w / 2, E.stair.z0, E.stair.z0 + E.stair.n * E.stair.tread, P.local);
      }
      return out;
    }

function laInBoxes(boxes, x, z, m = 0) {
      for (const b of boxes) if (x > b.x0 - m && x < b.x1 + m && z > b.z0 - m && z < b.z1 + m) return true;
      return false;
    }

// A spot on the sand between the shore and the promenade, clear of the pier. x0 is the sand's seaward edge: a
// number, or a function of z where the shore runs on a slant
function laGullBeachSpot(boxes, x0, x1, zc, ground, rnd = Math.random) {
      const lo = z => (typeof x0 === 'function' ? x0(z) : x0);
      for (let i = 0; i < 60; i++) {
        const z = zc + (rnd() - 0.5) * 120, a = lo(z), x = a + rnd() * Math.max(1, x1 - a);
        if (!laInBoxes(boxes, x, z, GULL_PIER_MARGIN)) return { x, z, y: ground(x, z) };
      }
      // (all tries fell on the pier: the beach well to one side of it)
      for (let z = zc + 60; z > zc - 200; z -= 7) for (let x = lo(z); x <= x1; x += 5) if (!laInBoxes(boxes, x, z, GULL_PIER_MARGIN)) return { x, z, y: ground(x, z) };
      return null; // nowhere clear: the caller keeps the gull where it is
    }

// The pier's structures as boxes with their tops ({x0, x1, z0, z1, top}): every mesh of the coast world that
// stands on the pier's footprint (the arch, the carousel canopy, the wheel, rails, lamps...), read from the
// built world, so whatever stands on the pier now is counted
function laPierStructures(W, boxes) {
      const out = [];
      if (!W || !W.group || !boxes.length) return out;
      const bb = new THREE.Box3(), im = new THREE.Matrix4(), toW = new THREE.Matrix4();
      W.group.updateMatrixWorld(true);
      const inv = new THREE.Matrix4().copy(W.group.matrixWorld).invert();
      const take = () => {
        if (bb.max.x - bb.min.x > 400 || bb.max.z - bb.min.z > 400) return; // ground, sea, sky: not a structure
        const cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2;
        if (laInBoxes(boxes, cx, cz, GULL_PIER_MARGIN)) out.push({ x0: bb.min.x, x1: bb.max.x, z0: bb.min.z, z1: bb.max.z, top: bb.max.y });
      };
      W.group.traverse(o => {
        if (!o.isMesh || !o.geometry) return;
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        if (!o.geometry.boundingBox) return;
        toW.multiplyMatrices(inv, o.matrixWorld); // (into the coast world's own frame)
        if (o.isInstancedMesh) {
          // Each instance where it stands (the geometry's box alone ignores the instance matrices)
          for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, im); bb.copy(o.geometry.boundingBox).applyMatrix4(im).applyMatrix4(toW); take(); }
        } else { bb.copy(o.geometry.boundingBox).applyMatrix4(toW); take(); }
      });
      return out;
    }

// How high a gull must fly to cross from (ax, az) to (bx, bz): above the tallest pier structure within
// `corridor` units of that line, plus a margin (and never lower than `base`)
function laGullCrossY(structs, ax, az, bx, bz, base, corridor = 16) {
      let top = -Infinity;
      const n = Math.max(2, Math.ceil(Math.hypot(bx - ax, bz - az) / 3));
      for (const s of structs) {
        if (s.top <= top) continue;
        for (let i = 0; i <= n; i++) {
          const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n;
          if (x > s.x0 - corridor && x < s.x1 + corridor && z > s.z0 - corridor && z < s.z1 + corridor) { top = s.top; break; }
        }
      }
      return Math.max(base, top + GULL_PIER_CLEAR);
    }

// One gull, one step. Its travel always follows its body: the body turns at a real rate (about 2 rad/s
// standing, 1.2 flying) and it moves along the way it faces, so it never flies sideways or backwards.
// env: { speed, night, boxes, structs, base, beachSpot, ground }
function laGullStep(u, dt, env) {
      const { speed, night } = env;
      if (u.yaw === undefined) u.yaw = u.heading;
      const turnTo = (want, rate) => { let d = want - u.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); u.yaw += Math.max(-rate * dt, Math.min(rate * dt, d)); return Math.abs(d); };
      const fly = (want, sp) => { // turn toward `want`, then move along the body (slower while the turn is big)
        const err = turnTo(want, GULL_TURN_FLY);
        const v = sp * Math.max(0.25, Math.cos(Math.min(err, Math.PI / 2)));
        u.x += Math.sin(u.yaw) * v * dt; u.z += Math.cos(u.yaw) * v * dt;
        return err;
      };
      u.timer -= dt;
      if (u.mode === 'stand') {
        if (u.takeoff) {
          // Face along the circle first, then go: the take-off runs straight along the body
          const want = Math.atan2(-(u.z - u.cz), u.x - u.cx);
          if (turnTo(want, GULL_TURN_STAND) < 0.05) { u.mode = 'soar'; u.takeoff = false; u.alt = u.y; u.timer = 30 + Math.random() * 60; }
        } else if (u.timer <= 0 && !night) {
          // A wide circle (20-40 m radius) round a centre beside it, clear of the pier all the way round
          for (let k = 0; k < 12; k++) {
            const ang = Math.random() * Math.PI * 2, r = GULL_MIN_R + Math.random() * GULL_MIN_R;
            const cx = u.x - Math.cos(ang) * r, cz = u.z - Math.sin(ang) * r;
            if (!laGullCircleClear(env.boxes, cx, cz, r)) continue;
            u.r = r; u.cx = cx; u.cz = cz; u.takeoff = true;
            break;
          }
          if (!u.takeoff) u.timer = 5 + Math.random() * 10; // no clear circle from here just now: wait
        } else {
          if (Math.random() < dt * 0.15) u.heading += (Math.random() - 0.5) * 1.5; // looking about
          turnTo(u.heading, GULL_TURN_STAND);
        }
      } else if (u.mode === 'soar') {
        // Follow the circle: along its tangent, steering back onto it
        const px = u.x - u.cx, pz = u.z - u.cz, d = Math.hypot(px, pz) || 1, k = (d - u.r) / u.r;
        const vx = -pz / d - (px / d) * k * 2, vz = px / d - (pz / d) * k * 2;
        fly(Math.atan2(vx, vz), speed);
        u.alt = Math.min(u.alt + 1.6 * GULL_UPM * dt, env.ground(u.x, u.z) + 18 * GULL_UPM);
        u.y = u.alt;
        if (u.timer <= 0 || night) {
          const tgt = env.beachSpot();
          if (tgt) { u.mode = 'land'; u.target = tgt; u.stage = 0; u.crossY = laGullCrossY(env.structs, u.x, u.z, tgt.x, tgt.z, env.base); }
          else u.timer = 10;
        }
      } else if (u.mode === 'land' && u.stage !== 2) {
        // Landing: up above anything on the pier along the way (if lower), across to above the spot, then down
        const want = Math.atan2(u.target.x - u.x, u.target.z - u.z);
        if (u.stage === 0) { turnTo(want, GULL_TURN_FLY); if (u.y < u.crossY) u.y = Math.min(u.crossY, u.y + 1.6 * GULL_UPM * dt); else u.stage = 1; }
        else {
          const d = Math.hypot(u.target.x - u.x, u.target.z - u.z);
          if (d < 1) u.stage = 2;
          else fly(want, Math.min(speed, 0.5 + d * 1.2));
        }
      } else if (u.mode === 'land') {
        const dx = u.target.x - u.x, dy = u.target.y - u.y, dz = u.target.z - u.z, d = Math.hypot(dx, dy, dz);
        if (d < 0.05) { u.mode = 'stand'; u.x = u.target.x; u.y = u.target.y; u.z = u.target.z; u.heading = u.yaw; u.timer = night ? 1e9 : 15 + Math.random() * 40; }
        else {
          // Dropping onto the spot (it is under it already: the last metre or so is mostly down)
          const step = Math.min(d, Math.max(1, Math.min(speed, d * 1.2)) * dt);
          u.x += dx / d * step; u.y += dy / d * step; u.z += dz / d * step;
        }
      }
      if (u.mode === 'stand' && u.timer > 1e8 && !night) u.timer = Math.random() * 10; // morning: off they go
    }

// Is a circle (centre, radius) clear of the pier's footprint all the way round?
function laGullCircleClear(boxes, cx, cz, r) {
      for (let k = 0; k < 64; k++) {
        const a = k / 64 * Math.PI * 2;
        if (laInBoxes(boxes, cx + Math.cos(a) * r, cz + Math.sin(a) * r, GULL_PIER_MARGIN)) return false;
      }
      return true;
    }
function laBuildGulls(W, pierZ) {
      const low = typeof graphicsLevel === 'string' && graphicsLevel === 'fast';
      const pr = W.promenade;
      // (the sand from 2 units above the waterline, which runs on the coast's slant, to the promenade's edge)
      const beachX0 = z => laBeachEdge(z) + 2, beachX1 = Math.min(pr.x0, pr.x1) - 2;
      const white = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.7 });
      const grey = new THREE.MeshStandardMaterial({ color: 0x8f99a3, roughness: 0.65 });
      const dark = new THREE.MeshStandardMaterial({ color: 0x222428, roughness: 0.6 });
      const yellow = new THREE.MeshStandardMaterial({ color: 0xe8c547, roughness: 0.5 });
      const M = 1.6;
      const wingGeo = new THREE.BoxGeometry(0.66 * M, 0.02 * M, 0.17 * M).translate(0.33 * M, 0, 0);
      const tipGeo = new THREE.BoxGeometry(0.12 * M, 0.021 * M, 0.11 * M).translate(0.6 * M, 0, -0.02 * M);
      // Never on, under or right beside the pier (deck, piles, ramp, the far end): its footprint plus a margin
      const pierBoxes = laPierFootprint(W);
      const beachSpot = () => laGullBeachSpot(pierBoxes, beachX0, beachX1, pierZ, laGroundLocal);
      const base = (W.pier ? W.pier.Y : LA_PIER_Y) + GULL_PIER_CLEAR; // flying over the pier, at least this high
      const env = { speed: 9 * M, night: false, boxes: pierBoxes, structs: [], base, beachSpot, ground: laGroundLocal };
      let structsDone = false;
      const gulls = W.gulls = [];   // (their calls: js/soundwatch.js)
      for (let i = 0; i < (low ? 3 : 6); i++) {
        const s = beachSpot();
        if (!s) continue; // (nowhere clear on the sand: no gull is built for it)
        const g = new THREE.Group();
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.1 * M, 10, 8), white); body.scale.set(0.8, 0.8, 2.1); body.position.y = 0.2 * M;
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.055 * M, 8, 6), white); head.position.set(0, 0.28 * M, 0.21 * M);
        const bill = new THREE.Mesh(new THREE.ConeGeometry(0.012 * M, 0.06 * M, 5), yellow); bill.rotation.x = Math.PI / 2; bill.position.set(0, 0.27 * M, 0.28 * M);
        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.1 * M, 0.015 * M, 0.1 * M), white); tail.position.set(0, 0.21 * M, -0.23 * M);
        const legs = new THREE.Mesh(new THREE.BoxGeometry(0.06 * M, 0.12 * M, 0.02 * M), yellow); legs.position.y = 0.06 * M;
        const wingL = new THREE.Group(), wingR = new THREE.Group();
        wingL.add(new THREE.Mesh(wingGeo, grey), new THREE.Mesh(tipGeo, dark)); wingL.position.set(0.06 * M, 0.23 * M, 0.02 * M);
        wingR.add(new THREE.Mesh(wingGeo, grey), new THREE.Mesh(tipGeo, dark)); wingR.position.set(-0.06 * M, 0.23 * M, 0.02 * M); wingR.scale.x = -1;
        g.add(body, head, bill, tail, legs, wingL, wingR);
        g.traverse(o => { if (o.isMesh) o.castShadow = !low; });
        g.position.set(s.x, s.y, s.z);
        W.group.add(g);
        gulls.push({ g, wingL, wingR, legs, mode: 'stand', x: s.x, y: s.y, z: s.z, heading: Math.random() * 6.28, timer: 2 + Math.random() * 20,
          cx: 0, cz: 0, r: 20 + Math.random() * 15, ang: 0, alt: 0, target: null, phase: Math.random() * 6 });
      }
      W.ticks.push((t, dt = 1 / 60) => {
        dt = Math.min(0.1, Math.max(0.001, dt || 1 / 60));
        // (the pier's structures, read once the whole coast world is built)
        if (!structsDone) { structsDone = true; env.structs = laPierStructures(W, pierBoxes); }
        env.night = typeof skyDarkness === 'function' && skyDarkness() > 0.5;
        for (const u of gulls) {
          laGullStep(u, dt, env);
          u.g.position.set(u.x, u.y, u.z);
          u.g.rotation.y = u.yaw;
          u.g.rotation.z = u.mode === 'soar' ? -0.25 : 0;
          const up = u.mode === 'stand';
          u.legs.visible = up || u.mode === 'land';
          // Folded along the body on the ground; held out gliding, a few slow beats (about 3 Hz) now and then
          const beat = !up && Math.sin(t * 0.5 + u.phase) > 0.7 ? Math.sin(t * 3 * 6.283) * 0.4 : 0.06;
          u.wingL.rotation.set(0, up ? -1.35 : 0, up ? 0 : beat);
          u.wingR.rotation.set(0, up ? 1.35 : 0, up ? 0 : -beat);
          if (!up && typeof wildRecordSighting === 'function' && typeof worldNow === 'function' && !u.seenDay) { u.seenDay = 1; wildRecordSighting('western_gull', { day: worldNow().day }); }
        }
      });
    }

// A boat's course: north and south along the coast between z -span and span, turning on a half circle of
// radius r at each end (out to sea at the north end, back at the south). d: distance along it (any number).
// out: { x (offset seaward), z, yaw (three's rotation.y for a bow along +z) }
function laBoatCourse(d, span, r, out) {
      const leg = 2 * span, P = 2 * leg + 2 * Math.PI * r;
      let u = ((d % P) + P) % P;
      if (u < leg) { out.x = 0; out.z = -span + u; out.yaw = 0; return out; }
      u -= leg;
      const arc = Math.PI * r;
      if (u < arc) { const a = u / r; out.x = -r + r * Math.cos(a); out.z = span + r * Math.sin(a); out.yaw = -a; return out; }
      u -= arc;
      if (u < leg) { out.x = -2 * r; out.z = span - u; out.yaw = Math.PI; return out; }
      u -= leg;
      const a = u / r; out.x = -r - r * Math.cos(a); out.z = -span - r * Math.sin(a); out.yaw = Math.PI - a;
      return out;
    }
