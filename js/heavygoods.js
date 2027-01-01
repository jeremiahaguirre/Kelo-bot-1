// Kelo-bot-1 — js/heavygoods.js
// Loaded after pushroute.js. What weighs over 25 kg and has no wheels of its own is never in his arms (BUG-125,
// BUG-126): it stands on the ground, and he moves it on his hand truck (js/pushtools.js). He runs the plate under it,
// tips it back against the frame, wheels it off, stands it up again and draws the plate out from under it.
//
// A new one waits past the Post Office's yard, where Workshop Road begins, until he has wheeled it to the yard beside his Storehouse.
//
// Weights (search summaries of the makers' and shops' pages, 2026-12-22; the pages themselves were not opened):
//   fire hydrant 143 to 209 kg whole (american-usa.com, Mark 73-5 and B-62-B); 53 gal oak barrel, empty, about 50 kg
//   (whiskyadvocate.com, 110 lb); bale net wrap, 48 in x 9,840 ft, 32 to 33 kg (tractorsupply.com, messicks.com).
//
// What is long, flat or comes by the stack (forty deck boards, sheets, bags of concrete mix; BUG-151) stands on wooden
// pallets. A new one waits at the edge of the Post Office's yard, by Workshop Road, until he has taken it to the pallet yard across the
// lane from his Storehouse (or straight to a job); a second one meanwhile waits its turn with the post and comes when there is room (BUG-222). He takes it on the
// long-fork pallet truck: forks in under the pallet, pumped up, wheeled off, let down; and back the same way when it was
// not used. Over 600 kg or 3.7 m he takes it load by load from there, or the forklift does (js/projects.js megaHaul).
//
// state.heavyGoods: [{ name, home (its place in the yard), at: 'home' | 'post' | 'yard' | 'site' | 'studio' | 'truck', x, z, ry }]
// ('site': out at a job that wants it; 'yard': left standing somewhere, he fetches it home)

const HEAVY_GOODS = {
  hydrant: { re: /\b(fire )?hydrants?\b/i, not: /frost|yard|wrench|key|hose|sign/i, kg: 170 },
  barrel: { re: /\b(barrels?|casks?|kegs?)\b/i, not: /\bgun\b|rain ?barrel|\boil\b|fuel|drum|pump|washer|tap\b|stave|lure|racing/i, kg: 50 },
  netwrap: { re: /\b(bale )?net ?wrap\b/i, not: /baler/i, kg: 33 },
  // (BUG-175; a 125 cu ft steel cylinder: 58 to 64 lb empty, Airgas, Matheson, Norris, and 13 lb of argon in it. A bundle: est.)
  cylinder: { re: /\b(argon|co2|c25|oxygen|acetylene|nitrogen|helium|shielding)\b.*\bcylinder\b|\bcylinder of\b.*\b(argon|co2|oxygen|acetylene|nitrogen|helium|gas)\b/i, not: /\b(cart|rack|regulator|wrench|cage|key|empty|hose|strap|chain)\b/i, kg: 33, by: 'cylindercart' },
  stock: { re: /^a bundle of .*\bstock\b/i, not: /\brack\b/i, kg: 45, by: 'handtruck' }
};
const HEAVY_NOT = /\b(toy|mini|miniature|model|parts|kit|plush|poster|picture|painting|photo|book|sticker|sculpture|statue|costume|lamp|mug|blueprint|plans?)\b/i;
// By the piece: [what it is, kg each, how it is stacked]. `n` is the number in front of its name ("40 cedar decking boards").
// Sizes in metres; weights from the size and the usual density (cedar 380 kg/m3, treated pine 550, plywood 600, aluminium
// 2700, glass 2500, steel 7850), a bag, block or bundle by what its name or the trade says.
const HEAVY_STACKS = [
  [/decking boards?/i, 5.1, { l: 3, w: 0.14, t: 0.032, c: 0xb4653a, m: 'wood' }], [/siding boards?/i, 3.7, { l: 3.6, w: 0.14, t: 0.019, c: 0xb4653a, m: 'wood' }],
  [/2x6 studs?/i, 7.1, { l: 2.44, w: 0.14, t: 0.038, c: 0xa7a06a, m: 'wood' }], [/sheets? of plywood/i, 22.7, { l: 2.44, w: 1.22, t: 0.0127, c: 0xd9b27c, m: 'wood' }],
  [/aluminium sheet panels?/i, 16, { l: 2.44, w: 1.22, t: 0.002, c: 0xc9ced4, m: 'metal' }], [/steel tube lengths?/i, 10.6, { l: 2.4, w: 0.05, t: 0.05, c: 0x7d858d, m: 'metal' }],
  [/lengths? of rebar/i, 4.7, { l: 6, w: 0.016, t: 0.016, c: 0x6b4a3a, m: 'metal' }], [/pilings?/i, 68, { l: 3.6, w: 0.2, t: 0.2, c: 0x8a8455, m: 'wood', round: true }],
  [/railing sections?/i, 15, { l: 1.5, w: 1.0, t: 0.04, c: 0x8f979f, m: 'metal' }], [/grating panels?/i, 24, { l: 1, w: 0.8, t: 0.03, c: 0x9aa1a8, m: 'metal' }],
  [/edge girders?/i, 675, { l: 16, w: 0.15, t: 0.3, c: 0x7a3b2e, m: 'metal' }], [/tempered glass panels?/i, 30, { l: 1.2, w: 1.0, t: 0.01, c: 0xa9cfd0, m: 'glass' }],
  [/bags? of concrete( mix)?/i, 36.3, { l: 0.6, w: 0.4, t: 0.12, c: 0xb9b2a3, m: 'paper' }], [/concrete blocks?/i, 17, { l: 0.39, w: 0.19, t: 0.19, c: 0x9c9a94, m: 'stone' }],
  [/bundles? of asphalt( roof)? shingles/i, 29, { l: 1.0, w: 0.34, t: 0.09, c: 0x3b3d41, m: 'stone' }]
];
// One piece that is over 25 kg by itself: [what, not, kg, 'pallet' when it is too big or too flat for the hand truck]
// (household things by their usual shipping weight, est.; a drum is 200 L and full)
const HEAVY_ONES = [
  [/\bdrum of\b|\b20[05] ?L drum\b/i, /empty/i, 180], [/steel columns?/i, null, 400, 'pallet'], [/observatory door/i, null, 60, 'pallet'], [/stock tank/i, /float|heater|plug/i, 65, 'pallet'],
  [/\banvil\b/i, null, 60], [/\bsafe\b(?!ty)/i, /food|dishwasher|oven|microwave|kid|pet|\bsafe (cracking|deposit)/i, 90], [/\b(upright |grand )?piano\b/i, /stool|bench|sheet|music|keyboard|digital|toy|lamp/i, 230, 'pallet'],
  [/\b(refrigerator|fridge|chest freezer)\b/i, /magnet|filter|bulb|thermometer/i, 85], [/\b(washing machine|tumble dryer|dishwasher)\b/i, /tablet|pod|hose|filter|detergent/i, 70],
  [/\bwood ?stove\b|\bcast.?iron (stove|bath ?tub)\b/i, /fan|glove|thermometer|polish|gasket/i, 130, 'pallet'], [/\b(sofa|couch|loveseat)\b/i, /cover|cushion|pillow|throw|blanket/i, 55, 'pallet'],
  [/\b(engine block|crate engine)\b/i, null, 120, 'pallet'], [/\bmillstone\b/i, null, 110, 'pallet'], [/\b(pool|billiards?) table\b/i, /cover|brush|felt|chalk|light/i, 300, 'pallet'],
  [/\b(arcade (machine|cabinet)|jukebox|vending machine|pinball machine)\b/i, /token|key/i, 120], [/\btreadmill\b/i, /mat|belt|lubricant/i, 90, 'pallet']
];
const HEAVY_LIMIT = 25, HEAVY_TRUCK_MAX = 600, HEAVY_LONG_MAX = 3.7;    // kg in his arms; kg and metres on the pallet truck
function heavyCount(name) { const m = String(name).match(/^\s*(\d[\d,]*)\s+\D/); return m ? Number(m[1].replace(/,/g, '')) || 1 : 1; }
// What a thing weighs, as far as its name says: { kg, stack, n, by }, or null when nothing says it is heavy
function heavyWeigh(name) {
      const n = String(name || ''), k = heavyNamed(n);
      if (k) return { kg: HEAVY_GOODS[k].kg, by: HEAVY_GOODS[k].by || 'handtruck', key: k };
      const s = HEAVY_STACKS.find(q => q[0].test(n));
      if (s) {
        // ("bags" or "boards" with no number: an armful)
        const count = heavyCount(n), kg = s[1] * count;
        return { kg, n: count, stack: s[2], by: 'pallettruck' };
      }
      const o = HEAVY_ONES.find(q => q[0].test(n) && !(q[1] && q[1].test(n)));
      if (o) return { kg: o[2], by: o[3] === 'pallet' ? 'pallettruck' : 'handtruck' };
      const u = n.match(/\b(\d+(?:\.\d+)?) ?(kg|lbs?)\b(?! ?\/|\w)/i), kg = u && !/capacity|rated|scale|crane|hoist|jack|test|line|winch|strap/i.test(n) ? Number(u[1]) * (/^lb/i.test(u[2]) ? 0.4536 : 1) * heavyCount(n) : 0;
      return kg > HEAVY_LIMIT ? { kg, by: 'pallettruck' } : null;
    }
