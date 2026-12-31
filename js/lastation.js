// Kelo-bot-1 — js/lastation.js
// LA Station after the owner's drawing "LA STATION, MAIN TRANSIT PLAZA" (docs/design/la/la-station-studio-concept.jpg on
// design/map-plan): a glass hall under one roof that sweeps up to a peak (tinted glass panels, solar glass, clear strips, a trellis: sheet A-105), the raised line behind it on violet
// girders, stairs with glass sides, the tunnel mouth in a hill of its own. The two models are made by scripts
// (tools/blender/la-station/hall.py, line.py) from the numbers in plan.json; the ones the game needs too stand here
// (tests/la-station-look.test.js compares them). Units: 1.6 = 1 m; x from the glass front, z from the hall's middle.
const LA_STATION_HALL = {
  len: 51.2, bow: { cx: 15.3, a: 15.3, b: 14.2, z: 11.4 }, eave: 3.4, roofNorth: 14.4, roofSouth: 5.4, roofLow: 16.4, roofHigh: 24.6, roofUp: 21, roofDip: -16, roofThick: 1.1,
  // the roof (sheet A-105): panels across from the street edge, rows from the north end, [col, col, row, row]
  roof: { band: 1.2, east: 47.4, cols: 30, rows: 40, solar: [[2, 6, 6, 35], [24, 28, 6, 29]], vaults: [[6, 8, 6, 28], [14, 16, 6, 17], [22, 24, 6, 25]], bay: [11, 18, 17, 29], trellis: [6, 28, 31, 40] },
  // the chandeliers under the long beam: where they hang (y: the beam's underside), and how large
  chandeliers: { x: 14.96, z: [-4.5, 7.2, 18.85], k: [0.9, 1, 1.15], y: [15.999, 17.719, 20.432] },
  // the way from the hall up to platform 1: stair and escalator along the east wall, their landing, its door (js/lastationway.js)
  up: { x0: 25.5, x1: 30.2, foot: 9.192, head: -6.2, n1: 16, rest: 2.4, tread: 0.448, risers: 31, base: 0, esc: { x: 24.05, half: 0.8, flat: 1.28, step: 0.64, bend: 1.6, side: 1.24, plate: 1.95 },
    land: { x0: 22.6, z0: -12.2 }, door: { z: -10.1, w: 3.84, h: 3.9 }, sign: { z: 14, x0: 22.35, x1: 29.95, y0: 4.95, y1: 5.71 } },
  upperDoor: { z0: 2.18, z1: 6.02 }, wing: { z0: -23, z1: 0, x0: -3.6, x1: 14, glassX: 0.6 },
  canopy: { px: -6.4, posts: [-11.6, -4.2, 3.2, 9.8, 16.2] }, lean: { x: -2, z0: 26 }, back: { x: 23.5, z: 27.5 },
  z0: -48.9, z1: 62.8, island: [46.96, 59.97], north: -72, sideNarrow: 37.4, narrowAt: 14, portal: 153.28, portalX: 72.39,
  tread: 0.448, risers: 32, ground: 0.15, landing: 2.4,
  stairA: { x0: 31.2, x1: 34.8, z: 14 }, stairB: { x0: 6.2, x1: 9.8, z: 59.2 }, stairC: { x0: 26.6, x1: 30.2, z: -31.5, from: -28 },
  lift: { x0: 22.8, x1: 26.2, z0: -31.5, z1: -28.1 }, lift2: { x0: 51.9, x1: 55.1, z0: -5, z1: -1.8 },
  // the taxi lane before the plaza (sheet C-104: one way south) and what stands on the plaza
  court: { west: -18.63, east: -13.03, rankEast: -9.03, back: -8.03, street: -25.03, in: -87.26, out: 56.84, r: 8.8, z0: -93.8, z1: 67, road: 0.06, top: 0.15, ramp: 1.2, cross: [-2.8, 2.8],
    taxis: [24, 33, 42], taxiX: -11, sign: { x: -8.4, z: 18.2 }, shelter: { x: -6.6, z: 33, w: 2.2, len: 8 }, board: { x: 18, z: 30.6 },
    tables: [[5.2, 31.9], [10, 33.4], [14.8, 31.6], [-7.4, -29.6], [-7.4, -35.4], [-7.4, -41.2]], beds: [[25.2, 30.2, 22.6, 29], [-1.6, 4.4, 50, 58.6], [-5, 30, 63.6, 66.4]] },
  palms: [[98, 40.6, 16], [90, 45.3, 21.5], [94, 50, 20], [88, 55.7, 23.5], [92, 58.6, 18]],     // x, z, how high (m): behind the line
  stop: 20.8                                     // the train's middle when it stands: its nose at z 57, where the drawing has it
};
// The hall's south end is one great curve of glass (a half oval from the main post round to the platform): half the hall's width
// at z (from its middle), and points along the curve, both `less` inside the glass
function laHallHalf(z, less = 0) { const B = LA_STATION_HALL.bow; return z <= B.z ? B.a - less : (B.a - less) * Math.sqrt(Math.max(0, 1 - ((z - B.z) / (B.b - less)) ** 2)); }
function laHallBow(n, less = 0) { const B = LA_STATION_HALL.bow; return Array.from({ length: n + 1 }, (_, i) => { const t = Math.PI * i / n; return { x: B.cx - (B.a - less) * Math.cos(t), z: B.z + (B.b - less) * Math.sin(t) }; }); }
// The hall's place on the sheet (js/lamap.js LA_PLAN.station.hall), LA-local
function laHallAt() { const h = LA_PLAN.station.hall, a = laSheet(h[0], h[2]), z1 = a.z + LA_STATION_HALL.len, x1 = laSheet(LA_PLAN.station.platformW[0], 0).x; return { x0: a.x, x1, z0: a.z, z1, cx: (a.x + x1) / 2, cz: (a.z + z1) / 2 }; }

// --- The models: fetched as soon as LA's scripts are in, there before LA is built (js/latrip.js waits for them a while) -----
const laStationGlb = { hall: null, line: null, court: null, way: null, promise: null };
// The road's height under a car (LA-local): 0.06 on every street; in the taxi lane it comes up to the pavement where it crosses it, and to the raised
// crossing before the doors (tools/blender/la-station/court.py height)
function laCourtY(x, z) {
      const C = LA_STATION_HALL.court, at = laHallAt(), px = x - at.x0, pz = z - at.cz;
      if (px < C.street - C.ramp || px > C.east || pz < C.in - 6 || pz > C.out + 6) return C.road;
      const up = d => Math.max(0, Math.min(1, 1 - d / C.ramp)), mouth = pz < C.in + C.r || pz > C.out - C.r;
      const k = Math.max(px > C.west ? up(Math.max(pz - C.cross[1], C.cross[0] - pz, 0)) : 0, mouth ? up(Math.max(px - C.west, C.street - px, 0)) : 0);
      return C.road + (C.top - C.road) * k;
    }
// The lane as a street of its own for a Kuber (js/lalife.js): its middle line stands 2.8 (a lane's half) east of the way the cars go; road: from there to
// the kerb he gets in and out at, the pavement's
function laCourtLane() {
      const C = LA_STATION_HALL.court, at = laHallAt(), x = at.x0 + (C.west + C.east) / 2 + LA_LANE_INNER;
      return { x, kerb: x - laSheet(1620, 0).x, a: at.cz + C.in - LA_LANE_INNER, b: at.cz + C.out + LA_LANE_INNER, road: x - at.x0 - C.west, stop: at.cz + C.cross[0] - C.ramp - 6, z: at.cz };
    }
function laStationModels() {
      if (laStationGlb.promise) return laStationGlb.promise;
      if (typeof window === 'undefined' || typeof THREE.GLTFLoader !== 'function') return Promise.resolve(null);
      const L = new THREE.GLTFLoader();
      const one = k => new Promise(done => L.load(`assets/models/la-station/${k}.glb`, g => { try { laStationGlb[k] = laStationParts(g.scene); } catch (e) { console.warn('LA station', k, e); } done(); }, undefined, () => done()));
      return laStationGlb.promise = Promise.all([one('hall'), one('line'), one('court'), one('way'), typeof laStationInLoad === 'function' ? laStationInLoad(L) : null]).then(() => { if (!laStationGlb.hall || !laStationGlb.line || !laStationGlb.court) laStationGlb.promise = null; return laStationGlb; });
    }
// A model's meshes as plain lists of triangles in game units, sorted into cells of 9 (so that the follow view fades the bit of
// the hall before the lens and not the whole of it: js/fadelots.js): [{ part, mat, P, N, lots }]
function laStationParts(root) {
      const out = [], v = new THREE.Vector3(), C = 9;
      root.updateMatrixWorld(true);
      root.traverse(o => {
        if (!o.isMesh) return;
        const g = o.geometry, ix = g.index, pa = g.attributes.position, na = g.attributes.normal, n = (ix ? ix.count : pa.count) / 3, nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld);
        const p = new Float32Array(n * 9), q = new Float32Array(n * 9), key = new Array(n), own = /shade|belt/.test(o.material.name) && g.attributes.uv, U = own ? new Float32Array(n * 6) : null;   // (the chandeliers' glass has its picture laid on in the model)
        for (let t = 0; t < n; t++) {
          let cx = 0, cy = 0, cz = 0;
          for (let k = 0; k < 3; k++) {
            const i = ix ? ix.getX(t * 3 + k) : t * 3 + k, a = t * 9 + k * 3;
            v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld).multiplyScalar(LA_U); p[a] = v.x; p[a + 1] = v.y; p[a + 2] = v.z; cx += v.x; cy += v.y; cz += v.z; if (U) { U[t * 6 + k * 2] = own.getX(i); U[t * 6 + k * 2 + 1] = own.getY(i); }
            v.fromBufferAttribute(na, i).applyMatrix3(nm).normalize(); q[a] = v.x; q[a + 1] = v.y; q[a + 2] = v.z;
          }
          key[t] = (Math.floor(cz / 3 / C) + 50) * 10000 + (Math.floor(cx / 3 / C) + 50) * 10 + Math.floor(cy / 3 / C);
        }
        const by = Array.from({ length: n }, (_, i) => i).sort((a, b) => key[a] - key[b] || a - b), P = new Float32Array(n * 9), N = new Float32Array(n * 9), lots = [], T = U && new Float32Array(n * 6);
        by.forEach((t, i) => { P.set(p.subarray(t * 9, t * 9 + 9), i * 9); N.set(q.subarray(t * 9, t * 9 + 9), i * 9); if (T) T.set(U.subarray(t * 6, t * 6 + 6), i * 6); if (!i || key[t] !== key[by[i - 1]]) lots.push(i * 3); });
        let part = o; while (part.parent && part.parent !== root) part = part.parent;
        out.push({ part: part.name.replace(/[._]?\d+$/, ''), mat: String(o.material.name).replace(/^st:/, '').replace(/\.\d+$/, ''), P, N, lots, own: T });
      });
      return out;
    }
