// Kelo-bot-1 — js/electronicsline.js
// Loaded before electronics.js. The board line on the Workshop's floor 2 at real size (Jeremiah, 2026-12-22: layout A, the
// real factory line): the DEK Horizon 03iX paste printer, the Juki RS-1R placer and the Heller 1505 oven along the north
// wall with their belts between them, and the side row by the rail: AOI, PCB mill, laser. The models are Blender ones
// (tools/blender/workshop/smt_line.py, metres, drawn at WSH_U units a metre); their sizes and sources stand there.

// Real sizes (metres), and where each stands (local, the middle of its footprint). Their fronts are in one line at SMT_FRONT.
const SMT_FRONT = -3.65, SMT_U = 1.6;
const SMT_SIZE = {
  paste: { w: 2.06, d: 1.50, h: 1.57 }, pnp: { w: 1.50, d: 1.81, h: 1.44 }, reflow: { w: 2.00, d: 1.40, h: 1.60 },
  aoi: { w: 0.975, d: 1.20, h: 1.395 }, pcbmill: { w: 0.68, d: 0.80, h: 1.30 }, laser: { w: 0.973, d: 0.765, h: 1.20 }
};
const SMT_X = { paste: -1.4, pnp: 2.25, reflow: 5.5 };
const SMT_ROW = { aoi: -1.12, pcbmill: 0.354, laser: 1.8264 };   // (the side row, z of each middle, 0.15 between them)
const SMT_RAIL = { y: 0.95 * SMT_U, back: 0.406 * SMT_U };       // the belts' top, and the boards' line behind the fronts
const SMT_STAND = 0.42;                                          // he stands this far off a machine's face
function smtSize(key) { const s = SMT_SIZE[key]; return { w: s.w * SMT_U, d: s.d * SMT_U, h: s.h * SMT_U }; }
function smtAt(key) {
      const s = smtSize(key);
      return key in SMT_X ? { x: SMT_X[key], z: SMT_FRONT - s.d / 2, ry: 0 } : { x: -3.8 + s.d / 2, z: SMT_ROW[key], ry: Math.PI / 2 };
    }
function smtStand(key, along = 0) {
      const a = smtAt(key), d = smtSize(key).d / 2 + SMT_STAND;
      return key in SMT_X ? { x: a.x + along, z: a.z + d } : { x: a.x + d, z: a.z - along };
    }

// The model's own materials become the machines' shared ones (js/machinemodels.js mmMat, js/surfaces.js), by name; a glow
// (g_*) and a lamp are each machine's own, they change while it runs
function smtDress(root) {
      const own = {};
      root.traverse(o => {
        delete o.userData.name;
        if (!o.isMesh) { o.userData.wholeParts = true; if (/^mark_/.test(o.name) && !o.children.length) o.visible = false; return; }   // (a marked point has nothing to draw: left out of the walk)
        const n = o.material.name, up = o.parent && /^lamp_/.test(o.parent.name);
        if (/^g_/.test(n)) o.material = mmGlow(n.slice(2));
        else if (up) { o.material = mmGlow('hot'); o.material.color.copy(mmMat(n).color); o.material.emissive.copy(mmMat(n).emissive); o.material.emissiveIntensity = n === 'lampGreen' ? 0.25 : 0.05; smtGlowTag(o.material); }
        else o.material = own[n] || (own[n] = smtMat(n));
        o.castShadow = /^(offWhite|lightGrey)/.test(n); o.receiveShadow = true;
      });
      return root;
    }