const HEAVY_BACK = 0.195, HEAVY_FORK = 0.62, HEAVY_LIFT = 0.115, HEAVY_ENTRY = 0.037;   // (metres; HEAVY_FORK: where a pallet begins ahead of the grips; its forks rise HEAVY_LIFT and touch it after HEAVY_ENTRY)
const HEAVY_PLATE = 0.006;      // metres: the front of the truck's frame, how thick its plate is
const HEAVY_GAP = 1.0;                              // units: he stands the truck up this far short of it
// (in a row beside the lane behind the Storehouse: he comes up to them from the lane, facing south)
const HEAVY_HOME = Array.from({ length: 21 }, (_, i) => 9.4 - i * 1.6).map(x => ({ x, z: -24.2, ry: 0 }));
// (the pallet yard: three rows in the meadow north of the lane, with room in front of each for him and the long truck)
const HEAVY_PALLETS = Array.from({ length: 21 }, (_, i) => ({ x: -6.4 - (i % 7) * 2.6, z: -45 - Math.floor(i / 7) * 13, ry: Math.PI }));
// (beside the start of Workshop Road, on its shore side: clear of the forklift's way to the crate pad, the bays and the tools that wait there, BUG-223)
const HEAVY_POST = [31.4, 33.0, 34.6, 36.2].map(x => ({ x, z: 10.0, ry: 0 }));
// (a pallet: at the far edge of the Post Office's yard, by Workshop Road, as near as a delivery truck gets to it: clear of the
// bays, the forklift's way, the Town bypass and the hangar's doors; he comes to it from the road)
const HEAVY_POST_PALLETS = [{ x: 43.5, z: -2, ry: Math.PI }];
const heavyThings = [];                             // { rec, key, group, w, d (metres), obstacles }

// The key of one that is never in his arms: its own kind (HEAVY_GOODS), or 'goods' for any other over 25 kg
const heavyKeys = new Map();
// (a compactor or a bin goes on its own wheels, js/pushtools.js)
function heavyKey(name) {
      const n = String(name || '');
      if (!heavyKeys.has(n)) {
        if (heavyKeys.size > 3000) heavyKeys.clear();
        const w = n && !HEAVY_NOT.test(n) && !(typeof vehicleTypeFor === 'function' && vehicleTypeFor(n)) && !(typeof choreToolOf === 'function' && choreToolOf(n)) && !heavyWheeled(n) ? heavyWeigh(n) : null;
        heavyKeys.set(n, w && w.kg > HEAVY_LIMIT ? w.key || 'goods' : null);
      }
      return heavyKeys.get(n);
    }
function heavyWheeled(n) { return Object.values(PUSH_TOOLS).some(T => T.re.test(n)); }
function heavyNamed(n) {
      return Object.keys(HEAVY_GOODS).find(k => HEAVY_GOODS[k].re.test(n) && !HEAVY_GOODS[k].not.test(n)) || null;
    }
function heavyState() { return Array.isArray(state.heavyGoods) ? state.heavyGoods : (state.heavyGoods = []); }
function heavyBy(r) { const w = heavyWeigh(r.name); return w ? w.by : 'handtruck'; }
// (what a weld needs of it stands in the welding studio meanwhile, js/welding.js weldGasReady: at 'studio')
function heavyRow(r) { return heavyBy(r) === 'pallettruck' ? 'pallets' : 'yard'; }
function heavyHomes(r) { return heavyRow(r) === 'pallets' ? HEAVY_PALLETS : HEAVY_HOME; }
function heavyPosts(r) { return heavyRow(r) === 'pallets' ? HEAVY_POST_PALLETS : HEAVY_POST; }
const HEAVY_TRUCK_NAMES = { handtruck: 'hand truck', pallettruck: 'pallet truck', cylindercart: 'cylinder cart' };
// The machines standing on the welding wing's floor, in his way while he pushes something in there (they are no obstacles outdoors)
let heavyWingObs = [];
function heavyWing(on) {
      if (heavyWingObs.length) { worldObstacles = worldObstacles.filter(o => !heavyWingObs.includes(o)); obstacleVersion++; heavyWingObs = []; }
      if (!on || typeof wsObstacles !== 'function' || typeof wsGroup === 'undefined' || !wsGroup) return;
      const S = WORKSHOP_SITE, W = WS_WING;
      heavyWingObs = wsObstacles(1).filter(c => !c.lift && Math.abs(c.x - W.x) < W.w / 2 && Math.abs(c.z - W.z) < W.d / 2).map(c => ({ x: S.x + c.x, z: S.z + c.z, r: c.r, heavyWing: true }));
      if (heavyWingObs.length) addObstacle(heavyWingObs);
    }
function heavyOwned() {
      const all = [...state.toolInventory, ...state.toys.map(t => t && t.name), ...state.belongings.map(b => b && b.name)].filter(n => typeof n === 'string' && heavyKey(n));
      // (copies he keeps at a Workshop machine, or that wait on the forklift's skid, are drawn there)
      const rig = state.weldSetup && String(state.weldSetup.cylinder || '').toLowerCase(), there = new Map(), skids = typeof wsSkidRecs === 'function' && state.workshop ? wsSkidRecs() : [];
      return all.filter(n => {
        const k = n.toLowerCase();
        if (!there.has(k)) there.set(k, (typeof keptInWorkshop === 'function' && state.workshop ? Number(keptInWorkshop(n)) || 0 : 0) + skids.filter(r => r && String(r.name).toLowerCase() === k).length + (rig === k ? 1 : 0));   // (and the cylinder on the welder's own rack)
        const left = there.get(k);
        if (left > 0) there.set(k, left - 1);
        return left <= 0;
      });
    }
