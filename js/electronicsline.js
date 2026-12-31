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
// Where their mains lead and air line stand in their floor boxes, behind them (metres, from the middle of the footprint; tools/blender/
// workshop/smt_line.py): he walks round those too. The side row's stand under the machines.
const SMT_LEADS = { paste: [[-0.86, -0.85], [-0.34, -0.83]], pnp: [[-0.60, -1.005], [-0.08, -0.985]], reflow: [[-0.76, -0.80]] };
function smtLeads(key) { return (SMT_LEADS[key] || []).map(([x, z]) => ({ x: x * SMT_U, z: z * SMT_U, r: 0.2 })); }
function smtStand(key, along = 0) {
      const a = smtAt(key), d = smtSize(key).d / 2 + SMT_STAND;
      return key in SMT_X ? { x: a.x + along, z: a.z + d } : { x: a.x + d, z: a.z - along };
    }

// --- The line's labels and screens: one picture for all six machines, so they cost one draw a machine. Where each stands in it (x, y,
// width, height of 1024 x 512; tools/blender/workshop/smt_line.py reads this table: strict JSON, build the models again after a change)
const SMT_PICS = {
  "scr-paste": [0, 0, 256, 192], "scr-pnp": [256, 0, 256, 192], "scr-reflow": [512, 0, 256, 192], "scr-aoi": [768, 0, 256, 192],
  "n-dek": [0, 192, 288, 48], "n-juki": [288, 192, 288, 48], "n-heller": [576, 192, 288, 48], "scr-laser": [864, 192, 96, 128], "dial": [960, 192, 64, 64],
  "n-lpkf": [0, 240, 288, 48], "n-trotec": [288, 240, 288, 48], "n-mirtec": [576, 240, 288, 48], "air": [960, 256, 64, 48],
  "p-dek": [0, 320, 160, 120], "p-juki": [160, 320, 160, 120], "p-heller": [320, 320, 160, 120], "p-lpkf": [480, 320, 160, 120], "p-trotec": [640, 320, 160, 120], "p-mirtec": [800, 320, 160, 120],
  "w-volt": [0, 440, 72, 72], "w-crush": [72, 440, 72, 72], "w-hot": [144, 440, 72, 72], "w-laser": [216, 440, 72, 72], "w-dust": [288, 440, 72, 72],
  "z1": [384, 448, 96, 32], "z2": [480, 448, 96, 32], "z3": [576, 448, 96, 32], "z4": [672, 448, 96, 32], "z5": [768, 448, 96, 32], "z6": [864, 448, 96, 32]
};
// (on its plates: what it is, no maker's name)
const SMT_NAMES = { dek: ['Paste printer', '800 kg'], juki: ['Pick and place', '1700 kg'], heller: ['Reflow oven', '1300 kg'], lpkf: ['PCB mill', '95 kg'], trotec: ['Laser cutter', '95 kg'], mirtec: ['Inspection', '160 kg'] };
// c: a 2d context of 1024 x 512; lit: only the screens, all else black (what shines of it)
function smtDrawPics(c, lit) {
      const box = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); }, line = (col, w, pts) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
      const say = (t, x, y, px, col = '#e2e8f0', al = 'left', b = 'bold ') => { c.fillStyle = col; c.font = `${b}${px}px sans-serif`; c.textAlign = al; c.textBaseline = 'middle'; c.fillText(t, x, y); };
      const on = (k, fn) => { const q = SMT_PICS[k]; c.save(); c.translate(q[0], q[1]); fn(q[2], q[3]); c.restore(); };
      box('#000000', 0, 0, 1024, 512);
      const page = (k, title, fn) => on(k, (w, h) => { box('#0c1626', 0, 0, w, h); box('#17406b', 0, 0, w, 22); say(title, 8, 12, 13); fn(w, h); });
      const board = (x, y, w, h) => { box('#1c6b3c', x, y, w, h); box('#10151c', x + w * .36, y + h * .3, w * .24, h * .34); [[.1, .16], [.1, .5], [.1, .78], [.72, .14], [.72, .44], [.72, .76], [.4, .8], [.52, .1]].forEach(([a, b]) => box('#c9b98f', x + w * a, y + h * b, w * .12, h * .08)); };
      page('scr-paste', 'Print', (w, h) => { board(12, 34, 130, 96); [['Pressure', '5.0 kg'], ['Speed', '40 mm/s'], ['Separation', '1 mm/s'], ['Stencil', '0.12 mm']].forEach(([a, b], i) => { box('#13253d', 152, 34 + i * 25, 94, 21); say(a, 156, 40 + i * 25, 8, '#93a9c4', 'left', ''); say(b, 156, 49 + i * 25, 10); }); ['Load', 'Clean', 'Align', 'Print'].forEach((t, i) => { box(i === 3 ? '#1f7a43' : '#24425f', 12 + i * 59, 146, 54, 32); say(t, 39 + i * 59, 162, 12, '#ffffff', 'center'); }); });
      page('scr-pnp', 'Placement', (w, h) => { board(12, 32, 110, 84); line('#f6c343', 1.5, [[12, 74], [122, 74]]); line('#f6c343', 1.5, [[67, 32], [67, 116]]); say('Feeders', 132, 38, 10, '#93a9c4'); for (let i = 0; i < 20; i++) { const x = 132 + i % 10 * 11.6, y = 48 + (i > 9 ? 36 : 0); box('#13253d', x, y, 9, 30); box(i === 10 ? '#d98a2b' : '#2f9e5b', x, y + 30 - (i * 7 % 23 + 5), 9, i * 7 % 23 + 5); } [['R 10k', '12'], ['C 100n', '8'], ['LED', '4'], ['MCU', '1']].forEach(([a, b], i) => { box(i % 2 ? '#101d31' : '#13253d', 12, 126 + i * 15, 232, 15); say(a, 18, 134 + i * 15, 10, '#e2e8f0', 'left', ''); say(b, 236, 134 + i * 15, 10, '#e2e8f0', 'right'); }); });
      page('scr-reflow', 'Reflow profile', (w, h) => { box('#0f1d33', 30, 32, 214, 118); for (let i = 1; i < 6; i++) line('#22364f', 1, [[30 + i * 35.7, 32], [30 + i * 35.7, 150]]); for (let i = 1; i < 4; i++) line('#22364f', 1, [[30, 32 + i * 29.5], [244, 32 + i * 29.5]]); line('#f08a3c', 3, [[30, 144], [60, 108], [100, 92], [140, 84], [166, 58], [184, 42], [200, 56], [222, 96], [244, 124]]); ['250', '150', '50'].forEach((t, i) => say(t, 26, 44 + i * 45, 9, '#93a9c4', 'right', '')); [150, 165, 180, 200, 245, 90].forEach((t, i) => { box('#13253d', 12 + i * 39, 160, 36, 22); say(`${t}°`, 30 + i * 39, 171, 11, '#ffffff', 'center'); }); });
      page('scr-aoi', 'Inspection', (w, h) => { board(12, 32, 164, 124); [[.36, .3, .24, .34], [.72, .44, .12, .08], [.1, .16, .12, .08]].forEach(q => { c.strokeStyle = '#5fe08d'; c.lineWidth = 2; c.strokeRect(12 + 164 * q[0] - 3, 32 + 124 * q[1] - 3, 164 * q[2] + 6, 124 * q[3] + 6); }); ['Solder', 'Position', 'Polarity', 'Missing', 'Bridges'].forEach((t, i) => { box('#13253d', 184, 32 + i * 25, 62, 21); say(t, 189, 43 + i * 25, 10); }); box('#24425f', 12, 164, 234, 18); say('Board 1 of 1', 20, 173, 10); });
      on('scr-laser', (w, h) => { box('#0c1626', 0, 0, w, h); box('#8f2020', 0, 0, w, 18); say('Speedy', 6, 10, 11); [['X', '120.0'], ['Y', '80.0'], ['Z', '38.1']].forEach(([a, b], i) => { say(a, 8, 34 + i * 20, 12, '#93a9c4'); say(b, 88, 34 + i * 20, 13, '#ffffff', 'right'); }); box('#13253d', 6, 86, 84, 34); say('Focus', 48, 103, 13, '#ffffff', 'center'); });
      if (lit) return;
      const Y = '#111827';
      Object.entries(SMT_NAMES).forEach(([k, [name, kg]]) => {
        on('n-' + k, (w, h) => { box('#22272e', 0, 0, w, h); say(name, 12, h / 2 + 1, 27, '#f1f3f5'); });
        on('p-' + k, (w, h) => { box('#d3d6d9', 0, 0, w, h); c.strokeStyle = '#5b636c'; c.lineWidth = 3; c.strokeRect(4, 4, w - 8, h - 8); say(name, 12, 24, 14, Y); line('#5b636c', 1.5, [[12, 38], [w - 12, 38]]); say('Mass', 12, 54, 12, Y, 'left', ''); say(kg, w - 14, 54, 12, Y, 'right'); say('Supply', 12, 74, 12, Y, 'left', ''); say(/dek|lpkf|trotec|mirtec/.test(k) ? '230 V 1~' : '400 V 3~', w - 14, 74, 12, Y, 'right'); say('50 Hz', w - 14, 94, 12, Y, 'right'); [[10, 10], [w - 10, 10], [10, h - 10], [w - 10, h - 10]].forEach(([x, y]) => { c.fillStyle = '#737b84'; c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); }); });
      });
      const warn = (k, fn) => on(k, w => { box('#f4c20d', 0, 0, w, w); c.strokeStyle = Y; c.lineWidth = 5; c.lineJoin = 'round'; c.beginPath(); c.moveTo(w / 2, 8); c.lineTo(w - 7, w - 11); c.lineTo(7, w - 11); c.lineTo(w / 2, 8); c.stroke(); c.fillStyle = Y; fn(); });
      warn('w-volt', () => { c.beginPath(); [[39, 22], [27, 42], [35, 42], [31, 57], [45, 36], [37, 36], [42, 22]].forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.fill(); });
      warn('w-crush', () => { c.fillRect(24, 50, 24, 5); c.fillRect(30, 26, 12, 5); c.fillRect(26, 38, 16, 7); [28, 33, 38].forEach(x => c.fillRect(x, 34, 3, 6)); });
      warn('w-hot', () => { c.fillRect(20, 51, 32, 4); [28, 36, 44].forEach(x => line(Y, 3.5, [[x, 47], [x - 3, 42], [x + 3, 37], [x, 31]])); });
      warn('w-laser', () => { c.beginPath(); c.arc(32, 44, 5, 0, 7); c.fill(); for (let i = 0; i < 12; i++) line(Y, 2, [[32, 44], [32 + Math.cos(i * .5236) * 11, 44 + Math.sin(i * .5236) * 11]]); line(Y, 3, [[32, 44], [54, 44]]); });
      warn('w-dust', () => { [[28, 50, 4], [38, 49, 5], [46, 52, 3], [33, 40, 3], [41, 38, 3.5], [36, 30, 2.5]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }); });
      on('dial', () => { box('#f4f5f3', 0, 0, 64, 64); for (let i = 0; i < 9; i++) { const a = Math.PI * (.75 + i / 8 * 1.5); line(Y, 3, [[32 + Math.cos(a) * 22, 32 + Math.sin(a) * 22], [32 + Math.cos(a) * 28, 32 + Math.sin(a) * 28]]); } line('#c62828', 4, [[32, 32], [47, 17]]); c.fillStyle = Y; c.beginPath(); c.arc(32, 32, 5, 0, 7); c.fill(); });
      on('air', (w, h) => { box('#1d4ed8', 0, 0, w, h); say('AIR', w / 2, h / 2 + 1, 24, '#ffffff', 'center'); });
      for (let i = 1; i < 7; i++) on('z' + i, (w, h) => { box('#22272e', 0, 0, w, h); say(i < 6 ? 'ZONE ' + i : 'COOLING', w / 2, h / 2 + 1, i < 6 ? 19 : 16, '#f1f3f5', 'center'); });
    }