// What is painted, each in its colour, is one mesh for the whole station with the colour on its corners: posts, bars, girders, the roof's edge and its frame
// (dark grey, as sheet A-105 has it) were a draw each and another each in the shadows
// (pale: the white wing and the plain light grey beneath the roof, which the lamps light a little after dark; soft: the umbrellas' cloth, the beds' earth)
const LA_STATION_COAT = { frame: ['coat', 0x4c4a4f], steel: ['coat', 0x827f94], mullion: ['coat', 0x5d5969], girder: ['coat', 0x5d5791], roof: ['coat', 0xeee9e1], joint: ['coat', 0xb3aea6], white: ['pale', 0xeeeae2], soffit: ['pale', 0xd6d4d9], cloth: ['soft', 0xefdcb6], soil: ['soft', 0x4c3a2a] };
function* laStationCoats(W, g, all) { for (const k of ['coat', 'pale', 'soft']) { const l = all.filter(q => LA_STATION_COAT[q.mat][0] === k); if (l.length) yield* laStationCoat(W, g, l, k); } }
function* laStationCoat(W, g, list, kind) {
      const total = list.reduce((n, q) => n + q.at.length, 0), P = new Float32Array(total), N = new Float32Array(total), C = new Float32Array(total), uv = new Float32Array(total / 3 * 2), S = new Float32Array(total / 3), lots = [], c = new THREE.Color(); let k = 0, much = 0;
      for (const q of list) {
        P.set(q.at, k); N.set(q.N, k); uv.set(q.uv, k / 3 * 2); c.setHex(LA_STATION_COAT[q.mat][1]); q.lots.forEach(l => lots.push(k / 3 + l)); if (q.mat === 'steel' || q.mat === 'mullion') S.fill(1, k / 3, (k + q.at.length) / 3);
        for (let i = k; i < k + q.at.length; i += 3) { C[i] = c.r; C[i + 1] = c.g; C[i + 2] = c.b; }
        k += q.at.length; if ((much += q.at.length) > 60000) { much = 0; yield; }
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.BufferAttribute(C, 3)); if (kind === 'coat') geo.setAttribute('st', new THREE.BufferAttribute(S, 1));
      const mesh = new THREE.Mesh(geo, laStationMaterials(W)[kind]); mesh.castShadow = mesh.receiveShadow = true; mesh.name = 'la-st-' + kind; laNoteLots(mesh, lots, total / 3); g.add(mesh); yield;
    }