function heavyFree(list, field, by) { const taken = heavyState().filter(r => r && (!by || heavyRow(r) === by)).map(r => r[field]); return list.findIndex((p, i) => !taken.includes(i)); }
// With every place there taken it is still with the post (r.wait): it comes when one is free, in its turn, while he is away and nobody
// looks at the place (after three minutes all the same).
// Too much for his truck (over 600 kg or 3.7 m, heavyMoves): the post truck takes it all the way, to its row in the pallet yard or
// to the site it is for, and it is still with the post until then. It is set down there only while he is away and the place is not
// in the picture, however long that takes (BUG-241); a game read again has it there.
function heavyUnseen(P) { return Math.hypot(state.botPos.x - P.x, state.botPos.z - P.z) > 20 && (typeof farmHaulBoxUnseen !== 'function' || farmHaulBoxUnseen([P], 4, 3, true)); }
function heavyBigPlace(r, fresh) {
      const w = heavyLongOne(r.name) ? heavySiteOf(r.name) : null;
      if (w && fresh && !heavyUnseen(w)) return { x: w.x, z: w.z };           // (not now: no need to look for a clear spot)
      if (!w) return { at: 'home', ...heavyHomes(r)[r.home] };
      const i = heavyState().indexOf(r), d = heavyWeigh(r.name).stack.l;
      return { at: 'site', ...(heavySpotNear({ by: 'pallettruck', w: 1, d }, w.x, w.z) || { x: w.x + 2.5 + (i % 3) * 2.2, z: w.z + 2, ry: 0 }) };
    }
const heavyRoom = {};                               // by row: since when a place has been free for one that waits
function heavyComesNow(row, P) {
      if (typeof heavyRoom[row] !== 'number') heavyRoom[row] = performance.now();
      return heavyUnseen(P) || performance.now() - heavyRoom[row] > 180000;
    }
// One of this name that is still with the post, or undefined
function heavyWaits(name) { const n = String(name).toLowerCase(); return heavyState().find(r => r && r.at === 'post' && !Number.isInteger(r.post) && r.name.toLowerCase() === n); }
// One record for each he owns. New ones: at home when an older save is read, else by the Post Office.
function heavyMatch(fresh) {
      const queue = {};                             // rows in which one waits: nobody goes before it
      const S = heavyState(), left = heavyOwned();
      for (let i = S.length - 1; i >= 0; i--) {
        const k = S[i] ? left.indexOf(S[i].name) : -1;
        if (k < 0) S.splice(i, 1); else left.splice(k, 1);
      }
      for (const name of left) S.push({ name, at: fresh ? 'post' : 'home' });
      // (an older save: what he had carried out to a big build's site stands there; steel too long for him is set down there)
      const out = typeof megaItemsAtSite === 'function' ? megaItemsAtSite() : [];
      for (const r of S) if (r.at !== 'site' && ((!fresh && r.at === 'home' && out.includes(r.name) && heavyMoves(r)) || (!fresh && left.includes(r.name) && heavyLongOne(r.name)))) {
        const w = heavySiteOf(r.name), i = S.indexOf(r);
        if (w) Object.assign(r, { at: 'site', x: w.x + 2.5 + (i % 3) * 2.2, z: w.z + 2, ry: 0 });
      }
      for (const r of S) {
        const homes = heavyHomes(r), by = heavyRow(r);
        if (r.gone) { const w = heavyWeigh(r.name); Object.assign(r, { at: 'home', ox: r.x, oz: r.z, ory: 0, out: w && w.n || 0 }); delete r.gone; if (!r.out || ![r.ox, r.oz].every(Number.isFinite)) ['out', 'ox', 'oz', 'ory'].forEach(k => delete r[k]); }   // (a save from before)
        if (!Number.isInteger(r.home) || !homes[r.home] || S.some(q => q !== r && q.home === r.home && S.indexOf(q) < S.indexOf(r) && heavyRow(q) === by)) { delete r.home; r.home = heavyFree(homes, 'home', by); if (r.home < 0) { delete r.home; continue; } }
        const posts = heavyPosts(r);
        if (!heavyMoves(r) && (r.at === 'post' || r.going)) {                   // (too much for one trip of his truck)
          const P = heavyBigPlace(r, fresh);
          if (fresh && !(heavyUnseen(P) && (r.at === 'post' || heavyUnseen(r)))) {
            if (r.at === 'post') { r.wait = true; delete r.post; delete r.x; delete r.z; }
            continue;
          }
          delete r.wait; delete r.post; delete r.going;
          Object.assign(r, P);
          const H = heavyThings.find(q => q.rec === r);
          if (H && H.group.parent) { heavyObstacle(H, false); heavyStand(H); heavyObstacle(H, true); }
        }
        if (r.at !== 'post') { delete r.post; delete r.wait; }
        else if (!posts[r.post]) {
          const k = queue[by] ? -1 : heavyFree(posts, 'post', by);
          delete r.post;
          if (k < 0 && !queue[by]) delete heavyRoom[by];
          if (k < 0 || (r.wait && fresh && !heavyComesNow(by, posts[k]))) { r.wait = queue[by] = true; delete r.x; delete r.z; continue; }
          r.post = k; delete r.wait; delete heavyRoom[by];
        }
        const P = r.at === 'home' ? homes[r.home] : r.at === 'post' ? posts[r.post] : [r.x, r.z, r.ry].every(Number.isFinite) ? r : Object.assign(r, { at: 'home' }, homes[r.home]);
        if (P) Object.assign(r, { x: P.x, z: P.z, ry: P.ry });
      }
    }
function heavyShown(r) { return Number.isInteger(r.home) && (r.at !== 'post' || Number.isInteger(r.post)); }
function heavyObstacle(H, on) {
      if (H.obstacles.length) {
        worldObstacles = worldObstacles.filter(o => !H.obstacles.includes(o));
        obstacleVersion++;
        H.obstacles = [];
      }
      if (!on) return;
      const p = H.group.position;
      H.obstacles = [obstacleBox(p.x, p.z, H.w / 2 * PUSH_U, H.d / 2 * PUSH_U, { rot: H.rec.ry, heavy: H.key })];
      addObstacle(H.obstacles);
    }
function heavyStand(H) { const r = H.rec, L = heavyLie(H, r.x, r.z, r.ry); H.group.position.copy(L.p); H.group.quaternion.copy(L.q); }
// How it lies at (x, z) facing ry: flat things on the slope there, borne by the highest ground under them, so that no corner
// is in the ground (BUG-174); what stands on its end stays upright. { p, q }
function heavyLie(H, x, z, ry) {
      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), s = Math.sin(ry), c = Math.cos(ry), flat = H.by === 'pallettruck', at = [];
      for (let i = -2; i <= 2; i++) for (let k = -4; k <= 4; k++) { const u = i / 4 * H.w * PUSH_U, v = k / 8 * H.d * PUSH_U; at.push([u, v, pushGround(x + c * u + s * v, z - s * u + c * v)]); }
      // (the plane through them: its middle, its rise to the side and its rise ahead)
      const mean = at.reduce((n, p) => n + p[2], 0) / at.length, rise = j => (flat ? at.reduce((n, p) => n + p[j] * p[2], 0) / at.reduce((n, p) => n + p[j] * p[j], 0) : 0), b = rise(0), a = rise(1);
      const Z = new THREE.Vector3(s, a, c).normalize(), X = new THREE.Vector3(c, b, -s), Y = Z.clone().cross(X).normalize();
      if (flat) q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X.copy(Y).cross(Z), Y, Z));
      const up = flat ? Math.max(...at.map(p => p[2] - mean - b * p[0] - a * p[1])) : pushGround(x, z) - mean;
      return { p: new THREE.Vector3(x, mean + up, z), q };
    }
