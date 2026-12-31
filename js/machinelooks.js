// Kelo-bot-1 — js/machinelooks.js
// Loaded after machinemodels.js. The Workshop machines' real looks: a Blender model per machine (tools/blender/workshop/machines/<key>.py,
// assets/models/workshop/machines/<key>.glb), put over the machine drawn in code (js/machinemodels.js). The drawn one keeps its working
// parts, their places and everything the jobs do with them; only what is seen is exchanged, so a file that does not load leaves the drawn machine.
// The file is in metres round the machine's spot on the floor, its meshes named <part>__<material>__<0|1 small>: a part of userData (a door, the
// recoater...) or 'body'. Each is laid into its part's own space where the part rests, so a machine stretched to its size shows it unstretched.
const ML_DIR = 'assets/models/workshop/machines/';
const ML_KEYS = new Set(['dmls', 'sls', 'ebm', 'mjf', 'mjfstation', 'binder', 'polyjet', 'depowder', 'beadblast', 'furnace', 'edm', 'haasvs1', 'haasvs3', 'taurus', 'avid4896', 'avid60120', 'altmill', 'shopsaber', 'laguna', 'dust', 'printbench', 'fdm', 'sla', 'dlp', 'msla', 'wash', 'cure', 'waterjet', 'ded', 'lom', 'bandsaw', 'glassfurnace', 'gloryhole', 'annealer', 'marver', 'glassbench', 'pipewarmer', 'glasstools', 'glassbins', 'glasssafety', 'fumehood', 'partswasher', 'hallmig']);
// (made, but not shown to Jeremiah yet: they go into ML_KEYS with his yes. scripts/look-views.cjs and the tests put them in for themselves)
const ML_NEXT = [];
// (the desktop machines' files stand on their bench's top, js/additive.js DESK)
const ML_FIT = {}; ['fdm', 'sla', 'dlp', 'msla', 'wash', 'cure'].forEach(k => { ML_FIT[k] = { s: 1.6, y: 1.28 }; });
const ML_TURNS = ['gauge'];      // (small parts that turn in place: they get a frame of their own that is not stretched)
const ML_SEE = new Set(['dmls', 'sls', 'ebm', 'mjf', 'binder']);   // (a window onto a modelled chamber)
const ML_FILES = {};             // key -> { scene, failed, promise }
const ML_WAITING = [];           // machines standing without their look: { m, key, base, rest }

// --- The labels: one picture for all machines ------------------------------------------------------------------------------------------
const ML_SIGNS = { laser: ['#facc15', 'burst'], hot: ['#facc15', 'heat'], hand: ['#facc15', 'hand'], volt: ['#facc15', 'bolt'], gas: ['#facc15', 'bottle'], magnet: ['#facc15', 'magnet'], mask: ['#1d4ed8', 'mask'], glove: ['#1d4ed8', 'glove'], plate: 0, dial: 0, strip: 0, text: 0 };
const ML_NAMES = { m290: ['EOS M 290', '#e5e7eb'], p110: ['FORMIGA P 110', '#1f2937'], q10: ['Q10plus', '#e5e7eb'], mjf5200: ['Jet Fusion 5200', '#e5e7eb'], station: ['Processing Station', '#e5e7eb'], innov: ['InnoventX', '#1f2937'], j850: ['J850 Prime', '#1f2937'], argon: ['ARGON', '#f8fafc'], sift: ['Fuse Sift', '#e5e7eb'], bnp: ['BNP 220P', '#1f2937'], lh: ['LH 120/12', '#1f2937'], alc: ['ALC400G', '#1f2937'],
  vs1: ['HAAS VS-1', '#e5e7eb'], vs3: ['HAAS VS-3', '#e5e7eb'], gm2: ['HAAS GM-2-5AX', '#e5e7eb'], pro48: ['PRO4896', '#e5e7eb'], pro60: ['PRO60120', '#e5e7eb'], altmill: ['AltMill 4x8', '#e5e7eb'], is510: ['IS 510', '#e5e7eb'], smart: ['SmartShop II', '#1f2937'] };