let smtPics = null;
function smtPicMat() {
      if (smtPics) return smtPics;
      const tex = lit => { const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; smtDrawPics(cv.getContext('2d'), lit); const t = new THREE.CanvasTexture(cv); t.flipY = false; t.anisotropy = 4; return t; };
      smtPics = new THREE.MeshStandardMaterial({ map: tex(false), emissive: 0xffffff, emissiveMap: tex(true), emissiveIntensity: 0.6, roughness: 0.6, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
      Object.assign(smtPics.userData, { keepMap: true, shared: true });
      return smtPics;
    }

// The model's own materials become the machines' shared ones (js/machinemodels.js mmMat, js/surfaces.js), by name; a glow
// (g_*) and a lamp are each machine's own, they change while it runs
function smtDress(root) {
      const own = {};
      root.traverse(o => {
        delete o.userData.name;
        if (!o.isMesh) { o.userData.wholeParts = true; if (/^mark_/.test(o.name) && !o.children.length) o.visible = false; return; }   // (a marked point has nothing to draw: left out of the walk)
        const n = o.material.name, up = o.parent && /^lamp_/.test(o.parent.name);
        if (n === 'label_smt') o.material = smtPicMat();
        else if (/^g_/.test(n)) o.material = mmGlow(n.slice(2));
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
        const key = o.isMesh && !/^(g_|lamp|label)/.test(o.material.name) && mmMat(o.material.name).userData.surfaceKey;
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
// (bare: as it travels, without what stays in the room: its mains lead, floor box and air line, the model's node hookup, and the oven's duct out through the wall)
let smtBareNext = false;
function smtBareModel(key) { smtBareNext = true; try { return WORKSHOP_MACHINES[key].model(); } finally { smtBareNext = false; } }
function smtMachine(key, file, parts, extra = {}) {
      const bare = smtBareNext, g = new THREE.Group(), s = smtSize(key), plain = mmGroup(g, 0, 0, 0), u = g.userData;
      mmBox(plain, s.w, s.h, s.d, 'lightGrey', 0, 0, 0);
      parts.forEach(p => { u[p] = mmGroup(g, 0, 0, 0); u[p].userData.home = new THREE.Vector3(); });
      const line = key in SMT_X;
      Object.assign(u, { machineModel: key, w: s.w, d: s.d, h: s.h, railY: SMT_RAIL.y, railZ: line ? s.d / 2 - SMT_RAIL.back : 0, plate: { y: SMT_RAIL.y } }, extra);
      smtLoad(g, file, c => {
        g.remove(plain);
        g.add(c);
        if (bare) ['hookup', 'exhaust'].forEach(n => { const o = c.getObjectByName(n); if (o) o.parent.remove(o); });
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
      if (smtBareNext) return g;   // (the conveyors stand by themselves between the machines, they do not travel with one)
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
// (and his chin up from it: he looks at his hands, that brought his forehead 13 cm forward, right where the lid's edge goes by)
const smtChinUp = { on: false, k: 0 };
if (typeof finishKeloPose === 'function') {
  const smtBasePose = finishKeloPose;
  finishKeloPose = function () {
    const r = smtBasePose.apply(this, arguments), C = smtChinUp;
    if (C.on || C.k > 0) { const dt = Math.min(0.1, (typeof keloAnim !== 'undefined' && keloAnim.dt) || 1 / 60); C.k = C.on ? Math.min(1, C.k + dt / 0.3) : Math.max(0, C.k - dt / 0.3); if (keloHead) { keloHead.rotation.x += (-0.22 - keloHead.rotation.x) * smoothstep(C.k); keloHead.updateMatrixWorld(true); } }
    return r;
  };
}
const SMT_LID_FAR = 1.8;   // (how far it stands open, of the way his hands take it)
async function smtOpen(ctx, set, from, to, ms = 1100) {
      const free = wshHands(() => { const l = smtMark(ctx.model, 'handle', -0.09), r = smtMark(ctx.model, 'handle', 0.09); return l && r ? wshPair(l, r) : null; });
      // (a lid that swings up on its hinge comes up right before his face: he leans back from it; its edge went 14 cm into his head at the laser, 3 at the mill)
      const u = ctx.model.userData, T = typeof indoorTrip !== 'undefined' && indoorTrip.active && (u.lid || u.travel || u.hood || u.door) ? indoorTrip : null, was = T && T.pose, back = T && (() => { keloBody.rotation.x = -0.16; keloHead.rotation.x = -0.05; });
      if (T) { T.pose = back; smtChinUp.on = true; }
      // (over his reach it goes on by itself on its gas springs, and comes down on them as far again: left where his hands stop, he bent in under its edge, 15 cm in his head. The paste printer's shutter and the AOI's door too: straight up, they stopped before his face, 15 and 11 cm in it)
      const far = T ? SMT_LID_FAR : 1, own = (a, b) => ctx.animate(550, k => set(a + (b - a) * k * k * (3 - 2 * k)));
      try { if (from === 1 && far > 1) await own(far, 1); await ctx.wait(from === 1 && far > 1 ? 150 : 450); await ctx.animate(ms, k => set(from + (to - from) * k * k * (3 - 2 * k))); set(to); } finally { free(); smtChinUp.on = false; if (T && T.pose === back) T.pose = was || null; }
      if (to === 1 && far > 1) { await own(1, far); set(far); }
    }
const SMT_SET = {
  paste: u => k => smtMove(u.hood, 0, k * 0.34 * SMT_U, 0),            // the shutter, straight up
  aoi: u => k => smtMove(u.door, 0, k * 0.25 * SMT_U, 0),
  pcbmill: u => k => { if (u.hood) u.hood.rotation.x = k ? -0.75 * k : 0; },
  laser: u => k => { if (u.lid) u.lid.rotation.x = k ? -0.6 * k : 0; }
};