// A stack of real-size pieces: boards side by side and course on course, sheets flat, bags and blocks in rows. One mesh for all.
function heavyStackModel(W) {
      const T = W.stack, U = PUSH_U, n = Math.max(1, W.n), flat = T.w >= 0.75, gap = flat ? 0.002 : 0.006;
      const wide = flat ? 1 : Math.max(1, Math.min(n, W.across || 99, Math.floor(0.9 / (T.w + gap)))), deep = T.l < 0.75 ? Math.max(1, Math.floor(1.2 / (T.l + gap))) : 1;
      // (no taller than 1.3 m: what a full pallet more would hold stands there as one full stack)
      const most = Math.max(1, Math.floor(1.3 / (T.t + 0.0005))) * wide * deep, m = Math.min(n, most);
      const geo = T.round ? new THREE.CylinderGeometry(T.w / 2 * U, T.w / 2 * U, T.l * U, 14).rotateX(Math.PI / 2) : new THREE.BoxGeometry(T.w * U, T.t * U, T.l * U);
      const mat = new THREE.MeshStandardMaterial({ color: T.c, roughness: T.m === 'metal' ? 0.42 : T.m === 'glass' ? 0.08 : 0.85, metalness: T.m === 'metal' ? 0.75 : 0, transparent: T.m === 'glass', opacity: T.m === 'glass' ? 0.55 : 1 });
      if (typeof finishMaterial === 'function' && (T.m === 'wood' || T.m === 'stone')) try { finishMaterial(mat, T.m); } catch (e) {}
      const mesh = new THREE.InstancedMesh(geo, mat, m), M4 = new THREE.Matrix4(), col = new THREE.Color();
      for (let i = 0; i < m; i++) {
        const c = Math.floor(i / (wide * deep)), a = i % wide, b = Math.floor(i / wide) % deep, off = ((i * 37) % 11 - 5) * 0.0012;
        M4.makeTranslation((a - (Math.min(wide, m) - 1) / 2) * (T.w + gap) * U, (T.t / 2 + c * (T.t + 0.0005)) * U, ((b - (deep - 1) / 2) * (T.l + gap) + off) * U);
        mesh.setMatrixAt(i, M4);
        mesh.setColorAt(i, col.setScalar(0.9 + ((i * 53) % 17) / 85));
      }
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.computeBoundingBox(); mesh.computeBoundingSphere();
      mesh.userData.all = m;
      const g = new THREE.Group();
      g.add(mesh);
      return g;
    }
// Wooden pallets under a load w x d metres: as many 1.2 m ones in a row as it is long, their openings to the forks
function heavyPallet(w, d) {
      const n = Math.max(1, Math.round((d - 0.1) / 1.2)), wide = w > 0.95 ? 1.2 : 0.8, L = Math.max(n * 1.2 + (n - 1) * 0.02, Math.min(d - 0.1, 3.6)), boxes = [], g = new THREE.Group();
      for (let i = 0; i < n; i++) {
        const z0 = n === 1 ? 0 : -L / 2 + 0.6 + i * (L - 1.2) / (n - 1);
        for (let k = 0; k < 7; k++) boxes.push([wide, 0.022, 0.12, 0, 0.133, z0 - 0.54 + k * 0.18]);
        for (const x of [-wide / 2 + 0.05, 0, wide / 2 - 0.05]) boxes.push([0.10 * (x ? 1 : 0.8), 0.122, 1.2, x, 0.061, z0]);
      }
      const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xb58d5a, roughness: 0.9 }), boxes.length), M4 = new THREE.Matrix4();
      boxes.forEach((b, i) => mesh.setMatrixAt(i, M4.makeScale(b[0], b[1], b[2]).setPosition(b[3], b[4], b[5])));
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.computeBoundingBox(); mesh.computeBoundingSphere();
      g.scale.setScalar(PUSH_U);
      g.add(mesh);
      g.userData.w = wide; g.userData.d = L;
      return g;
    }
// A bundle of metal in 4 ft lengths, strapped at both ends: square tube, angle and flat bar round a strip of plate. Lies along z
function heavyBundle(name) {
      const U = PUSH_U, g = new THREE.Group(), L = 1.22, mat = new THREE.MeshStandardMaterial({ color: /alumin/i.test(name) ? 0xc6cbd0 : /stainless/i.test(name) ? 0xaab0b6 : 0x5f646b, roughness: /mild/i.test(name) ? 0.6 : 0.32, metalness: 0.8 });
      const box = (w, h, x, y, l = L) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w * U, h * U, l * U), mat); m.position.set(x * U, y * U, (L - l) / 2 * U); m.castShadow = true; g.add(m); };
      for (let i = 0; i < 4; i++) box(0.036, 0.036, -0.057 + i * 0.038, 0.018);
      for (let i = 0; i < 3; i++) { box(0.038, 0.004, -0.045 + i * 0.045, 0.040, L - 0.03 * i); box(0.004, 0.034, -0.062 + i * 0.045, 0.057, L - 0.03 * i); }
      box(0.15, 0.006, 0, 0.078); box(0.05, 0.006, -0.04, 0.084); box(0.05, 0.006, 0.03, 0.084, L - 0.05);
      const band = new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.5, metalness: 0.4 });
      for (const z of [-0.42, 0.42]) for (const [w, h, x, y] of [[0.158, 0.0015, 0, 0.0878], [0.158, 0.0015, 0, 0.0005], [0.0015, 0.088, -0.0785, 0.044], [0.0015, 0.088, 0.0785, 0.044]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w * U, h * U, 0.019 * U), band); m.position.set(x * U, y * U, z * U); g.add(m); }
      return g;
    }
async function heavyBuild(rec) {
      const H = { rec, key: heavyKey(rec.name), by: heavyBy(rec), group: new THREE.Group(), w: 0.4, d: 0.4, obstacles: [] };
      heavyThings.push(H);
      H.group.name = 'heavy:' + H.key;
      if (H.key !== 'cylinder' && H.key !== 'stock' && typeof preloadRealModel === 'function') await preloadRealModel(rec.name).catch(() => null);
      if (!heavyThings.includes(H)) return;
      const W = heavyWeigh(rec.name), item = H.key === 'cylinder' ? new THREE.Group().add(buildWeldCylinderModel(rec.name)) : H.key === 'stock' ? heavyBundle(rec.name) : W && W.stack ? heavyStackModel({ ...W, n: heavyLoadOf(rec.name) || W.n }) : lifeSize(buildItemModel3D(rec.name, { label: false }));
      for (let i = 0; i < 100 && item.userData.realModelPending; i++) await sleep(50);
      if (!heavyThings.includes(H)) return;
      let box = new THREE.Box3().setFromObject(item, true), s = box.getSize(new THREE.Vector3());
      if (H.by === 'pallettruck') { if (s.x > s.z * 1.05) item.rotation.y = Math.PI / 2; }                          // (long side along the forks)
      else if (s.x > s.y * 1.3) item.rotation.z = Math.PI / 2; else if (s.z > s.y * 1.3) item.rotation.x = Math.PI / 2;    // (a roll stands on its end)
      box = new THREE.Box3().setFromObject(item, true);
      s = box.getSize(s);
      item.position.x -= (box.min.x + box.max.x) / 2; item.position.z -= (box.min.z + box.max.z) / 2; item.position.y -= box.min.y;
      H.w = s.x / PUSH_U; H.d = s.z / PUSH_U;
      H.group.add(item);
      if (W && W.stack) H.stack = item.children[0];
      if (H.by === 'pallettruck') {
        const pal = heavyPallet(H.w, H.d);
        item.position.y += 0.144 * PUSH_U;
        H.w = Math.max(H.w, pal.userData.w); H.d = Math.max(H.d, pal.userData.d);
        H.group.add(pal);
      }
      if (typeof chunkDynamic !== 'undefined' && chunkDynamic.add) chunkDynamic.add(H.group);
      const M = pushTools[H.by];
      if (rec.at === 'truck' && M && !M.goods && !M.held) { heavyLoad(M, H, false); return; }
      if (rec.at === 'truck') rec.at = 'yard';
      scene.add(H.group);
      heavyStand(H);
      heavyObstacle(H, true);
      if (rec.out) heavyShowLeft(H);
    }