let laStationMatsAt = null;
function laStationMaterials(W) {
      if (laStationMatsAt && laStationMatsAt.W === W) return laStationMatsAt.M;
      const M = laMaterials(), std = (color, roughness, metalness, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...o });
      const lamp = laPolNightMat(W, { color: 0xffe2b4, emissive: 0xffa04c, on: 0.95, day: 0.3 });
      const letters = laPolNightMat(W, { color: 0xfaf6ee, emissive: 0xfff0d6, on: 0.95, day: 0.4 });   // (one-sided: each of the two rows is seen from its own side)
      const pale = laPolNightMat(W, { color: 0xffffff, emissive: 0xffd9a8, on: 0.11, day: 0, roughness: 0.6, metalness: 0 }); pale.vertexColors = true;
      // (the bright spot of the night sky stood in a flat pane as a glaring patch of yellow green: what a pane mirrors of sun and moon is never more than a part of their own light)
      const calm = q => { q.onBeforeCompile = sh => { laDarkLightsOut(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\n\treflectedLight.directSpecular = min( reflectedLight.directSpecular, directionalLights[ 0 ].color * 0.4 );\n\treflectedLight.indirectSpecular = min( reflectedLight.indirectSpecular, directionalLights[ 0 ].color * 0.3 );\n#endif'); }; q.customProgramCacheKey = () => 'la-st-glass'; };
      // the roof's panes: tinted glass as it is, a filter. What is behind it (the sky, by night the hall's lamps) comes through in the glass's
      // own shade, and only its shine is laid on top; mixed in as a colour of its own, it did not show at all before a bright sky. One sheet is
      // seen from above, drawn after all other glass, one from beneath, drawn before it (laStationPlace): glass behind glass from either side
      const filter = o => std(0x000000, 0.08, 0, { transparent: true, opacity: 0.46, depthWrite: false, fog: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ConstantColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, ...o });
      const paneunder = filter({ envMapIntensity: 0.5, opacity: 1 });
      // (what glows through it after dark is the hall's lamps: over the hall, most in the clear strips, hardly through the solar glass)
      const pane = laPolNightMat(W, { color: 0xffffff, emissive: 0xff9a48, on: 0.95, day: 0.5, roughness: 0.42, metalness: 0 }), skin = laStationSkinPicture();
      Object.assign(pane, { map: skin.map, emissiveMap: skin.glow, transparent: true, depthWrite: false });
      const bronzeglass = std(0x5e4431, 0.1, 0.1, { transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 0.9 });   // the entrance roof
      const white = laPolNightMat(W, { color: 0xeeeae2, emissive: 0xffd9a8, on: 0.1, day: 0, roughness: 0.6, metalness: 0 });
      // (golden, as drawn: the panes themselves are tinted, and after dark the hall's lamps stand in them)
      const glass = laPolNightMat(W, { color: 0xf0c078, emissive: 0xffa445, on: 0.34, day: 0.3, roughness: 0.06, metalness: 0.25 });
      Object.assign(glass, { transparent: true, opacity: 0.44, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.2 });
      calm(glass); calm(bronzeglass); glass.forceSinglePass = bronzeglass.forceSinglePass = true;   // (a thin pane: once is enough, not its back and then its front)
      // (the chandeliers' milk and amber glass: lit, with its bulbs as soft bright spots; under the bloom's threshold, never a row of suns)
      const shade = laPolNightMat(W, { color: 0xffffff, emissive: 0xffffff, on: 1, day: 0.4, roughness: 0.85, metalness: 0 }), lit = laStationShadePicture();
      Object.assign(shade, { map: lit.map, emissiveMap: lit.glow });
      // (their metal stands in the glow of the glass beside it: the light itself is inside, behind it)
      const chand = laPolNightMat(W, { color: 0xffffff, emissive: 0x99521a, on: 0.43, day: 0.08, roughness: 0.55, metalness: 0.4 }); chand.vertexColors = true;
      // (the hall's one light goes along in their row: a glass right beside it burnt out white)
      for (const q of [shade, chand]) { q.onBeforeCompile = sh => { laDarkLightsOut(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n\treflectedLight.directDiffuse = min( reflectedLight.directDiffuse, vec3( 0.3, 0.2, 0.1 ) );\n\treflectedLight.directSpecular = min( reflectedLight.directSpecular, vec3( 0.25, 0.18, 0.1 ) );'); }; q.customProgramCacheKey = () => 'la-st-lit'; }
      const m = {
        coat: std(0xffffff, 0.5, 0.1, { vertexColors: true }), steel: std(0x827f94, 0.5, 0.12),   // (LA_STATION_COAT; the lifts' doors are of the second)
        balustrade: std(0xa9d2d6, 0.05, 0.3, { transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }),
        clear: std(0xcfe0e4, 0.05, 0.1, { transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }),   // (the footbridge's panes: the white wing is seen through them)
        shade, chand,
        lamp, letters, pale, pane, paneunder, bronzeglass, white, glass, stone: M.concrete, concrete: M.concrete, castwall: M.castWall, deck: M.roofDeck, platform: laFloor('concrete', { size: null, color: 0xaaa69d }), yellow: M.yellow, rail: M.steel, wood: M.boardwalk, dark: M.dark,
        asphalt: M.asphalt, paint: M.paint, paving: M.paving, kerb: M.concrete, soft: std(0xffffff, 0.96, 0, { vertexColors: true })
      };
      // (LA has 17 lamps, by day nearly all of them dark, and each dot of a pane worked out every one: what gives it no light is left out, js/lacoast.js)
      for (const k of ['pane', 'paneunder', 'balustrade', 'clear', 'lamp', 'letters', 'pale', 'white', 'soft']) if (m[k].onBeforeCompile === THREE.Material.prototype.onBeforeCompile) m[k].onBeforeCompile = sh => laDarkLightsOut(sh);
      // (black glass gives nothing back of the even light round it: that is not looked up, only what it mirrors)
      paneunder.onBeforeCompile = sh => { laDarkLightsOut(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_maps>', () => THREE.ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );', '')); };
      m.soft.userData.finish = 'canvas'; m.coat.userData.finish = m.steel.userData.finish = 'painted';   // (painted posts and beams: taken for bare steel, they had its brushed grain, like wood)
      laStationMatsAt = { W, M: m };
      return m;
    }
// How much of the light the roof's panes let through, red, green and blue (grey violet to bronze). On Low the picture goes straight to the
// screen, already in the screen's own measure: the same shade is another number there
const LA_PANE_TINT = [0.36, 0.28, 0.275], LA_PANE_CLEAR = [0.9, 0.85, 0.8];   // (the second: by day, seen from inside)
function laStationPaneTint(r, s, c, geo, mat) { const k = typeof postComposer !== 'undefined' && postComposer ? 1 : 1 / 2.2; const l = laStationLens.k * (1 - laStationLens.dark); mat.blendColor.setRGB(...LA_PANE_TINT.map((v, i) => (v + (LA_PANE_CLEAR[i] - v) * l) ** k), THREE.LinearSRGBColorSpace); }
// The roof's skin as sheet A-105 has it, one picture over the whole rectangle (js laStationPartAt lays it on): smoked glass, bronze to amber, with thin joints,
// two broad strips of blue solar glass with their cells, and where the clear strips and the trellis are, clearer glass. How dense each is stands in its alpha
function laStationSkinPicture() {
      const H = LA_STATION_HALL, R = H.roof, S = 2048, c = document.createElement('canvas'), x = c.getContext('2d'), w = S / R.cols, h = S / R.rows; c.width = c.height = S;
      const on = (q, i, k) => q[0] <= i && i < q[1] && q[2] <= k && k < q[3];
      for (let k = 0; k < R.rows; k++) for (let i = 0; i < R.cols; i++) {
        const n = ((i * 73 + k * 151) % 17) / 68 + 0.5 + 0.25 * Math.sin(i * 0.31 + k * 0.17) * Math.cos(k * 0.23 - i * 0.11), warm = Math.max(0, 1 - Math.abs(k - 18) / 16), sun = R.solar.some(q => on(q, i, k)), clear = R.vaults.some(q => on(q, i, k)), open = on(R.trellis, i, k), X = i * w, Y = k * h;
        const mix = (a, b, t) => a.map((v, j) => Math.round(v + (b[j] - v) * t)), col = sun ? mix([134, 139, 160], [154, 159, 178], n) : clear ? mix([186, 206, 192], [208, 224, 208], n) : open ? [150, 122, 84] : mix(mix([160, 144, 128], [176, 158, 140], n), [204, 168, 128], warm * 0.5);
        x.fillStyle = `rgba(${col},${sun ? 0.94 : clear ? 0.6 : open ? 0.45 : 0.95 - 0.04 * warm})`; x.fillRect(X, Y, w + 1, h + 1);
        if (sun) { x.fillStyle = 'rgba(170,186,226,0.6)'; x.fillRect(X + w / 2 - 0.5, Y, 1, h); x.fillRect(X, Y + h / 2 - 0.5, w, 1); }
        if (!open) { x.fillStyle = clear ? 'rgba(96,90,84,0.9)' : 'rgba(34,26,24,0.95)'; x.fillRect(X - 1.1, Y, 2.2, h); x.fillRect(X, Y - 1.1, w, 2.2); }
      }
      const g = document.createElement('canvas'), y = g.getContext('2d'), N = 8; g.width = R.cols * N; g.height = R.rows * N;
      const deep = H.roofNorth + H.len + H.roofSouth, span = R.east + H.eave;
      laStationDots(y, g.width, g.height, (a, b) => {
        const i = Math.floor(a / N), k = Math.floor(b / N), X = (a + 0.5) / g.width * span - H.eave, Z = (b + 0.5) / g.height * deep - H.len / 2 - H.roofNorth;
        const wall = Math.min(Z + H.len / 2, Z > H.bow.z ? 9 : Infinity, laHallHalf(Z) - Math.abs(X - H.bow.cx)), v = Math.max(0, Math.min(1, wall / 5)) * (R.solar.some(q => on(q, i, k)) ? 0.1 : R.vaults.some(q => on(q, i, k)) ? 1 : 0.55) * Math.max(0.25, Math.min(1, 1.15 - Math.abs(Z + 6) / 30));
        const q = Math.round(v * 255); return [q, q, q];
      });
      const T = (q, big) => { const t = new THREE.CanvasTexture(q); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; if (big) t.anisotropy = 8; return t; };
      return { map: T(c, true), glow: T(g) };
    }
// The chandeliers' glass, one pane wide, four strips (tools/blender/la-station/chandelier.py STRIP): a pane and the tray under a tier (milk in an amber
// border), the bowl, a tube; and how each glows when lit: most round the bulb behind it, less to its edges
// A picture dot by dot, dot(i, j, put) giving each its red, green and blue: written straight into it (a stroke for each of 77,000 dots took 40 ms in one frame)
function laStationDots(x, w, h, dot) {
      const I = typeof x.createImageData === 'function' ? x.createImageData(w, h) : null;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = dot(i, j), k = (j * w + i) * 4; if (I) { I.data[k] = c[0]; I.data[k + 1] = c[1]; I.data[k + 2] = c[2]; I.data[k + 3] = 255; } }
      if (I) x.putImageData(I, 0, 0);
    }
function laStationShadePicture() {
      const w = 40, h = 96, make = () => { const c = document.createElement('canvas'); c.width = w; c.height = h * 4; return c; }, c = make(), g = make(), x = c.getContext('2d'), y = g.getContext('2d');
      const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), milk = [250, 240, 220], amber = [226, 150, 58], hot = [255, 226, 172], warm = [244, 168, 88], deep = [206, 104, 28];
      const at = (i, j, glow) => {
        const s = Math.floor(j / h), u = Math.abs((i + 0.5) / w * 2 - 1), v = (j % h + 0.5) / h, e = Math.min(1 - u, s === 0 ? 2 * Math.min(v, 1 - v) : 2 * Math.min(v, 1 - v) * 1.4);
        const rim = s < 2 && (e < 0.2 || (s === 0 && Math.abs(v - 0.3 - 0.12 * (1 - u)) < 0.025)), r = Math.hypot(u * 0.8, (v - (s === 0 ? 0.55 : 0.45)) * 1.7), near = s === 3 ? 0.85 : s === 2 ? 1 - 0.55 * v : Math.max(0, 1 - r * r);
        return glow ? (rim ? mix(deep, warm, near) : mix(warm, hot, near)) : rim ? amber : milk;
      };
      laStationDots(x, w, h * 4, (i, j) => at(i, j, false)); laStationDots(y, w, h * 4, (i, j) => at(i, j, true));
      const T = q => { const t = new THREE.CanvasTexture(q); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.flipY = false; t.anisotropy = 4; return t; };
      return { map: T(c), glow: T(g) };
    }
// All the station's signs on one picture, each at its own size with its edge drawn on a little round it: one draw for the lot
function laStationSignSheet(signs) {
      if (!signs.length || !signs.every(q => q.mat.map && q.mat.map.image && q.mat.map.image.width)) return;
      const E = 8, W = Math.max(...signs.map(q => q.mat.map.image.width)) + 2 * E, H = signs.reduce((n, q) => n + q.mat.map.image.height + 2 * E, 0), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = W; c.height = H; let y = 0;
      const t = new THREE.CanvasTexture(c), mat = new THREE.MeshBasicMaterial({ map: t }); t.anisotropy = 4; t.colorSpace = signs[0].mat.map.colorSpace;
      for (const q of signs) {
        const I = q.mat.map.image, w = I.width, h = I.height, top = y + E;
        x.drawImage(I, 0, y, w + 2 * E, h + 2 * E); x.drawImage(I, E, top);
        for (const m of q.on) { const U = m.geometry.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, (E + U.getX(i) * w) / W, 1 - (top + (1 - U.getY(i)) * h) / H); m.material = mat; }
        q.mat.map.dispose(); q.mat.dispose(); y += h + 2 * E;
      }
    }
// The front's glass after dark: from the street it stands golden with the hall's lamps in it, as drawn. From inside that glow lay before the night as a flat
// brown sheet: there the pane is darker and clearer, one looks out through it. (By day, and from outside, it stays as it is)
// (by day too, Jeremiah 2026-12-31 by the coordinator: from inside, and from the platforms behind it, the gold lay on everything seen through it: there it is nearly clear glass, and the roof's panes let more of the sky in: laStationPaneTint)
const LA_GLASS_IN = { on: 0.02, day: 0.02, opacity: 0.12, clear: 0.13 }, laStationLens = { k: 0, dark: 0 };
function laStationGlassFrame(W, at) {
      const m = laStationMaterials(W).glass, n = (W.nightMats || []).find(q => q.mat === m); if (!n) return;
      const on = n.on, day = n.day || 0, thick = m.opacity, L = laStationLens; L.k = 0; let set = '';
      W.ticks.push((t, dt) => {
        const O = LA_ORIGIN, H = LA_STATION_HALL, c = camera.position, x = c.x - O.x - at.x0, z = c.z - O.z - at.cz, dark = L.dark = typeof skyDarkness === 'function' ? Math.max(0, Math.min(1, (skyDarkness() - 0.1) / 0.4)) : 0;
        const hall = z > -H.len / 2 && Math.abs(x - H.bow.cx) < laHallHalf(z) && c.y < 24, up = x > H.bow.cx + H.bow.a && x < H.island[1] && c.y > 9 && c.y < 14.6 && z > H.z0 && z < H.z1;
        const goal = hall || up ? 1 : 0; L.k += (goal - L.k) * (1 - Math.exp(-6 * (dt || 1 / 60))); if (Math.abs(goal - L.k) < 0.004) L.k = goal;
        const k = L.k, key = k + ',' + (k ? dark : 0); if (key === set) return; set = key; const G = LA_GLASS_IN;
        n.on = on + (G.on - on) * k; n.day = day + (G.day - day) * k; m.opacity = thick + (G.clear + (G.opacity - G.clear) * dark - thick) * k; m.emissiveIntensity = n.day + (n.on - n.day) * dark;
      });
    }
// The three taxis on the rank are one car three times: as soon as their model is there they are drawn as a row, a draw a material. The cars themselves stay
// in the scene for all who ask what stands there (js/solid.js, rays), only the picture leaves them out (js/latrain.js laDrawnTogether)
function laStationTaxiRow(W, g, cars) {
      const meshes = c => { const l = []; c.traverse(o => { let q = o; while (q !== c && q.visible) q = q.parent; if (o.isMesh && q === c && c.visible) l.push(o); }); return l; };
      let next = 0, done = false;
      W.ticks.push(t => {
        if (done || t < next) return; next = t + 1;
        if (typeof vehicleLists === 'undefined') { done = true; return; }
        const L = cars.map(meshes), n = L[0].length; if (!cars.every(c => c.userData.blenderModel) || !n || L.some(l => l.length !== n || l.some((o, i) => o.geometry !== L[0][i].geometry)) || !L[0].some(o => o.isInstancedMesh)) return;
        done = true; g.updateMatrixWorld(true);
        const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), a = new THREE.Matrix4(), b = new THREE.Matrix4();
        L[0].forEach((o, i) => {
          const m = o.isInstancedMesh ? o.count : 1, r = new THREE.InstancedMesh(o.geometry, o.material, m * cars.length);
          L.forEach((l, c) => { a.multiplyMatrices(inv, l[i].matrixWorld); for (let k = 0; k < m; k++) { if (o.isInstancedMesh) { l[i].getMatrixAt(k, b); b.premultiply(a); } else b.copy(a); r.setMatrixAt(c * m + k, b); } });
          r.name = o.name; r.castShadow = o.castShadow; r.receiveShadow = o.receiveShadow; r.raycast = () => {}; Object.assign(r.userData, o.userData, { laKeep: true, solidPass: 'the taxis drawn as one row, each solid by itself' }); r.computeBoundingSphere();
          if (o.name === 'shadow') {
            r.layers = new KeloVehicleShadowLayers(r); const S = o.keloShadow, low = () => (typeof graphicsLevel !== 'undefined' && graphicsLevel === 'fast' ? 1 : 0);
            if (S) { r.onBeforeShadow = (R, q, cam, sun, G) => { r.keloPlain = vehicleListAt(Math.min(laRowDots(R, r, cam) / (low() ? 1 : 2), sun && sun.isOrthographicCamera ? vehicleDots(R, r, sun) / 2 : 1e9), r.keloPlain || 0, 2); G.index = S.lists[Math.min(2, r.keloPlain + low())]; }; r.onAfterShadow = (R, q, cam, sun, G) => { G.index = S.lists[0]; }; }
            else { r.onBeforeShadow = o.onBeforeShadow; r.onAfterShadow = o.onAfterShadow; }
          } else if (vehicleLists.has(o.geometry)) {
            r.onBeforeRender = function (R, q, cam, G) { const V = vehicleLists.get(G), P = V.picture || [V.near, ...V.far]; r.keloList = vehicleListAt(laRowDots(R, r, cam) * (V.unit || 1), r.keloList || 0, P.length - 1, V.picture ? VEHICLE_PICTURE : VEHICLE_FAR); G.index = P[r.keloList]; }; r.onAfterRender = vehicleDrawAfter;
          }
          g.add(r); if (typeof laOnLayers === 'function') laOnLayers(r);
        });
        const kept = new LaDrawnTogether(); kept.mask = laDrawnTogether.mask; kept.shadowOnly = true;   // (shadowOnly: js/chunks.js leaves it alone, it hangs layers of its own on what is drawn)
        L.flat().forEach(o => { o.layers = kept; });
      });
    }