const ML_CELLS = {}, ML_ROWS = 12;   // (8 cells across, 12 down)
(function () { Object.keys(ML_SIGNS).forEach((k, i) => { ML_CELLS[k] = [i % 8, i >> 3, 1, 1]; }); Object.keys(ML_NAMES).forEach((k, i) => { ML_CELLS['name-' + k] = [(i % 2) * 4, 2 + (i >> 1), 4, 1]; }); })();
let mlLabel = null, mlSheet = null;
// (a sign at a time: all of it in one frame was 23 ms, in the first the game showed)
function* mlDrawLabels(c, P) {
      const Y = '#111827', cell = (k, fn) => { const q = ML_CELLS[k]; c.save(); c.translate(q[0] * P, q[1] * P); c.beginPath(); c.rect(1, 1, q[2] * P - 2, q[3] * P - 2); c.clip(); fn(); c.restore(); }, S = P / 100;
      const line = (pts, w, col = Y) => { c.strokeStyle = col; c.lineWidth = w * S; c.lineJoin = c.lineCap = 'round'; c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0] * S, p[1] * S)); c.stroke(); };
      const fill = (pts, col) => { c.fillStyle = col; c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0] * S, p[1] * S)); c.closePath(); c.fill(); };
      const dot = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x * S, y * S, r * S, 0, 7); c.fill(); };
      const draw = {
        burst() { for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; line([[42, 62], [42 + 20 * Math.cos(a), 62 + 20 * Math.sin(a)]], 2.4); } dot(42, 62, 7, Y); line([[42, 62], [76, 62]], 4); },
        heat() { [34, 50, 66].forEach(x => line([[x, 78], [x - 4, 68], [x + 4, 56], [x, 46]], 5)); line([[26, 84], [74, 84]], 5); },
        bolt() { fill([[54, 32], [38, 62], [49, 62], [44, 86], [62, 54], [51, 54]], Y); },
        hand() { fill([[30, 44], [70, 44], [70, 52], [30, 52]], Y); fill([[30, 78], [70, 78], [70, 86], [30, 86]], Y); line([[36, 70], [56, 66], [66, 66]], 8); },
        bottle() { fill([[42, 48], [58, 48], [58, 86], [42, 86]], Y); fill([[47, 36], [53, 36], [53, 48], [47, 48]], Y); },
        magnet() { line([[38, 84], [38, 60], [44, 50], [56, 50], [62, 60], [62, 84]], 9); },
        mask() { dot(50, 40, 17, '#fff'); fill([[34, 48], [66, 48], [60, 72], [40, 72]], '#fff'); dot(50, 60, 7, '#1d4ed8'); },
        glove() { fill([[36, 80], [36, 46], [42, 28], [47, 44], [52, 24], [56, 44], [63, 32], [63, 54], [72, 48], [66, 66], [60, 80]], '#fff'); }
      };
      for (const [k, v] of Object.entries(ML_SIGNS)) { yield; cell(k, () => {
        if (v && v[0] === '#facc15') { fill([[50, 6], [97, 92], [3, 92]], Y); fill([[50, 16], [89, 87], [11, 87]], v[0]); draw[v[1]](); }
        else if (v) { dot(50, 50, 47, '#fff'); dot(50, 50, 44, v[0]); draw[v[1]](); }
        else if (k === 'dial') { dot(50, 50, 49, '#f8fafc'); for (let i = 0; i < 11; i++) { const a = 2.36 + i * 0.471; line([[50 + 34 * Math.cos(a), 50 + 34 * Math.sin(a)], [50 + 43 * Math.cos(a), 50 + 43 * Math.sin(a)]], i > 8 ? 5 : 3, i > 8 ? '#dc2626' : Y); } line([[50, 50], [27, 66]], 4); dot(50, 50, 6, Y); }
        else if (k === 'strip') { fill([[0, 0], [100, 0], [100, 100], [0, 100]], '#facc15'); for (let i = -1; i < 5; i++) fill([[i * 25, 100], [i * 25 + 12, 100], [i * 25 + 37, 0], [i * 25 + 25, 0]], Y); }
        else { fill([[0, 0], [100, 0], [100, 100], [0, 100]], k === 'plate' ? '#cbd5e1' : '#f8fafc'); if (k === 'plate') fill([[6, 8], [94, 8], [94, 26], [6, 26]], '#334155'); for (let i = 0; i < 6; i++) line([[8, 38 + i * 10], [30 + (i * 37) % 22, 38 + i * 10]], 3, '#475569'), line([[62, 38 + i * 10], [74 + (i * 23) % 18, 38 + i * 10]], 3, '#475569'); }
      }); }
      for (const [k, [t, col]] of Object.entries(ML_NAMES)) { yield; cell('name-' + k, () => { c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; let f = 70 * S; do { c.font = `600 ${f}px "Helvetica Neue", Arial, sans-serif`; f -= 2; } while (c.measureText(t).width > 4 * P - 12 && f > 10); c.fillText(t, 2 * P, P / 2); }); }
    }