function heavySync(fresh = true) {
      if (typeof pushTools === 'undefined' || !pushTools.handtruck || !pushTools.pallettruck) return;
      if (state.unstoredItems.some(heavyKey)) state.unstoredItems = state.unstoredItems.filter(n => !heavyKey(n));
      heavyMatch(fresh);
      const S = heavyState();
      for (let i = heavyThings.length - 1; i >= 0; i--) {
        const H = heavyThings[i];
        if (S.includes(H.rec)) continue;
        // (used up or given away; or the save was read again: its new record takes the thing over)
        const twin = S.find(r => r.name === H.rec.name && r.at === H.rec.at && !heavyThings.some(q => q.rec === r));
        if (twin) { H.rec = twin; continue; }
        heavyObstacle(H, false);
        if (H.far) scene.remove(H.far);
        for (const k of HEAVY_TRUCKS) if (pushTools[k].goods === H) heavyUnload(pushTools[k]);
        if (H.group.parent) H.group.parent.remove(H.group);
        heavyThings.splice(i, 1);
      }
      for (const r of S) if (heavyShown(r) && !heavyThings.some(H => H.rec === r)) heavyBuild(r).catch(e => console.warn('heavy goods', e));
      // (taken out to a job that is over, or never got done: it stands there until he fetches it home)
      if (keloIsFree() && !state.isBusy && !state.isPracticing) {
        const wanted = typeof megaItemsAtSite === 'function' ? megaItemsAtSite() : [];
        for (const r of S) if (!wanted.includes(r.name)) {
          if (r.at === 'site') r.at = 'yard';
          if (r.out && !r.back) { r.back = true; const H = heavyThings.find(q => q.rec === r); if (H) heavyShowLeft(H); }
        }
      }
      if (S.some(r => heavyAway(r))) heavySoon();
    }

const HEAVY_TRUCKS = ['handtruck', 'pallettruck', 'cylindercart'];
// One he has to fetch home. (What is too heavy or too long for the pallet truck stays where it was set down.)
function heavyAway(r) { return r.out ? Boolean(r.back) : !['home', 'site', 'studio'].includes(r.at) && heavyShown(r) && heavyMoves(r); }
function heavyMoves(r) { const w = heavyWeigh(r.name); return !w || (w.kg <= HEAVY_TRUCK_MAX && !(w.stack && w.stack.l > HEAVY_LONG_MAX)); }

// --- On the truck ---------------------------------------------------------------------------------------------
// Where it stands on the plate, leaning on the frame, in the truck's own tilting frame (metres)
function heavyFront(H) { return H.by === 'pallettruck' ? HEAVY_FORK : HEAVY_BACK; }
function heavyGap(H) { return H.by === 'pallettruck' ? 2.4 * PUSH_U : HEAVY_GAP; }       // units: the forks all the way out, and clear of it
function heavySeat(M, H) { const T = PUSH_TOOLS[H.by]; return new THREE.Vector3(0, (H.by === 'pallettruck' ? HEAVY_LIFT - HEAVY_ENTRY : HEAVY_PLATE) - T.axle[0], heavyFront(H) + H.d / 2 - T.axle[1]); }
// The truck with it on: as wide and as long as the two are together
function heavyTool(H) {
      const T = PUSH_TOOLS[H.by], load = heavyFront(H) + H.d - T.axle[1], s = Math.sin(-(T.tilt || 0)), c = Math.cos(T.tilt || 0);
      return { ...T, wide: Math.max(T.wide, H.w), long: Math.max(T.long, (T.grip[1] - T.axle[0]) * s + T.axle[1] * c + load * c + T.axle[0] * s), turn: H.by === 'pallettruck' ? 1.0 : 1.4, pace: H.by === 'pallettruck' ? 0.4 : 0.5 };
    }
function heavyLoad(M, H, ease = true) {
      M.tilt.updateWorldMatrix(true, false);
      heavyObstacle(H, false);
      M.goods = H; H.rec.at = 'truck';
      const seat = heavySeat(M, H);
      M.tool = heavyTool(H);
      if (ease && H.group.parent) M.tilt.attach(H.group);
      else { M.tilt.add(H.group); H.group.scale.setScalar(1 / PUSH_U); H.group.position.copy(seat); H.group.quaternion.identity(); heavyForks(M, 1); pushObstacle(M, true); }
      return seat;
    }
// The cart's chain round the cylinder that stands on it
function heavyChain(M) { const c = M.model && M.key === 'cylindercart' && (M.chain || (M.chain = M.model.getObjectByName('chain'))); if (c) c.visible = Boolean(M.goods); }
function heavyUnload(M) { M.goods = null; heavyChain(M); M.tool = PUSH_TOOLS[M.key]; if (!M.held) heavyForks(M, 0); }
// The pallet truck's forks pumped up (k 1) or let down (0)
function heavyForks(M, k) {
      if (M.key !== 'pallettruck' || !M.model) return;
      const f = M.fork || (M.fork = M.model.getObjectByName('fork'));
      if (f) f.position.y = HEAVY_LIFT * k;
    }
// Up or down with the pallet on them: the goods follow from where the forks touch
async function heavyPump(M, H, seat, up) {
      const y1 = seat.y, y0 = y1 - (HEAVY_LIFT - HEAVY_ENTRY), g = H.group, from = g.position.clone(), q0 = g.quaternion.clone(), qi = new THREE.Quaternion();
      await keloTween(1800, k => {
        const e = up ? k : 1 - k, l = HEAVY_LIFT * e, a = smoothstep(Math.min(1, k * 2));
        heavyForks(M, e);
        if (up) { g.position.x = from.x + (seat.x - from.x) * a; g.position.z = from.z + (seat.z - from.z) * a; g.quaternion.slerpQuaternions(q0, qi, a); }
        g.position.y = up ? Math.max(from.y + (y0 - from.y) * a, y0 + l - HEAVY_ENTRY) : y0 + Math.max(0, l - HEAVY_ENTRY);
      });
    }
async function heavyEase(group, p1, q1, ms = 450) {
      const p0 = group.position.clone(), q0 = group.quaternion.clone();
      await keloTween(ms, k => { group.position.lerpVectors(p0, p1, smoothstep(k)); group.quaternion.slerpQuaternions(q0, q1, smoothstep(k)); });
    }