// A lamp that is off and a cold heating zone have no glow of their own: with that left out they are drawn together, one draw for
// the line's lamps and zones instead of one a colour. The glow is theirs again the moment they light up
function smtGlowTag(m) { m.userData.smtGlow = m.emissive.getHex(); smtGlowRest(m); }
function smtGlowBack(m) { if (m && m.userData.smtGlow !== undefined) m.emissive.setHex(m.userData.smtGlow); }
function smtGlowRest(m) { if (m && m.userData.smtGlow !== undefined && m.emissiveIntensity <= 0.05) { m.emissive.setHex(0); m.emissiveIntensity = 1; } }
{
  const baseTower = mmSetTower, baseGlow = wsGlowSet;
  mmSetTower = function (tower) { const l = tower && tower.userData.lights || []; l.forEach(o => smtGlowBack(o.material)); const r = baseTower.apply(this, arguments); l.forEach(o => smtGlowRest(o.material)); return r; };
  wsGlowSet = function (mesh) { const m = mesh && mesh.material; smtGlowBack(m); const r = baseGlow.apply(this, arguments); smtGlowRest(m); return r; };
}
// The line's aluminium and black anodised parts keep their colour and take the steel's shine (0.02 to 0.03 rougher or smoother),
// so they are drawn together with the steel of the whole floor
const SMT_METALS = {};
function smtMat(n) {
      if (n !== 'alu' && n !== 'blackAnod') return mmMat(n);
      if (!SMT_METALS[n]) { const m = SMT_METALS[n] = mmMat(n).clone(), k = mmMat('steel'); m.roughness = k.roughness; m.metalness = k.metalness; }
      return SMT_METALS[n];
    }
// The surfaces laid out at real size on a model's parts, once per file (the clones share them)
function smtLayOut(rec) {
      if (rec.smtLaid || typeof surfaceUVs !== 'function') return;
      rec.smtLaid = true; let n = 0;
      rec.scene.traverse(o => {
        const key = o.isMesh && !/^(g_|lamp)/.test(o.material.name) && mmMat(o.material.name).userData.surfaceKey;
        if (key) o.geometry = surfaceUVs(o.geometry, key, { x: 1, y: 1, z: 1 }, ++n);
      });
    }
function smtLoad(g, file, done, node = null) {
      const rec = wshGlb(file);
      const add = sc => {
        if (!sc) return;
        smtLayOut(rec);
        const c = (node ? sc.getObjectByName(node) : sc).clone(true);
        c.scale.setScalar(WSH_U); smtDress(c); done(c);
      };
      if (rec.scene) add(rec.scene); else if (rec.promise) rec.promise.then(add);
    }
// A machine: a plain box of its size until its model is in (or if it never comes); its moving parts are there from the
// start, empty, so a job that runs before the model has loaded only shows less
function smtMachine(key, file, parts, extra = {}) {
      const g = new THREE.Group(), s = smtSize(key), plain = mmGroup(g, 0, 0, 0), u = g.userData;
      mmBox(plain, s.w, s.h, s.d, 'lightGrey', 0, 0, 0);
      parts.forEach(p => { u[p] = mmGroup(g, 0, 0, 0); u[p].userData.home = new THREE.Vector3(); });
      const line = key in SMT_X;
      Object.assign(u, { machineModel: key, w: s.w, d: s.d, h: s.h, railY: SMT_RAIL.y, railZ: line ? s.d / 2 - SMT_RAIL.back : 0, plate: { y: SMT_RAIL.y } }, extra);
      smtLoad(g, file, c => {
        g.remove(plain);
        g.add(c);
        c.updateMatrixWorld(true);
        const keep = [];
        parts.forEach(p => { const o = c.getObjectByName(p); if (!o) return; g.remove(u[p]); u[p] = o; o.userData.home = o.position.clone(); keep.push(o); });
        const tower = c.getObjectByName('tower');
        if (tower) { tower.userData.lights = ['red', 'amber', 'green'].map(k => c.getObjectByName('lamp_' + k).children[0]); tower.userData.mode = 'idle'; u.tower = tower; MM_TOWERS.push(tower); keep.push(tower); }
        u.marks = {}; c.traverse(o => { if (/^mark_/.test(o.name)) u.marks[o.name.slice(5)] = o; });
        if (u.onModel) u.onModel(u, c, keep);
        delete u.onModel;
        u.ready = true;
        // (all that stands still joined into one draw a finish; the moving parts stay their own)
        const still = c.getObjectByName('machine');
        still.userData.wholeParts = true;
        mmJoin(still, keep);
      });
      return g;
    }
// A marked point of the machine's model in the world (null until the model is there)
function smtMark(model, name, dx = 0, dy = 0, dz = 0) {
      const o = model && model.userData.marks && model.userData.marks[name];
      if (!o) return null;
      o.updateWorldMatrix(true, false);
      return o.localToWorld(new THREE.Vector3(dx, dy, dz));
    }