function mlSheetWork(ms) {
      if (!mlSheet) { const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 128 * ML_ROWS; mlSheet = { cv, steps: mlDrawLabels(cv.getContext('2d'), 128), done: false }; }
      const t0 = performance.now(); while (!mlSheet.done) { mlSheet.done = Boolean(mlSheet.steps.next().done); if (performance.now() - t0 >= ms) break; }
      return mlSheet.done;
    }
function mlLabelMat() {
      if (mlLabel) return mlLabel;
      mlSheetWork(Infinity);
      const t = new THREE.CanvasTexture(mlSheet.cv);
      t.anisotropy = 8;
      mlLabel = new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, metalness: 0, alphaTest: 0.4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      Object.assign(mlLabel.userData, { keepMap: true, shared: true });
      return mlLabel;
    }

// --- The files --------------------------------------------------------------------------------------------------------------------------
// They come in once the first picture is there, two at a time: 44 files, 15 MB, all asked for as the world was built, put that picture off by 2 to 3 s.
// (He is always out of doors as a game starts, js/workshopbuilding.js workshopAfterLoad; till its file is in a machine stands there as it is drawn)
const ML_LOAD = { queue: [], on: 0, AT_ONCE: 2, LOOK_MS: 250, waiting: false };
const mlMayLoad = () => typeof keloShaderWarmup === 'undefined' || keloShaderWarmup.frame !== null || Boolean(window.KELO_SHADER_WARM_OFF);
function mlLoadNext() {
      const L = ML_LOAD;
      if (!L.queue.length || L.on >= L.AT_ONCE || L.waiting) return;
      if (!mlMayLoad()) { L.waiting = true; setTimeout(() => { L.waiting = false; mlLoadNext(); }, L.LOOK_MS); return; }
      const { key, rec, done } = L.queue.shift(), over = scene => { L.on--; if (scene) rec.scene = scene; else rec.failed = true; done(scene); setTimeout(mlLoadNext, 0); };
      L.on++; new THREE.GLTFLoader().load(ML_DIR + key + '.glb', g => over(g.scene), undefined, () => over(null));
      mlLoadNext();
    }
function mlFile(key) {
      if (ML_FILES[key]) return ML_FILES[key];
      const rec = ML_FILES[key] = { scene: null, failed: false, promise: null };
      if (typeof THREE.GLTFLoader !== 'function' || typeof document === 'undefined') { rec.failed = true; rec.promise = Promise.resolve(null); return rec; }
      rec.promise = new Promise(done => { ML_LOAD.queue.push({ key, rec, done }); }); mlLoadNext();
      return rec;
    }
function mlSplit(name) { const [part, mat, fine] = String(name).split('__'); return { part, mat: mat || 'grey', fine: fine === '1' }; }
// (GLTFLoader drops ':' from node names, its materials keep theirs)
function mlMat(name) { return name === 'hmi' ? mmHmiMat() : name.startsWith('label:') ? mlLabelMat() : mmMat(name); }
// (frame: a router's own metres, all of it, no part; glb: the hall's drawn machine, a file too, the same)
function mlParts(u) {
      const P = {};
      Object.entries(u).forEach(([k, v]) => { if (k === 'frame' || k === 'glb') return; if (v && v.isObject3D) P[k] = v; else if (Array.isArray(v)) v.forEach((o, i) => { if (o && o.isObject3D) P[k + i] = o; }); });
      if (P.tower && P.tower.userData.lights) P.tower.userData.lights.forEach((l, i) => { P['tower' + i] = l; });
      return P;
    }

