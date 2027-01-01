// Kelo-bot-1 — js/farm2view.js
// Loaded after farm2year.js. What you see of the mixed farm, and its place in his mind: the orchard (one
// instanced mesh each for trunks, canopies, blossom and fruit, coloured by season), the plots (stage 1's
// field look), swaths, windrows and bales, the stacked hay shed, the fences and trellis, and the animals
// walking, grazing and pecking (instanced bodies and heads; the update rate and the head and walking motion
// follow the Low/Medium/High setting, js/look.js). Also the Brain-tab panel, the AI summary, the long goal
// (js/goals.js), the idea to start it, and the hooks into stage 1's ticks.

// --- Graphics levels --------------------------------------------------------------------------------------------
const FARM2_LEVELS = {
  fast: { animHz: 15, heads: true, bob: false, hens: 60, blossom: false, treeShadows: false },
  balanced: { animHz: 24, heads: true, bob: false, hens: 40, blossom: true, treeShadows: false },
  high: { animHz: 45, heads: true, bob: true, hens: 60, blossom: true, treeShadows: true }
};
function farm2Level() { const k = typeof graphicsLevel !== 'undefined' ? graphicsLevel : 'balanced'; return FARM2_LEVELS[k] || FARM2_LEVELS.balanced; }

// --- The areas in world units ---------------------------------------------------------------------------------------
function farm2Rects() {
      const X = farm2State();
      return { pasture: farm2RectWorld(FARM2_LAYOUT.pasture), pen: farm2RectWorld(FARM2_LAYOUT.pen), run: farm2RectWorld(FARM2_LAYOUT.run), orchard: farm2RectWorld(FARM2_LAYOUT.orchard), herdOut: Boolean(X.herdOut && X.pasture.fenced >= 1) };
    }

let farm2Group = null;
const farm2V = { orchard: null, orchardSig: '', hay: null, haySig: '', fences: null, fenceSig: '', anim: null, sprites: new Map(), lastAnim: 0, trough: null };
// Instanced groups have their instances far from their own origin: keep them out of the chunk system
// (js/chunks.js files a static object under its middle) so the renderer's own culling handles them
function farm2Dyn(root) { if (typeof chunkDynamic !== 'undefined') root.traverse(o => chunkDynamic.add(o)); return root; }
function farm2Ensure3D() {
      if (typeof farmGroup === 'undefined' || !farmGroup || !farmSite()) return false;
      if (!farm2Group) { farm2Group = new THREE.Group(); farm2Group.name = 'farm2'; farm2Dyn(farm2Group); farmGroup.add(farm2Group); }
      else if (farm2Group.parent !== farmGroup) farmGroup.add(farm2Group);
      return true;
    }

// --- The orchard ----------------------------------------------------------------------------------------------------------
function farm2TreeSpots() {
      const L = FARM2_LAYOUT.orchard, O = farm2State().orchard, out = [];
      const per = { apple: Math.floor((L.x1 - L.x0 - 2) / L.treeM.apple), cherry: Math.floor((L.x1 - L.x0 - 2) / L.treeM.cherry) };
      const count = { apple: 0, cherry: 0 };
      for (let r = 0; r < L.rows.apple + L.rows.cherry; r++) {
        const crop = r < L.rows.apple ? 'apple' : 'cherry', dm = L.d0 + 1.75 + r * L.rowM;
        for (let i = 0; i < per[crop]; i++) {
          if (count[crop] >= O.planted[crop]) break;
          count[crop]++;
          const p = farmWorld(L.x0 + 1 + (i + 0.5) * L.treeM[crop], dm), j = farm2Hash(r * 131 + i * 7);
          out.push({ crop, x: p.x + (j - 0.5) * 0.15, z: p.z, j });
        }
      }
      return out;
    }
function farm2OrchardLook(crop) {
      const st = farm2OrchardStage(crop), B = farm2State().orchard.blocks[crop], C = FARM_CROPS[crop], doy = farmDayInfo(farmDayNow()).doy;
      const leaf = st === 'dormant' || st === 'buds swelling' ? 0 : st === 'in bloom' ? 0.45 : 1;
      let col = C.colour.green;
      if (doy > 275 && doy <= 300) col = crop === 'apple' ? 0xb7a43a : 0xc0602a;
      if (doy > 300 || doy < C.bloom - 25) col = 0x6a5a48;
      const fruit = B.fruitKg > 0 && B.fruitG > 0.15;
      const fcol = new THREE.Color(0x6aa83a).lerp(new THREE.Color(C.colour.ripe), Math.min(1, Math.max(0, (B.fruitG - 0.5) * 2)));
      return { st, leaf, col, fruit, fruitScale: 0.4 + 0.6 * B.fruitG, fcol, blossom: st === 'in bloom' };
    }
function farm2BuildOrchard() {
      const X = farm2State(), spots = farm2TreeSpots(), lv = farm2Level();
      const looks = { apple: farm2OrchardLook('apple'), cherry: farm2OrchardLook('cherry') };
      const sig = `${spots.length}|${looks.apple.st}|${looks.cherry.st}|${looks.apple.fruit}|${looks.cherry.fruit}|${Math.round(X.orchard.blocks.apple.fruitG * 5)}|${Math.round(X.orchard.blocks.cherry.fruitG * 5)}|${Math.floor(farm2TreeAge('apple') * 4)}|${lv.blossom}|${lv.treeShadows}|${X.orchard.trellisRows}`;
      if (sig === farm2V.orchardSig || (typeof farmPick !== 'undefined' && farmPick.busy && farm2V.orchard)) return;   // (never made anew while he picks in it: js/farmpick.js)
      farm2V.orchardSig = sig;
      if (farm2V.orchard) { if (typeof fcamForget === 'function') fcamForget(farm2V.orchard); farm2Group.remove(farm2V.orchard); farm2V.orchard.traverse(o => { if (o.isInstancedMesh && o.userData.ownGeo) o.geometry.dispose(); }); }
      const g = new THREE.Group(); g.name = 'farm2Orchard';
      farm2V.orchard = g; farm2Group.add(g);
      if (!spots.length && !X.orchard.trellisRows) return;
      const G = farm2TreeGeometries(), n = spots.length;
      const trunk = farm2Instanced(G.trunk, n, 'farm2Trunks'), canopy = farm2Instanced(G.canopy, n, 'farm2Canopy', farm2TintMat()), fruit = farm2Instanced(G.fruit, n, 'farm2Fruit', farm2TintMat()), bloom = farm2Instanced(G.blossom, n, 'farm2Blossom', farm2TintMat());
      [trunk, canopy].forEach(m => { m.castShadow = lv.treeShadows; });
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color(), pts = [];
      let nf = 0, nb = 0, nc = 0;
      // (a tree has the same number in every one of them, so it can fade whole before the lens, js/followcam.js: he picked apples behind one; what a tree has not got is nothing)
      const none = new THREE.Matrix4().makeScale(0, 0, 0);
      [canopy, fruit, bloom].forEach(im => { for (let i = 0; i < n; i++) im.setMatrixAt(i, none); });
      spots.forEach((t, i) => {
        const L = looks[t.crop], age = farm2TreeAge(t.crop), size = (0.55 + 0.45 * Math.min(1, age / 3)) * (t.crop === 'cherry' ? 1.15 : 1);
        const y = getAnalyticalGroundHeight(t.x, t.z);
        q.setFromAxisAngle(up, t.j * 6.28);
        m.compose(p.set(t.x, y, t.z), q, s.set(size, size, size)); trunk.setMatrixAt(i, m);
        pts.push(p.clone().setY(y + 2));
        if (L.leaf > 0.01) {
          m.compose(p.set(t.x, y, t.z), q, s.set(size * L.leaf, size * (0.6 + 0.4 * L.leaf), size * L.leaf)); canopy.setMatrixAt(i, m);
          c.setHex(L.col).offsetHSL(0, 0, (t.j - 0.5) * 0.06); canopy.setColorAt(i, c); nc = i + 1;
        }
        if (L.fruit) { m.compose(p.set(t.x, y, t.z), q, s.set(size * L.fruitScale, size, size * L.fruitScale)); fruit.setMatrixAt(i, m); fruit.setColorAt(i, L.fcol); nf = i + 1; }
        if (L.blossom && lv.blossom) { m.compose(p.set(t.x, y, t.z), q, s.set(size, size, size)); bloom.setMatrixAt(i, m); bloom.setColorAt(i, c.setHex(FARM_CROPS[t.crop].colour.blossom)); nb = i + 1; }
      });
      trunk.count = n; canopy.count = nc; fruit.count = nf; bloom.count = nb;
      [trunk, canopy, fruit, bloom].forEach(im => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; farm2Bounds(im, pts, 4); g.add(im); });
      if (n) (window.KELO_ROWS = window.KELO_ROWS || []).push([trunk, canopy, fruit, bloom]);
      farm2Dyn(g);
      // the trellis: a post every 10 m, three wires
      if (X.orchard.trellisRows) {
        const L = FARM2_LAYOUT.orchard, runs = [];
        for (let r = 0; r < X.orchard.trellisRows; r++) { const dm = L.d0 + 1.75 + r * L.rowM, a = farmWorld(L.x0 + 0.5, dm), b = farmWorld(L.x1 - 0.5, dm); runs.push([a.x, a.z, b.x, b.z]); }
        g.add(farm2FenceMesh(runs, { postM: 10, h: 3, strands: [0.9, 1.8, 2.7], postColour: 0x6a5a48, wireK: 0.5 }));
      }
      farm2Dyn(g);
    }

