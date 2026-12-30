// Kelo-bot-1 — js/lapenthousevisit.js
// The LA penthouse to walk through as the viewer, with a list of its rooms (BUG-728): one more place on the Workshop's visit
// (js/shopvisit.js, js/visitlist.js; docs/VISIT-PLACES.md). While LA is there; without the visit code this file does nothing.
// To add a room: one line in LA_PH_ROOMS. bld: its heading; f: the floor (LA_PH_LEVELS); r: [x0, x1, z0, z1]; from, to: where one stands
// and what one looks at, metres in the P-frame (y over the main floor); note: what is in it.

const LA_PH_LEVELS = [0, 3.8, 7.92, 11.6, 12.55];   // (the last: the helicopter's cabin on the pad, js/laheli.js)
const LA_PH_ROOMS = [
  { id: 'great', bld: 'main', f: 1, icon: '🛋️', name: 'Great room', r: [0, 10, 0.3, 13.6], from: [8.7, 12.6], to: [3.4, 1.4, 2.4], note: 'Two storeys high: hearth of Calacatta Viola, grand piano, sofas' },
  { id: 'corner', bld: 'main', f: 1, icon: '🌇', name: 'Glazed corner', r: [0, 10, 13.6, 21.8], from: [9.2, 13.9], to: [2.6, 0.7, 19.6], note: 'Sofas and round chairs before the glass, pool and city beyond' },
  { id: 'dining', bld: 'main', f: 1, icon: '🍽️', name: 'Dining under the library', r: [10, 14.9, 0.3, 10.2], from: [10.5, 9.6], to: [13.2, 0.9, 3.2], note: 'A walnut table for fourteen, bookcases' },
  { id: 'kitchen', bld: 'main', f: 1, icon: '🍳', name: 'Kitchen', r: [10.6, 15.7, 16.4, 21.8], from: [10.9, 16.9], to: [14.8, 0.9, 20.0], note: 'Arabescato island, four stools, espresso machine' },
  { id: 'scullery', bld: 'main', f: 1, icon: '🚰', name: 'Scullery', r: [15.8, 17.4, 16.5, 21.6], from: [16.5, 17.0], to: [16.9, 1.1, 20.6], note: 'Sinks, dishwashers and the crockery' },
  { id: 'wine', bld: 'main', f: 1, icon: '🍾', name: 'Wine room', r: [17.5, 23.3, 16.5, 21.7], from: [18.2, 18.0], to: [22.6, 1.4, 20.4], note: 'Behind glass, in fluted walnut' },
  { id: 'lobby', bld: 'main', f: 1, icon: '🛗', name: 'Lift lobby', r: [15, 23.4, 13.4, 16.4], from: [17.7, 15.7], to: [22.8, 1.4, 13.8], note: 'The lift, the fire stair, a marble field in the oak' },
  { id: 'bar', bld: 'main', f: 1, icon: '🍸', name: 'Bar', r: [15.05, 20.4, 0.3, 6.4], from: [16.0, 5.1], to: [19.4, 1.1, 1.8], note: 'Viola counter, four stools, bottles on lit shelves' },
  { id: 'family', bld: 'main', f: 1, icon: '📺', name: 'Family lounge', r: [20.5, 29.7, 0.3, 6.9], from: [28.6, 6.3], to: [21.6, 0.9, 2.2], note: 'Two sofas before the screen, a card table, a corner to read' },
  { id: 'spa', bld: 'main', f: 1, icon: '♨️', name: 'Spa room', r: [23.55, 29.7, 8.5, 15.4], from: [28.4, 14.0], to: [24.6, 1.1, 10.4], note: 'Cedar sauna, cold shower, warm stone couches' },
  { id: 'study', bld: 'main', f: 1, icon: '💻', name: 'Study', r: [23.55, 29.7, 15.5, 24.5], from: [24.6, 16.2], to: [28.2, 0.9, 21.6], note: 'His desk at the glass, books, a globe' },
  { id: 'library', bld: 'upper', f: 2, icon: '📚', name: 'Library and mezzanine', r: [10, 14.9, 0.3, 10.4], from: [13.7, 9.6], to: [12.2, 4.8, 2.2], note: 'Dark oak shelves, two reading chairs over the great room' },
  { id: 'gallery', bld: 'upper', f: 2, icon: '🖼️', name: 'Gallery', r: [14.9, 24.1, 6.5, 15.4], from: [15.3, 8.1], to: [24, 5.1, 6.9], note: 'Paintings round the core' },
  { id: 'media', bld: 'upper', f: 2, icon: '🎬', name: 'Media room', r: [15.05, 20.4, 0.3, 6.4], from: [16.0, 5.7], to: [18.9, 4.7, 2.2], note: 'Seven deep seats before the screen' },
  { id: 'guest1', bld: 'upper', f: 2, icon: '🛏️', name: 'Guest suite 1', r: [20.5, 29.7, 0.3, 6.4], from: [24.6, 5.7], to: [21.0, 4.7, 2.4], note: 'Bed, desk, wardrobe; its own bath' },
  { id: 'guest2', bld: 'upper', f: 2, icon: '🛌', name: 'Guest suite 2', r: [24.2, 29.7, 6.6, 13.8], from: [27.9, 10.8], to: [25.2, 4.6, 7.0], note: 'Bed, chairs at the east glass; its own bath' },
  { id: 'master', bld: 'upper', f: 2, icon: '🌙', name: 'Master bedroom', r: [10, 16.6, 16.5, 21.7], from: [12.2, 17.6], to: [16.3, 4.7, 20.0], note: 'Walnut wall, his bed, the sea over the great room' },
  { id: 'dressing', bld: 'upper', f: 2, icon: '👔', name: 'Dressing room', r: [16.7, 20.4, 15.5, 21.6], from: [19.6, 20.6], to: [17.8, 4.8, 16.6], note: 'Open wardrobes, an island of drawers' },
  { id: 'bath', bld: 'upper', f: 2, icon: '🛁', name: 'Master bath', r: [20.5, 25, 15.5, 21.7], from: [20.9, 18.9], to: [23.9, 4.6, 20.2], note: 'Calacatta, a freestanding tub at the glass' },
  { id: 'lounge', bld: 'upper', f: 2, icon: '🔭', name: 'Private lounge', r: [25.1, 29.7, 15.5, 24.5], from: [26.4, 22.6], to: [28.0, 4.6, 16.4], note: 'Sofa, small bar, telescope' },
  { id: 'pool', bld: 'out', f: 1, icon: '🏊', name: 'Pool and spa', r: [-9.4, 0, 0, 19.6], from: [-1.0, 16.4], to: [-7.4, -0.3, 6], note: '12 x 4.2 m standing out over the plaza' },
  { id: 'firepit', bld: 'out', f: 1, icon: '🔥', name: 'Fire pit', r: [-4.6, 11, 19.6, 29], from: [3.4, 23.2], to: [-0.9, 0, 26.2], note: 'Sunken, travertine seats, gas fire' },
  { id: 'drum', bld: 'roof', f: 3, icon: '🧯', name: 'Drum under the helipad', r: [16.7, 25.9, 4.8, 14], from: [22.4, 13.2], to: [19.4, 8.9, 6.4], note: 'Head of the lift and stair, fire suppression, switchboard, lockers' },
  { id: 'shade', bld: 'roof', f: 3, icon: '⛱️', name: 'Shaded deck', r: [25.9, 29.8, 4.4, 14.4], from: [27.2, 13.6], to: [28.2, 8.7, 7], note: 'Bench, chairs and plants under the disc\'s ribs' },
  { id: 'roof', bld: 'roof', f: 3, icon: '🌿', name: 'Green roof', r: [14.4, 29.8, 14.4, 24.5], from: [20.6, 21.2], to: [26.4, 8.6, 17.4], note: 'Sedum, dry plants, timber deck, the stair to the pad' },
  { id: 'plant', bld: 'roof', f: 3, icon: '⚙️', name: 'Sunken plant bay', r: [9.6, 16.05, 4, 14.4], from: [11.0, 15.2], up: 0.75, to: [13.4, 8.2, 9.6], note: 'Three air units, the pool\'s heat pump, pumps and pipes' },
  { id: 'pad', bld: 'roof', f: 4, icon: '🚁', name: 'Helipad', r: [13.2, 29.4, 1.3, 18.3], from: [20.9, 16.3], to: [20.4, 11.8, 6], note: '16.2 m across, 206 m²' },
  { id: 'helicabin', bld: 'roof', f: 5, icon: '🚁', name: 'Helicopter cabin', r: [18.9, 22.2, 8.4, 10.4], from: [19.15, 9.4], to: [21.9, 13.45, 9.4], note: 'Four ivory chairs, a marble table, a sky of stars; it flies itself' }
];
function laPhW(x, z) { const q = laPhXZ(x, z); return { x: q.x + LA_ORIGIN.x, z: q.z + LA_ORIGIN.z }; }
function laPhRect(r) { const a = laPhW(r[0], r[2]), b = laPhW(r[1], r[3]); return { x0: a.x, x1: b.x, z0: a.z, z1: b.z }; }
function laPhVisitFloorY(f) { return laWorld.penthouse.g.position.y + laM(LA_PH_LEVELS[f - 1]); }
// What stands in the way on each floor, out of the models' own triangles: a small circle for every 25 cm where something stands between shin and chest
function laPhVisitCircles() {
      const cells = LA_PH_LEVELS.map(() => new Map()), v = [0, 1, 2].map(() => new THREE.Vector3()), n = 0.25;
      const put = (x, y, z) => { for (let f = 0; f < LA_PH_LEVELS.length; f++) { const h = y - LA_PH_LEVELS[f]; if (h > 0.25 && h < 1.4) { const k = Math.floor(x / n) * 4096 + Math.floor(z / n); if (!cells[f].has(k)) cells[f].set(k, [x, z]); } } };
      for (const [name, list] of Object.entries(LA_PH_KIT.parts)) {
        if (/^(door_|pool_|spa_)/.test(name)) continue;
        for (const q of list) {
          const P = q.geo.attributes.position, I = q.geo.index, m = q.at;
          for (let i = 0; i < I.count; i += 3) {
            for (let j = 0; j < 3; j++) v[j].fromBufferAttribute(P, I.getX(i + j)).applyMatrix4(m);
            const e = Math.max(v[0].distanceTo(v[1]), v[1].distanceTo(v[2]), v[2].distanceTo(v[0])), s = Math.max(1, Math.ceil(e / 0.24)), flat = Math.max(v[0].y, v[1].y, v[2].y) - Math.min(v[0].y, v[1].y, v[2].y) < 0.01;
            if (flat && e > 6) continue;
            for (let a = 0; a <= s; a++) for (let b = 0; b <= s - a; b++) { const u = a / s, w = b / s, c = 1 - u - w; put(v[0].x * c + v[1].x * u + v[2].x * w, v[0].y * c + v[1].y * u + v[2].y * w, v[0].z * c + v[1].z * u + v[2].z * w); }
          }
        }
      }
      // (the lift's shaft and the fire stair on the main floor are the game's own)
      for (const [x0, x1, z0, z1] of [[18.34, 20.62, 11.3, 13.42], [20.62, 23.42, 8.4, 13.42]]) { for (let x = x0; x <= x1; x += 0.2) { put(x, 1, z0); put(x, 1, z1); } for (let z = z0; z <= z1; z += 0.2) { put(x0, 1, z); put(x1, 1, z); } }
      const out = {}; cells.forEach((c, f) => { out[f + 1] = [...c.values()].map(([x, z]) => ({ ...laPhW(x, z), r: 0.16 })); }); return out;
    }