// One mesh per part and material, small pieces and all. Labels share one picture: a part's labels are one mesh. Paints are one surface in many colours: a part's paints are one mesh, the colour in its corners, in one of two materials all machines share
// (painted steel shines a little more in some colours: metalness up to 0.24, or over). What the paint itself throws back is kept the same.
const ML_PAINTS = [{ like: 'white', metal: 0.14 }, { like: 'grey', metal: 0.33 }], ML_PAINT_ROUGH = 0.48;
function mlPaint(mat) {
      if (mat === 'hmi' || mat === 'glow' || mat.startsWith('label:')) return null;
      const m = mmMat(mat);
      if (m.userData.surfaceKey !== 'paint' || m.transparent || m.map || m.emissive.getHex()) return null;
      const P = ML_PAINTS[m.metalness > 0.24 ? 1 : 0];
      if (!P.mat) {
        P.mat = mmMat(P.like).clone();
        P.mat.color.setRGB(1, 1, 1, THREE.ColorManagement.workingColorSpace);
        Object.assign(P.mat, { vertexColors: true, metalness: P.metal, roughness: ML_PAINT_ROUGH, name: 'machine paint' });
        P.mat.userData = { ...mmMat(P.like).userData, shared: true, keepMap: true };
      }
      return { P, color: m.color.clone().multiplyScalar((1 - m.metalness) / (1 - P.metal)) };
    }
function mlJoined(list) {
      let vn = 0, inn = 0;
      list.forEach(({ g }) => { vn += g.attributes.position.count; inn += g.index ? g.index.count : g.attributes.position.count; });
      const out = new THREE.BufferGeometry(), A = { position: new Float32Array(vn * 3), normal: new Float32Array(vn * 3), uv: new Float32Array(vn * 2) }, col = list[0].color ? new Float32Array(vn * 3) : null, ix = new (vn > 65535 ? Uint32Array : Uint16Array)(inn);
      let vo = 0, io = 0;
      list.forEach(({ g, color }) => {
        const n = g.attributes.position.count, k = g.index ? g.index.count : n;
        for (const a in A) A[a].set(g.attributes[a].array.subarray(0, n * g.attributes[a].itemSize), vo * g.attributes[a].itemSize);
        if (col) for (let i = vo; i < vo + n; i++) { col[i * 3] = color.r; col[i * 3 + 1] = color.g; col[i * 3 + 2] = color.b; }
        for (let i = 0; i < k; i++) ix[io++] = vo + (g.index ? g.index.array[i] : i);
        vo += n; g.dispose();
      });
      for (const a in A) out.setAttribute(a, new THREE.BufferAttribute(A[a], a === 'uv' ? 2 : 3));
      if (col) out.setAttribute('color', new THREE.BufferAttribute(col, 3));
      out.setIndex(new THREE.BufferAttribute(ix, 1));
      return out;
    }

// Called as the machine is stood (js/workshopnorth.js northMachineModel): where its parts rest, and its look now or when the file is here
function machineLook(m, key, def) {
      if (!m || !ML_KEYS.has(key)) return false;
      const u = (m.userData.inner || m).userData, P = mlParts(u), ry = def.at.ry || 0, fit = ML_FIT[key] || { s: 1.6, y: 0 }, y0 = m.position.y + fit.y;
      const px = def.at.x - m.position.x, pz = def.at.z - m.position.z;
      // (the spot's frame, metres, to the machine's own space)
      m.updateMatrix();
      const toM = new THREE.Matrix4().copy(m.matrix).invert().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(m.position.x + px, y0, m.position.z + pz)).multiply(new THREE.Matrix4().makeScale(fit.s, fit.s, fit.s));
      const rest = {}, inv = new THREE.Matrix4();
      Object.entries(P).forEach(([k, o]) => { const M = new THREE.Matrix4(); for (let a = o; a && a !== m; a = a.parent) { a.updateMatrix(); M.premultiply(a.matrix); } rest[k] = inv.copy(M).invert().multiply(toM).clone(); });
      rest.body = toM;
      const drawn = new Set(); m.traverse(o => { if (o.isMesh) drawn.add(o); }); Object.values({ ...m.userData.wshTools, ...m.userData.glassTools }).forEach(t => { if (t && t.isObject3D) t.traverse(o => drawn.delete(o)); });   // (what is put on it while the file is on its way is not its body: his tools on their hooks, the sheet on the bed)
      const job = { m, key, rest, P, drawn }, rec = mlFile(key);
      if (rec.scene) return mlApply(job, rec.scene);
      if (!rec.failed) ML_WAITING.push(job);
      return false;
    }