// --- Hay: swaths, windrows, bales on the field and the stack in the shed ------------------------------------------------
// (what is on the wagon does not lie on the field as well: eight bales were to be seen twice all the way home, and he drove into those he had loaded)
function farm2BalesLying(X) { const B = X.fieldBales || { round: 0, square: 0 }, on = X.wagonBales || 0; return { ...B, round: Math.max(0, B.round - on), square: B.round ? B.square : Math.max(0, B.square - on) }; }
function farm2BuildHay() {
      const X = farm2State(), H = farm2HayField(), B = farm2BalesLying(X), S = H && H.swath, op = H && H.op;
      const sig = `${H ? H.id : ''}|${S ? S.stage + Math.round(S.m / 10) : ''}|${op ? op.key + op.done.join('') : ''}|${B.round}|${B.square}|${X.hay.round}|${X.hay.square}|${farm2Done('hayshed')}${typeof farmHayMade === 'function' && Boolean(farmHayMade())}|${(farmState().buildings.barn || {}).stage}`;
      if (sig === farm2V.haySig) return;
      farm2V.haySig = sig;
      if (farm2V.hay) farm2Group.remove(farm2V.hay);
      const g = new THREE.Group(); g.name = 'farm2Hay'; farm2V.hay = g; farm2Group.add(g);
      const G = farm2HayGeometries(), U = FARM_U, m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
      // rows: the swaths behind the mower (strip by strip while it mows), then tedded, then windrows
      if (H && (S || (op && op.key === 'mow'))) {
        const stage = S ? S.stage : 'swath', n = stage === 'windrow' ? Math.max(1, Math.round((H.z1 - H.z0) / (FARM_IMPLEMENTS.rake.widthM * U))) : (S ? S.n : op.n) || 20;
        const rows = [];
        for (let i = 0; i < n; i++) { if (!S && !(op.done[i])) continue; rows.push(H.z1 - (i + 0.5) * (H.z1 - H.z0) / n); }
        const segs = Math.floor((H.x1 - H.x0 - 4) / 4), im = farm2Instanced(G.row, rows.length * segs, 'farm2Swath', farm2TintMat()), pts = [];
        im.userData.solidPass = 'cut hay is driven over: as a solid thing the windrows held the baler, and the hay was never baled (2026-12-24)';
        const wide = { swath: [0.9, 0.22], tedded: [1.7, 0.07], windrow: [0.75, 0.42] }[stage] || [0.9, 0.2];
        const dry = S ? Math.max(0, Math.min(1, (78 - S.m) / 60)) : 0;
        c.setHex(0x6f9a3a).lerp(new THREE.Color(0xc9b26a), dry);
        let k = 0;
        rows.forEach(z => { for (let j = 0; j < segs; j++) { const x = H.x0 + 2 + (j + 0.5) * 4; m.compose(p.set(x, getAnalyticalGroundHeight(x, z) + 0.02, z), q.identity(), s.set(1, wide[1] * U, wide[0] * U)); im.setMatrixAt(k, m); im.setColorAt(k, c); k++; pts.push(p.clone()); } });
        im.count = k; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; farm2Bounds(im, pts, 3); g.add(im);
      }
      // bales lying on the field
      const field = X.plots.find(f => f.id === B.field) || H;
      if (field && (B.round || B.square)) {
        const rn = Math.min(60, B.round), sn = Math.min(200, B.square), rim = farm2Instanced(G.round, Math.max(1, rn), 'farm2FieldRound'), sim = farm2Instanced(G.square, Math.max(1, sn), 'farm2FieldSquare'), pts = [];
        for (let i = 0; i < rn; i++) { const x = field.x0 + 6 + ((i * 37) % 97) / 97 * (field.x1 - field.x0 - 12), z = field.z0 + 4 + ((i * 53) % 89) / 89 * (field.z1 - field.z0 - 8); q.setFromAxisAngle(up, i * 0.7); m.compose(p.set(x, getAnalyticalGroundHeight(x, z), z), q, s.set(1, 1, 1)); rim.setMatrixAt(i, m); pts.push(p.clone()); }
        for (let i = 0; i < sn; i++) { const x = field.x0 + 5 + ((i * 41) % 113) / 113 * (field.x1 - field.x0 - 10), z = field.z0 + 4 + ((i * 29) % 101) / 101 * (field.z1 - field.z0 - 8); q.setFromAxisAngle(up, (i % 5) * 0.3); m.compose(p.set(x, getAnalyticalGroundHeight(x, z), z), q, s.set(1, 1, 1)); sim.setMatrixAt(i, m); pts.push(p.clone()); }
        rim.count = rn; sim.count = sn; [rim, sim].forEach(im => { im.instanceMatrix.needsUpdate = true; farm2Bounds(im, pts, 3); g.add(im); });
      }
      // the stack in the hay shed (or beside it before it is built): rows of round bales three high; the squares are in the barn's loft (js/farminside.js),
      // at the shed's end only while there is no barn
      const loft = (farmState().buildings.barn || {}).stage === 'done', squares = loft ? 0 : X.hay.square;
      if (X.hay.round || squares) {
        const r = farmBuildingRect('hayshed'), rn = typeof farmHayMade === 'function' && farmHayMade() ? 0 : Math.min(54, X.hay.round), sn = Math.min(120, squares), sx = farmSite().id === 'west' ? -1 : 1;
        const rim = farm2Instanced(G.round, Math.max(1, rn), 'farm2StackRound'), sim = farm2Instanced(G.square, Math.max(1, sn), 'farm2StackSquare'), pts = [];
        const y0 = getAnalyticalGroundHeight(r.x, r.z) + 0.25;
        for (let i = 0; i < rn; i++) { const col = i % 9, row = Math.floor(i / 9) % 2, lvl = Math.floor(i / 18); const x = r.x - sx * (r.hw - 1.0 * U - col * 1.55 * U), z = r.z - r.hd + 1.0 * U + row * 1.25 * U + lvl * 0.1; m.compose(p.set(x, y0 + lvl * 1.18 * U, z), q.setFromAxisAngle(up, Math.PI / 2), s.set(1, 1, 1)); rim.setMatrixAt(i, m); pts.push(p.clone()); }
        for (let i = 0; i < sn; i++) { const col = i % 4, row = Math.floor(i / 4) % 6, lvl = Math.floor(i / 24); const x = r.x + sx * (r.hw - 0.7 * U - col * 0.95 * U), z = r.z - r.hd + 0.5 * U + row * 0.5 * U; m.compose(p.set(x, y0 + lvl * 0.37 * U, z), q.identity(), s.set(1, 1, 1)); sim.setMatrixAt(i, m); pts.push(p.clone()); }
        rim.count = rn; sim.count = sn; [rim, sim].forEach(im => { im.instanceMatrix.needsUpdate = true; farm2Bounds(im, pts, 3); g.add(im); });
      }
      farm2Dyn(g);
    }

// --- Fences: the pasture (as far as it is built), the hen run, the water tank ------------------------------------------------
function farm2BuildFences() {
      const X = farm2State(), coop = farm2Done('coop');
      const stalls = farm2Done('stalls');
      const F4 = X.pasture.fenced * 4, sig = `${F4.toFixed(3)}|${coop}|${stalls}`;
      if (sig === farm2V.fenceSig) return;
      farm2V.fenceSig = sig;
      if (farm2V.fences) { farm2Group.remove(farm2V.fences); farm2V.fences.traverse(o => { if (o.isInstancedMesh || o.name === 'henYard') { o.geometry.dispose(); if (o.dispose) o.dispose(); } }); }
      const g = new THREE.Group(); g.name = 'farm2Fences'; farm2V.fences = g; farm2Group.add(g);
      const P = FARM2_LAYOUT.pasture, corners = [[P.x0, P.d0], [P.x0, P.d1], [P.x1, P.d1], [P.x1, P.d0], [P.x0, P.d0]].map(([a, b]) => farmWorld(a, b));
      const runs = [];
      // (the side he is at only as far as its last post, in whole gaps between posts as js/farm2.js farm2FencePasture sets them)
      for (let i = 0; i < 4 && F4 - i > 1e-7; i++) { const f = Math.min(1, F4 - i), a = corners[i], b = corners[i + 1], at = f > 0.999 ? 1 : f; runs.push([a.x, a.z, a.x + (b.x - a.x) * at, a.z + (b.z - a.z) * at]); }
      const gate = farmWorld(P.gateX, P.d0);
      if (runs.length) g.add(farm2FenceMesh(runs, { gaps: [{ x: gate.x, z: gate.z, r: 3.5 }] }));
      if (X.pasture.fenced >= 1) {
        const t = farmWorld(P.x0 + 6, P.d0 + 4);
        const tank = fCyl(1.1 * FARM_U * 0.6, 1.1 * FARM_U * 0.6, 0.6 * FARM_U, 18, farmMat(FARM_PAINT.galv, { metalness: 0.6, roughness: 0.4 }), t.x, getAnalyticalGroundHeight(t.x, t.z) + 0.3 * FARM_U, t.z, g);
        fCyl(1.0 * FARM_U * 0.6, 1.0 * FARM_U * 0.6, 0.02, 18, farmMat(0x5b7f95, { roughness: 0.1 }), t.x, getAnalyticalGroundHeight(t.x, t.z) + 0.55 * FARM_U, t.z, g);
        tank.name = 'farm2Trough';
      }
      // the barnyard pen beside the barn (built with the stalls): board fence on all four sides, with a gate south
      // (to the barn doors), north (to the milk house) and east (to the lane out to the pasture)
      if (stalls) {
        // (each side is drawn in pieces, with a 2.4 m opening at each gate: south at x 62 and 66, north at x 68, east at d 44)
        const R = FARM2_LAYOUT.pen, gw = 1.2;
        const seg = (a, b) => { const p = farmWorld(a[0], a[1]), q = farmWorld(b[0], b[1]); return [p.x, p.z, q.x, q.z]; };
        const runs = [
          seg([R.x0, R.d0], [62 - gw, R.d0]), seg([62 + gw, R.d0], [66 - gw, R.d0]), seg([66 + gw, R.d0], [R.x1, R.d0]),
          seg([R.x1, R.d0], [R.x1, 44 - gw]), seg([R.x1, 44 + gw], [R.x1, R.d1]),
          seg([R.x1, R.d1], [68 + gw, R.d1]), seg([68 - gw, R.d1], [R.x0, R.d1]),
          seg([R.x0, R.d1], [R.x0, R.d0])
        ];
        g.add(farm2FenceMesh(runs, { postM: 2.4, h: 1.4, strands: [0.45, 0.9, 1.3], postColour: 0x7a5a3a, wireColour: 0x9a7a52, wireK: 4 }));
      }
      if (coop) {
        const R = FARM2_LAYOUT.run, c = [[R.x0, R.d0], [R.x0, R.d1], [R.x1, R.d1], [R.x1, R.d0], [R.x0, R.d0]].map(([a, b]) => farmWorld(a, b)), rr = [];
        for (let i = 0; i < 4; i++) rr.push([c[i].x, c[i].z, c[i + 1].x, c[i + 1].z]);
        const p = farm2RunGateAt(), bare = typeof henGroundMesh === 'function' && henGroundMesh(); if (bare) g.add(bare);
        g.add(farm2FenceMesh(rr, { postM: 2, h: 1.5, strands: [0.2, 0.5, 0.8, 1.1, 1.4], wireColour: 0xb8bcc0, wireK: 1.2, gaps: [{ x: p.x, z: p.z, r: 1.4 }, { ...farmWorld(R.x0, (R.d0 + R.d1) / 2), r: 1.95 * FARM_U }] }));   // (none along the coop's own wall: a post stood on the hens' plank)
        g.add(farm2RunGateModel(p)); if (!(typeof FARM_GLB_FILES !== 'undefined' && farmGlbScene('coop'))) g.add(farm2CoopGearModel());   // (the drawn stand-in's own; the model has its feeder and its nests inside)
      }
      farm2Dyn(g);
      farm2FenceBoxes.length = 0;
      for (const o of g.children) farm2FenceBoxes.push(...(o.userData.lines || []).map(farm2FenceBox));
    }
// The wire is in the list of what his walks are planned round, all of it: he only knows the drawn things about 30 units round him
// (js/solid.js), and along the pasture's hundred metres he forgot one end on his way to the other and walked up and down for ever.
// On foot only, as with those
// (and the one round the whole farm: left out, the way from the meadow south of it to the gate was planned along its west side, straight through the wire. He
// stood at its corner by the farm stand from ten till eleven, whatever he set out for, "the way is shut")
const farm2FenceBoxes = [], farm2FenceSeen = { list: null, n: 0, has: null, k: 0, all: [], round: null, own: null, first: null, shut: false, else: null };
function farm2FenceBox([ax, az, bx, bz]) { const hw = Math.abs(bx - ax) / 2 + 0.05, hd = Math.abs(bz - az) / 2 + 0.05; return { x: (ax + bx) / 2, z: (az + bz) / 2, hw, hd, rot: 0, r: Math.hypot(hw, hd), farmFence: true }; }
// And what else at home is solid, longer than he sees at once (js/solid.js SOLID_YARD.NEAR) and in no list: the pastures' rails, the plants' barriers along the lake (155 u in one row: one walk
// in thirteen was planned straight through them) and the bays of their stockpile. scripts/planner-knows.cjs goes over the whole world for more
function farm2FenceElse() {
      const out = [];
      if (typeof MEADOW !== 'undefined' && typeof meadowWayPieces === 'function' && meadowLife.cells.length) for (const P of MEADOW.pastures) { const K = meadowWayPieces(P); if (K) out.push(...K.runs.map(farm2FenceBox)); }
      if (typeof plantLongThings === 'function' && typeof aggregatePlantGroup !== 'undefined' && aggregatePlantGroup) out.push(...plantLongThings());
      return out;
    }
function farm2FenceAll() {   // (made again only when one of the two was built again, or the gate opens or shuts)
      const L = farm2FenceSeen, round = typeof farmFenceGroup !== 'undefined' && farmFenceGroup && farmFenceGroup.parent ? farmFenceGroup : null, own = farm2V.fences && farm2V.fences.parent ? farm2V.fences : null, shut = Boolean(round) && state.farm.land.fenced >= 1 && !farmGateOpen();
      const more = (typeof meadowLife !== 'undefined' ? meadowLife.cells.length + 1e5 * Number(Boolean(meadowLife.la)) : 0) + (typeof aggregatePlantGroup !== 'undefined' && aggregatePlantGroup ? 0.5 : 0);
      if (L.else !== more || L.shut !== shut || L.round !== round || L.own !== own || L.first !== farm2FenceBoxes[0]) { L.else = more; L.shut = shut; L.round = round; L.own = own; L.first = farm2FenceBoxes[0]; L.all = [...(round && round.userData.lines || []).map(farm2FenceBox), ...(own ? farm2FenceBoxes : []), ...farm2FenceElse()];
        if (shut) { const g = farmGatePoint(); L.all.push(farm2FenceBox([g.x, g.z - FARM_GATE_HALF_W, g.x, g.z + FARM_GATE_HALF_W])); } }   // (the gate while it is shut: from outside it his way round led back through it. He opens it from a spot short of it, js/farmland.js farmGateHeld)
      return L.all;
    }