// The spot under the truck's grips when it stands with its plate under a thing that stands at P
function heavyDock(H, P) { const d = (heavyFront(H) + H.d / 2) * PUSH_U; return { x: P.x - Math.sin(P.ry) * d, z: P.z - Math.cos(P.ry) * d, ry: P.ry }; }
function heavyBehind(P, d) { return { x: P.x - Math.sin(P.ry) * d, z: P.z - Math.cos(P.ry) * d, ry: P.ry }; }
// (`next`: where it goes from here, { x, z, ry }: he looks for the way while he pumps)
async function heavyPick(H, next = null) {
      const M = pushHeld, D = heavyDock(H, H.rec);
      if (!(await pushParkAt(heavyBehind(D, heavyGap(H)))) || pushHeld !== M) return false;
      heavyObstacle(H, false);
      // (measured from where the truck really stands: the last bit up to it is exactly as long as it takes)
      const at = pushSpotOf(M), go = (D.x - at.x) * Math.sin(M.ry) + (D.z - at.z) * Math.cos(M.ry), side = Math.abs((D.x - at.x) * Math.cos(M.ry) - (D.z - at.z) * Math.sin(M.ry));
      if (side > 0.25 || go < 0.2 || go > heavyGap(H) + 1 || !(await pushStraight(go)) || pushHeld !== M) { heavyObstacle(H, true); return false; }
      await sleep(250);
      if (pushHeld !== M) { heavyObstacle(H, true); return false; }
      const seat = heavyLoad(M, H);
      if (H.by === 'pallettruck') { if (next) pushRouteAhead(pushParkSpot(heavyDock(H, next))); await heavyPump(M, H, seat, true); return pushHeld === M; }
      await heavyEase(H.group, seat, new THREE.Quaternion(), 350);
      return pushLean(false);
    }
async function heavySetDown(P, at = 'home') {
      const M = pushHeld, H = M.goods;
      if (!(await pushParkAt(heavyDock(H, P))) || pushHeld !== M) return false;
      // (something walked him off on the way: it stays on the truck, never let down somewhere else)
      const D = heavyDock(H, P), now = pushSpotOf(M);
      if (Math.hypot(now.x - D.x, now.z - D.z) > 0.6) return false;
      await sleep(250);
      if (H.by === 'pallettruck') await heavyPump(M, H, heavySeat(M, H), false);
      if (pushHeld !== M) return false;
      H.group.updateWorldMatrix(true, false);
      scene.attach(H.group);
      const p = H.group.position, yaw = M.ry;
      Object.assign(H.rec, { at: Math.hypot(p.x - P.x, p.z - P.z) < 0.4 || at === 'site' || at === 'studio' ? at : 'yard', x: p.x, z: p.z, ry: yaw });
      heavyUnload(M);
      const L = heavyLie(H, p.x, p.z, yaw);
      await heavyEase(H.group, L.p, L.q, 350);
      // the plate drawn out from under it, then back on its wheels
      const out = await pushStraight(-heavyGap(H));
      heavyObstacle(H, true);
      return out && pushHeld === M && pushLean(false);
    }

// Places near (x, z) to set it down, with room behind each for him and the truck: the nearest first, the way he comes from `p`
function heavySpotNear(H, x, z) { for (const P of heavySpotsNear(H, x, z, 1)) if (P) return P; return null; }
const HEAVY_NEAR = 14.5;                             // units: as far from the work as it may stand
// (one after the other: null between them, so that nobody has to wait for all of them in one frame)
function* heavySpotsNear(H, x, z, most, p = state.botPos) {
      const len = (heavyFront(H) + H.d) * PUSH_U + heavyGap(H) + 1.2, half = Math.max(H.w, 0.6) / 2 * PUSH_U + 0.25, come = Math.atan2(x - p.x, z - p.z);
      let found = 0;
      for (const r of [0, 1.5, 3, 4.5, 6, 8, 11, 14]) for (let a = 0; a < (r ? 8 : 1); a++) { let here = 0; for (const t of [0, 0.79, -0.79, 1.57, -1.57]) {
        const P = { x: x + Math.sin(a * 0.785) * r, z: z + Math.cos(a * 0.785) * r, ry: come + t };
        if (most > 1 && here >= 2) break;                  // (no more than two ways to face in one place)
        let ok = true;
        for (let d = -len; ok && d <= H.d / 2 * PUSH_U + 0.2; d += 0.6) for (const e of [-half, 0, half]) {
          const qx = P.x + Math.sin(P.ry) * d + Math.cos(P.ry) * e, qz = P.z + Math.cos(P.ry) * d - Math.sin(P.ry) * e;
          // (nothing is left standing in the forklift's way to the crate pad)
          if (pointBlocked(qx, qz, { x: 999, z: 999 }) || pushGround(qx, qz) < WATER_LEVEL + 0.1 || (d > -H.d / 2 * PUSH_U && onCratePadWay(qx, qz, 0.3)) || Math.abs(pushGround(qx, qz) - pushGround(P.x, P.z)) > 0.5) { ok = false; break; }
        }
        if (ok) { here++; yield P; if (++found >= most) return; } else yield null;
      } }
    }
// The first of them he can really get to with it on his truck, from where it stands now; null when there is none.
// Looked for a few milliseconds at a time, while he fetches the truck.
async function heavyPlaceNear(H, x, z) {
      const from = pushTools[H.by].goods === H ? { ...state.botPos, ry: keloGroup.rotation.y } : heavyBehind(heavyDock(H, H.rec), PUSH_TOOLS[H.by].hold), T = heavyTool(H), gone = [...H.obstacles, ...pushTools[H.by].obstacles];
      let left = 3500;                                    // (milliseconds of thinking)
      let t1 = performance.now();
      for (const P of heavySpotsNear(H, x, z, 24, from)) {
        if (!P) { if (performance.now() - t1 > PUSH_ROUTE.slice) { await keloNextFrame(); t1 = performance.now(); } continue; }
        const D = heavyBehind(heavyDock(H, P), T.hold), plan = pushRoutePlan(T, { x: from.x, z: from.z, h: from.ry }, { x: D.x, z: D.z }, D, gone);
        for (let q = null; !q || !q.done;) {
          const t0 = performance.now();
          do q = plan.next(); while (!q.done && performance.now() - t0 < PUSH_ROUTE.slice);
          left -= performance.now() - t0;
          if (q.done && q.value) return P;
          if (left < 0) return null;
          await keloNextFrame();
        }
        t1 = performance.now();
      }
      return null;
    }
// A job wants one that is still with the post: what takes up its place there he takes to the yard first, then it comes. True once one
// of this name stands somewhere (or he has none that waits)
async function heavyMakeRoom(name) {
      const low = String(name).toLowerCase(), here = () => heavyThings.some(q => q.rec.name.toLowerCase() === low && q.group.parent);
      if (!heavyMoves({ name })) return here();   // (not his to make room for: the post truck brings it to its place)
      for (let i = 0; i < 6 && !here() && heavyWaits(name); i++) {
        const row = heavyRow(heavyWaits(name)), there = () => heavyThings.find(q => q.rec.at === 'post' && heavyRow(q.rec) === row && q.group.parent);
        for (let k = 0; k < 20 && !there(); k++) await sleep(250);   // (its model is still being fetched)
        const first = there(), full = heavyFree(heavyPosts(heavyWaits(name)), 'post', row) < 0;
        if (full) {
          if (!first) return false;
          state.moodTitle = 'Making room at the Post Office';
          state.speechBubble = `The ${name.replace(/^(an?|the|some)\s+/i, '')} can only come when there is room. This one goes to the yard first.`;
          renderAllUI();
          if (!(await heavyPlaceAt(first, heavyHomes(first.rec)[first.rec.home], 'home')) || first.rec.at !== 'home') return false;
        }
        heavySync(true);
        for (let k = 0; k < 60 && !here() && heavyFree(heavyPosts({ name }), 'post', row) >= 0; k++) { await sleep(500); heavySync(true); }
        for (let k = 0; k < 40 && !here() && !heavyWaits(name); k++) await sleep(250);
      }
      return here() || !heavyWaits(name);
    }