function mlApply(job, src) { const S = mlApplySteps(job, src); for (;;) { const r = S.next(); if (r.done) return r.value; } }
// (a piece at a time, as the game runs: 14 ms a machine in one go, a dozen of them in the first seconds. 'ready': all is made, the next step changes what is seen)
function* mlApplySteps(job, src) {
      const { m, key, rest, P } = job, parts = new Set(Object.values(P)), lit = new Set(), seen = new Set(), old = [];
      src.traverse(o => { if (o.isMesh) { const n = mlSplit(o.name); seen.add(n.part); if (n.mat === 'glow') lit.add(n.part); } });
      if (!seen.has('body')) return false;
      const joined = new Map(), lights = [], files = []; src.traverse(o => { if (o.isMesh) files.push(o); });
      for (const o of files) {
        const n = mlSplit(o.name), mat = o.material.name || n.mat, host = n.part === 'body' ? m : P[n.part];
        if (!host) continue;
        let g = o.geometry.clone(); g.userData = {};
        if (mat.startsWith('label:')) {
          const q = ML_CELLS[mat.slice(6)] || ML_CELLS.text, uv = g.attributes.uv, a = 2 / 1024;
          for (let i = 0; i < uv.count; i++) uv.setXY(i, q[0] / 8 + a + uv.getX(i) * (q[2] / 8 - 2 * a), 1 - (q[1] + q[3]) / ML_ROWS + a + (1 - uv.getY(i)) * (q[3] / ML_ROWS - 2 * a));
        } else if (mat !== 'hmi') {
          if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
          const s = mat !== 'glow' && mmMat(mat).userData.surfaceKey;
          if (s && typeof surfaceUVs === 'function') g = surfaceUVs(g, s, { x: 1, y: 1, z: 1 }, 1);
        } else { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); }
        g.applyMatrix4(rest[n.part]);
        if (mat === 'glow' && host.isMesh) { lights.push([host, g, n]); yield; continue; }
        const label = mat.startsWith('label:'), paint = label ? null : mlPaint(mat);
        n.flat = label || mat === 'hmi';
        const M = paint ? paint.P.mat : mlMat(mat), k = n.part + '|' + M.uuid;   // (two names can be one material)
        if (!joined.has(k)) joined.set(k, { host, n, mat: M, name: n.part + '__' + (label ? 'labels' : paint ? 'paint' + ML_PAINTS.indexOf(paint.P) : mat), list: [] });
        if (!n.fine) joined.get(k).n = n;   // (its small pieces go along with the rest of it)
        joined.get(k).list.push({ g, color: paint && paint.color });
        yield;
      }
      const made = []; for (const q of joined.values()) { made.push([q, mlJoined(q.list)]); yield; }
      yield 'ready';
      // what was drawn goes: the body, and each part the file has (a light keeps its own mesh and material, its shape is exchanged)
      let casts = false;
      m.traverse(o => {
        if (!o.isMesh || o.userData.mlLook || (job.drawn && !job.drawn.has(o))) return;
        let a = o; while (a && a !== m && !parts.has(a)) a = a.parent;
        const name = a === m || !a ? 'body' : Object.keys(P).find(k => P[k] === a);
        casts = casts || o.castShadow;
        if (seen.has(name) || name === 'body' || name === 'tower' || (name.startsWith('door') && seen.has('doorLeaf'))) old.push([o, name]);
      });
      mlFarStand(m, old.map(q => q[0]).filter(o => !lit.has(Object.keys(P).find(k => P[k] === o))));
      old.forEach(([o, name]) => {
        if (P[name] === o) { if (!lit.has(name)) mlUnseen(o); return; }
        if (o.children.length) { mlUnseen(o); return; }
        o.parent.remove(o); if (!o.userData.sharedGeometry && !o.geometry.userData.sharedGeometry) o.geometry.dispose();
      });
      // (flat: labels and screens lie on a panel, whose shadow is theirs)
      const stand = (host, n, g, mat, name) => {
        const x = new THREE.Mesh(g, mat);
        // (in the walls' shade like the floor it stands on: the sun came through the roof onto every machine and burnt the white ones out)
        x.name = name; x.castShadow = casts && !n.fine && !n.flat && !mat.transparent; x.receiveShadow = true; x.matrixAutoUpdate = false;
        Object.assign(x.userData, { mlLook: true, mlNear: true, still: true, noShadow: n.fine || n.flat || !casts });
        host.add(x);
      };
      for (const [host, g, n] of lights) {
        host.geometry = g; host.userData.sharedGeometry = false; host.userData.mlLook = true;
        // (a chamber's window: dark glass, the chamber behind it seen through it)
        if (n.part === 'window' && ML_SEE.has(key)) Object.assign(host.material, { transparent: true, opacity: 0.5, depthWrite: false, roughness: 0.08 });
      }
      made.forEach(([q, g]) => stand(q.host, q.n, g, q.mat, q.name));
      ML_TURNS.forEach(k => {
        const o = P[k]; if (!o || !seen.has(k)) return;
        const h = new THREE.Group(), s = m.scale; h.position.copy(o.position); h.scale.set(1 / s.x, 1 / s.y, 1 / s.z);
        o.parent.add(h); o.position.set(0, 0, 0); h.add(o); o.scale.multiply(s);
      });
      m.userData.look = key;
      m.updateMatrixWorld(true);
      return true;
    }