function farm2FenceSolidFrame() {
      // (the list is only read through again when it is another one or longer or shorter, or once in 60 frames: all of it in every frame took 0.07 ms)
      const L = farm2FenceSeen, all = farm2FenceAll(); if (L.list !== worldObstacles || L.n !== worldObstacles.length || ++L.k > 60) { L.list = worldObstacles; L.n = worldObstacles.length; L.k = 0; L.has = worldObstacles.find(o => o.farmFence); }
      const want = all.length && !state.riding && !(typeof laIsAway === 'function' && laIsAway()), first = L.has;
      if (want ? first === all[0] : !first) return;
      worldObstacles = worldObstacles.filter(o => !o.farmFence); if (want) worldObstacles.push(...all);
      obstacleVersion++;
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(farm2FenceSolidFrame);

// The hen run's gate, one bay of its south-east side (2.1 m, wide enough for the barrow): a pipe frame with wire on it, hung on
// the bay's left post. He pushes it open on his way through, right back against the fence (half open it stood across the way he takes behind it), and it
// falls shut behind him, once he is out of its swing; the hens keep to their run
const FARM2_RUN_GATE = { bay: 2.5, open: 3.04, near: 2.6, reach: 0.55 };
const farm2RunGate = { leaf: null, at: null, a: 0, way: 1, hand: null };
function farm2RunGateAt() {   // (the fence's own bays: farm2FenceMesh, posts 2 m apart)
      const R = FARM2_LAYOUT.run, n = Math.max(1, Math.round((R.x1 - R.x0) / 2)), w = (R.x1 - R.x0) / n, k = Math.floor(FARM2_RUN_GATE.bay), mid = farmWorld(R.x0 + (k + 0.5) * w, R.d0), a = farmWorld(R.x0 + k * w, R.d0);
      return { x: mid.x, z: mid.z, hx: Math.min(a.x, 2 * mid.x - a.x), hz: mid.z, len: w * FARM_U };
    }
function farm2RunGateModel(at) {
      const L = at.len - 0.24, h0 = 0.16 * FARM_U, h1 = 1.42 * FARM_U, G = new THREE.Group(), parts = [[L, 0.07, 0.07, L / 2, h0, 0], [L, 0.07, 0.07, L / 2, h1, 0], [0.07, h1 - h0, 0.07, 0.035, (h0 + h1) / 2, 0], [0.07, h1 - h0, 0.07, L - 0.035, (h0 + h1) / 2, 0], [Math.hypot(L, h1 - h0), 0.05, 0.05, L / 2, (h0 + h1) / 2, Math.atan2(h1 - h0, L)]];
      for (const k of [0.45, 0.75, 1.05]) parts.push([L, 0.03, 0.03, L / 2, k * FARM_U, 0]);
      const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), farmMat(FARM_PAINT.galv, { metalness: 0.6, roughness: 0.4 }), parts.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
      parts.forEach(([w, h, d, x, y, r], i) => m.setMatrixAt(i, M.compose(new THREE.Vector3(x, y, 0), q.setFromAxisAngle(Z, r), new THREE.Vector3(w, h, d))));
      m.castShadow = true; m.name = 'hen run gate'; G.add(m);
      G.name = 'henRunGate'; G.userData.solidDoor = true;
      G.position.set(at.hx + 0.12, getAnalyticalGroundHeight(at.x, at.z), at.hz);
      Object.assign(farm2RunGate, { leaf: G, at, a: 0 });
      return G;
    }
let farm2RunGateT = 0;
function farm2RunGateFrame() {
      const R = farm2RunGate, now = performance.now(), dt = Math.min(0.1, (now - farm2RunGateT) / 1000); farm2RunGateT = now;
      if (!R.leaf || !R.leaf.parent || !state.botPos) return;
      const k = state.botPos, dx = k.x - R.at.x, dz = k.z - R.at.z, near = (Math.abs(dx) < R.at.len / 2 + 0.6 && Math.abs(dz) < FARM2_RUN_GATE.near) || (Math.abs(R.a) >= 0.02 && dz * R.way < 0.4 && Math.hypot(k.x - R.leaf.position.x, dz) < R.at.len + FARM2_RUN_GATE.reach);
      // (away from the side he comes from; it stays with that side until it is shut again)
      if (Math.abs(R.a) < 0.02) { if (!near || !keloSim.walking || state.riding) { if (R.a) { R.a = 0; R.leaf.rotation.y = 0; } return; } R.way = dz > 0 ? 1 : -1; }
      const want = near && !state.riding ? FARM2_RUN_GATE.open * R.way : 0, step = (want ? 5 : 2.2) * dt, was = R.a;
      R.a += Math.max(-step, Math.min(step, want - R.a)); R.leaf.rotation.y = R.a;
      const push = Boolean(want) && R.a !== was && Math.hypot(dx, dz) < 2;
      if (push && !R.hand && typeof setKeloReach === 'function') { const v = new THREE.Vector3(); setKeloReach(R.hand = () => ({ l: null, r: v.set(R.leaf.position.x + Math.cos(R.a) * R.at.len * 0.6, R.leaf.position.y + 1.05 * FARM_U, R.leaf.position.z - Math.sin(R.a) * R.at.len * 0.6) }), 1500); }
      if (!push && R.hand) { if (typeof clearKeloReach === 'function') clearKeloReach(R.hand); R.hand = null; }
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(farm2RunGateFrame);

// --- Animals: where each one is, and how it gets anywhere (not saved: they carry on from where they are) -------------
// Every move between the pen, the barn, the milk house and the pasture follows the gates and the lane round the
// milk house, the bins and the hen run (FARM2_SPOKES, farm-local metres, all leading out from the pen): nothing
// walks through a building or a fence. Hens go in and out of the coop by its pop door. A cow walks on legs that
// swing with her stride, turns before she sets off, keeps her distance from the others and from him, puts her
// muzzle to the grass and folds her legs to lie down.
const FARM2_SPOKES = {
  // pen <-> barn: out of the pen's south gate, along the front of the barn and in at its south doors to the stalls
  // (by the pen's west south gate at x 62: the loading gate at x 66 is where the hauler's trailer parks)
  barn: [[62, 38], [62, 36], [62, 34], [50, 34], [50, 37.5], [50, 38.8]],   // (on to her own stall: js/farminside.js)
  // pen <-> the milking robot: the pen's north gate is a step from the milk house door
  // (its north gate stands before the cows' door: straight on into the box; out at the back, to the field road and in at the pen's east gate, so that none meets another)
  milk: [[68, 47.5], [68, 50], [68, 52]],
  milkout: [[68, 64.6], [76, 64.6], [76, 44], [72, 44], [70, 44]],
  // pen <-> pasture: the east gate, up the edge of the field road past the bins and the dryer, across the yard
  // north of the bins, past the hen run and in at the pasture gate (FARM2_LAYOUT.pasture.gateX)
  pasture: [[70, 44], [72, 44], [76, 44], [76, 96], [58, 96], [58, 110], [46, 110], [46, 112], [46, 115]],
  // run <-> coop (hens): the pop door in the coop's east wall
  coop: [[48.5, 104], [47.2, 104], [45.6, 104]]
};
// The areas animals stay in (farm-local metres): the barn stalls and the milk house floor are inside buildings
const FARM2_AREAS_M = { barn: { x0: 41.2, x1: 58.8, d0: 37.2, d1: 66.8 }, milk: { x0: 67.89, x1: 68.11, d0: 56.54, d1: 56.76 }, coop: { x0: 42, x1: 46.4, d0: 102.6, d1: 105.4 } };
const FARM2_GAIT = { dairy: { stride: 1.5, walk: 1.1, wander: 0.6, turn: 1.3, gap: 1.25, nose: 1.6, swing: 0.32 }, beef: { stride: 1.55, walk: 1.1, wander: 0.6, turn: 1.2, gap: 1.35, nose: 1.65, swing: 0.32 }, hen: { stride: 0.22, walk: 0.8, wander: 0.35, turn: 4, gap: 0.22, nose: 0.2, swing: 0.5 } };
let farm2AreaCache = null;
function farm2Areas() {
      const S = farmSite(), key = S ? S.id + ':' + S.minX + ':' + S.maxZ : '';
      if (farm2AreaCache && farm2AreaCache.key === key) return farm2AreaCache;
      const W = R => farm2RectWorld(R), spokes = {};
      Object.keys(FARM2_SPOKES).forEach(k => { spokes[k] = FARM2_SPOKES[k].map(([x, d]) => farmWorld(x, d)); });
      farm2AreaCache = { key, pen: W(FARM2_LAYOUT.pen), pasture: W(FARM2_LAYOUT.pasture), run: W(FARM2_LAYOUT.run), barn: W(FARM2_AREAS_M.barn), milk: W(FARM2_AREAS_M.milk), coop: W(FARM2_AREAS_M.coop), spokes };
      return farm2AreaCache;
    }
// The way from one area to another: back out along one spoke to the pen, then out along the other
function farm2RouteBetween(from, to) {
      if (from === to) return [];
      const A = farm2Areas(), out = [];
      if (from === 'coop' || to === 'coop') { const s = A.spokes.coop; return (to === 'coop' ? s : s.slice().reverse()).map(p => ({ x: p.x, z: p.z })); }
      if (from && from !== 'pen' && from !== 'milk' && A.spokes[from]) A.spokes[from].slice().reverse().forEach(p => out.push({ x: p.x, z: p.z }));
      if (to && to !== 'pen' && A.spokes[to]) A.spokes[to].forEach(p => out.push({ x: p.x, z: p.z }));
      return out;
    }
function farm2Sprite(id) { return farm2V.sprites.get(id) || null; }
function farm2HensIndoors() {
      const wn = worldNow();
      return Boolean(wn.isNight || (typeof isRaining === 'function' && isRaining()) || farmDayInfo(farmDayNow()).frozen);
    }
// Each dairy cow in milk walks to the robot about twice a day (her own time: the cows take turns)
function farm2MilkTurn(a, hour) {
      const i = parseInt(String(a.id).slice(1), 10) || 0, t0 = (i % 6) * 0.45;
      return (hour >= 6 + t0 && hour < 6.4 + t0) || (hour >= 15 + t0 && hour < 15.4 + t0);
    }
function farm2AreaKey(a, herdOut) {
      if (a.kind === 'hen') return farm2HensIndoors() ? 'coop' : 'run';
      if (a.inPen) return !a.outFor && typeof farmBarnOpen === 'function' && farmBarnOpen() ? 'barn' : 'pen';   // (the calving pen is in the barn, js/farminside.js)
      if (herdOut) return 'pasture';
      const wn = worldNow(), d = farmDayNow();
      if (farm2Done('stalls') && (wn.isNight || !farm2GrazingSeason(d))) return 'barn';
      if (a.kind === 'dairy' && !a.calf && farm2Done('milkhouse') && farm2MilkL(a, d) > 0 && farm2MilkTurn(a, wn.hour) && farmMilkMay(a, farmMilkTurnKey())) return 'milk';
      return 'pen';
    }
// (kept for the chores: the old names of the areas)
function farm2AreaFor(a, R) { return farm2Areas()[farm2AreaKey(a, R.herdOut)]; }
function farm2RandIn(r, pad = 1.5) { return { x: r.x0 + pad + Math.random() * Math.max(0.1, r.x1 - r.x0 - 2 * pad), z: r.z0 + pad + Math.random() * Math.max(0.1, r.z1 - r.z0 - 2 * pad) }; }
function farm2AreaPad(kind) { return (FARM2_GAIT[kind] || FARM2_GAIT.dairy).nose * FARM_U + 0.3 * FARM_U; }
function farm2NewSprite(id, kind, x, z, area) {
      return { id, kind, x, z, y: getAnalyticalGroundHeight(x, z), h: Math.random() * 6.28, tx: x, tz: z, path: [], pi: 0, mode: 'graze', t: Math.random() * 6, g: 0, lie: 0, phase: Math.random() * 6.28, area, sc: 1, ref: null, dead: false, leaving: null, boarded: false };
    }
// Send a sprite to another area: along the route, then to a spot inside it
function farm2SendTo(s, area) {
      const A = farm2Areas(), r = A[area] || A.pen, p = farm2RandIn(r, Math.min(farm2AreaPad(s.kind), (r.x1 - r.x0) / 2 - 0.1, (r.z1 - r.z0) / 2 - 0.1));
      const q = s.area === 'barn' && s.stall, wz = q && !q.pen && !s.feeding && farmBarnInside(s) && farmBarnTmp.z < 3.4 && Math.abs(farmBarnTmp.x) > FARM_BARN.alley + 0.3 ? farmBarnTmp.z : null;
      s.path = s.area === 'milk' && typeof farmMilkOut === 'function' ? farmMilkOut(s, area) : farmBarnWay(s, area); if (wz != null && s.path[0] && s.path[0].back) s.path[0] = farmBarnPt(q.side * FARM_BARN.alley, wz, true);   // (called away from the waterer: straight back out of the cross-over, not over the stalls)
      if (area === 'barn') farmBarnIn(s); else s.path.push(p); s.pi = 0; s.area = area; s.mode = 'walk';
    }
function farm2Place3D() {
      if (!farm2Ensure3D()) return;
      const X = farm2State(), R = farm2Rects(), A = farm2Areas(), keep = farm2V.keep || (farm2V.keep = new Set());
      keep.clear();
      X.herd.forEach(a => {
        keep.add(a.id);
        let s = farm2V.sprites.get(a.id);
        const area = farm2AreaKey(a, R.herdOut);
        if (!s) {
          // a calf is born beside her dam; anything else (a reload) is where it was last, or somewhere in its area
          let p = a.x != null && Number.isFinite(a.x) ? { x: a.x, z: a.z } : null;
          if (a.dam) { const dam = farm2V.sprites.get(a.dam); if (dam) p = { x: dam.x + Math.sin(dam.h) * 1.1 * FARM_U, z: dam.z + Math.cos(dam.h) * 1.1 * FARM_U }; }   // (beside her)
          if (!p) p = farm2RandIn(A[area], farm2AreaPad(a.kind));
          s = farm2NewSprite(a.id, a.kind, p.x, p.z, area);
          if (typeof farmMilkFound === 'function' && farmMilkFound(s)) { /* (in the milking box as the game was closed) */ }
          else if (area === 'barn' && a.kind !== 'hen') farmBarnPut(s, a);
          // (where another stands already, as an old save may have it: to the nearest free spot there)
          else if (a.kind !== 'hen' && area !== 'barn' && area !== 'milk') {
            s.sc = a.calf ? 0.45 + 0.55 * Math.min(1, a.kg / FARM_ANIMALS[a.kind].kg) : 1; if (a.dam && a.calf) { const dam = farm2V.sprites.get(a.dam); if (dam) s.h = dam.h; }
            const all = [...farm2V.sprites.values()].filter(o => o.kind !== 'hen' && !o.dead), r = A[area], pad = Math.min(farm2AreaPad(a.kind), (r.x1 - r.x0) / 2 - 0.1, (r.z1 - r.z0) / 2 - 0.1), room = (x, z, h) => all.reduce((m, o) => Math.min(m, cowGap(s, x, z, h, o)), 9);
            if (room(s.x, s.z, s.h) < 0.15) { let best = null; for (let i = 0; i < 60; i++) { const q = farm2RandIn(r, pad), h = Math.random() * 6.28, d = Math.hypot(q.x - p.x, q.z - p.z); if (room(q.x, q.z, h) > 0.3 && (!best || d < best.d)) best = { d, h, x: q.x, z: q.z }; } if (best) { s.x = s.tx = best.x; s.z = s.tz = best.z; s.h = best.h; } }
          }
          farm2V.sprites.set(a.id, s);
        }
        s.ref = a; s.kind = a.kind; s.dead = false; s.leaving = null;
        s.sc = a.calf ? 0.45 + 0.55 * Math.min(1, a.kg / FARM_ANIMALS[a.kind].kg) : 1;
        if (s.area !== area && !s.boarded) farm2SendTo(s, area);
        else if (area === 'barn' && s.stall && !(s.path.length > s.pi) && Boolean(s.stall.pen) !== Boolean(farmBarnSlot(s, a).pen)) farm2SendTo(s, 'barn');   // (into the calving pen, or back to her stall)
        if (a.x == null) { a.x = s.x; a.z = s.z; }
      });
      // what has left the books but not the farm: sold ones wait for the hauler, dead ones lie where they fell
      X.departures.forEach(q => {
        const s = farm2V.sprites.get(q.id);
        if (!s) return;
        keep.add(q.id);
        s.leaving = q.why; s.ref = null;
        if (q.why === 'dead' && !s.dead) { s.dead = true; s.path.length = 0; s.mode = 'dead'; }
      });
      // the hens: hen0..hen(n-1); one that died lies in the run (or the coop) until he picks it up
      const n = Math.min(X.flock.n, 60), henArea = farm2HensIndoors() ? 'coop' : 'run';
      let dead = Math.min(X.flock.dead || 0, 20);
      for (let i = 0; i < 60; i++) {
        const id = 'hen' + i, s = farm2V.sprites.get(id);
        if (i < n) {
          keep.add(id);
          if (!s) { const p = farm2RandIn(A[henArea], 0.4 * FARM_U); farm2V.sprites.set(id, farm2NewSprite(id, 'hen', p.x, p.z, henArea)); }
          else if (s.area !== henArea && !s.boarded && !(typeof hensLive === 'function' && hensLive())) farm2SendTo(s, henArea);
        } else if (s && dead > 0) {
          // this hen died: it stays where it is, as one of the dead ones
          farm2V.sprites.delete(id); const did = 'deadhen' + (--dead); s.id = did; s.dead = true; s.mode = 'dead'; s.path.length = 0; farm2V.sprites.set(did, s);
        }
      }
      for (let j = 0; j < Math.min(X.flock.dead || 0, 20); j++) keep.add('deadhen' + j);
      farm2V.sprites.forEach((s, id) => { if (!keep.has(id) && !s.boarded) farm2V.sprites.delete(id); });
      farm2V.big = [...farm2V.sprites.values()].filter(s => s.kind !== 'hen');
      farm2EnsureAnimalMeshes();
    }
function farm2EnsureAnimalMeshes() {
      if (farm2V.anim) return farm2V.anim;
      const G = farm2AnimalGeometries(), A = {};
      const mat = farm2AnimalMat();
      const blob = new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), blobMat = new THREE.MeshBasicMaterial({ color: 0x14110e, transparent: true, opacity: 0.3, depthWrite: false });
      ['dairy', 'beef', 'hen'].forEach(k => {
        const n = k === 'hen' ? 80 : 40, legs = FARM2_BREEDS[k].hips.length;
        A[k] = { body: farm2Instanced(G[k].body, n, 'farm2' + k + 'Body', mat), head: farm2Instanced(G[k].head, n, 'farm2' + k + 'Head', mat), leg: farm2Instanced(G[k].leg, n * legs, 'farm2' + k + 'Legs', mat), blob: new THREE.InstancedMesh(blob, blobMat, n), legs };
        A[k].body.castShadow = true; A[k].head.castShadow = true; A[k].leg.castShadow = k !== 'hen';
        A[k].blob.name = 'farm2' + k + 'Shadow'; A[k].blob.count = 0; A[k].blob.renderOrder = 1;
        if (typeof chunkDynamic !== 'undefined') chunkDynamic.add(A[k].blob);
        A[k].box = new THREE.Box3();
        farm2Group.add(A[k].body, A[k].head, A[k].leg, A[k].blob);
      });
      farm2V.anim = A; if (typeof cattleLoad === 'function') cattleLoad();   // (asked for as the farm is laid out, not when he is already looking at them)
      return A;
    }