// Out to a job with it (from inside another activity): takes the truck, fetches it from where it stands, wheels it to
// (x, z) and sets it down there. Its thing when it stands there; null when he could not (it is never in his arms).
// (hauling: some of it is out there already because he is bringing it there, by forklift; else what is out waits to be brought back)
async function heavyBring(name, x, z, hauling = false) {
      if (!(await heavyMakeRoom(name))) return null;
      const low = String(name).toLowerCase(), same = heavyThings.filter(q => q.rec.name.toLowerCase() === low && q.group.parent), H = same.find(q => Math.hypot(q.rec.x - x, q.rec.z - z) < HEAVY_NEAR && q.rec.at === 'site') || same[0];
      if (!H || (H.rec.out && !hauling) || !(heavyMoves(H.rec) || heavyLoadOf(H.rec.name))) return null;
      if (H.rec.at === 'site' && Math.hypot(H.rec.x - x, H.rec.z - z) < HEAVY_NEAR) return H;
      const M = pushTools[H.by], plain = H.rec.name.replace(/^(an?|the|some)\s+/i, ''), w = heavyWeigh(H.rec.name), part = heavyLoadOf(H.rec.name);
      if (M.goods && M.goods !== H) return null;
      try {
        state.moodTitle = `Taking the ${plain} out on the ${HEAVY_TRUCK_NAMES[H.by]}`.slice(0, 80);
        state.speechBubble = `About ${Math.round(part ? part * w.kg / w.n : w.kg)} kg. That goes on the ${HEAVY_TRUCK_NAMES[H.by]}.`;
        renderAllUI();
        const place = heavyPlaceNear(H, x, z);
        if (!(await pushToolTake(H.by))) return null;
        const P = await place;
        if (!P || (M.goods !== H && !(await heavyPick(H, P)))) return null;
        // (it stands there: that the truck did not come all the way out from under it changes nothing about that)
        if (!(await heavySetDown(P, 'site')) && !(M.goods !== H && H.rec.at === 'site' && Math.hypot(H.rec.x - P.x, H.rec.z - P.z) < 0.6)) return null;
        savePersistentBrainState();
        return H;
      } finally { pushToolLetGo(); }
    }

// Steel too long for any truck of his (16 m girders, 6 m bars): the delivery's own crane sets it down at the site
function heavyLongOne(name) { const w = heavyWeigh(name); return Boolean(w && w.stack && w.stack.l > HEAVY_LONG_MAX); }
function heavyOutThere(name, work) {
      const r = heavyState().find(q => q.name === name);
      if (!r) return null;
      if (!(r.at === 'site' && Math.hypot(r.x - work.x, r.z - work.z) < 14)) {
        // (still with the post, or in the yard: the post truck takes it there while nobody looks, heavyMatch)
        if (r.at !== 'post') r.going = true;
        return null;
      }
      return r;
    }
// The site a big build wants this for (its project is under way), or null
function heavySiteOf(name) {
      if (typeof planFor !== 'function' || typeof megaWorkSpot !== 'function') return null;
      for (const p of state.projects || []) {
        const plan = p && (p.status === 'gathering' || p.status === 'paused') ? planFor(p.key) : null;
        if (plan && plan.mega && plan.materials.some(m => m.ask.toLowerCase() === String(name).toLowerCase())) return megaWorkSpot(plan.mega);
      }
      return null;
    }
// How many of a stack one trip of the pallet truck takes, when it is too much for one (0: it goes whole, or not at all)
function heavyLoadOf(name) { const w = heavyWeigh(name); return w && w.stack && w.kg > HEAVY_TRUCK_MAX && w.stack.l <= HEAVY_LONG_MAX ? Math.max(1, Math.floor(HEAVY_TRUCK_MAX / (w.kg / w.n))) : 0; }
// A stack taken by the armful (js/projects.js megaHaul): as many pieces as stay within what his arms carry; null when one is too heavy
function heavyArmfuls(name) {
      const w = heavyWeigh(name), hand = w && w.n ? Math.floor(HEAVY_LIMIT / (w.kg / w.n)) : 0;
      return hand > 0 ? { n: w.n, unit: 'pieces', pallet: w.n, barrow: 0, hand } : null;
    }
// Where he stands to take from a stack of his in the pallet yard, or null: it is not one
function heavyPile(name) { const H = name && heavyWeigh(name) && heavyWeigh(name).n ? heavyThings.find(q => q.rec.name === name && ['home', 'post'].includes(q.rec.at)) : null; return H ? heavyBehind(H.rec, H.d / 2 * PUSH_U + 0.9) : null; }
// Taken out by the armful: the stack in the yard grows less by as much, its pallet stays where it is. r.out: pieces out
// there, lying at (ox, oz). Not used after all, he brings them back the same way (heavyHomeLoad).
function heavyTaken(name, out, work = null) {
      const r = heavyState().find(q => q.name === name), w = r && heavyWeigh(name), H = r && heavyThings.find(q => q.rec === r);
      if (!r || !w.n) return;
      r.out = Math.max(0, Math.min(w.n, out));
      if (work && !Number.isFinite(r.ox)) { const P = heavySpotNear(H || { by: 'pallettruck', w: w.stack.w, d: w.stack.l }, work.x, work.z) || { x: work.x + 2.5, z: work.z + 2 }; r.ox = P.x; r.oz = P.z; r.ory = P.ry || 0; }
      if (!r.out) { delete r.out; delete r.ox; delete r.oz; delete r.ory; delete r.back; }
      if (H) heavyShowLeft(H);
    }
function heavyCarriedOut(name, work) { const w = heavyWeigh(name); if (w && w.n) heavyTaken(name, w.n, work); }
// How much of a stack is drawn: what is left on its pallet, and out there what waits for him to fetch it back
function heavyShowLeft(H, inHand = 0) {
      const r = H.rec, w = heavyWeigh(r.name), out = r.out || 0, S = H.stack;
      if (!S || !w || !w.n) return;
      const show = (m, k) => { m.count = Math.round(m.userData.all * Math.max(0, k) / w.n); m.visible = m.count > 0; };
      show(S, w.n - out);
      if (r.back && out && !H.far) {
        H.far = heavyStackModel(w);
        const L = heavyLie({ by: H.by, w: Math.min(H.w, 0.9), d: w.stack.l }, r.ox, r.oz, r.ory || 0);
        H.far.position.copy(L.p); H.far.quaternion.copy(L.q);
        if (typeof chunkDynamic !== 'undefined' && chunkDynamic.add) chunkDynamic.add(H.far);
        scene.add(H.far);
      }
      if (H.far) { if (out) show(H.far.children[0], out - inHand); else { scene.remove(H.far); H.far = null; } }
    }