// --- From far off --------------------------------------------------------------------------------------------------------------------------
// The drawn machine it was (a tenth of the triangles) is kept in one shape (its colours and shine in one small picture all machines share) and stands for the look while nobody can see the
// difference: nobody is in its building and the camera is over ML_FAR units from it, or, in the north building, everybody is on another floor
// (behind its deck). The two change by layer (0 seen, 1 not), as a machine behind a deck does (js/workshopbuilding.js wsSetModelLayer).
const ML_FAR = 15, ML_FAR_LEAST = 0.05, ML_PALETTE = { n: 16, mat: null, at: new Map() };
function mlPaletteMat() {
      const P = ML_PALETTE; if (P.mat) return P.mat;
      const tex = () => { const t = new THREE.DataTexture(new Uint8Array(P.n * P.n * 4).fill(255), P.n, P.n); t.magFilter = t.minFilter = THREE.NearestFilter; return t; };
      P.color = tex(); P.color.colorSpace = THREE.ColorManagement.enabled ? THREE.SRGBColorSpace : THREE.NoColorSpace; P.shine = tex();
      P.mat = new THREE.MeshStandardMaterial({ map: P.color, roughnessMap: P.shine, metalnessMap: P.shine, roughness: 1, metalness: 1, name: 'machine far' });
      Object.assign(P.mat.userData, { keepMap: true, shared: true });
      return P.mat;
    }
// Where a material's colour, roughness and metalness stand in the picture; null: it is full (the shape keeps the material itself).
// (one with a picture, wood: the colour it has on the whole)
function mlPaletteAt(m) {
      if (m.side !== THREE.FrontSide || m.vertexColors || (m.map && !m.userData.surfaceKey)) return null;
      const P = ML_PALETTE, own = m.map && m.userData.surfaceOwn, S = m.roughnessMap && SURFACES[m.userData.surfaceKey], c = (own ? new THREE.Color(...own) : m.color).getHex(), v = [S ? S.rough : m.roughness, m.metalness].map(x => Math.round(Math.min(1, Math.max(0, x)) * 255)), k = c + '|' + v;
      if (!P.at.has(k)) {
        const i = P.at.size; if (i >= P.n * P.n) return null;
        mlPaletteMat();
        P.color.image.data.set([c >> 16, (c >> 8) & 255, c & 255, 255], i * 4); P.shine.image.data.set([255, v[0], v[1], 255], i * 4);
        P.color.needsUpdate = P.shine.needsUpdate = true; P.at.set(k, i);
      }
      const i = P.at.get(k); return [(i % P.n + 0.5) / P.n, (Math.floor(i / P.n) + 0.5) / P.n];
    }