// The coat: the shared vertex-coloured material with a fine hair texture and the look's weathering (js/materials.js)
let farm2AnimalMatCache = null;
function farm2AnimalMat() {
      if (farm2AnimalMatCache) return farm2AnimalMatCache;
      const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0 });
      try { if (typeof finishMaterial === 'function') finishMaterial(m, 'mycelium'); m.roughness = 0.88; } catch (e) {}
      farm2AnimalMatCache = m;
      return m;
    }
const farm2Tmp = { m: new THREE.Matrix4(), h: new THREE.Matrix4(), t: new THREE.Matrix4(), r: new THREE.Matrix4(), b: new THREE.Matrix4(), l: new THREE.Matrix4(), q: new THREE.Quaternion(), s: new THREE.Vector3(), p: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), v: new THREE.Vector3(), counts: { dairy: 0, beef: 0, hen: 0 } };
// Graphics levels: what is animated within what distance (every animal is drawn at every level)
function farm2DetailM(lv) { return lv.animHz <= 12 ? 55 : lv.animHz <= 30 ? 100 : 160; }
function farm2StepSprite(s, dt, now, lv, night) {
      const G = FARM2_GAIT[s.kind] || FARM2_GAIT.dairy, U = FARM_U, big = s.kind !== 'hen';
      if (s.boarded && s.in < 1 && s.berth) return cattleBoard(s, dt);
      if (s.dead || s.boarded) { s.g += (0 - s.g) * Math.min(1, dt * 3); return 0; }
      let moved = 0;
      if (s.held > Date.now()) { s.g += (0 - s.g) * Math.min(1, dt * 1.5); if (s.lie > 0) { s.lie = Math.max(0, s.lie - dt * CATTLE.up); s.mode = 'stand'; } return 0; }   // (he has her by the halter: she stands for him, farm2Beside)
      s.t -= dt;
      // the next point: along the route first, then the spot it was heading for
      const wp = s.path.length > s.pi ? s.path[s.pi] : null;
      if (s.mode === 'walk' || wp) {
        const tx = wp ? wp.x : s.tx, tz = wp ? wp.z : s.tz, dx = tx - s.x, dz = tz - s.z, dist = Math.hypot(dx, dz);
        if (dist < (wp ? (s.area === 'barn' && !wp.back && s.pi === s.path.length - 1 ? 0.04 : s.area === 'barn' && farmBarnInside(s) ? 0.1 : 0.25) * U : 0.3)) {   // (into her stall, to the feed and the water all the way: 0.2 m short she ate off the curb)
          if (wp) { s.pi++; if (s.pi >= s.path.length) { s.path.length = 0; s.pi = 0; s.tx = tx; s.tz = tz; } }
          else if (big && s.area === 'barn' && s.stall && !s.stall.pen) { if (!s.feeding && !s.thirst) s.errand = false; s.mode = s.feeding ? 'graze' : 'stand'; s.t = s.thirst ? 0 : s.feeding ? 25 + Math.random() * 25 : 6 + Math.random() * 12; }   // (at the feed she eats, in her stall she stands a while: they lay down with the head through the headlock)
          else { s.mode = big ? (night && Math.random() < 0.6 && cowRoom(s, s.x, s.z, s.h) > 0.25 ? 'lie' : 'graze') : 'peck'; if (s.hayAt) s.mode = 'graze'; s.t = big ? s.hayAt ? 25 + Math.random() * 25 : (s.mode === 'lie' ? 40 + Math.random() * 60 : 8 + Math.random() * 14) : 1 + Math.random() * 3; }
        } else {
          // (a minute and a half on one spot on her way: a knot that will not undo itself. She goes on through it for three seconds. Pressed against another
          // already, after ten seconds: five calves in a heap in the alley took their minute and a half one after the other, and the herd was called back)
          if (big && wp) { if (s.pass > 0) s.pass -= dt; else if (s.wx === s.x && s.wz === s.z) { s.wait = (s.wait || 0) + dt; if (s.wait > 90 || (s.wait > 10 && cowRoom(s, s.x, s.z, s.h) < -0.05)) { s.pass = 3; s.wait = 0; s.passed = (s.passed || 0) + 1; } } else s.wait = 0; s.wx = s.x; s.wz = s.z; }
          if (typeof farmMilkHold === 'function' && farmMilkHold(s)) { s.mode = 'stand'; s.wait = 0; s.g += (0 - s.g) * Math.min(1, dt * 3); return 0; }
          if (!(s.pass > 0) && typeof farmBarnHold === 'function' && farmBarnHold(s)) { s.mode = 'stand'; s.g += (0 - s.g) * Math.min(1, dt * 3); return 0; }
          // (on the way with the herd, one after another through a gate: the nearest to it goes, the next stands till she has room. All at once each gave way to
          // the others, and four of six turned about before the pen's gate for a minute and a half)
          if (big && wp && !(s.pass > 0) && s.area !== 'barn' && !s.barnTrip && cowQueue(s, wp, dist)) { s.mode = 'stand'; return 0; }
          s.mode = 'walk'; s.g += (0 - s.g) * Math.min(1, dt * 3); if (wp && s.car && cowRoundCar(s, dt)) return 0; if (big && wp && s.by && s.area !== 'barn' && !s.barnTrip && !(s.pass > 0) && cowRoundCow(s, dt)) return 0;
          // stand up first if lying, then turn toward it, and only then walk (no sliding sideways)
          if (s.lie > 0.05) { s.lie = Math.max(0, s.lie - dt * (big ? CATTLE.up : 0.6)); return 0; }
          const back = Boolean(wp && wp.back), want = back ? Math.atan2(dz, -dx) : Math.atan2(-dz, dx); let dh = want - s.h; while (dh > Math.PI) dh -= 6.283; while (dh < -Math.PI) dh += 6.283; if (s.round && Math.abs(dh) < 0.5) s.round = 0; if (s.round && dh * s.round < 0) dh += 6.283 * s.round;   // (round the other way, where another stands in her way)
          const turn = Math.sign(dh) * Math.min(Math.abs(dh), G.turn * dt);
          // (another in the way of her turn or her step: she waits for her; one only strolling thinks of something else after a moment)
          if (big && turn && !cowMay(s, s.x, s.z, s.h + turn)) { if (cowStuck(s, wp, dt)) return 0; if (s.stuck > 1.5) { s.round = -Math.sign(dh); s.stuck = 0; } } else { s.h += turn; moved += Math.abs(turn) * 0.35 * U; if (big && turn) s.stuck = 0; }
          if (Math.abs(dh) < (big && s.area === 'barn' && !back && s.pi === s.path.length - 1 ? 0.05 : 0.6)) {   // (straight before she goes in between the bars)
            // (on the way with the herd a calf trots to keep up: at a pace of her own size she was still walking when he gave the move up)
            const last = big && s.area === 'barn' && wp && s.pi === s.path.length - 1 && !back, sp = (wp || dist > 12 * U ? G.walk * Math.max(0.9, s.sc) : G.wander * s.sc) * U * (last ? Math.max(0.3, Math.min(1, dist / (0.9 * U))) : 1), k = Math.min(dist, sp * dt * (1 - Math.abs(dh) / 0.6 * 0.7));
            const way = back ? -0.6 : 1;   // (out of her stall backwards)
            const x = s.x + Math.cos(s.h) * k * way, z = s.z - Math.sin(s.h) * k * way; if (k > 0 && !(big ? cowMay(s, x, z, s.h) : cowCarMay(s, x, z, s.h))) { cowStuck(s, wp, dt); return moved; }
            s.x = x; s.z = z; moved += k; if (big) s.stuck = 0;
          }
        }
      } else if (s.t <= 0) {
        if (s.mode === 'stand' || s.mode === 'look') {
          // a new spot nearby in its area (clear of the fence by its body length)
          const A = farm2Areas(), r = A[s.area] || A.pen, pad = Math.min(farm2AreaPad(s.kind), (r.x1 - r.x0) / 2 - 0.1, (r.z1 - r.z0) / 2 - 0.1), near = big ? 6 : 2;
          if (s.area === 'barn' && (cattleDrink(s, night) || farmBarnNext(s, night))) return 0;
          if (s.area === 'milk') { s.mode = 'stand'; s.t = 30; return 0; }
          s.hayAt = null; const hay = big && typeof farmHayCowSpot === 'function' && !(s.lie > 0.05) && Math.random() < 0.7 && farmHayCowSpot(s); if (hay) { s.hayAt = hay; s.path = [hay.out, hay]; s.pi = 0; s.mode = 'walk'; return moved; }   // (hay lies before them: to it)
          let p = farm2RandIn(r, pad); const dam = s.ref && s.ref.calf && s.ref.dam && farm2V.sprites.get(s.ref.dam);
          // (a calf keeps by her mother: beside her, on the side she is on)
          if (dam && !dam.dead && dam.area === s.area) { const nx = Math.sin(dam.h), nz = Math.cos(dam.h), k = ((s.x - dam.x) * nx + (s.z - dam.z) * nz < 0 ? -1 : 1) * (1.5 + Math.random() * 0.6) * FARM_U, f = (Math.random() - 0.5) * 1.2 * FARM_U; p.x = dam.x + nx * k + nz * f; p.z = dam.z + nz * k - nx * f; }
          const by = q => ({ x: Math.max(r.x0 + pad, Math.min(r.x1 - pad, s.x + Math.max(-near, Math.min(near, q.x - s.x)))), z: Math.max(r.z0 + pad, Math.min(r.z1 - pad, s.z + Math.max(-near, Math.min(near, q.z - s.z)))) }); p = by(p);
          if (big) { let i = 0; p = cowSpot(s, r, pad, () => (i++ ? by(farm2RandIn(r, pad)) : p)); if (!p) { s.mode = 'look'; s.t = 3 + Math.random() * 5; return moved; } }
          s.tx = p.x; s.tz = p.z;
          s.mode = 'walk';
        } else { s.mode = s.mode === 'lie' && !night ? 'stand' : 'look'; s.t = big ? 2 + Math.random() * 4 : 0.5 + Math.random(); }
      }
      // the head and the legs follow the mode
      const wantG = s.mode === 'graze' ? 1 : s.mode === 'peck' ? (Math.sin(now * 0.012 + s.x) > 0.2 ? 1 : 0.25) : 0;
      s.g += (wantG - s.g) * Math.min(1, dt * (big ? 1.5 : 6));
      const wantLie = s.mode === 'lie' ? 1 : 0;
      if (s.lie !== wantLie) s.lie = wantLie > s.lie ? Math.min(1, s.lie + dt * (big ? CATTLE.down : 0.4)) : Math.max(0, s.lie - dt * (big ? CATTLE.up : 0.6));
      return moved;
    }