// One armful of it back onto its pallet in the yard; the next one another time
async function heavyHomeLoad(H) {
      const r = H.rec, w = heavyWeigh(r.name), h = heavyArmfuls(r.name), P = { x: r.x, z: r.z, ry: r.ry }, plain = r.name.replace(/^\s*\d[\d,]*\s+/, '').toLowerCase();
      if (!h || !H.stack) return false;
      const n = Math.min(h.hand, r.out), top = (g, k) => new THREE.Vector3(g.x, g.y + (Math.ceil(k / Math.max(1, Math.floor(0.9 / (w.stack.w + 0.006)))) * w.stack.t) * PUSH_U, g.z);
      state.moodTitle = `Bringing the ${plain} back, ${n} of ${r.out}`.slice(0, 80);
      state.speechBubble = `These ${plain} were left over. Back to the yard with them, ${n} at a time.`;
      renderAllUI();
      heavyShowLeft(H);
      const near = (x, z, ry, side) => ({ x: x + Math.cos(ry) * side, z: z - Math.sin(ry) * side }), side = (H.w / 2) * PUSH_U + 0.75;
      const go = async (x, z, ry) => { for (const e of [side, -side]) { const q = near(x, z, ry, e); if (!pointBlocked(q.x, q.z, q) && await choreStand(q.x, q.z, Math.atan2(x - q.x, z - q.z), 0.3)) return true; } return false; };
      if (!(await go(r.ox, r.oz, r.ory || 0))) return false;
      // (drawn in metres, as his real-size models are: long pieces lie over both fists, js/longtools.js)
      const load = new THREE.Group(), pieces = heavyStackModel({ stack: w.stack, n, across: 2 });
      pieces.scale.setScalar(1 / PUSH_U); load.add(pieces); Object.assign(load.userData, { realSize: true, itemName: plain });
      heavyShowLeft(H, n);
      setCarriedObject(load, 0, { from: top(H.far.position, r.out) });
      await keloHandoffSettled();
      if (carriedObject !== load || !(await go(P.x, P.z, P.ry))) { setCarriedObject(null); await keloHandoffSettled(); heavyShowLeft(H); return false; }
      const to = top({ x: P.x, y: pushGround(P.x, P.z) + 0.144 * PUSH_U, z: P.z }, w.n - r.out + n);
      let set = false;
      setCarriedObject(null, 0, { to, placed: o => { set = true; if (o && o.parent) o.parent.remove(o); heavyTaken(r.name, r.out - n); } });
      await keloHandoffSettled();
      if (!set) { setCarriedObject(null); heavyTaken(r.name, r.out - n); }
      savePersistentBrainState();
      return true;
    }
// One pallet of many stays at the site; the next of them stands in the yard
function heavyLeavePallet(H) {
      heavyThings.splice(heavyThings.indexOf(H), 1);
      H.group.userData.obstacles = H.obstacles;
      const P = heavyHomes(H.rec)[H.rec.home];
      Object.assign(H.rec, { at: 'home', x: P.x, z: P.z, ry: P.ry });
      heavySync(true);
      return H.group;
    }

// It is gone from his things (over the edge of the pit): its model, let go of here
function heavyGiveUp(H) { heavyObstacle(H, false); heavyThings.splice(heavyThings.indexOf(H), 1); heavyState().splice(heavyState().indexOf(H.rec), 1); return H.group; }

// One exactly to P ({ x, z, ry }) with its truck, from inside another activity: a cylinder to the welder and away from it
async function heavyPlaceAt(H, P, at) {
      const M = pushTools[H.by];
      if (M.goods && M.goods !== H) return false;
      heavyWing(true);
      try { return Boolean(await pushToolTake(H.by)) && (M.goods === H || await heavyPick(H, P)) && await heavySetDown(P, at); }
      finally { pushToolLetGo(); heavyWing(false); savePersistentBrainState(); }
    }

// A way that failed three times running is left for a while: he does other work and comes back to it, later each time (BUG-513: with something on
// the truck its way home, js/pushtools.js, asked for it again every 8 s, for hours). rec.tries: { n, until }, gone once it is home
const HEAVY_TRIES = 3, HEAVY_REST_MS = 10 * 60000, HEAVY_REST_MOST = 40 * 60000;
function heavyRests(r) { return Boolean(r && r.tries && r.tries.until > Date.now()); }
function heavyTried(r, done) {
      if (done) { delete r.tries; return 0; }
      const T = r.tries || (r.tries = { n: 0, until: 0 }), over = ++T.n - HEAVY_TRIES;
      const rest = over < 0 ? 60000 * T.n : Math.min(HEAVY_REST_MOST, HEAVY_REST_MS * Math.pow(2, Math.min(over, 3)));
      if (over >= 0) { T.until = Date.now() + rest; state.speechBubble = `I can't get the ${r.name.replace(/^(an?|the|some)\s+/i, '').toLowerCase()} home just now. I'll do something else and try again later.`; }
      return rest;
    }
function heavySoon(delayMs = 6000) { if (typeof doWhenFree === 'function') doWhenFree(heavyHome, { key: 'heavy-home', delayMs }); }
// Wheel one that waits somewhere to its place in the yard; the next one after that
async function heavyHome() {
      if (!keloIsFree() || state.isBusy || state.isPracticing || state.isSleeping || state.riding) return false;
      const on = HEAVY_TRUCKS.map(k => pushTools[k]).find(q => q && q.goods), waits = q => !heavyRests(q.rec), H = on ? on.goods : heavyThings.find(q => heavyAway(q.rec) && q.group.parent && waits(q)), M = H && pushTools[H.by];
      if (!H) return true;
      if (!waits(H)) { heavySoon(Math.max(8000, H.rec.tries.until - Date.now())); return false; }
      const plain = H.rec.name.replace(/^(an?|the|some)\s+/i, '').toLowerCase(), fromPost = H.rec.at === 'post', kg = Math.round((heavyWeigh(H.rec.name) || { kg: 50 }).kg), truck = HEAVY_TRUCK_NAMES[H.by], inside = typeof workshopAreaAt === 'function' && Boolean(workshopAreaAt(H.rec.x, H.rec.z));
      let done = false;
      state.isBusy = true;
      try {
        state.currentLocKey = 'custom';
        state.customPlaceName = 'the yard beside his Storehouse';
        if (inside) heavyWing(true);
        state.microPose = 'normal';
        state.moodEmoji = '🛒';
        state.moodTitle = `Fetching the ${plain} with the ${truck}`.slice(0, 80);
        state.speechBubble = `The ${plain} weighs about ${kg} kg. That goes on the ${truck}.`;
        renderAllUI();
        if (!M.goods && H.rec.out) return (done = await heavyHomeLoad(H));
        if (!(await pushToolTake(H.by))) return false;
        if (!M.goods) {
          if (!(await heavyPick(H, heavyHomes(H.rec)[H.rec.home]))) return false;
          if (fromPost) delete H.rec.post;
        }
        state.moodTitle = `Wheeling the ${plain} home`.slice(0, 80);
        renderAllUI();
        if (!(await heavySetDown(heavyHomes(H.rec)[H.rec.home]))) return false;
        savePersistentBrainState();
        if (!(await pushParkAt(PUSH_HOME[H.by])) || pushHeld !== M) return false;
        await sleep(300);
        pushToolLetGo('home');
        pushState()[H.by] = { at: 'home', ...pushSpotOf(M) };
        savePersistentBrainState();
        return (done = true);
      } finally {
        pushToolLetGo();
        heavyWing(false);
        state.isBusy = false;
        const rest = heavyTried(H.rec, done), left = heavyThings.filter(q => q !== H && heavyAway(q.rec));
        renderAllUI();
        heavyFails = done ? 0 : heavyFails + 1;
        // (another one that waits is not held up by this one, unless it is still on the truck that would fetch it)
        if (left.some(waits) && !(M && M.goods)) heavySoon(8000); else if (left.length || heavyAway(H.rec)) heavySoon(Math.max(8000, rest));
      }
    }
let heavyFails = 0;
// js/agent.js receiveItem
function receiveHeavyGoods(name) { if (heavyKey(name)) heavySync(true); }
function heavyFrame() {
      const M = pushHeld;
      if (pushTools.cylindercart) heavyChain(pushTools.cylindercart);
      if (!M || !M.goods) return;
      const m = M.goods.group.matrixWorld.elements;
      Object.assign(M.goods.rec, { x: m[12], z: m[14], ry: M.ry });
    }
if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
    try {
      if (typeof scene === 'undefined' || !scene || !pushTools.handtruck) return;
      heavySync(false);
      keloEveryFrame(heavyFrame);
      perfEvery(3000, () => heavySync(true));
    } catch (e) { console.warn('heavy goods init', e); }
  }, 1200));
}