function mlFarStand(m, list) {
      const by = new Map(), inv = new THREE.Matrix4(), size = new THREE.Vector3();
      m.updateMatrixWorld(true); inv.copy(m.matrixWorld).invert();
      list.forEach(o => {
        const mat = o.material, g0 = o.geometry;
        if (!mat || Array.isArray(mat) || mat.transparent || !mat.visible || (mat.emissive && mat.emissive.getHex()) || !g0 || !g0.attributes.position || !g0.attributes.normal || !g0.attributes.position.count) return;
        const g = new THREE.BufferGeometry(), n = g0.attributes.position.count;
        ['position', 'normal'].forEach(k => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(g0.attributes[k].array.subarray(0, n * 3)), 3)));
        const at = mat.isMeshStandardMaterial ? mlPaletteAt(mat) : null, to = at ? mlPaletteMat() : mat, uv = !at && g0.attributes.uv ? new Float32Array(g0.attributes.uv.array.subarray(0, n * 2)) : new Float32Array(n * 2);
        if (at) for (let i = 0; i < n; i++) { uv[i * 2] = at[0]; uv[i * 2 + 1] = at[1]; }
        g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        if (g0.index) g.setIndex(g0.index.clone());
        g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); g.computeBoundingBox();
        if (Math.max(...g.boundingBox.getSize(size).toArray()) < ML_FAR_LEAST) { g.dispose(); return; }   // (a screw, a button)
        if (!by.has(to)) by.set(to, []);
        by.get(to).push({ g });
      });
      by.forEach((parts, mat) => {
        const x = new THREE.Mesh(mlJoined(parts), mat);
        x.name = 'far'; x.castShadow = false; x.receiveShadow = true; x.matrixAutoUpdate = false; x.layers.set(1);
        Object.assign(x.userData, { mlLook: true, mlFar: true, still: true, noShadow: true, solidPass: 'the plain stand-in of a machine seen from far off' });
        m.add(x);
      });
    }
// (which of the two is not to be seen)
function mlOther(o, m) { const u = o.userData; return m.userData.mlFar ? u.mlNear === true : u.mlFar === true; }
const mlFarView = { at: 0 };
// The floors of the north building somebody is on or on the way to: him, or the visitor's or the free camera inside it; null: nobody
function mlNorthFloors() {
      const B = NORTH_BUILDING, on = new Set(), look = p => {
        if (!p || !inNorthBuilding(p.x, p.z)) return;
        const y = p.y - WORKSHOP_PAD_Y; let f = 0; B.floors.forEach((t, i) => { if (y > t - 0.6) f = i; });
        on.add(f + 1); if (y > B.floors[f] + 0.6) on.add(f + 2);   // (on the stair or the lift: the next one too)
      };
      if (typeof keloGroup !== 'undefined' && keloGroup) look(keloGroup.position);
      if (!on.size && camera.position.y < WORKSHOP_PAD_Y + B.h) look(camera.position);
      return on.size ? on : null;
    }
function mlFarTick() {
      if (typeof camera === 'undefined' || !camera || typeof keloGroup === 'undefined') return;
      const set = (m, far, hidden) => { if (Boolean(m.userData.mlFar) === far) return; m.userData.mlFar = far; wsSetModelLayer(m, hidden); }, c = camera.position, k = keloGroup && keloGroup.position;
      const off = (x, z, w, d, h) => Math.hypot(Math.max(0, Math.abs(c.x - x) - w / 2), Math.max(0, Math.abs(c.z - z) - d / 2), Math.max(0, c.y - WORKSHOP_PAD_Y - h)) > ML_FAR;
      if (typeof wnModels !== 'undefined') {
        const B = NORTH_BUILDING, on = mlNorthFloors(), away = !on && off(B.x, B.z, B.w, B.d, B.h);
        for (const key in wnModels) { const m = wnModels[key], d = WORKSHOP_MACHINES[key]; if (m && m.userData.look) set(m, on ? !on.has((d && d.floor) || 1) : away, wnDeckView.hidden.has(m)); }
      }
      if (typeof wsGroup !== 'undefined' && wsGroup) {
        const S = WORKSHOP_SITE, away = !(k && workshopAreaAt(k.x, k.z)) && off(S.x, S.z, S.w, S.d, WS_EAVE);
        for (const key in wsModels) { const m = wsModels[key], v = wsModelView.get(m); if (m && m.userData.look) set(m, away, Boolean(v && v.hidden)); }
      }
    }