// The room she takes: seven rounds along her, tail to muzzle ([metres before her middle, share of half her width], at a grown one's size)
const COW_ROUNDS = [[-1.06, 0.36], [-0.80, 0.78], [-0.42, 1], [0, 1], [0.40, 1], [0.76, 0.66], [1.10, 0.60]];
const cowWide = s => (s.halfSc === s.sc ? s.half : (s.halfSc = s.sc, s.half = cattleHalf(s))) + (s.lie > 0.05 || s.mode === 'lie' ? 0.07 * s.sc : 0);
const cowNear = { d: 9, nx: 0, nz: 0 };
// How far apart a, standing at (x, z) with heading h, and b are, skin to skin, in metres (below nought: in each other), and which way b lies from her
function cowGap(a, x, z, h, b, at = 0) {
      const U = FARM_U, O = cowNear, la = a.sc * U, lb = b.sc * U, ra = cowWide(a), rb = cowWide(b), ca = Math.cos(h), sa = -Math.sin(h), bx = at ? b.tx : b.x, bz = at ? b.tz : b.z, cb = Math.cos(b.h), sb = -Math.sin(b.h), dx = bx - x, dz = bz - z; O.d = 9;
      if (dx * dx + dz * dz > 14 * U * U) return 9;
      for (const [u, p] of COW_ROUNDS) for (const [v, q] of COW_ROUNDS) { const ex = dx + cb * v * lb - ca * u * la, ez = dz + sb * v * lb - sa * u * la, e = Math.hypot(ex, ez), d = e / U - ra * p - rb * q; if (d < O.d) { O.d = d; O.nx = ex / (e || 1); O.nz = ez / (e || 1); } }
      return O.d;
    }
// The least room to any other, were she there; but: those that count
function cowRoom(s, x, z, h, but) { let m = but ? 9 : Math.max(0.01, cowCar(s, x, z, h)); for (const o of farm2V.big || []) { if (o === s || o.dead || o.boarded || (but && !but(o))) continue; m = Math.min(m, cowGap(s, x, z, h, o)); if (o.mode === 'walk' && o.path.length <= o.pi && !(o.area === 'barn')) m = Math.min(m, cowGap(s, x, z, h, o, 1)); } return m; }
// How far he is from her skin, were she there, in metres: he on foot, his arms full or not
function cowHim(s, x, z, h) {
      const k = state.botPos, U = FARM_U; if (!k || state.riding || Math.abs(k.x - x) > 5 || Math.abs(k.z - z) > 5) return 9;
      const c = Math.cos(h) * s.sc * U, n = -Math.sin(h) * s.sc * U, r = cowWide(s), own = typeof carriedObject !== 'undefined' && carriedObject ? 0.75 : 0.35; let m = 9;
      for (const [u, p] of COW_ROUNDS) m = Math.min(m, Math.hypot(k.x - x - c * u, k.z - z - n * u) / U - r * p - own); return m;
    }
// May she go on to there: not nearer than a hand's breadth to another, unless it takes her away from her
const COW_ROOM = 0.10;
function cowMay(s, x, z, h) {
      const him = cowHim(s, x, z, h); if (him < COW_ROOM && him < cowHim(s, s.x, s.z, s.h) - 1e-5) return false;   // (nor into him)
      if (!cowCarMay(s, x, z, h)) return false;   // (nor into a vehicle, held up for however long: BUG-718)
      if (s.pass > 0) return true;
      for (const o of farm2V.big || []) { if (o === s || o.dead || o.boarded) continue; const d = cowGap(s, x, z, h, o); if (d < COW_ROOM * Math.min(s.sc, o.sc) && d < cowGap(s, s.x, s.z, s.h, o) - 1e-5) { s.by = o; s.byAt = performance.now(); return false; } }
      return true;
    }
// The vehicles on the farm, as far down as she reaches: looked at four times a second, while one of them is on her feet. A cow knew him and the other cows, and
// walked through a truck that stood in her way (BUG-718). (The cattle dealer's trailer is none to the one that goes up into it, only to her: held off by it she stood
// behind its open gate for ten minutes, until the time ran out: BUG-802, js/farmhaul.js)
const COW_CAR = { ROOM: 0.3, TURN: 0.05, IN: -0.05, WAIT: 1.2, AGAIN: 3 }, cowCars = { at: -1e9, list: [] };
function cowCarsNow() {
      const C = cowCars, now = performance.now(); if (now - C.at < 250 && now >= C.at) return C.list;
      C.at = now; C.list = []; if (typeof vsVehiclesNear !== 'function') return C.list;
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const s of farm2V.sprites.values()) { if (s.dead || s.boarded) continue; x0 = Math.min(x0, s.x); x1 = Math.max(x1, s.x); z0 = Math.min(z0, s.z); z1 = Math.max(z1, s.z); }
      if (x0 > x1) return C.list;
      const all = []; vsVehiclesNear((x0 + x1) / 2, (z0 + z1) / 2, Math.max(x1 - x0, z1 - z0) / 2 + 8, new Set(), all);
      for (const v of all) {
        const g = v.boxes.length ? getIslandGroundHeight(v.boxes[0].x, v.boxes[0].z) : 0, low = v.boxes.filter(b => b.y0 < g + 1.45 * FARM_U && b.y1 > g + 0.15); if (!low.length) continue;
        // (its outline along the way it faces, for the way round it)
        const { ux, uz } = low[0], O = { a0: Infinity, a1: -Infinity, c0: Infinity, c1: -Infinity };
        for (const b of low) { const a = b.x * ux + b.z * uz, c = b.z * ux - b.x * uz, k = Math.abs(b.ux * ux + b.uz * uz), n = Math.abs(b.ux * uz - b.uz * ux), l = b.hl * k + b.hw * n, w = b.hl * n + b.hw * k; O.a0 = Math.min(O.a0, a - l); O.a1 = Math.max(O.a1, a + l); O.c0 = Math.min(O.c0, c - w); O.c1 = Math.max(O.c1, c + w); }
        const a = (O.a0 + O.a1) / 2, c = (O.c0 + O.c1) / 2; C.list.push({ id: v.id, boxes: low, ux, uz, O, x: a * ux - c * uz, z: a * uz + c * ux, r: Math.hypot(O.a1 - O.a0, O.c1 - O.c0) / 2 });
      }
      return C.list;
    }
// How far she is from the nearest of them, were she there, in metres (below nought: in it); s.car: which one
function cowCar(s, x, z, h) {
      const U = FARM_U, L = s.kind === 'hen' ? 0.2 : 1.8 * s.sc * U, c = Math.cos(h) * s.sc * U, n = -Math.sin(h) * s.sc * U; let m = 9;
      for (const v of cowCarsNow()) {
        if (s.area === 'trailer' && v.id === FARM_HAUL_IDS[1]) continue;
        if (Math.hypot(v.x - x, v.z - z) > v.r + L + U) continue; const w = s.kind === 'hen' ? 0.12 : cowWide(s);
        for (const b of v.boxes) for (const [u, p] of s.kind === 'hen' ? COW_HEN : COW_ROUNDS) {
          const dx = x + c * u - b.x, dz = z + n * u - b.z, a = Math.abs(dx * b.ux + dz * b.uz) - b.hl, e = Math.abs(dz * b.ux - dx * b.uz) - b.hw, d = (a > 0 || e > 0 ? Math.hypot(Math.max(a, 0), Math.max(e, 0)) : Math.max(a, e)) / U - w * p; if (d < m) { m = d; s.car = v; }
        }
      }
      return m;
    }
const COW_HEN = [[0, 1]];
// (one set down on her she walks out of, whichever way)
function cowCarMay(s, x, z, h) {
      const d = cowCar(s, x, z, h), v = s.car; if (d >= (h === s.h ? COW_CAR.ROOM : COW_CAR.TURN)) return true;
      const was = cowCar(s, s.x, s.z, s.h); if (was < COW_CAR.IN || d >= was - 1e-5) return true;
      s.car = v; s.carAt = performance.now(); return false;
    }
function cowBackFree(s, q, side) { const y = getIslandGroundHeight(s.x, s.z); return typeof solidStill !== 'function' || solidRoom(solidStill(q.x, q.z, y, side + 0.3), q.x, q.z, y, side).d >= side - 0.02; }   // (no fence at her back)
// Held up by a vehicle on her way: round it, by the shorter side with room for her between the fences; none: she waits, and looks again after a while
function cowRoundCar(s, dt) {
      const now = performance.now(); if (!s.car || !(now - s.carAt < 400)) { s.carS = 0; return false; }
      s.carS = (s.carS || 0) + dt; if (s.carS < COW_CAR.WAIT || s.carAsk > now) return false; s.carAsk = now + COW_CAR.AGAIN * 1000;
      const way = cowWayRound(s, s.car, (x, z, h, more = 0) => cowCar(s, x, z, h) < COW_CAR.ROOM + more); s.car = null; if (!way) return false; s.carS = 0; return true;
    }