// The three chandeliers: the model hangs under the middle one's beam, each stands k times its size under its own (one draw a material for all three)
function laStationChandeliers(W, g, parts, at) {
      const M = laStationMaterials(W), C = LA_STATION_HALL.chandeliers, m = new THREE.Matrix4(), O = [C.x, C.y[1], C.z[1]], mid = new THREE.Vector3(at.x0 + C.x, C.y[1] - 3, at.cz + C.z[1]);
      const L = parts.filter(p => p.part === 'bentlight'), metal = { bronze: new THREE.Color(0x8a6644), brass: new THREE.Color(0xd9ab5c) }, both = L.filter(q => metal[q.mat]), len = both.reduce((n, q) => n + q.P.length, 0), one = { mat: 'chand', P: new Float32Array(len), N: new Float32Array(len), C: new Float32Array(len) }; let k = 0;
      for (const q of both) { one.P.set(q.P, k); one.N.set(q.N, k); for (let i = 0; i < q.P.length; i += 3) metal[q.mat].toArray(one.C, k + i); k += q.P.length; }
      for (const q of [one, ...L.filter(q => !metal[q.mat])]) {
        const geo = new THREE.BufferGeometry(), P = q.P.map((v, i) => v - O[i % 3]), n = P.length / 3; if (q.C) geo.setAttribute('color', new THREE.BufferAttribute(q.C, 3));
        geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(q.N), 3)); geo.setAttribute('uv', new THREE.BufferAttribute(q.own ? new Float32Array(q.own) : new Float32Array(n * 2), 2));
        const im = new THREE.InstancedMesh(geo, M[q.mat] || M.white, C.z.length); im.name = 'la-st-chandelier-' + q.mat; im.userData.laKeep = true; im.receiveShadow = false; im.castShadow = false;
        C.z.forEach((z, i) => im.setMatrixAt(i, m.makeScale(C.k[i], C.k[i], C.k[i]).setPosition(at.x0 + C.x, C.y[i], at.cz + z)));
        im.boundingSphere = new THREE.Sphere(mid, 20); g.add(im);
      }
    }
// (a part a step, the big ones by themselves: the building goes on over many frames. The places and the picture's own are worked out once and kept between visits)
function* laStationPlace(W, g, parts, at, skip, coat) {
      const M = laStationMaterials(W); let much = 0;
      for (const q of parts) {
        if (skip && skip.test(q.part)) continue;
        if (!q.uv) laStationPartAt(q, at);
        if (coat && LA_STATION_COAT[q.mat]) { coat.push(q); continue; }
        const geo = new THREE.BufferGeometry(), n = q.P.length / 3;
        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(q.at), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(q.N), 3)); geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.uv), 2));
        const mesh = new THREE.Mesh(geo, M[q.mat] || M.concrete), clear = /glass|pane|balustrade|lamp|letters|dark|yellow/.test(q.mat);
        mesh.castShadow = !clear && !/asphalt|paint/.test(q.mat); mesh.receiveShadow = !clear; mesh.name = 'la-st-' + q.part;
        if (/^pane/.test(q.mat)) { mesh.userData.laKeep = true; if (q.mat === 'pane') { mesh.renderOrder = 1; mesh.castShadow = q.part === 'bentskin'; } else mesh.onBeforeRender = laStationPaneTint; g.add(mesh); continue; }   // (the roof's glass: meshes of its own. Dark glass throws a shade, the clear strips let the sun in)
        laNoteLots(mesh, q.lots, n);
        g.add(mesh);
        if ((much += n) > 9000) { much = 0; yield; }
      }
    }
function laStationPartAt(q, at) {
      const n = q.P.length / 3, P = q.at = new Float32Array(n * 3), uv = q.uv = new Float32Array(n * 2), N = q.N, H = LA_STATION_HALL;
      for (let i = 0; i < n; i++) {
        const x = P[i * 3] = q.P[i * 3] + at.x0, y = P[i * 3 + 1] = q.P[i * 3 + 1], z = P[i * 3 + 2] = q.P[i * 3 + 2] + at.cz, nx = Math.abs(N[i * 3]), ny = Math.abs(N[i * 3 + 1]), nz = Math.abs(N[i * 3 + 2]);
        if (q.mat === 'pane') { uv[i * 2] = (q.P[i * 3] + H.eave) / (H.roof.east + H.eave); uv[i * 2 + 1] = (q.P[i * 3 + 2] + H.len / 2 + H.roofNorth) / (H.len + H.roofNorth + H.roofSouth); continue; }
        uv[i * 2] = (ny >= nx && ny >= nz ? x : nx >= nz ? z : x) / LA_U; uv[i * 2 + 1] = (ny >= nx && ny >= nz ? z : y) / LA_U;
      }
    }

// Whatever has one even colour and no picture (steel, rails, sleepers, yellow lines, cloth, bins) goes into the painted steel's mesh, with its colour, roughness
// and metal on its corners: by itself each was a draw, some 20 millionths of a second a frame, together 0.4 ms of the hall's
// Under the hall's roof and the platforms' the live light knows only sun and lamps: posts and beams stood there nearly black in full daylight. What the floor and
// walls beside them send back is one even light in each of the two rooms (how much: laStationInHour, by the same hour as the baked pictures)
const laStationRoomLight = { stHall: { value: null }, stPlat: { value: null }, stAt: { value: null } };
function laStationRoomLit(sh) {
      Object.assign(sh.uniforms, laStationRoomLight); const H = LA_STATION_HALL, f = v => v.toFixed(2);
      sh.vertexShader = 'uniform vec3 stAt; varying vec3 vStAt;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n\tvec4 stP = vec4( transformed, 1.0 );\n#ifdef USE_INSTANCING\n\tstP = instanceMatrix * stP;\n#endif\n\tvStAt = ( modelMatrix * stP ).xyz - stAt;');
      sh.fragmentShader = 'uniform vec3 stHall; uniform vec3 stPlat; varying vec3 vStAt;\n' + sh.fragmentShader.replace('#include <lights_fragment_end>', `{ vec3 p = vStAt; // (the light comes in from the side that is open, less from behind, and back up from the floor: each side of a post has its own shade)
	float side = dot( normal, viewMatrix[ 0 ].xyz ), up = 0.8 - 0.2 * dot( normal, viewMatrix[ 1 ].xyz ) + 0.3 * side * ( step( 30.7, p.x ) * 2.0 - 1.0 ) + 0.12 * dot( normal, viewMatrix[ 2 ].xyz );
	float hall = step( 0.02, p.x ) * step( p.x, 30.7 ) * step( -25.5, p.z ) * step( p.z, 25.4 ), plat = step( 30.7, p.x ) * step( p.x, ${f(H.island[1] + 0.6)} ) * step( ${f(H.z0)}, p.z ) * step( p.z, ${f(H.z1)} ) * step( 8.9, p.y ) * step( p.y, 14.42 );
	irradiance += ( stHall * hall + stPlat * plat ) * up; }
#include <lights_fragment_end>`);
    }