// (a part whose own shape is gone: it stays for what hangs on it, and is not sent to be drawn. Its material is its own: a job may still light it)
function mlUnseen(o) { o.geometry = mlNothing(); if (!Array.isArray(o.material)) { o.material = o.material.clone(); o.material.visible = false; } }
let mlEmpty = null;
function mlNothing() { if (!mlEmpty) { mlEmpty = new THREE.BufferGeometry(); mlEmpty.setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3)); mlEmpty.userData.sharedGeometry = true; } return mlEmpty; }

// --- While the game runs ----------------------------------------------------------------------------------------------------------------
const mlBall = new THREE.Sphere(), mlPV = new THREE.Matrix4(), mlSight = new THREE.Frustum(), mlAt = new THREE.Vector3();
function mlInSight(m) {
      if (typeof camera === 'undefined' || !camera) return false;
      for (let a = m; a; a = a.parent) if (!a.visible) return false;
      mlSight.setFromProjectionMatrix(mlPV.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      m.getWorldPosition(mlBall.center); mlBall.center.y += 1.6; mlBall.radius = 3.4;
      return mlBall.center.distanceTo(camera.position) < 60 && mlSight.intersectsSphere(mlBall);
    }
// (looked at or worked at: not now)
const mlBusy = j => mlInSight(j.m) || (typeof workshopTrip !== 'undefined' && workshopTrip.stop && workshopTrip.stop.key === j.key);
const ML_WORK_MS = 3; let mlWork = null;
function mlWorkFrame() {
      const j = mlWork; if (!j) return;
      const over = () => { const i = ML_WAITING.indexOf(j); if (i >= 0) ML_WAITING.splice(i, 1); mlWork = null; };
      if (!j.m.parent) return over();
      if (j.ready && mlBusy(j)) { mlWork = null; return; }   // (it waits, made; mlTick asks again)
      const t0 = performance.now();
      try {
        if (!j.steps) j.steps = mlApplySteps(j, ML_FILES[j.key].scene);
        do { const r = j.steps.next(); if (r.done) return over(); if (r.value === 'ready') { j.ready = true; return; } } while (performance.now() - t0 < ML_WORK_MS);
      } catch (e) { console.warn('machine look', j.key, e); over(); }
    }
let mlSheetAsked = false;
function mlTick() {
      if (!mlLabel && !(mlSheet && mlSheet.done) && ML_WAITING.some(j => ML_FILES[j.key].scene)) { mlSheetAsked = true; if (typeof keloEveryFrame === 'function') return; }   // (their labels first, a little a frame)
      // (one machine a tick, never while it is looked at or worked at)
      for (let i = 0; i < ML_WAITING.length; i++) {
        const j = ML_WAITING[i], rec = ML_FILES[j.key];
        if (rec.failed || !j.m.parent) { ML_WAITING.splice(i--, 1); continue; }
        if (!rec.scene || mlBusy(j)) continue;
        if (typeof keloEveryFrame !== 'function') { ML_WAITING.splice(i, 1); try { mlApply(j, rec.scene); } catch (e) { console.warn('machine look', j.key, e); } break; }
        if (!mlWork) mlWork = j;   // (the frames after this one make it)
        break;
      }
    }
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  ML_KEYS.forEach(mlFile); mlFile('routerkit');
  if (typeof keloEveryFrame === 'function') keloEveryFrame(now => { mlWorkFrame(); if (mlSheetAsked && mlSheetWork(2)) mlSheetAsked = false; const t = typeof now === 'number' ? now : performance.now(); if (t - mlFarView.at > 150 || t < mlFarView.at) { mlFarView.at = t; mlFarTick(); } });
  if (typeof perfEvery === 'function') perfEvery(200, mlTick); else setInterval(mlTick, 200);
}