// Held up by another that stands or lies in her way: round her in the same manner; with no room for that the other gets up and makes way. Every step towards her was
// undone by the push apart, so the minute and a half for a knot never ran out either: a calf stood before a cow lying by the trailer for the dealer's ten minutes
const COW_BY = { WAIT: 1.5, AGAIN: 4, UP: 2 };
function cowRoundCow(s, dt) {
      const now = performance.now(), o = s.by; if (!o || !(now - s.byAt < 1500) || o.dead || o.boarded) { s.byS = s.byNo = 0; return false; }
      s.byS = (s.byS || 0) + dt; if (s.byS < COW_BY.WAIT || s.byAsk > now || o.path.length > o.pi || s.held > Date.now()) return false; s.byAsk = now + COW_BY.AGAIN * 1000;
      const U = FARM_U, ux = Math.cos(o.h), uz = -Math.sin(o.h), a = o.x * ux + o.z * uz, c = o.z * ux - o.x * uz, L = 1.3 * o.sc * U, W = cowWide(o) * U, v = { ux, uz, O: { a0: a - L, a1: a + L, c0: c - W, c1: c + W } };
      const hit = (x, z, h, more = 0) => { if (cowCar(s, x, z, h) < COW_CAR.ROOM + more) return true; for (const q of farm2V.big || []) if (q !== s && !q.dead && !q.boarded && cowGap(s, x, z, h, q) < COW_ROOM * Math.min(s.sc, q.sc) + 0.03 + more) return true; return false; };
      if (cowWayRound(s, v, hit)) { s.by = null; s.byS = s.byNo = 0; return true; }
      if ((s.byNo = (s.byNo || 0) + 1) >= COW_BY.UP && !(o.held > Date.now()) && o.area !== 'barn' && o.area !== 'milk' && o.area !== 'trailer') { cowMakeWay(o, s); s.byNo = 0; }
      return false;
    }
// Up, and to the place in her pen that lies furthest off the other's way (she walks there as always: into nobody)
function cowMakeWay(o, s) {
      const A = farm2Areas(), r = A[o.area] || A.pen, pad = Math.min(farm2AreaPad(o.kind), (r.x1 - r.x0) / 2 - 0.1, (r.z1 - r.z0) / 2 - 0.1), w = s.path[s.pi], L = Math.hypot(w.x - s.x, w.z - s.z) || 1, ux = (w.x - s.x) / L, uz = (w.z - s.z) / L; let best = null;
      for (let i = 0; i < 24; i++) { const p = farm2RandIn(r, pad), a = Math.max(0, Math.min(L, (p.x - s.x) * ux + (p.z - s.z) * uz)), off = Math.min(6, Math.hypot(p.x - s.x - ux * a, p.z - s.z - uz * a)) - 0.1 * Math.hypot(p.x - o.x, p.z - o.z); if (!best || off > best.off) best = { off, x: p.x, z: p.z }; }
      o.hayAt = null; o.tx = best.x; o.tz = best.z; o.mode = 'walk'; o.stuck = 0;
    }
// Round a thing on the ground (ux, uz: the way it faces, O: its outline along that) to the first point of her way past it. hit: what she may not be in on it. True: her way goes round it now
function cowWayRound(s, v, hit) {
      const U = FARM_U, far = (1.25 * s.sc + COW_CAR.ROOM) * U, side = (cowWide(s) + COW_CAR.ROOM + 0.1) * U; let j = s.pi; while (j < s.path.length - 1 && hit(s.path[j].x, s.path[j].z, s.h, 0.2)) j++;
      const at = (a, c) => ({ x: a * v.ux - c * v.uz, z: a * v.uz + c * v.ux }), O = v.O, corners = far => [at(O.a0 - far, O.c0 - far), at(O.a1 + far, O.c0 - far), at(O.a1 + far, O.c1 + far), at(O.a0 - far, O.c1 + far)], to = s.path[j];
      const ok = (p, q) => { const L = Math.hypot(q.x - p.x, q.z - p.z), n = Math.max(1, Math.ceil(L / 0.6)), h = Math.atan2(-(q.z - p.z), q.x - p.x), y = getIslandGroundHeight(p.x, p.z); for (let i = 1; i <= n; i++) { const x = p.x + (q.x - p.x) * i / n, z = p.z + (q.z - p.z) * i / n; if (hit(x, z, h)) return false; if (typeof solidStill === 'function' && solidRoom(solidStill(x, z, y, side + 0.3), x, z, y, side).d < side - 0.02) return false; } return true; };
      // (with her nose at it every first leg swung her side into it, and she stood there for as long as it did: then a step or two backwards first)
      let best = null, back = 0, me = { x: s.x, z: s.z };
      for (; back <= 3 && !best; back++) {
      if (back) { const q = { x: s.x - Math.cos(s.h) * back * 0.8 * U, z: s.z + Math.sin(s.h) * back * 0.8 * U }; if (!cowMay(s, q.x, q.z, s.h) || !cowBackFree(s, q, side)) break; me = q; }
      // (corners well off it first; in a pen those lie in the fence, and nearer ones do)
      for (const k of [1, 0.75, 0.5]) { if (best) break; const K = corners(far * k);
      for (let i = 0; i < 4; i++) for (const way of [1, -1]) for (let n = 1; n <= 3; n++) {
        const pts = []; for (let k = 0; k < n; k++) pts.push(K[(i + way * k + 8) % 4]);
        let len = 0, p = me; for (const q of [...pts, to]) { len += Math.hypot(q.x - p.x, q.z - p.z); p = q; } if (best && len >= best.len) continue;
        p = me; if ([...pts, to].every(q => { const y = ok(p, q); p = q; return y; })) best = { len, pts: back ? [{ ...me, back: true }, ...pts] : pts };
      }
      }
      }
      if (!best) return false;
      s.path.splice(s.pi, j - s.pi, ...best.pts); return true;
    }
// A spot in r to go to with nobody on it or on the straight way there; null: none found now
function cowSpot(s, r, pad, pick) {
      for (let i = 0; i < 8; i++) {
        const p = pick(), h = Math.atan2(-(p.z - s.z), p.x - s.x), d = Math.hypot(p.x - s.x, p.z - s.z), n = Math.ceil(d / (0.8 * FARM_U)); let ok = cowRoom(s, p.x, p.z, h) > 0.35;
        for (let k = 1; ok && k < n; k++) ok = cowRoom(s, s.x + (p.x - s.x) * k / n, s.z + (p.z - s.z) * k / n, h) > 0.2;
        if (ok) return p;
      }
      return null;
    }
// On the way with the herd: another close by has less of the same way to go, and she is not standing in that one's way
function cowQueue(s, wp, dist) {
      const left = s.path.length - s.pi, U = FARM_U;
      for (const o of farm2V.big || []) {
        if (o === s || o.dead || o.boarded || !o.path || !(o.path.length > o.pi) || o.area !== s.area || o.held > Date.now()) continue;
        const n = o.path.length - o.pi, q = o.path[o.pi], e = Math.hypot(q.x - o.x, q.z - o.z); if (n > left || (n === left && (e > dist || (e === dist && o.x > s.x))) || Math.hypot(o.x - s.x, o.z - s.z) > 3.4 * U) continue;
        if (o.by === s && o.stuck > 0.2) continue;   // (she is what holds that one up: on, and out of her way)
        return true;
      }
      return false;
    }
// Held up by another. True: she has given it up
function cowStuck(s, wp, dt) {
      s.stuck = (s.stuck || 0) + dt; if (wp || s.stuck < 0.7) return false;
      s.stuck = 0; s.tx = s.x; s.tz = s.z; s.mode = 'look'; s.t = 1.5 + Math.random() * 3; return true;
    }
// Keep apart: from each other (by body size) and from him
function farm2Separate(list, dt) {
      const U = FARM_U, kx = state.botPos ? state.botPos.x : 1e9, kz = state.botPos ? state.botPos.z : 1e9, now = Date.now(), sees = list.some(a => a.held > now);
      for (let i = 0; i < list.length; i++) {
        const a = list[i];
        if (a.dead || a.boarded) continue;
        for (let j = i + 1; j < list.length; j++) {
          const b = list[j];
          if (b.dead || b.boarded || (typeof farmBarnInside === 'function' && (a.area === 'barn' || a.barnTrip) && (b.area === 'barn' || b.barnTrip) && farmBarnInside(a) && farmBarnInside(b))) continue;   // (each has her own stall there)
          // (a step aside for one that comes close; one lying down stays, the other goes)
          const d = cowGap(a, a.x, a.z, a.h, b); if (d > 0.2) continue; const { nx, nz } = cowNear, la = a.lie > 0.05, lb = b.lie > 0.05; if (la && lb) continue;
          // (the one he sees to stays where she is, the other goes all the way round her: they shoved her along from under his hands)
          if (d < -0.05) { const dx = b.x - a.x, dz = b.z - a.z, e = Math.hypot(dx, dz) || 1, k = 0.35 * U * dt, u = a.held > now || la ? 0 : 1, v = b.held > now || lb ? 0 : 1; a.x -= dx / e * k * u; a.z -= dz / e * k * u; b.x += dx / e * k * v; b.z += dz / e * k * v; continue; }   // (in one another, as she came off the trailer or was born: straight apart)
          const push = Math.min(0.35 * U * dt, (0.2 - d) * U * 0.5), pa = a.held > now || la ? 0 : b.held > now || lb ? 2 : 1, pb = b.held > now || lb ? 0 : a.held > now || la ? 2 : 1;
          if (cowMay(a, a.x - nx * push * pa, a.z - nz * push * pa, a.h)) { a.x -= nx * push * pa; a.z -= nz * push * pa; } if (cowMay(b, b.x + nx * push * pb, b.z + nz * push * pb, b.h)) { b.x += nx * push * pb; b.z += nz * push * pb; }
        }
// (from him: by the nearest point of her from tail to muzzle, not by her middle: while he saw to one cow the others put their heads and flanks into him)
        if (a.held > now || Math.abs(a.x - kx) > 6 || Math.abs(a.z - kz) > 6) continue;
        const c = Math.cos(a.h), n = -Math.sin(a.h), L = U * a.sc, B = FARM2_BREEDS[a.kind], u = Math.max(-0.95 * L, Math.min(1.25 * L, (kx - a.x) * c + (kz - a.z) * n)), dx = a.x + c * u - kx, dz = a.z + n * u - kz, d = Math.hypot(dx, dz), room = (B && B.body ? cattleHalf(a) : 0.35 * a.sc) * U + (sees ? 1 : 0.62);   // (his arms out to the one he sees to)
        if (d < room) { const push = Math.min(0.9 * U * dt, room - d), ux = d > 1e-3 ? dx / d : n, uz = d > 1e-3 ? dz / d : -c; if (cowCarMay(a, a.x + ux * push, a.z + uz * push, a.h)) { a.x += ux * push; a.z += uz * push; } }
      }
    }
// The animals as bodies in his way (js/solid.js): a cow is four rounds in a row, hips to neck
function farm2AnimalsSolid(x, z, reach, put) {
      if (!farm2V.sprites.size || !farm2V.anim || !farmGroup || farmGroup.userData.near === false) return;
      const U = FARM_U;
      farm2V.sprites.forEach(s => {
        if (s.kind === 'hen' || Math.abs(s.x - x) > reach + 3 || Math.abs(s.z - z) > reach + 3) return;
        const r = cattleHalf(s) * U, y0 = s.y, y1 = s.y + (s.dead || s.lie > 0.5 ? 0.9 : 1.3) * U * s.sc, c = Math.cos(s.h), n = -Math.sin(s.h);
        for (const k of [-0.62, -0.2, 0.25, 0.7]) put(farm2V.anim[s.kind].body, s.x + c * k * U * s.sc, s.z + n * k * U * s.sc, r, y0, y1);
      });
    }
if (typeof solid !== 'undefined') solid.living.push(farm2AnimalsSolid);
// The cows within reach of a spot as rounds in his way (js/motion.js), or null: he ran into one standing in the pen, 16 cm deep, as nothing told him of her till he touched her
function farm2CowsAt(x, z, reach) {
      if (typeof farm2V === 'undefined' || !farm2V.sprites || !farm2V.sprites.size || !farmGroup || farmGroup.userData.near === false) return null;
      const U = FARM_U; let out = null;
      for (const s of farm2V.sprites.values()) {
        if (s.kind === 'hen' || s.boarded || Math.abs(s.x - x) > reach || Math.abs(s.z - z) > reach) continue;
        const r = cattleHalf(s) * U, c = Math.cos(s.h) * U * s.sc, n = -Math.sin(s.h) * U * s.sc; for (const k of [-0.62, -0.2, 0.25, 0.7]) (out = out || []).push({ x: s.x + c * k, z: s.z + n * k, r, cow: s });
      }
      return out;
    }