function laStationCoatShader(sh) {
      laDarkLightsOut(sh); laStationRoomLit(sh); const H = LA_STATION_HALL, f = v => v.toFixed(2);
      sh.vertexShader = 'attribute vec3 rm; varying vec3 vRm;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvRm = rm;');
      // (the structural steel is the drawing's violet-grey. Out in the sky's light it has its own colour; in the hall and under the platforms' roofs the same paint is darker, less blue and a little glossier: there it stood pale and blue. A post in the glass front has both, one on either side)
      sh.fragmentShader = 'varying vec3 vRm;\n' + sh.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
	roughnessFactor *= vRm.x;
	{ vec3 p = vStAt; float in1 = step( 0.02, p.x ) * step( p.x, 30.9 ) * step( -25.5, p.z ) * step( p.z, 25.4 ), in2 = step( 30.6, p.x ) * step( p.x, ${f(H.island[1] + 0.6)} ) * step( ${f(H.z0)}, p.z ) * step( p.z, ${f(H.z1)} ) * step( 8.9, p.y ) * step( p.y, 14.42 ), in3 = vRm.z * max( in1, in2 );
	diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( 0.49, 0.46, 0.41 ), in3 ); roughnessFactor *= 1.0 - 0.24 * in3; }`).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n\tmetalnessFactor *= vRm.y;');
    }
function* laStationOneCoat(g, coat) {
      const own = THREE.Material.prototype.onBeforeCompile, bare = m => m && m.isMeshStandardMaterial && !m.isMeshPhysicalMaterial && !m.transparent && m.visible && m.side === THREE.FrontSide && !m.map && !m.normalMap && !m.roughnessMap && !m.metalnessMap && !m.emissiveMap && !m.alphaMap && !m.envMap && !(m.emissive && m.emissive.getHex()) && m.onBeforeCompile === own;
      const base = g.children.find(o => o.name === 'la-st-coat'), T = laMaterials(), known = new Set(['steel', 'yellow', 'dark', 'white', 'sleeper', 'rail', 'canopy'].map(k => T[k] && laCanonMaterial(T[k])).filter(Boolean)); if (!base) return;   // (LA's own plain ones: their fine grain was already laid on)
      const L = [base, ...g.children.filter(o => o !== base && o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !o.userData.laKeep && !o.userData.solidDoor && o.visible && !Array.isArray(o.material) && (bare(o.material) || known.has(o.material) || o.name === 'la-st-soft'))]; if (L.length < 2) return;
      const len = o => (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count), n = L.reduce((t, o) => t + len(o), 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), UV = new Float32Array(n * 2), R = new Float32Array(n * 3), lots = [], v = new THREE.Vector3(), c = new THREE.Color(), nm = new THREE.Matrix3(); let k = 0, much = 0;
      for (const o of L) {
        o.updateMatrix(); nm.getNormalMatrix(o.matrix); const A = o.geometry.attributes, I = o.geometry.index, m = len(o), at = o.userData.lotAt; if (at) for (let i = 0; i + 1 < at.length; i++) lots.push(k + at[i]); else lots.push(k);
        for (let i = 0; i < m; i++, k++) {
          const j = I ? I.getX(i) : i; v.fromBufferAttribute(A.position, j).applyMatrix4(o.matrix).toArray(P, k * 3); v.fromBufferAttribute(A.normal, j).applyMatrix3(nm).normalize().toArray(N, k * 3);
          if (A.color) c.fromBufferAttribute(A.color, j); else c.setRGB(1, 1, 1); C[k * 3] = c.r * o.material.color.r; C[k * 3 + 1] = c.g * o.material.color.g; C[k * 3 + 2] = c.b * o.material.color.b;
          const x = Math.abs(N[k * 3]), y = Math.abs(N[k * 3 + 1]), z = Math.abs(N[k * 3 + 2]), up = y >= x && y >= z; UV[k * 2] = (up || x < z ? P[k * 3] : P[k * 3 + 2]) / LA_U; UV[k * 2 + 1] = (up ? P[k * 3 + 2] : P[k * 3 + 1]) / LA_U;
          R[k * 3] = o.material.roughness; R[k * 3 + 1] = o.material.metalness; R[k * 3 + 2] = A.st ? A.st.getX(j) : 0; if (++much > 16000) { much = 0; yield; }
        }
      }
      const geo = new THREE.BufferGeometry(); for (const [name, a, z] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['uv', UV, 2], ['rm', R, 3]]) geo.setAttribute(name, new THREE.BufferAttribute(a, z)); geo.computeBoundingSphere();
      laStationRoomLight.stAt.value = new THREE.Vector3(laHallAt().x0 + LA_ORIGIN.x, LA_ORIGIN.y || 0, laHallAt().cz + LA_ORIGIN.z); for (const k of ['stHall', 'stPlat']) laStationRoomLight[k].value = laStationRoomLight[k].value || new THREE.Vector3();
      coat.roughness = coat.metalness = 1; coat.onBeforeCompile = laStationCoatShader; coat.customProgramCacheKey = () => 'la-st-coat'; coat.needsUpdate = true;
      const mesh = new THREE.Mesh(geo, coat); mesh.name = 'la-st-coat'; mesh.castShadow = mesh.receiveShadow = true; laNoteLots(mesh, lots, n); Object.assign(mesh.userData, { laKeep: base.userData.laKeep });
      for (const o of L) { g.remove(o); o.geometry.dispose(); } g.add(mesh); if (typeof laDepthFirst === 'function') yield* laDepthFirst(mesh, 0.2);
      if (typeof fcamLotsNote === 'function') fcamLotsNote(g);
    }
// All that stands still throws one shadow: a mesh of its own that only the sun's pass sees. Each material by itself was a draw more there, 18 of them
// (js/vehiclebudget.js KeloVehicleShadowLayers; what moves, the taxis, tables and seats keep theirs)
// (none: what of the baked inside throws no shadow of its own that could be seen, for it lies flat on or under something solid that throws the same: stones and joints on the walls, brass in the floor,
// slats and boards beneath the ceilings' black felt and the roofs' plates, lamps. small: loose pieces below this size, the posts' bolts)
const LA_STATION_SHADE = { grid: 0.03, field: 32, none: ['travertine', 'joint', 'brass', 'oak', 'oakside', 'board', 'lamp', 'dark', 'paving', 'tactile'], small: 0.15 };
function* laStationShadow(g, more = []) {
      const L = more.concat(g.children).filter(o => o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && (o.castShadow || more.includes(o)) && o.visible && o.geometry.attributes.position), v = new THREE.Vector3(); if (L.length < 2) return;
      const n = L.reduce((t, o) => t + (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count), 0), P = new Float32Array(n * 3); let k = 0, much = 0;
      for (const o of L) {
        o.updateMatrix(); const A = o.geometry.attributes.position, I = o.geometry.index, m = I ? I.count : A.count, lay = o.geometry.attributes.lay, off = lay && LA_STATION_SHADE.none.map(q => LA_STATION_IN.order.indexOf(q)), lots = !lay && !I && o.userData.lotAt;
        let lot = 0;
        for (let i = 0; i < m; i++) {
          if (lay && i % 3 === 0 && off.includes(lay.getX(I ? I.getX(i) : i))) { i += 2; continue; }
          if (lots) { while (lot + 1 < lots.length && lots[lot + 1] <= i) lot++; if (lots[lot] === i && lot + 1 < lots.length && lots[lot + 1] - i < 200 && [0, 1, 2].every(c => o.userData.lotBox[lot * 6 + 3 + c] - o.userData.lotBox[lot * 6 + c] < LA_STATION_SHADE.small)) { i = lots[lot + 1] - 1; continue; } }
          v.fromBufferAttribute(A, I ? I.getX(i) : i).applyMatrix4(o.matrix).toArray(P, k); k += 3; if (++much > 24000) { much = 0; yield; }
          // (what he walks on up there throws no shadow of its own: in the open sun it lay in fine stripes on itself. The girders beneath throw theirs)
          if (i % 3 === 2 && [k - 2, k - 5, k - 8].every(q => P[q] > LA_PLATFORM_Y - 0.01 && P[q] < LA_PLATFORM_Y + 0.02)) k -= 9;
        }
      }
      for (const o of L) { o.castShadow = false; o.userData.castLocked = true; }
      // (the sun's picture has points of 2 to 6 hundredths of a unit: corners closer than 0.03 are one there, and what has no width left is gone, a quarter of it. In fields 32 wide, so
      // that only those are drawn that lie in the sun's picture, which is 64 wide: the station is 190 long)
      const Q = LA_STATION_SHADE, fields = new Map(), snap = v => Math.round(v / Q.grid) * Q.grid;
      for (let i = 0; i < k; i++) { P[i] = snap(P[i]); if (i % 90000 === 89999) yield; }
      const same = (a, b) => P[a] === P[b] && P[a + 1] === P[b + 1] && P[a + 2] === P[b + 2];
      for (let i = 0; i < k; i += 9) {
        if (same(i, i + 3) || same(i + 3, i + 6) || same(i, i + 6)) continue;
        const f = Math.floor((P[i] + P[i + 3] + P[i + 6]) / 3 / Q.field) * 4096 + Math.floor((P[i + 2] + P[i + 5] + P[i + 8]) / 3 / Q.field); if (!fields.has(f)) fields.set(f, []); fields.get(f).push(i); if (i % 90000 < 9) yield;
      }
      const mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, colorWrite: false, depthWrite: false, side: THREE.DoubleSide });
      for (const at of fields.values()) {
        const A = new Float32Array(at.length * 9); at.forEach((i, n) => A.set(P.subarray(i, i + 9), n * 9)); const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(A, 3)); geo.computeBoundingSphere();
        const s = new THREE.Mesh(geo, mat); s.name = 'shadow'; s.castShadow = true; s.receiveShadow = false; s.raycast = () => {}; s.layers = new KeloVehicleShadowLayers(s);
        Object.assign(s.userData, { laKeep: true, castLocked: true, realModel: true, solidPass: true }); g.add(s); yield;
      }
    }

// --- The hill the tunnel comes out of: its own mesh over the bore, up from the head wall and down to the plain ------------------
function laTunnelHill(dx, d) {
      const a = Math.abs(dx), side = Math.max(0, 1 - Math.max(0, a - 12) / 66), wall = a < 15 ? 11.96 : a < 33 ? 11.96 - (a - 15) / 18 * 10.86 : Math.max(-0.3, 1.1 - (a - 33) * 0.12);
      const s = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
      const top = 19 * s(side) * (1 + 0.1 * Math.sin(dx * 0.09 + d * 0.05) + 0.06 * Math.sin(d * 0.11 - dx * 0.05)), k = s(d / 34);
      return (wall + (top - wall) * k) * s((235 - d) / 120) - 0.3 * s(d / 200);
    }
function laBuildTunnelHill(W, g, at) {
      const nx = 34, nz = 32, w = 78, P = [], C = [], I = [], c = new THREE.Color(), ground = W.group.children.find(o => o.name === 'la-ground');
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
        const dx = (i / nx * 2 - 1) * w, a = Math.abs(dx), d = 235 * (j / nz) ** 1.3, f = 0.7 + Math.max(0, Math.min(1, (a - 15) / 18)) * 7;
        const y = laTunnelHill(dx, d); P.push(at.x0 + LA_STATION_HALL.portalX + dx, y, at.cz + LA_STATION_HALL.portal + f + d);
        if (typeof laLandColour === 'function') laLandColour(c, P[P.length - 3], y, P[P.length - 1]); else c.setHex(0x8f7f52); const n = Math.sin(dx * 0.4 + d * 0.3) * 0.03; c.offsetHSL(0, n, n); C.push(c.r, c.g, c.b);
      }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, d = a + nx + 1; I.push(a, d, b, b, d, d + 1); }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(P.filter((_, i) => i % 3 !== 1).map(v => v * 0.08), 2));
      geo.setIndex(I); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, (ground && ground.material) || laMaterials().hill);
      m.name = 'la-ground-hill'; m.receiveShadow = true; m.userData.laKeep = true; g.add(m);
    }

// --- The station -------------------------------------------------------------------------------------------------------------------
function* laBuildStation(W) {
      const M = laMaterials(), P = LA_PLAN.station, g = new THREE.Group(), H = LA_STATION_HALL, at = laHallAt(), F = W.floors, PY = LA_PLATFORM_Y, HY = LA_HALL_Y, S = laSheet;
      g.name = 'la-station';
      const X = x => at.x0 + x, Z = z => at.cz + z, ax = S(P.trackA, 0).x, bx = S(P.trackB, 0).x;
      const floor = (x0, x1, z0, z1, y) => laBox(F, x1 - x0, 0.1, z1 - z0, M.proxy, (x0 + x1) / 2, y - 0.05, (z0 + z1) / 2, { shadow: false });
      // the line, from inside the tunnel up to the station and on to its end in the north
      const linePx = [], north = (Z(H.north) + 3) / LA_K + 746;
      for (let py = LA_PLAN.portal.py + 220; py > north; py -= 6) linePx.push(py);
      linePx.push(north);
      const pt = (x0, py) => ({ ...S(laTrackCx(py, x0), py), y: laRailYAt(py) }), lineLocal = linePx.map(py => pt(P.trackA, py));
      W.line = laMakePath(lineLocal.map(p => laW(p.x, p.z, p.y)));
      const lay = function* (pts) {
        const path = laMakePath(pts);
        for (let s = 0; s < path.len; s += 1.0) { if (s % 60 === 59) yield; const p = laPathAt(path, s); laBox(g, 0.4, 0.16, 4.0, M.sleeper, p.x, p.y - 0.22, p.z, { ry: p.yaw + Math.PI / 2, shadow: false }); }
        for (let i = 1; i < path.pts.length; i++) {
          if (i % 20 === 0) yield;
          const a = path.pts[i - 1], b = path.pts[i], l = Math.hypot(b.x - a.x, b.z - a.z) + 0.05, yaw = Math.atan2(-(b.z - a.z), b.x - a.x), my = (a.y + b.y) / 2, pitch = Math.atan2(b.y - a.y, l);
          laBox(g, l, 0.3, 4.6, M.ballast, (a.x + b.x) / 2, my - 0.45, (a.z + b.z) / 2, { ry: yaw, rz: pitch, shadow: false });
          [-1, 1].forEach(sd => { const r = laBox(g, l, 0.16, 0.12, M.rail, (a.x + b.x) / 2 + Math.sin(yaw) * sd * 1.15, my - 0.08, (a.z + b.z) / 2 + Math.cos(yaw) * sd * 1.15, { shadow: false }); r.rotation.set(0, yaw, pitch); });
        }
      };
      yield* lay(lineLocal);
      // (tracks B, C and D join the one line at the mouth)
      for (const x0 of [P.trackB, P.trackC, P.trackD]) { const pts = []; for (let py = LA_PLAN.portal.py; py > north; py -= 6) pts.push(pt(x0, py)); pts.push(pt(x0, north)); yield* lay(pts); }
      // buffer stops at the end of the deck
      for (const x0 of [P.trackA, P.trackB, P.trackC, P.trackD]) { const x = S(x0, 0).x, z = Z(H.north) + 2.2; laBox(g, 3.4, 1.0, 0.8, M.yellow, x, LA_RAIL_Y + 0.4, z); [-1.1, 1.1].forEach(d => laBox(g, 0.5, 0.5, 0.3, M.dark, x + d, LA_RAIL_Y + 0.75, z + 0.5, { shadow: false })); }
      yield;
      // the models (or, where they could not be fetched, plain shapes of the same size)
      const G = laStationGlb, coat = []; laStationGlassFrame(W, at);
      if (G.hall && G.line) { yield* laStationPlace(W, g, G.hall, at, /^bentlight$/, coat); laStationChandeliers(W, g, G.hall, at); yield; yield* laStationPlace(W, g, G.line, at, /^(cab|leaf)$/, coat); } else laStationPlain(W, g, at);
      if (G.hall && typeof laRoofUnits === 'function') laRoofUnits(g, H.wing.x1 - H.wing.x0, H.wing.z1 - H.wing.z0, 11.4, { cx: X((H.wing.x0 + H.wing.x1) / 2), cz: Z(-H.len / 2 + (H.wing.z0 + H.wing.z1) / 2) }, 1);
      if (G.line) laStationLifts(W, G.line, at);
      if (G.way) { G.way.forEach(q => { if (q.part === 'sides') q.mat = 'clear'; });   /* (indoors: clear glass, not the blue of the stairs outside) */ yield* laStationPlace(W, g, G.way, at, /^(step|belt|slide)$/, coat); laStationWay(W, g, G.way, at); }
      yield;
      yield* laStationCourt(W, g, at, coat);
      if (coat.length) yield* laStationCoats(W, g, coat);
      yield;
      laBuildTunnelHill(W, g, at);
      const railP = laRailYAt(LA_PLAN.portal.py), por = { x: X(H.portalX), z: Z(H.portal) };
      const signs = new Map(), sign = (text, w, h, x, y, z, ry, o, back = true) => { const k = text + JSON.stringify(o); if (!signs.has(k)) signs.set(k, { mat: new THREE.MeshBasicMaterial({ map: laSignTexture(text, o) }), on: [] }); const s = new THREE.Mesh(new THREE.PlaneGeometry(w, h), signs.get(k).mat); signs.get(k).on.push(s);
        if (back) laSignBack(s, true); s.position.set(x, y, z); s.rotation.y = ry; g.add(s); return s; };
      sign('VALLEY TUNNEL', 7.2, 0.9, por.x, railP + 7.9, por.z - 0.84, Math.PI, { bg: '#334155', font: 'bold 54px Inter, Arial, sans-serif' }, false);
      const warn = laPolNightMat(W, { color: 0x451a03, emissive: 0xf59e0b, on: 2.2, day: 0.2 });
      [-4.6, 4.6].forEach(d => laCyl(g, 0.2, 0.2, 0.16, warn, por.x + d, railP + 7.9, por.z - 0.88, 10, { rx: Math.PI / 2, shadow: false }));
      // --- paving: the plaza before and beside the hall, and the floor under the line
      const pave = (x0, x1, z0, z1, mat, y) => laBox(g, x1 - x0, y, z1 - z0, mat, (x0 + x1) / 2, y / 2, (z0 + z1) / 2, { shadow: false });
      pave(X(H.court.back), X(31), Z(-H.len / 2 - 23.4), Z(H.court.z1), M.paving, H.ground);
      pave(X(31), X(82), Z(H.north), Z(H.court.z1), laFloor('concrete', { size: null, color: 0xaaa69d }), 0.12);
      // --- up on the platforms: benches, bins, the station's name, which track
      const side = { x0: at.x1, x1: ax - LA_CAR.w / 2 - 0.12 }, island = { x0: ax + LA_CAR.w / 2 + 0.12, x1: bx - LA_CAR.w / 2 - 0.12 }, tc = Z(H.stop);
      const n = { x: X(34.2), i: (island.x0 + island.x1) / 2 };
      [[n.x, -40.6], [n.x, -2.4], [n.x, -30.2], [n.i, -34], [n.i, -10], [n.i, 14], [n.i, 38], [n.i, 54]].forEach(([x, z]) => {
        if (typeof laStationIn !== 'undefined' && laStationIn.note) return;   // (baked with the hall: tools/blender/la-station/laplatform.py)
        laBox(g, 0.6, 0.08, 2.4, M.steel, x, PY + 0.69, Z(z)); laBox(g, 0.5, 0.65, 0.12, M.steel, x, PY + 0.33, Z(z)); laCyl(g, 0.4, 0.36, 1.5, M.steel, x, PY + 0.75, Z(z) + 2.2, 10);
      });
      [[n.x, -12], [n.x, 7.2], [n.i, -18], [n.i, 8], [n.i, 32], [n.i, 47]].forEach(([x, z]) => sign('LA STATION', 4.4, 0.7, x, PY + 3.6, Z(z), Math.PI / 2, { bg: '#4b3a72' }));
      sign('TRACK 1 · VALLEY', 4.2, 0.65, n.x + 0.6, PY + 4.1, Z(-2.4), Math.PI / 2, { bg: '#0f172a', fg: '#fbbf24', w: 832 });
      yield;
      // --- the hall inside: its floor, the gallery along the north wall from the mezzanine to the platform, the furniture
      const R = { x0: at.x0, x1: at.x1, z0: at.z0, z1: at.z1, cx: at.cx, cz: at.cz, H: 12.4 };
      { const o = new THREE.Shape(); o.moveTo(X(0.05), -Z(-H.len / 2 + 0.1)); laHallBow(48, 0.05).forEach(p => o.lineTo(X(p.x), -Z(p.z))); o.lineTo(X(H.bow.cx + H.bow.a - 0.05), -Z(-H.len / 2 + 0.1));   // the slab under the floor, to the glass
        const slab = new THREE.Mesh(new THREE.ExtrudeGeometry(o, { depth: HY - 0.03, bevelEnabled: false }).rotateX(-Math.PI / 2), M.concrete); slab.position.y = 0.005; slab.receiveShadow = true; g.add(slab); }
      yield* laHallInside(W, g, R, HY);
      floor(at.x0, at.x1, at.z0, Z(H.bow.z), HY);
      for (let z = H.bow.z; z < H.bow.z + H.bow.b - 0.1; z += 1) { const w = laHallHalf(z + 0.5, 0.1); if (w > 0.3) floor(X(H.bow.cx - w), X(H.bow.cx + w), Z(z), Z(Math.min(z + 1, H.bow.z + H.bow.b)), HY); }
      laBox(g, 1.3, HY, 6.2, laFloor('concrete', { size: null, color: 0xaaa69d }), at.x0 - 0.65, HY / 2, at.cz); floor(at.x0 - 1.3, at.x0, at.cz - 3.1, at.cz + 3.1, HY);
      const gz1 = at.z0 + 8.3, gx0 = at.x0 + 6.4, ud = at.z0 + (H.upperDoor.z0 + H.upperDoor.z1) / 2, stone = laFloor('marble', {}, gx0, at.z0), own = !W.stationIn;   // (own: without the hall's model, which has all this baked with the room: tools/blender/la-station/mezz.py)
      laBox(g, at.x1 - gx0, 0.4, gz1 - at.z0 - 0.35, stone, (gx0 + at.x1) / 2, PY - 0.2, (gz1 + at.z0 + 0.35) / 2); floor(gx0, at.x1 + 0.1, at.z0, gz1, PY);
      if (own) laBox(g, at.x1 - gx0 - 0.3, 1.71, 0.06, M.glass, (gx0 + at.x1) / 2, PY + 0.855, gz1 - 0.06, { shadow: false }); if (own) laBox(g, at.x1 - gx0 - 0.3, 0.08, 0.1, M.steel, (gx0 + at.x1) / 2, PY + 1.71, gz1 - 0.06, { shadow: false });
      if (own) [at.x0 + 12.5, at.x0 + 24.6].forEach(x => laBox(g, 0.4, PY - 0.4 - HY, 0.4, laStationMaterials(W).steel, x, (PY - 0.4 + HY) / 2, gz1 - 0.4));
      const tm = { x: at.cx + 1.5, z: at.z0 + 1.2, rotY: 0 };
      for (const x of [at.cx + 1.5, at.cx - 1.5]) if (own) laBuildTicketMachine(g, { ...tm, x, y: HY }); else laStationScreen(g, x, HY + 1.96, tm.z + 0.3);
      sign('VALLEY  ·  PLATFORM 1  ·  ON TIME', 4.95, 1.3, at.cx + 6, PY - 1.3, gz1 + 0.02, 0, { bg: '#0a0a0a', fg: '#ffb020', w: 1024, h: 270, font: 'bold 60px Inter, Arial, sans-serif' }, false);
      if (own) sign('TICKETS', 3, 0.6, at.cx, HY + 5.2, at.z0 + 0.4, 0, { bg: '#4b3a72' }, false); else sign('TICKETS', 2.9, 0.58, at.cx, HY + 5.2, at.z0 + 0.525, 0, { bg: '#241a12', fg: '#ffe0a8', w: 640, h: 128, font: 'bold 80px Inter, Arial, sans-serif' }, false);
      // (the way up to the trains: over its foot, along the escalator's side for all who come in at the front, and at its head the way back)
      { const T = H.up.sign, y = (T.y0 + T.y1) / 2, o = { bg: '#241a12', fg: '#ffe0a8', w: 1024, h: 144, font: 'bold 92px Inter, Arial, sans-serif' }, x = X((T.x0 + T.x1) / 2), up = 'TRAINS  ↑  PLATFORM 1';
        sign(up, 4.8, 0.675, x, y, Z(T.z) + 0.065, 0, o, false); sign(up, 4.8, 0.675, x, y, Z(T.z) - 0.065, Math.PI, o, false);
        const b = { ...o, w: 448, h: 144 }; sign('TRAINS', 2.1, 0.675, X(T.x0) - 0.065, y, Z(T.z - 1.4), -Math.PI / 2, b, false); sign('TRAINS', 2.1, 0.675, X(T.x0) + 0.065, y, Z(T.z - 1.4), Math.PI / 2, b, false);
        sign('EXIT  ·  TAXIS  ↓', 4.4, 0.7, X(27.8), PY + 4.3, Z(H.up.head - 0.45) - 0.115, Math.PI, { ...o, w: 906 }, false); }
      yield;
      // --- what he walks on: platforms, stairs step by step, landings
      const Y = PY, zW = Z(H.narrowAt), zN = Z(H.z0), zS = Z(H.z1);
      floor(side.x0, side.x1, zN, zW, Y); floor(X(H.sideNarrow), side.x1, zW, zS, Y); floor(X(H.stairB.x0), X(H.sideNarrow), Z(H.stairB.z), zS, Y); floor(island.x0, island.x1, zN, zS, Y);
      floor(X(H.lift.x0), side.x0, Z(H.lift.z1), Z(H.lift.z1) + 2.4, Y); floor(X(H.stairC.x0), side.x0, Z(H.stairC.z), Z(H.stairC.from), Y);
      const inner = laStationUpSteps(); inner.forEach(p => floor(X(H.up.x0), X(H.up.x1), Z(p.z - p.w / 2), Z(p.z + p.w / 2), p.y)); floor(X(H.up.land.x0), at.x1 + 0.1, Z(H.up.land.z0), Z(H.up.head), Y);
      const stairs = {};
      for (const [k, sd] of [['stairA', 1], ['stairB', -1], ['stairC', -1]]) {
        const q = H[k], pts = laStationStairPoints(X((q.x0 + q.x1) / 2), Z(q.z), sd); stairs[k] = pts;
        pts.forEach(p => { if (p.w) floor(X(q.x0) + 0.1, X(q.x1) - 0.1, Math.min(p.z - p.w / 2, p.z + p.w / 2), Math.max(p.z - p.w / 2, p.z + p.w / 2), p.y); });
      }
      // (no way for the walk map through what stands on the plaza: js/lacity.js)
      const B = (x0, x1, z0, z1) => (W.walkBlocks = W.walkBlocks || []).push({ x0: X(x0), x1: X(x1), z0: Z(z0), z1: Z(z1) });
      B(H.wing.x0, H.wing.x1, -H.len / 2 - 23, -H.len / 2); B(H.stairB.x0, H.stairB.x1, 43.2, H.z1); B(H.stairA.x0, H.stairA.x1, H.narrowAt, 29.9); B(H.lean.x - 1.2, H.lean.x + 1.2, H.lean.z0 - 1.2, H.lean.z0 + 2); H.canopy.posts.forEach(z => B(H.canopy.px - 1, H.canopy.px + 1, z - 0.8, z + 0.8));
      B(H.up.land.x0, 30.6, H.up.base, 13.6);
      if (W.stationIn) B(18.4, 29.2, -25.6, -23);   // (the ticket counter, js/lastationin.js)
      // (the bent glass and its foot: a block for every bit of the curve, its two ends and the back column too)
      { const c = laHallBow(40); c.slice(1).forEach((p, i) => { const q = c[i]; B(Math.min(p.x, q.x) - 0.3, Math.max(p.x, q.x) + 0.3, Math.min(p.z, q.z) - 0.3, Math.max(p.z, q.z) + 0.3); }); B(H.back.x - 1, H.back.x + 1, H.back.z - 1, H.back.z + 1); }
      laStationSignSheet([...signs.values()]);
      yield* laMergeStaticSteps(g);
      yield* laStationOneCoat(g, laStationMaterials(W).coat);
      yield* laStationShadow(g, W.stationIn ? [W.stationIn] : []);
      W.group.add(g);
      // --- what the trip needs (world points)
      const O = LA_ORIGIN, tmW = laW(tm.x, tm.z, HY);
      let stopS = 0, bd = Infinity, portalS = 0, pbd = Infinity;
      for (let s = 0; s <= W.line.len; s += 0.5) {
        const p = laPathAt(W.line, s), d = Math.abs(p.z - O.z - tc), e = Math.abs(p.z - O.z - por.z);
        if (d < bd) { bd = d; stopS = s; }
        if (e < pbd) { pbd = e; portalS = s; }
      }
      const T = 2 * LA_CAR.len + LA_CAR.gap, wait = { x: side.x1 - 1.6, z: tc }, w = (x, z, y) => laW(X(x), z, y), street = w(-12, at.cz, H.ground);
      // up from the hall to the platform: the stair to the mezzanine (js/labridge.js), the gallery, the upper door
      const plan = laBridgePlan({ x0: at.x0, x1: at.x1, z0: at.z0, z1: at.z1 }, HY), i0 = plan.up.findIndex(p => p.z === plan.S2.z), climb = plan.up.slice(i0).reverse().map(p => laW(p.x, p.z, p.y));
      const gallery = [w(5.4, ud, PY), w(29, ud, PY), w(32.4, ud, PY), w(38.4, ud + 4, PY)], ticketWay = [w(21.4, Z(-3), HY), w(26.2, Z(-13), HY), w(26.2, at.z0 + 5, HY)], tickets = ticketWay.slice().reverse();
      // up inside: round the escalator's foot, on it and up; or the stair beside it; the landing, its door, the platform. Down by the stair
      const esc = laEscLine(), ex = H.up.esc.x, inS = inner.map(p => w(p.x, Z(p.z), p.y)), sx = (H.up.x0 + H.up.x1) / 2, dz = Z(H.up.door.z), round = [w(21.4, Z(1), HY), w(21.4, Z(15.4), HY)], off = [w(29, dz, PY), w(32.4, dz, PY), w(38.6, dz + 4, PY)];
      const foot = [w(sx, Z(H.up.foot + 1.2), HY), w(sx, Z(15.4), HY)], stairDown = [w(sx, Z(H.up.head - 1), PY), ...inS.slice().reverse(), ...foot], ride = { ...w(ex, Z(esc.at(LA_ESC.STAND).z), HY - LA_ESC.SINK), ride: true };
      const intoHall = [...off.slice().reverse(), ...stairDown, ...round.slice().reverse()], start = [...tickets, ...round];
      // down an outside stair and over the plaza to the street, clear of the tables, the shelter, the leaning column and the canopy's posts
      const over = [w(-0.1, Z(37), H.ground), w(-0.1, Z(30.5), H.ground), w(0.2, Z(22), H.ground), w(-3.4, Z(15.5), H.ground), w(-3.4, Z(0), H.ground), street];
      const outside = { stairA: [w(39.6, Z(11.2), PY), w(33, Z(11.2), PY), ...stairs.stairA.map(p => laW(p.x, p.z, p.y)), w(31, Z(33), H.ground), w(22, Z(35.6), H.ground), w(12.5, Z(36.6), H.ground), ...over],
        stairB: [w(38.7, Z(57), PY), w(38.2, Z(61), PY), w(8, Z(61), PY), ...stairs.stairB.map(p => laW(p.x, p.z, p.y)), ...over] };
      W.station = {
        platformY: PY, hallY: HY, stopS: stopS + T / 2, portalS, waitSpot: laW(wait.x, wait.z, PY), stairs, outside,
        ticketMachine: { x: tmW.x, y: HY, z: tmW.z, rotY: 0, stand: { x: tmW.x, z: tmW.z + 0.85, faceY: Math.PI }, screen: { x: tmW.x, y: HY + 1.5, z: tmW.z + 0.34 }, slot: { x: tmW.x + 0.18, y: HY + 1.08, z: tmW.z + 0.36 } },
        hallDoorEast: w(30.6, ud, PY), hallDoorWest: w(-0.1, at.cz, HY), street,
        // off the train: along the platform to the upper door and the gallery (from there over the footbridge: toBridge), or down the stair and out
        toMezz: gallery.slice().reverse(),
        toPlaza: [...intoHall, w(8, at.cz, HY), w(0.6, at.cz, HY), w(-1, at.cz, HY), w(-2.4, at.cz, H.ground), street],
        fromPlaza: [w(-2.4, at.cz, H.ground), w(-1, at.cz, HY), w(8, at.cz, HY), ...ticketWay],
        toPlatform: [...start, w(ex, Z(15.4), HY), w(ex, Z(esc.comb + 0.9), HY), ride, w(ex, Z(H.up.head - 2.2), PY), ...off],
        toPlatformStair: [...start, ...stairDown.slice().reverse(), ...off], toPlatformGallery: [w(26.2, at.z0 + 5, HY), ...climb, ...gallery],
        stairDown, toTickets: [...intoHall, ...ticketWay],
        palms: H.palms.map(([x, z, high]) => ({ x: X(x), z: Z(z), high })),
        hall: { x0: at.x0, x1: at.x1, z0: at.z0, z1: at.z1, h: 12.4, lamps: H.chandeliers.z.map((z, i) => ({ x: X(H.chandeliers.x), y: H.chandeliers.y[i] - 3.4 * H.chandeliers.k[i], z: Z(z) })) }
      };
      // (js/roomsight.js: its north wall is solid, the other sides and the roof glass)
      { const b = { x0: O.x + at.x0, x1: O.x + at.x1, z0: O.z + at.z0, z1: O.z + at.z1, y0: HY, y1: 18 }; (W.glassRooms = W.glassRooms || []).push({ key: 'hall', box: b, walls: [{ axis: 'x', at: b.z0, a: b.x0, b: b.x1, y0: b.y0, y1: b.y1, holes: [] }], lid: () => false }); }
    }
// The forecourt: the taxi lane with its kerbs, paint, sign and shelter (court.glb), three taxis on the rank, tables under the umbrellas, trees and bushes in the beds
function* laStationCourt(W, g, at, coat) {
      const C = LA_STATION_HALL.court, X = x => at.x0 + x, Z = z => at.cz + z, B = (x0, x1, z0, z1) => (W.walkBlocks = W.walkBlocks || []).push({ x0: X(x0), x1: X(x1), z0: Z(z0), z1: Z(z1) }), M = laMaterials();
      if (laStationGlb.court) yield* laStationPlace(W, g, laStationGlb.court, at, null, coat);
      else { laBox(g, C.east - C.west, 0.06, C.out - C.in, M.asphalt, X((C.east + C.west) / 2), 0.04, Z((C.in + C.out) / 2), { shadow: false }); laBox(g, C.back - C.east, C.top, C.z1 - C.z0, M.paving, X((C.back + C.east) / 2), C.top / 2, Z((C.z0 + C.z1) / 2), { shadow: false }); }
      const taxis = []; C.taxis.forEach(z => { const t = laCarModel(0xfacc15); taxis.push(t); t.position.set(X(C.taxiX), C.road, Z(z)); t.rotation.y = -Math.PI / 2; g.add(t); B(C.taxiX - 1.8, C.taxiX + 1.8, z - 4.2, z + 4.2); });
      laStationTaxiRow(W, g, taxis);
      [-1, 1].forEach(sd => { const sign = laPolSignNight(W, 'TAXI', 1.8, 0.65, { bg: '#facc15', fg: '#111827', on: 1.0, day: 0.1 }); sign.position.set(X(C.sign.x), 4.55, Z(C.sign.z) + sd * 0.13); sign.rotation.y = sd < 0 ? Math.PI : 0; g.add(sign); });
      const tables = C.tables.map(([x, z]) => ({ x: X(x), y: C.top, z: Z(z) })); laTables(g, 'cafe', tables);
      tables.forEach(t => [-1, 1].forEach(k => intChairLA(g, t.x, t.z + k * LA_TABLE.cafe.at, k < 0 ? 0 : Math.PI)));
      // (the board by the tables says where things are, on both its leaves: 14.7 degrees back, as the model's)
      const face = new THREE.MeshStandardMaterial({ map: laStationBoardPicture(), roughness: 0.9, metalness: 0 });
      [-1, 1].forEach(s => { const q = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 1.47), face); q.position.set(X(C.board.x + s * 0.368), C.top + 1.025, Z(C.board.z)); q.rotation.set(-0.2563, s * Math.PI / 2, 0, 'YXZ'); q.receiveShadow = true; g.add(q); });
      const leaf = new THREE.MeshStandardMaterial({ color: 0x5d8238, roughness: 0.9 }), trunk = new THREE.MeshStandardMaterial({ color: 0x6b4f3a, roughness: 0.92 });
      const tree = (x, z, k, i, y = 0.62) => laMakeOrganicTree(g, trunk, leaf, X(x), y, Z(z), k, i);
      tree(27, 24.8, 0.95, 3); tree(28.6, 27.6, 0.8, 5);
      // (the shrubs of LA's own land, js/laland.js: a leaf-card tree each was 100,000 triangles more in every picture of the town)
      const shrubs = [], bush = (x, z, i) => [[0, 0, 0.95], [0.8, 0.7, 0.75]].forEach(([dx, dz, s], k) => shrubs.push({ kind: (i + k) % 3 ? 'sage' : 'buck', x: X(x + dx), z: Z(z + dz), y: 0.62, s: s + (i * 7 % 5) * 0.06, a: i * 1.7 + k }));
      [[26, 23.6], [29.4, 23.4], [26.2, 27.6], [-0.4, 51.2], [1.4, 52.4], [3.2, 51.4], [-0.6, 54.4], [2.8, 54.8], [-0.4, 57.4], [1.4, 57], [3.2, 57.6], ...Array.from({ length: 12 }, (_, i) => [-3.6 + i * 2.95, 64.6 + (i % 2) * 0.7])].forEach(([x, z], i) => bush(x, z, i));
      if (typeof laScrubPlant === 'function') laScrubPlant(W, W.group, shrubs);
      yield;
      C.beds.forEach(([x0, x1, z0, z1]) => B(x0 - 0.3, x1 + 0.3, z0 - 0.3, z1 + 0.3)); C.tables.forEach(([x, z]) => B(x - 1.2, x + 1.2, z - 1.7, z + 1.7));
      B(C.shelter.x - C.shelter.w / 2, C.shelter.x + C.shelter.w / 2, C.shelter.z - C.shelter.len / 2 - 0.3, C.shelter.z + C.shelter.len / 2 + 0.3); B(C.sign.x - 0.4, C.sign.x + 0.4, C.sign.z - 0.4, C.sign.z + 0.4); B(C.board.x - 0.9, C.board.x + 0.9, C.board.z - 0.8, C.board.z + 0.8);
    }
function laStationBoardPicture() {
      const c = document.createElement('canvas'); c.width = 300; c.height = 500; const x = c.getContext('2d');
      x.fillStyle = '#20261f'; x.fillRect(0, 0, 300, 500); x.strokeStyle = '#d9c9a0'; x.lineWidth = 5; x.strokeRect(12, 12, 276, 476);
      x.textAlign = 'center'; x.fillStyle = '#f4ead2'; x.font = 'bold 42px Inter, Arial, sans-serif'; x.fillText('LA STATION', 150, 74); x.fillRect(60, 94, 180, 3);
      [['Trains', 'up the stairs'], ['Tickets', 'in the hall'], ['Downtown', 'over the bridge'], ['Taxis', 'at the kerb']].forEach(([a, b], i) => { x.fillStyle = '#f2c46d'; x.font = 'bold 34px Inter, Arial, sans-serif'; x.fillText(a, 150, 152 + i * 88); x.fillStyle = '#f4ead2'; x.font = '26px Inter, Arial, sans-serif'; x.fillText(b, 150, 186 + i * 88); });
      const t = new THREE.CanvasTexture(c); t.anisotropy = 4; if (typeof keloPictureTexture === 'function') keloPictureTexture(t);
      return t;
    }
// --- The two lifts: they go up and down by themselves, wait at each floor with open doors. A round is 68 s: 22 s below, 2 s to
// shut, 8 s up (5.5 m, 1 m/s at most), 2 s to open, the same again. y: 0 below to 1 above; low, high: how far each floor's doors stand open
const LA_STATION_LIFT = { rest: 22, door: 2, ride: 8 };
function laStationLiftAt(t) {
      const L = LA_STATION_LIFT, half = L.rest + 2 * L.door + L.ride, u = ((t % (2 * half)) + 2 * half) % (2 * half), up = u < half, v = up ? u : u - half, s = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
      const k = s((v - L.rest - L.door) / L.ride), from = 1 - s((v - L.rest) / L.door), to = s((v - L.rest - L.door - L.ride) / L.door);
      return { y: up ? k : 1 - k, low: up ? from : to, high: up ? to : from };
    }
function laStationLifts(W, parts, at) {
      const M = laStationMaterials(W), H = LA_STATION_HALL, O = LA_ORIGIN, y0 = H.ground, y1 = LA_PLATFORM_Y, mid = l => ({ x: at.x0 + (l.x0 + l.x1) / 2, z: at.cz + (l.z0 + l.z1) / 2, door: at.cz + l.z1 + 0.06 });
      const lifts = [H.lift, H.lift2].map(mid), m4 = new THREE.Matrix4(), c = new THREE.Vector3((lifts[0].x + lifts[1].x) / 2, 6, (lifts[0].z + lifts[1].z) / 2);
      const make = (part, n) => parts.filter(q => q.part === part).map(q => {
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(q.P), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(q.N), 3)); geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.P.length / 3 * 2), 2));
        const im = new THREE.InstancedMesh(geo, M[q.mat] || M.white, n); im.name = 'la-st-lift-' + part; im.receiveShadow = true; im.raycast = () => {}; im.userData.laKeep = true; im.userData.solidPass = 'a lift car and its doors inside the glass shaft, which is solid';
        im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.boundingSphere = new THREE.Sphere(c, 40); W.group.add(im); return im;
      });
      const cabs = make('cab', 2), leaves = make('leaf', 8);
      let was = '';
      const move = t => {
        if (was && Math.hypot(camera.position.x - O.x - c.x, camera.position.z - O.z - c.z) > 220) return;
        const q = lifts.map((l, i) => laStationLiftAt(t + i * 27)), now = q.map(p => p.y.toFixed(4) + p.low.toFixed(3) + p.high.toFixed(3)).join();
        if (now === was) return; was = now;
        lifts.forEach((l, i) => {
          cabs.forEach(im => im.setMatrixAt(i, m4.makeTranslation(l.x, y0 + (y1 - y0) * q[i].y, l.z)));
          [[y0, q[i].low], [y1, q[i].high]].forEach(([y, open], f) => [-1, 1].forEach((s, k) => leaves.forEach(im => im.setMatrixAt(i * 4 + f * 2 + k, m4.makeTranslation(l.x + s * (0.4 + 0.76 * open), y, l.door)))));
        });
        cabs.concat(leaves).forEach(im => { im.instanceMatrix.needsUpdate = true; });
      };
      move(0); W.ticks.push(move);
    }
// A stair's way down, a point for every step (w: how deep its tread is): from its top riser at z, sd +1 going south, -1 north
function laStationStairPoints(x, z, sd) {
      const H = LA_STATION_HALL, h = H.risers / 2, r = (LA_PLATFORM_Y - H.ground) / H.risers, t = H.tread, F = (h - 1) * t, out = [{ x, z: z - sd * 1.2, y: LA_PLATFORM_Y }, { x, z: z - sd * 0.12, y: LA_PLATFORM_Y }];   // (level to the edge: he sank into the platform before it)
      for (const [u, y] of [[0, LA_PLATFORM_Y], [F + H.landing, LA_PLATFORM_Y - h * r]]) {
        for (let i = 1; i < h; i++) out.push({ x, z: z + sd * (u + (i - 0.5) * t), y: y - i * r, w: t });
        if (!u) out.push({ x, z: z + sd * (F + H.landing / 2), y: y - h * r, w: H.landing });
      }
      out.push({ x, z: z + sd * (2 * F + H.landing + 1), y: H.ground });
      return out;
    }
// Without the models (a file that would not load): the same places in plain shapes, so that every way still has its ground
function laStationPlain(W, g, at) {
      const M = laMaterials(), H = LA_STATION_HALL, PY = LA_PLATFORM_Y, X = x => at.x0 + x, Z = z => at.cz + z, b = (x0, x1, y0, y1, z0, z1, m) => laBox(g, x1 - x0, y1 - y0, z1 - z0, m, X((x0 + x1) / 2), (y0 + y1) / 2, Z((z0 + z1) / 2));
      const L = H.len / 2;
      b(-H.eave, H.roof.east, 15, 15.6, -L - 4, L + 4, M.canopy); b(0, 30.8, 0, 13, -L, -L + 0.3, M.stucco); b(30.4, 30.8, 0, PY, -L, L, M.stucco); [[-L, -2.1], [2.1, L]].forEach(([a, c]) => b(0, 0.2, 0.3, a < 0 ? 8.3 : 13, a, c, M.glass));
      b(30.8, 42.08, 6.7, PY, H.z0, H.narrowAt, M.concrete); b(37.4, 42.08, 6.7, PY, H.narrowAt, H.z1, M.concrete); b(46.96, 59.97, 6.7, PY, H.z0, H.z1, M.concrete); b(41, 81, 4.4, 6.7, H.north, H.z1 + 60, M.concreteDark);
    }
if (typeof laOnReady === 'function') laOnReady(() => { laStationModels(); });