// The belts that belong to a machine: [node, middle x in the machine's space (units)]
function smtBelts(g, list) {
      list.forEach(([node, x]) => smtLoad(g, 'smt-conveyor', c => { c.position.set(x, 0, g.userData.railZ); g.add(c); }, node));
      return g;
    }
function smtPrinterModel() {
      const g = smtMachine('paste', 'smt-printer', ['hood', 'squeegee', 'stencil', 'paste'], { hoodUp: 0.34 }), w = g.userData.w;
      // (where he lays the boards on, and the half metre to the placer)
      return smtBelts(g, [['feed', -w / 2 - 0.20 * SMT_U], ['c500', w / 2 + 0.25 * SMT_U]]);
    }
// A 7-inch tape reel (180 x 14 mm) on its edge, its axle across
function smtReel() {
      const g = new THREE.Group();
      mmCyl(g, 0.0875 * SMT_U, 0.014 * SMT_U, 'blue', 0, 0, 0, { axis: 'x' }); mmCyl(g, 0.03 * SMT_U, 0.017 * SMT_U, 'black', 0, 0, 0, { axis: 'x' });
      return g;
    }
function smtPlacerModel() { return smtMachine('pnp', 'smt-placer', ['hood', 'beam', 'head', 'feeders']); }
function smtOvenModel() {
      const g = smtMachine('reflow', 'smt-oven', ['hood'], { zones: [], onModel: (u, c, keep) => { for (let i = 0; i < 6; i++) { const z = c.getObjectByName('zone_' + i); if (z) { keep.push(z); z.traverse(o => { if (o.isMesh) { u.zones.push(o); smtGlowTag(o.material); } }); } } } }), w = g.userData.w;
      return smtBelts(g, [['c280', -w / 2 - 0.14 * SMT_U], ['exit', w / 2 + 0.19 * SMT_U]]);
    }
function smtAoiModel() { return smtMachine('aoi', 'smt-aoi', ['door', 'table', 'cam', 'ring'], { onModel: smtRing }); }
function smtRing(u) { const m = u.ring.children[0]; if (m) { u.ring = m; smtGlowTag(m.material); } }
// The mill and the laser: their gantry moves in x and the head on it in z, round their home (userData.travel, metres)
function smtMillModel() { return smtMachine('pcbmill', 'smt-mill', ['hood', 'gantry', 'head'], { travel: { x: 0.05, z: 0.025 }, plate: { x: 0, y: 0.951 * SMT_U, z: 0.22 * SMT_U } }); }
function smtLaserModel() { return smtMachine('laser', 'smt-laser', ['lid', 'gantry', 'head', 'beam'], { plate: { x: 0, y: 0.968 * SMT_U, z: 0.22 * SMT_U }, onModel: u => { const m = u.beam.children[0]; if (m) { u.beam = m; m.material.emissive.setHex(0xff3b3b); smtGlowTag(m.material); } } }); }

// A moving part's place, off its home, in the machine's units
function smtMove(o, dx = 0, dy = 0, dz = 0) { if (!o) return; const h = o.userData.home; o.position.set(h.x + dx / SMT_U, h.y + dy / SMT_U, h.z + dz / SMT_U); }
// Something opened or shut by its grip, his hands on it all the way: set(k) poses it, k 0 shut to 1 open
async function smtOpen(ctx, set, from, to, ms = 1100) {
      const free = wshHands(() => { const l = smtMark(ctx.model, 'handle', -0.09), r = smtMark(ctx.model, 'handle', 0.09); return l && r ? wshPair(l, r) : null; });
      try { await ctx.wait(450); await ctx.animate(ms, k => set(from + (to - from) * k * k * (3 - 2 * k))); set(to); } finally { free(); }
    }
const SMT_SET = {
  paste: u => k => smtMove(u.hood, 0, k * 0.34 * SMT_U, 0),            // the shutter, straight up
  aoi: u => k => smtMove(u.door, 0, k * 0.25 * SMT_U, 0),
  pcbmill: u => k => { if (u.hood) u.hood.rotation.x = k ? -0.75 * k : 0; },
  laser: u => k => { if (u.lid) u.lid.rotation.x = k ? -0.6 * k : 0; }
};