// Hens run out from under his feet
function farm2HensAside(dt) {
      const k = state.botPos; if (!k) return;
      const room = 0.42 * FARM_U, far = room * 1.6;
      farm2V.sprites.forEach(s => { if (s.kind !== 'hen' || s.dead) return; const dx = s.x - k.x, dz = s.z - k.z, d = Math.hypot(dx, dz); if (d >= far || d < 1e-3) return; const p = Math.min(3.5 * FARM_U * dt, far - d); s.x += dx / d * p; s.z += dz / d * p; s.h = Math.atan2(-dz, dx); });
    }
function farm2AnimalsFrame(now) {
      if (!farm2V.anim || !farm2Group || farmGroup.userData.near === false || !camera) return;
      const lv = farm2Level(), dtMs = now - farm2V.lastAnim;
      if (dtMs < 1000 / lv.animHz) return;
      const dt = Math.min(0.5, dtMs / 1000) * farmFastK();
      farm2V.lastAnim = now;
      const st = farmBuildingRect('barn'), d0 = Math.hypot(camera.position.x - st.x, camera.position.z - st.z);
      if (d0 > 330) return;
      // (when the sprites were last really stepped here: js/farmhaul.js steps walking cattle itself when this is stale)
      farm2V.steppedAt = now;
      const U = FARM_U, T = farm2Tmp, night = worldNow().isNight, A = farm2V.anim, C = T.counts, detail = farm2DetailM(lv) * U;
      C.dairy = 0; C.beef = 0; C.hen = 0;
      ['dairy', 'beef', 'hen'].forEach(k => A[k].box.makeEmpty());
      const flock = typeof hensStep === 'function' && hensStep(dt, night);   // (the hens by themselves: js/hens.js)
      farm2V.sprites.forEach(s => {
        if (flock && s.kind === 'hen') return; const moved = farm2StepSprite(s, dt, now, lv, night);
        if (moved > 0) s.phase += moved / ((FARM2_GAIT[s.kind] || FARM2_GAIT.dairy).stride * U * Math.max(0.5, s.sc)) * 6.283;
        if (s.ref && s.kind !== 'hen') { s.ref.x = Math.round(s.x * 10) / 10; s.ref.z = Math.round(s.z * 10) / 10; }
      });
      if (farm2V.big) farm2Separate(farm2V.big, dt);
      if (!flock) farm2HensAside(dt);
      // (nudged by the others: still inside its own area, unless it is on its way somewhere)
      const Ar = farm2Areas();
      farm2V.sprites.forEach(s => {
        if (s.dead || s.boarded || s.path.length > s.pi || (flock && s.kind === 'hen')) return;
        const r = Ar[s.area]; if (!r) return;
        const pad = Math.min((s.kind === 'hen' ? 0.15 : 0.5) * FARM_U, (r.x1 - r.x0) / 2, (r.z1 - r.z0) / 2);
        s.x = Math.max(r.x0 + pad, Math.min(r.x1 - pad, s.x)); s.z = Math.max(r.z0 + pad, Math.min(r.z1 - pad, s.z));
      });
      // (the cattle's own bodies, js/cattle.js, once their files are there; the drawn ones until then)
      const own = typeof cattleBegin === 'function' && cattleBegin(), ownHens = typeof hensBegin === 'function' && hensBegin();
      farm2V.sprites.forEach(s => {
        const kind = s.kind, M = A[kind];
        if (!M || C[kind] >= M.body.instanceMatrix.count) return;
        if (kind !== 'hen' && farmInHides(s)) { s.y = farmInFloor(s.x, s.z) || s.y; return; }   // (in the shut barn: js/farminside.js)
        const i = C[kind]++, B = FARM2_BREEDS[kind], P = FARM2_POSE[kind] || { graze: 0, tip: 0, lieDrop: 0 }, sc = s.sc;
        // the ground under it, every step
        if (!(flock && kind === 'hen')) s.y = s.boarded && s.deck != null ? s.deck : (typeof farmMilkGround === 'function' && farmMilkGround(s, s.x, s.z)) || ((s.area === 'barn' || s.barnTrip) && farmInFloor(s.x, s.z)) || getAnalyticalGroundHeight(s.x, s.z);
        const near = Math.hypot(camera.position.x - s.x, camera.position.z - s.z) < detail;
        if (own && kind !== 'hen') cattlePut(s, dt, near, T);
        if (ownHens && kind === 'hen') { const on = henDraw(s, dt, T), w = on ? 0.17 * U * s.rig.size : 0; T.q.setFromAxisAngle(T.up, s.h); T.r.compose(T.p.set(s.x, s.y + 0.03, s.z), T.q, T.s.set(w * 1.2, 1, w * 0.75)); M.blob.setMatrixAt(i, T.r); M.box.expandByPoint(T.v.set(s.x, s.y, s.z)); return; }
        const lie = s.dead ? 0 : s.lie, drop = s.dead ? (kind === 'hen' ? 0.1 : B.body[2]) * U * sc : -P.lieDrop * lie * sc;
        // body: up, heading, size; a hen tips forward to peck; a dead one lies on its side
        T.q.setFromAxisAngle(T.up, s.h);
        T.m.compose(T.p.set(s.x, s.y + drop, s.z), T.q, T.s.set(sc, sc, sc));
        if (s.dead) { T.r.makeRotationX(Math.PI / 2); T.m.multiply(T.r); }
        if (own && kind !== 'hen') {
          T.r.compose(T.p.set(s.x, s.y + 0.03, s.z), T.q, T.s.set(0.85 * U * sc, 1, 0.30 * U * sc)); M.blob.setMatrixAt(i, T.r); M.box.expandByPoint(T.v.set(s.x, s.y, s.z)); return;
        }
        T.b.copy(T.m);
        const tip = kind === 'hen' ? P.tip * s.g : 0;
        if (tip) { const hx = B.hip[0] * U, hy = B.hip[1] * U; T.t.makeTranslation(hx, hy, 0); T.b.multiply(T.t); T.r.makeRotationZ(-tip); T.b.multiply(T.r); T.t.makeTranslation(-hx, -hy, 0); T.b.multiply(T.t); }
        M.body.setMatrixAt(i, T.b);
        // neck and head from the shoulder: down to the grass (only near: far off it is too small to see)
        const phi = near || s.g > 0.5 ? (kind === 'hen' ? P.graze * s.g : P.graze * s.g + (s.mode === 'look' ? -0.15 : 0.05)) : 0.05;
        T.t.makeTranslation(B.neck[0] * U, B.neck[1] * U, 0); T.r.makeRotationZ(-phi);
        T.h.multiplyMatrices(T.b, T.t).multiply(T.r);
        M.head.setMatrixAt(i, T.h);
        // legs: swinging with the stride (diagonal pairs together), folded under when lying
        const walk = s.mode === 'walk' && near, amp = (FARM2_GAIT[kind] || FARM2_GAIT.dairy).swing;
        for (let k = 0; k < M.legs; k++) {
          const [hx, hz] = B.hips[k], front = hx > 0, diag = kind === 'hen' ? k * Math.PI : (k === 0 || k === 3) ? 0 : Math.PI;
          let a = walk ? Math.sin(s.phase + diag) * amp : 0;
          // (folded: the front legs tuck back under the chest, the hind legs forward under the belly)
          if (lie > 0) a = a * (1 - lie) + (front ? -1.45 : 1.45) * lie;
          T.t.makeTranslation(hx * U, B.hipY * U, hz * U); T.r.makeRotationZ(a);
          T.l.multiplyMatrices(T.m, T.t).multiply(T.r);
          M.leg.setMatrixAt(i * M.legs + k, T.l);
        }
        // the soft contact shadow under it
        const R = (kind === 'hen' ? 0.2 : 0.75) * U * sc;
        T.q.setFromAxisAngle(T.up, s.h); T.r.compose(T.p.set(s.x, s.y + 0.03, s.z), T.q, T.s.set(R * (kind === 'hen' ? 1.2 : 1.5), 1, R * 0.7));
        M.blob.setMatrixAt(i, T.r);
        M.box.expandByPoint(T.v.set(s.x, s.y, s.z));
      });
      ['dairy', 'beef', 'hen'].forEach(k => {
        const M = A[k], n = (k === 'hen' ? ownHens : own) ? 0 : C[k]; M.blob.count = C[k];
        M.body.count = n; M.head.count = n; M.leg.count = n * M.legs;
        M.body.instanceMatrix.needsUpdate = true; M.head.instanceMatrix.needsUpdate = true; M.leg.instanceMatrix.needsUpdate = true; M.blob.instanceMatrix.needsUpdate = true;
        if (!M.boundAt || now - M.boundAt > 1500) {
          M.boundAt = now;
          if (!M.body.boundingSphere) M.body.boundingSphere = new THREE.Sphere();
          if (M.box.isEmpty()) M.body.boundingSphere.radius = 0;
          else { M.box.expandByScalar(6); M.box.getBoundingSphere(M.body.boundingSphere); }
          M.head.boundingSphere = M.body.boundingSphere; M.leg.boundingSphere = M.body.boundingSphere; M.blob.boundingSphere = M.body.boundingSphere;
        }
      });
      if (ownHens) hensEnd();
      if (own) cattleEnd({ dairy: A.dairy.box, beef: A.beef.box });
    }

// --- All of it, refreshed (cheap when nothing changed: each part keeps a signature) -------------------------------------------
function farm2Refresh3D(force = false) {
      if (!farm2Started() || !farm2Ensure3D()) return;
      try {
        if (force) { farm2V.haySig = ''; }
        farm2BuildOrchard(); farm2BuildHay(); farm2BuildFences();
        if (farm2Cattle().length || farm2State().flock.n) farm2Place3D();
        const mt = farmBuildingMeshes.milkhouse;
        if (mt) mt.traverse(o => { if (o.userData && o.userData.tank) o.scale.set(1, 1, 1); });
      } catch (e) { console.warn('farm2 3D', e); }
    }
function farm2FieldsFrame(now) {
      if (!farm2Started() || !farmGroup || farmGroup.userData.near === false) return;
      farm2State().plots.forEach(p => { if (farmFieldMeshes[p.id]) farmFillCrop(p); });
      farm2AnimalsFrame(now);
      // the hay wagon's load, the airblast fan
      const wag = farmImplMeshes.balewagon;
      const X = farm2State();
      if (wag && wag.userData.load) wag.userData.load.forEach((b, i) => { b.visible = i < (X.wagonBales || 0) && !X.wagonSquare; });
      if (wag && typeof farmWagonShow === 'function' && X.wagonSquare && !(wag.userData.squares && wag.userData.squares.userData.n === X.wagonBales)) farmWagonShow(X.wagonBales || 0, wag.userData.squareSide || 1);
      const ab = farmImplMeshes.airblast;
      if (ab && ab.userData.blower && farmImplState.working === 'airblast') ab.userData.blower.rotation.x += 0.6;
    }

// --- For the AI and the Brain tab ------------------------------------------------------------------------------------------------
function farm2SummaryForAI() {
      if (!farm2Started()) return farm2Ready() ? 'not started (you could grow a mixed farm on the empty north-west of your farm: orchard, vegetables, cows, hens and hay)' : '';
      const X = farm2State(), b = farm2FeedBudget(), O = X.orchard;
      const chore = farm2NextChore();
      return `orchard ${O.planted.apple} apple / ${O.planted.cherry} cherry trees (${farm2OrchardStage('apple')}); plots: ${farm2Veg().map(p => `${p.name.toLowerCase()} ${p.crop ? `${p.crop} ${(farmCropStage(p) || {}).name || ''}` : p.soil}`).join(', ')}; hay field: ${farm2HayField() ? `${Math.round(farm2HayField().g * 100)}% grown, ${farm2HayField().cutsThisYear || 0} cuts this year` : 'not sown yet'}; hay in shed ${X.hay.round} round + ${X.hay.square} square (${Math.round(b.hayHaveKg / 100) / 10} t, ${b.hayShortKg ? Math.round(b.hayShortKg / 100) / 10 + ' t short for winter' : 'enough'}); ${farm2Adults('dairy').length} dairy cows, ${farm2Adults('beef').length} beef cows, ${X.herd.filter(a => a.calf).length} calves, ${X.flock.n} hens; bunk ${b.bunkDays} days; sick: ${X.herd.filter(a => a.sick).map(a => a.name).join(', ') || 'none'}; store: ${Object.keys(X.store).filter(k => X.store[k].n > 0).map(k => `${Math.round(X.store[k].n)} ${k}`).join(', ') || 'empty'}${farm2DeathsSince(Math.floor(farmDayNow()) - 30).length ? `; died in the last 30 days: ${farm2DeathsSince(Math.floor(farmDayNow()) - 30).slice(0, 3).map(x => x.what).join('; ')}` : ''}; next chore: ${chore ? chore.label : 'none'}`;
    }