function laPhVisitGeo() {
      if (!laPhVisitReady()) return null;
      const R = laPhRect, S = r => { const l = Math.hypot(r.to[0] - r.from[0], r.to[2] - r.from[1]); return { floor: r.f, ...laPhW(...r.from), yaw: Math.atan2(r.to[0] - r.from[0], r.to[2] - r.from[1]), l }; }, at = (x, z, yaw = 0) => ({ ...laPhW(x, z), yaw }), sq = (x, z, a = 0.35) => R([x - a, x + a, z - a, z + a]);
      return {
        areas: Object.fromEntries(LA_PH_ROOMS.map(r => [r.id, R(r.r)])),
        rects: { 1: [R([0.2, 29.8, 0.3, 21.7]), R([24.2, 29.8, 21, 24.5]), R([-4.4, 0.5, 0.2, 22.2]), R([-4.4, 10.8, 21.5, 28.9]), R([10, 23.8, 21.5, 24.2])], 2: [R([10.1, 29.8, 0.3, 21.6]), R([24.2, 29.8, 21, 24.5])], 3: [R([0.4, 29.6, 0.4, 21.7]), R([24, 29.6, 21, 24.3])], 4: [R([15.6, 27, 3.7, 15.1]), R([18.2, 24.4, 2, 16.8]), R([20.4, 21.7, 16, 18.2])], 5: [R([18.95, 19.65, 9.1, 9.7])] },
        circles: laPhVisitCircles(), lift: {}, liftSpot: () => at(19.48, 15), clickBoxes: [],
        zones: [{ floor: 1, to: 2, r: sq(12.0, 10.95), arrive: at(13.7, 10.2, Math.PI / 2) }, { floor: 2, to: 1, r: sq(13.15, 11.75), arrive: at(13.6, 10.1, 0) }, { floor: 2, to: 3, r: R([22.1, 23.2, 11.9, 12.9]), arrive: at(21.3, 13.2, 0) }, { floor: 3, to: 2, r: R([20.6, 21.7, 11.8, 12.6]), arrive: at(22.6, 14.6, 0) },
          { floor: 3, to: 4, r: R([27.2, 28.0, 17.2, 18.3]), arrive: at(21.0, 16.4, Math.PI) }, { floor: 4, to: 3, r: R([21.35, 21.9, 17.3, 18.3]), arrive: at(28.6, 16.4, Math.PI) },
          { floor: 4, to: 5, r: R([20.1, 20.9, 11.7, 12.4]), arrive: at(19.3, 9.4, Math.PI / 2) }],
        starts: Object.fromEntries(LA_PH_ROOMS.map(r => [r.id, S(r)]))
      };
    }
function laPhVisitReady() { return Boolean(typeof laWorld !== 'undefined' && laWorld && laWorld.penthouse && laWorld.penthouse.terrace && laPhReady()); }
function laPhVisitAreaAt(x, z, y) {
      if (!laPhVisitReady()) return null;
      const o = laPhW(0, 0), px = (x - o.x) / LA_U, pz = (z - o.z) / LA_U, h = (y - laWorld.penthouse.g.position.y) / LA_U; let f = 1; LA_PH_LEVELS.forEach((v, i) => { if (h > v - 0.6) f = i + 1; });
      if (px < -9.6 || px > 30 || pz < -0.2 || pz > 29.2) return null;
      let best = null, d = 1e9; for (const r of LA_PH_ROOMS) { if (r.f !== f) continue; const e = Math.hypot(Math.max(r.r[0] - px, 0, px - r.r[1]), Math.max(r.r[2] - pz, 0, pz - r.r[3])); if (e < d) { d = e; best = r; } }
      return best && { key: best.id, floor: f, label: best.name };
    }
const LA_PH_VISIT = {
  key: 'penthouse', name: 'Penthouse', title: 'See every room', icon: '🏙️', thing: 'room', things: 'rooms',
  sub: 'Tap a room to go and look at it, or walk round a floor yourself. Kelo-1 carries on with his day.',
  blds: { main: { name: 'Main floor', short: 'Main', icon: '1', entry: 'great' }, upper: { name: 'Upper floor', short: 'Upper', icon: '2', entry: 'gallery' }, out: { name: 'Terraces', short: 'Terraces', icon: '🏊', entry: 'pool' }, roof: { name: 'Roof and helipad', short: 'Roof', icon: '🚁', entry: 'roof' } },
  areas: LA_PH_ROOMS.map(r => ({ key: r.id, bld: r.bld, icon: r.icon, name: r.name, short: r.name, floor: r.f, note: r.note })), entry: 'great',
  ready: laPhVisitReady, geo: laPhVisitGeo, floorY: laPhVisitFloorY, floorKey: f => ['great', 'gallery', 'roof', 'pad', 'helicabin'][f - 1], floorsOf: bld => ({ main: [1], upper: [2], out: [1], roof: [3, 4, 5] })[bld] || [], liftName: () => 'Lift',
  areaAt: laPhVisitAreaAt, areaNote: a => LA_PH_ROOMS.find(r => r.id === (a && a.key))?.note || '',
  targets: () => LA_PH_ROOMS.map(r => { const q = laPhRect(r.r), y = laPhVisitFloorY(r.f), s = laPhW(...r.from), l = Math.hypot(r.to[0] - r.from[0], r.to[2] - r.from[1]), eye = LA_PH_LEVELS[r.f - 1] + 1.6 + (r.up || 0);
    return { key: r.id, type: 'room', floor: r.f, area: r.id, name: r.name, about: r.note, icon: r.icon, box: new THREE.Box3(new THREE.Vector3(q.x0, y, q.z0), new THREE.Vector3(q.x1, y + laM(r.id === 'great' || r.id === 'corner' ? 7.2 : r.id === 'helicabin' ? 1.85 : 3.2), q.z1)), stop: { x: s.x, z: s.z, up: laM(r.up || 0), yaw: Math.atan2(r.to[0] - r.from[0], r.to[2] - r.from[1]), pitch: Math.atan2(eye - r.to[1], l) } }; }),
  boxes: () => {}, sky: () => null, cutaway: () => {}, uncut: () => {}, leave: () => {}
};
// (while Kelo is in LA its button opens the penthouse's list: the Workshop is not there then)
if (typeof SV_PLACES !== 'undefined' && typeof shopVisitOpenChooser === 'function') {
  SV_PLACES.penthouse = LA_PH_VISIT;
  const home = shopVisitOpenChooser;
  shopVisitOpenChooser = function (x, y, place) { return home(x, y, place || (laTrip.inLA && laPhVisitReady() ? 'penthouse' : 'workshop')); };
}