if (typeof farmSummaryForAI === 'function') {
  const farm2OrigSummary = farmSummaryForAI;
  farmSummaryForAI = function () { const s = farm2OrigSummary(), m = farm2SummaryForAI(); return m ? `${s}; MIXED FARM: ${m}` : s; };
}
function renderFarm2Panel() {
      const el = document.getElementById('farm2Panel');
      if (!el) return;
      const F = state.farm;
      if (!F || !F.startedAt) { if (el.dataset.k !== 'none') { el.innerHTML = ''; el.dataset.k = 'none'; } return; }
      if (!farm2Started()) {
        const html = farm2Ready() ? `<div class="text-2xs text-slate-400 mt-2">Mixed farm (stage 2): not started.</div><button id="farm2StartBtn" class="ui-btn ui-btn-sm mt-1">🐄 Suggest an orchard, vegetables and animals</button>` : '';
        if (el.dataset.k !== 'ready' + farm2Ready()) { el.innerHTML = html; el.dataset.k = 'ready' + farm2Ready(); const btn = document.getElementById('farm2StartBtn'); if (btn) btn.onclick = () => { farm2StartGoal('My human suggested it, and the farm has room for it.'); renderFarm2Panel(); }; }
        return;
      }
      const X = farm2State(), b = farm2FeedBudget(), O = X.orchard, t = farm2Task() || agendaState().tasks.find(x => x.ref === 'farm:mixed');
      const pct = t ? Math.round(((t.status === 'done' ? FARM2_PLAN.length : t.step) / FARM2_PLAN.length) * 100) : 0;
      const chore = farm2NextChore(), last = X.lastChore;
      const rows = [
        `<div class="text-xs text-slate-200 mt-2">🐄 Mixed farm ${t && t.status !== 'done' ? `· set-up ${pct}%` : '· running'}</div>`,
        `<div class="text-2xs text-slate-300">Orchard: ${X.orchardLater ? `not planted yet, ${escapeHtml((w => (w ? 'waiting for ' + w.label : 'his next big job'))(farm2OrchardWait()))} · ` : ''}${O.planted.apple} apple, ${O.planted.cherry} cherry · ${escapeHtml(farm2OrchardStage('apple'))}${O.blocks.apple.fruitKg ? ` · ~${Math.round(O.blocks.apple.fruitKg)} kg apples on the trees` : ''}${O.blocks.cherry.fruitKg ? ` · ~${Math.round(O.blocks.cherry.fruitKg)} kg cherries` : ''}</div>`,
        ...farm2Veg().map(p => { const st = farmCropStage(p); return `<div class="text-2xs text-slate-300">${escapeHtml(p.name)}: ${escapeHtml(p.crop ? `${FARM_CROPS[p.crop].label}, ${st ? st.name : ''} (${Math.round(p.g * 100)}%)` : p.soil)} · water ${Math.round(p.m * 100)}%${X.irrigating[p.id] ? ' 💧' : ''} · weeds ${Math.round(p.w * 100)}%</div>`; }),
        `<div class="text-2xs text-slate-300">Hay: ${farm2HayField() ? `${escapeHtml(farm2HayField().name)} ${Math.round(Math.min(1, farm2HayField().g) * 100)}% grown, cut ${farm2HayField().cutsThisYear || 0}× this year${farm2HayField().swath ? ` · ${escapeHtml(farm2HayField().swath.stage)} at ${Math.round(farm2HayField().swath.m)}%` : ''}` : 'north field not sown yet'} · shed ${X.hay.round} round, ${X.hay.square} square (${Math.round(b.hayHaveKg / 100) / 10} t)</div>`,
        `<div class="text-2xs text-slate-300">Animals: ${farm2Adults('dairy').length} Jersey, ${farm2Adults('beef').length} Angus, ${X.herd.filter(a => a.calf).length} calves, ${X.flock.n} hens · bunk ${b.bunkDays} d, feeder ${b.feederDays} d · tank ${Math.round(X.tankL)} L${X.herd.some(a => a.sick) ? ` · sick: ${escapeHtml(X.herd.filter(a => a.sick).map(a => a.name).join(', '))}` : ''}</div>`,
        `<div class="text-2xs text-slate-400">Winter feed: need ${Math.round(b.hayNeedKg / 100) / 10} t hay, have ${Math.round(b.hayHaveKg / 100) / 10} t${b.hayComingKg ? ` + ~${Math.round(b.hayComingKg / 100) / 10} t to cut` : ''}${b.hayShortKg ? ` · <span class="text-amber-300">${Math.round(b.hayShortKg / 100) / 10} t short</span>` : ''} · grain ${Math.round(b.grainHaveKg / 100) / 10} of ${Math.round(b.grainNeedKg / 100) / 10} t</div>`,
        `<div class="text-2xs text-slate-400">Store: ${escapeHtml(Object.keys(X.store).filter(k => X.store[k].n > 0).map(k => `${Math.round(X.store[k].n)} ${k === 'eggs' ? 'doz eggs' : k === 'milk' ? 'L milk' : k === 'beef' ? 'qtr beef' : 'kg ' + k}`).join(', ') || 'empty')} · earned ${escapeHtml(farm2Money(X.earned || 0))}</div>`,
        ...farm2LackNotes().map(n => `<div class="text-2xs text-amber-300">${escapeHtml(n)}</div>`),
        ...farm2FeedNotes().map(n => `<div class="text-2xs text-amber-300">${escapeHtml(n)}</div>`),
        ...(() => { const dd = farm2DeathsSince(Math.floor(farmDayNow()) - 30); return dd.length ? [`<div class="text-2xs text-rose-300">Died in the last 30 days: ${escapeHtml(dd.slice(0, 4).map(x => x.what).join('; '))}</div>`] : []; })(),
        t && !agendaClosed(t) ? farmNowRow(t) : `<div class="text-2xs text-slate-400">Next: ${escapeHtml(chore ? chore.label : 'nothing pressing')}${last ? ` · last: ${escapeHtml(last.label)}` : ''}</div>`
      ];
      const html = rows.join('');
      if (el.dataset.k !== html) { el.innerHTML = html; el.dataset.k = html; }
    }

// --- His long goals (js/goals.js): "Grow a mixed farm" -------------------------------------------------------------------------------
const FARM2_GOAL_STAGES = [['Lay out and build', farm2PlanStepIndex('b:milkhouse') + 1], ['Pasture, machines and orchard', farm2PlanStepIndex('plotlist') + 1], ['The animals', farm2PlanStepIndex('animals') + 1], ['The first mixed year', FARM2_PLAN.length]];
function farm2PlanStepNow() { const t = agendaGet('farm:mixed') || agendaState().tasks.find(x => x.ref === 'farm:mixed'); if (!t) return -1; return t.status === 'done' ? FARM2_PLAN.length : (t.step || 0); }
function farm2GoalAdopt() {
      if (typeof goalStart !== 'function' || typeof goalsOpen !== 'function') return null;
      if (goalsOpen().some(g => g.template === 'farm2' || g.templateId === 'farm2' || /mixed farm/i.test(g.title || ''))) return null;
      try { return goalStart('farm2', { source: 'self', sourceText: 'the mixed farm' }); } catch (e) { return null; }
    }
function farm2RegisterGoal() {
      if (typeof registerGoalTemplate !== 'function' || typeof registerGoalAction !== 'function' || farm2RegisterGoal.done) return;
      farm2RegisterGoal.done = true;
      registerGoalAction('farm2plan', {
        key: () => 'farm2', label: task => task.label || 'work on the mixed farm',
        done: task => farm2PlanStepNow() >= task.upto,
        blocker: task => { const t = agendaGet('farm:mixed'); if (!t || t.status !== 'waiting') return null; const b = farm2PlanBlocker(t) || t.waitingFor; return b ? { type: 'ready', action: 'farm2plan', task, label: b.label || 'the mixed farm' } : null; },
        run: async task => {
          if (!agendaGet('farm:mixed') && farm2PlanStepNow() < 0) farm2StartGoal('One of my long goals');
          const t = agendaGet('farm:mixed');
          if (t && t.status !== 'waiting') await farm2RunPlan(t);
          return farm2PlanStepNow() >= task.upto;
        }
      });
      registerGoalTemplate('farm2', {
        title: FARM2_GOAL.title, emoji: FARM2_GOAL.emoji, base: 0.55, repeatAfterDays: 365,
        keywords: /\b(orchard|apples?|cherr(y|ies)|vegetables?|potato(es)?|carrots?|squash|beans?|cows?|cattle|dairy|milk|hens?|chickens?|eggs?|livestock|hay|bales?|pasture|feed)\b/i,
        params: () => (!farm2Ready() || farm2PlanStepNow() >= FARM2_PLAN.length ? null : {}),
        why: () => FARM2_GOAL.why,
        stages: () => FARM2_GOAL_STAGES.map(([name, upto]) => ({ name, tasks: [{ do: 'farm2plan', upto, label: name.toLowerCase() }] }))
      });
      if (farm2PlanStepNow() >= 0 && farm2PlanStepNow() < FARM2_PLAN.length) farm2GoalAdopt();
    }

// --- Starting it on his own: once the grain farm has had a season under way ---------------------------------------------------------
function farm2IdeaTick() {
      const F = state.farm;
      if (!F || !farm2Ready() || farm2Started() || !keloIsFree() || agendaOpenTasks().length >= 3) return;
      const t = agendaState().tasks.find(x => x.ref === 'farm:main');
      const since = t && t.doneAt ? (Date.now() - t.doneAt) / WORLD_DAY_MS : (F.harvests.length ? 99 : 0);
      if (since < 10 && !F.harvests.length) return;
      if (farm2Hash(7800000 + Math.floor(farmDayNow() * 4)) < 0.05) farm2StartGoal();
    }

// --- Hooks into stage 1: the scene, the ticks, fast time --------------------------------------------------------------------------------
if (typeof farmInit3D === 'function') {
  const farm2OrigInit3D = farmInit3D;
  farmInit3D = function () {
      farm2OrigInit3D();
      if (!farm2Started() || !farmSite()) return;
      farm2State().plots.forEach(p => farmRefreshFieldLook(p));
      farm2Refresh3D(true);
    };
}
if (typeof farmFastForward === 'function') {
  const farm2OrigFast = farmFastForward;
  farmFastForward = function (days) {
      farm2OrigFast(days);
      if (!farm2Started()) return;
      farm2Simulate();
      farm2State().plots.forEach(p => farmRefreshFieldLook(p, true));
      farm2Refresh3D();
    };
}
window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => { try { farm2RegisterGoal(); } catch (e) { console.warn('farm2 goal', e); } }, 1000);
  setTimeout(() => {
    try {
      if (farm2Started()) {
        const X = farm2State();
        X.wagonBales = 0; X.wagonSquare = false; X.hay.lift = 0;
        farm2Simulate();
        if (farmSite()) { X.plots.forEach(p => farmRefreshFieldLook(p)); farm2Refresh3D(true); }
      }
      if (typeof keloEveryFrame === 'function') keloEveryFrame(now => { try { farm2FieldsFrame(now); } catch (e) {} });
      const farm2Tick = () => {
        try {
          farm2IdeaTick();
          // a plan under way joins his long goals once he has room for another (js/goals.js keeps two open)
          if (Math.random() < 0.08 && farm2PlanStepNow() >= 0 && farm2PlanStepNow() < FARM2_PLAN.length) farm2GoalAdopt();
          if (farm2Started()) { farm2Simulate(); if (Math.random() < 0.25) { farm2State().plots.forEach(p => farmRefreshFieldLook(p, true)); farm2Refresh3D(); } }
          renderFarm2Panel();
        } catch (e) { console.warn('farm2 tick', e); }
      };
      if (typeof perfEvery === 'function') perfEvery(4000, farm2Tick); else setInterval(farm2Tick, 4000);
      renderFarm2Panel();
    } catch (e) { console.warn('farm2 init', e); }
  }, 900);
});
// Tests: the owner sends every open mixed-farm list (stage 1's farmSendAllLists sends them too)
function farm2Status() {
      const X = farm2State();
      return { plan: farm2PlanStepNow(), year: (farm2YearTask() || {}).title || null, orchard: X.orchard.planted, plots: X.plots.map(p => [p.id, p.crop, p.soil, Math.round(p.g * 100), Math.round(p.m * 100)]),
        hay: X.hay, fieldBales: X.fieldBales, herd: X.herd.map(a => [a.name, a.kind, a.calf ? 'calf' : 'cow', Math.round(a.kg), a.sick, a.due]), hens: X.flock.n, nest: X.flock.nestEggs, tank: X.tankL,
        store: Object.fromEntries(Object.entries(X.store).map(([k, s]) => [k, s.n])), bunk: X.bunk, feeder: X.feeder, earned: X.earned, budget: X.budget && X.budget.decisions, last: X.lastChore };
    }
