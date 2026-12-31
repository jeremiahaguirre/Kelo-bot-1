// Kelo-bot-1 — js/lapenthouserooms.js
// The LA penthouse after Jeremiah's drawing A-401: its shell (floors, terraces, pool, fire pit, outriggers, curtain walls, roof,
// helipad) is one Blender model, assets/models/la-penthouse/shell.glb (tools/blender/penthouse/shell.py), in metres in its own
// frame, the P-frame: x 0 to 30 from the salon's great window to the back, z 0 to 22.1 from the chimney's wall to the corner by
// the fire pit, y up from the main floor. Here it is stood on Tower B, and every surface gets its real material at real size.

const LA_PH_KIT = { dir: 'assets/models/la-penthouse/', files: ['far'], inner: ['shell', 'terrace', 'salon', 'great', 'master', 'gallery', 'hall', 'kitchen', 'dressing', 'bath', 'lounge', 'media', 'guest', 'guesttwo', 'bar', 'family', 'spa', 'study', 'wine', 'drum', 'way', 'upper', 'main', 'roof'], parts: null, rooms: null, loading: null, rest: null };
// (files: fetched with the other kits and waited for before the town is built, js/laland.js laKitsReady; without it the old rooms stay)
function laPhKitLoad() {
      const K = LA_PH_KIT;
      if (K.loading) return K.loading;
      if (typeof window === 'undefined' || typeof THREE.GLTFLoader !== 'function') return (K.loading = Promise.resolve(null));
      return (K.loading = laPhKitFetch(K.files).then(parts => (K.parts = parts), () => { K.loading = null; return null; }));
    }
// (all but far.glb: what stands on the tower as he sees it from up there, fetched when somebody comes near it: laPhComeNear)
function laPhKitRest() {
      const K = LA_PH_KIT;
      return K.rest || (K.rest = laPhKitFetch(K.inner).then(parts => { Object.assign(K.parts, parts); return true; }, () => { K.rest = null; return false; }));
    }
function laPhKitFetch(files) {
      const K = LA_PH_KIT, parts = {}, one = f => new Promise((done, fail) => laPhModel(K.dir + f + '.glb', gltf => {
        gltf.scene.updateMatrixWorld(true); const note = laPhBakedNote(gltf); const mine = note && ((K.rooms = K.rooms || {})[f] = { note, pieces: [] });
        gltf.scene.traverse(o => {
          const q = o.isMesh && /^(\w+?)__ph_(\w+)$/.exec(o.name.replace(/:/g, '_'));
          if (!q) return; if (mine) { mine.pieces.push({ part: q[1], what: q[2], geo: o.geometry, at: o.matrixWorld.clone() }); return; }   // (a room with its own light: js/lapenthousebaked.js)
          const g = o.geometry, n = g.attributes.normal, c = n.count, f = new Float32Array(c * 3); for (let i = 0; i < c; i++) { f[i * 3] = n.getX(i); f[i * 3 + 1] = n.getY(i); f[i * 3 + 2] = n.getZ(i); } g.setAttribute('normal', new THREE.BufferAttribute(f, 3)); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(c * 2), 2));   // (kept small in the file: tools/blender/penthouse/slim.mjs)
          (parts[q[1]] = parts[q[1]] || []).push({ what: q[2], geo: o.geometry, at: o.matrixWorld.clone() });
        });
        done();
      }, fail));
      return Promise.all(files.map(one)).then(() => parts);
    }
// (the published game has them packed, a quarter of their size, under the same names: scripts/build-lib.mjs packModels. Before it was pressed each block of numbers was
// written as the steps from one point to the next, all their low bytes first: here that is taken back, byte for byte)
function laPhUnpack(buffer) {
      const b = new Uint8Array(buffer); if (b[0] !== 0x4b || b[1] !== 0x50) return buffer;   // ("KP", not "gl")
      b[0] = 0x67; b[1] = 0x6c; const n = new DataView(b.buffer, b.byteOffset).getUint32(12, true), G = JSON.parse(new TextDecoder().decode(b.subarray(20, 20 + n))), at = 28 + n;
      for (const [o, w, st, m] of laPhBlocks(G)) {
        const d = b.slice(at + o, at + o + m * st), p = b.subarray(at + o, at + o + m * st), k = st / w, V = w === 2 ? Uint16Array : w === 4 ? Uint32Array : Uint8Array, out = new V(m * k);
        for (let c = 0; c < k; c++) {
          let last = 0; for (let i = 0; i < m; i++) { let z = 0; for (let q = 0; q < w; q++) z |= d[(c * w + q) * m + i] << (8 * q); if (w > 1) z = (z >>> 1) ^ -(z & 1); last = (last + z) | 0; out[i * k + c] = last; }
        }
        p.set(new Uint8Array(out.buffer));
      }
      return b.buffer;
    }
// The blocks of numbers in such a file: [where, bytes of one number, bytes of one point, points]
function laPhBlocks(G) {
      const by = {}, W = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }, C = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }, out = [];
      for (const a of G.accessors) if (!(a.bufferView in by)) by[a.bufferView] = a;
      (G.bufferViews || []).forEach((v, i) => { const a = by[i]; if (!a) return; const w = W[a.componentType], st = v.byteStride || w * (C[a.type] || 1); if (st % w) return; out.push([v.byteOffset || 0, w, st, Math.floor(v.byteLength / st)]); });
      return out;
    }
function laPhModel(url, done, fail) {
      fetch(url).then(r => { if (!r.ok) throw new Error(url + ' ' + r.status); return r.arrayBuffer(); })
        .then(b => { const h = new Uint8Array(b, 0, 2); return h[0] === 0x1f && h[1] === 0x8b ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b; }).then(laPhUnpack)
        .then(b => new THREE.GLTFLoader().parse(b, '', done, fail)).catch(fail);
    }
if (typeof laOnReady === 'function') laOnReady(() => { laPhKitLoad(); });
function laPhReady() { return Boolean(LA_PH_KIT.parts); }

// How it lies on the lot, as drawn: the pool to the west, the fire pit to the south. P-frame metres to LA-local units (Jeremiah, 2026-12-30: "West")
const LA_PH_AT = { x: 191.6, z: -118.98 };
function laPhXZ(px, pz) { return { x: LA_PH_AT.x + laM(px), z: LA_PH_AT.z + laM(pz) }; }

// The inside as the room view and the lens know it (world)
function laPhViewBox(y) { const a = laPhXZ(0, 0), b = laPhXZ(30, 22.1); return laViewBox(a.x, b.x, a.z, b.z, y, y + laM(7.2)); }

// Up on LA's towers and in the air the sun's shadows are kept round what is looked at, not round the street under it: up here the sun came
// through the roof, and nothing on the pad threw a shadow (js/realism.js; written with the helicopter, js/laheli.js)
// (by night the moon's faint ones cost a sixth of the frame up there and are not seen: the box is kept well under him, so that not its edge either lies across a room)
function laShadowHeight(y) { if (typeof laTrip === 'undefined' || !laTrip.inLA || y <= 20) return 0; const k = Math.min(1, (y - 20) / 20); return typeof SKY_STATE !== 'undefined' && SKY_STATE.night > 0.98 ? -120 * k : y * k; }

// The marbles: slabs 1.3 x 3.6 m, their veins mirrored in the chimney's middle and half way up (book-matched) by the picture's mirrored repeat; and two paintings
function laPhPicture(w, h, draw) {
      const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'));
      const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (typeof keloPictureTexture === 'function') keloPictureTexture(t); return t;
    }
function laPhMarble(kind) {   // (tools/blender/penthouse/textures.py marble)
      const V = kind === 'viola', wide = V ? 3.6 : 2.6, m = laPhPhoto(kind, wide, { roughness: V ? 0.16 : 0.4 }, 'marble');
      if (V) m.map.offset.x = -(((LA_PH_AT.x / LA_U + 4.55) / wide % 1) + 1) % 1;   // (the slabs meet in the chimney's middle, and again 3.6 m up)
      return m;
    }
// The pictures on its walls, each its own: 1, 2 upright with hills and a sun; 3 a golden range; 4 the sea; 5 fields of colour; 6 brush strokes
function laPhArt(k) {
      const wide = k > 2, w = wide ? 512 : 256, h = wide ? (k === 5 ? 512 : 360) : 400;
      const t = laPhPicture(w, h, x => {
        let s = k * 57 + 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
        const hills = (C, n, top, gap, jag) => { for (let i = 0; i < n; i++) { x.fillStyle = C[1 + i % (C.length - 1)]; x.globalAlpha = 0.75; x.beginPath(); x.moveTo(0, h); let y = top + i * gap; for (let q = 0; q <= w; q += 16) { y += (r() - 0.5) * jag; x.lineTo(q, y); } x.lineTo(w, h); x.fill(); } x.globalAlpha = 1; };
        const strokes = (C, n, y0, y1, long, thick) => { for (let i = 0; i < n; i++) { x.strokeStyle = C[Math.floor(r() * C.length)]; x.globalAlpha = 0.18 + r() * 0.4; x.lineWidth = 1 + r() * thick; const a = r() * w, y = y0 + (y1 - y0) * r(), l = long * (0.3 + r()); x.beginPath(); x.moveTo(a, y); x.quadraticCurveTo(a + l / 2, y + (r() - 0.5) * 14, a + l, y + (r() - 0.5) * 8); x.stroke(); } x.globalAlpha = 1; };
        if (k < 3) {
          const C = k === 1 ? ['#e9c79a', '#c98a4b', '#8b5a34', '#d9a86a'] : ['#e6cdb8', '#b7795a', '#7d4c3d', '#d2a083'];
          x.fillStyle = C[0]; x.fillRect(0, 0, w, h); hills(C, 5, 120, 55, 34); x.globalAlpha = 0.9; x.fillStyle = '#f5e6cc'; x.beginPath(); x.arc(k === 1 ? 175 : 80, 90, 26, 0, 7); x.fill();
        } else if (k === 3) {
          const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#9fb4bb'); g.addColorStop(0.5, '#ead9ae'); x.fillStyle = g; x.fillRect(0, 0, w, h); strokes(['#f3ead0', '#c9d0c8', '#dfc98f'], 260, 0, h * 0.5, 130, 9); hills(['', '#8aa0a2', '#c09a4a', '#7c7a4a', '#d9b75a', '#5e6a48'], 5, 150, 42, 46); strokes(['#e8c766', '#8a7a3a', '#f0dfa0', '#4d5a3c'], 420, h * 0.5, h, 60, 6);
        } else if (k === 4) {
          const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#cfd9d8'); g.addColorStop(0.42, '#e9ddc6'); g.addColorStop(0.44, '#5d8590'); g.addColorStop(1, '#24485a'); x.fillStyle = g; x.fillRect(0, 0, w, h); strokes(['#a9c8cc', '#3d6b7c', '#e4eee9', '#2c5566'], 700, h * 0.45, h, 110, 5); strokes(['#ffffff', '#d8dcd6'], 90, 0, h * 0.4, 160, 12);
        } else if (k === 5) {
          x.fillStyle = '#e8dcc6'; x.fillRect(0, 0, w, h); [['#a8492f', 36, 40, 440, 190], ['#d9a03f', 36, 244, 250, 228], ['#2f4a58', 300, 244, 176, 110], ['#efe6d2', 300, 366, 176, 106]].forEach(([c, a, b, l, d]) => { x.fillStyle = c; x.fillRect(a, b, l, d); for (let i = 0; i < 260; i++) { x.globalAlpha = 0.05 + r() * 0.08; x.fillStyle = r() < 0.5 ? '#ffffff' : '#000000'; x.fillRect(a + r() * (l - 30), b + r() * (d - 3), 20 + r() * 60 > l ? 10 : Math.min(l - 30, 20 + r() * 50) * 0.5, 1 + r() * 2); } x.globalAlpha = 1; });
        } else {
          x.fillStyle = '#ece5d6'; x.fillRect(0, 0, w, h); for (let i = 0; i < 7; i++) { const c = ['#26282a', '#6d7a4c', '#26282a', '#b98a4a', '#8a9a6a', '#26282a', '#a75a38'][i], a = 40 + r() * 260, b = 50 + r() * 240, l = 120 + r() * 160, d = (r() - 0.5) * 200; for (let q = 0; q < 34; q++) { x.strokeStyle = c; x.globalAlpha = 0.25 + r() * 0.3; x.lineWidth = 1 + r() * 2.5; const o = (q - 17) * 0.9; x.beginPath(); x.moveTo(a + r() * 8, b + o); x.bezierCurveTo(a + l * 0.3, b + o + d * 0.7, a + l * 0.6, b + o - d * 0.5, a + l + r() * 26, b + o + d * 0.3); x.stroke(); } } x.globalAlpha = 1;
        }
      });
      const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }); Object.assign(m.userData, { finish: 'painting', keepLook: true, lookWeather: 'none (indoors)', laTile: 0 }); return m;
    }
// The globe in his study
function laPhGlobe() { const m = new THREE.MeshStandardMaterial({ color: 0x4f7488, roughness: 0.45 }); Object.assign(m.userData, { finish: 'painted', keepLook: true, lookWeather: 'none (indoors)', laTile: 0 }); return m; }

const LA_PH_INDOORS = ['screed', 'castfloor', 'art3', 'art4', 'art5', 'art6', 'globe', 'teakin', 'padred', 'padyellow', 'plaster', 'viola', 'arabescato', 'walnut', 'tread', 'oakfront', 'curtain', 'rugleaf', 'art1', 'art2', 'paint', 'books', 'piano', 'zinc', 'spandrel', 'potgrey', 'palmleaf'];
function laPhMaterials(W) {
      if (W.phMats) return W.phMats;
      const K = ltrKit(W), M = laMaterials(), o = laPhXZ(0, 0);
      const std = (color, finish, tile, x = {}) => {
        const m = new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, ...x });
        if (finish && typeof finishMaterial === 'function') finishMaterial(m, finish);
        if (tile) m.userData.laTile = tile * LA_U;
        return m;
      };
      const acrylic = new THREE.MeshStandardMaterial({ color: 0xbfe3ee, roughness: 0.04, metalness: 0.05, transparent: true, opacity: 0.26, depthWrite: false });
      Object.assign(acrylic.userData, { finish: 'acrylic', lookWeather: 'none (acrylic)' });
      const padlight = laPolNightMat(W, { color: 0x9be3ad, emissive: 0x3cff7a, on: 2.0, day: 0.1, roughness: 0.4 });
      const poollamp = laPolNightMat(W, { color: 0xe8f6ff, emissive: 0xbfe6ff, on: 0.9, day: 0.05, roughness: 0.3 });
      const warm = m => laPhWarm(W, m), cloth = (key, color) => { const m = surfaceDress(new THREE.MeshStandardMaterial({ color }), key); m.userData.laTile = SURFACES[key].tile * LA_U; m.userData.keepLook = true; m.userData.finish = key; return warm(m); };   // (what stands by a fire: lit by it, js/lapenthouselook.js)
      const stone = opts => warm(laFloor('travertine', { own: true, ...opts }, o.x, o.z));
      const own = (key, color) => laFrMat(W, key, color, { name: 'la-ph' });   // (its own, not the other rooms': a look of its own is put on it)
      const mats = W.phMats = {
        castfloor: laFloor('travertine', { own: true, color: 0xcfc9bf, size: [0.6, 0.6], tint: 0.06, contrast: 0.5 }, o.x, o.z), teakin: own('oak', 0xc4a070),
        poollamp, pooltile: laPhMosaic(W), lava: warm(std(0x1d1b1a, null, 0, { roughness: 0.95 })),
        screed: laFloor('cast', { color: 0x8d8c88, own: true }, o.x, o.z), plaster: own('venetian', 0xefe9dc), gravel: laFloor('gravel', { color: 0xa39d92 }, o.x, o.z), glass: K.glass, steel: K.steel, black: K.black, soil: K.soil, downlight: K.downlight, acrylic, water: laPhWater(W), padlight,
        concrete: warm(laPhTies(W, laFloor('castforms', { color: 0xbdb9ae, own: true }, o.x, o.z))), books: laPhBooks(W), oak: warm(laFloor('herringbone', { turn: 45, own: true, color: 0xb08d63 }, o.x, o.z)), paving: stone({ color: 0xdfd3bd, size: [0.9, 0.9], joint: 0.005, tint: 0.16, contrast: 0.75, rough: 0.68 }),
        travertine: stone({ color: 0xd9c9aa, size: [1.2, 0.6], tint: 0.12, contrast: 0.85 }), deck: laDeckMaterial(false),
        zinc: std(0x8b857b, 'painted', 0, { roughness: 0.5, metalness: 0.1 }), bronze: warm(std(0x9a7c56, 'brass', 0, { roughness: 0.38, metalness: 0.8 })),
        spandrel: std(0x3f4f4a, 'painted', 0, { roughness: 0.3, metalness: 0.4 }), cushion: cloth('canvas', 0xe4dccd), rustpillow: cloth('canvas', 0xa86a42),
        paint: std(0xffffff, null, 0, { vertexColors: true, roughness: 0.7 }), walnut: own('darkwood', 0x6a4429), tread: own('oak', 0xc9a878), oakfront: own('oak', 0xb98f5e),
        linen: cloth('canvas', 0xe6dfd2), cognac: cloth('leather', 0x94603c), curtain: own('canvas', 0xd9cdb8), rug: cloth('wool', 0xd5c8b0), rugleaf: own('wool', 0xd9c9a8),
        viola: laPhMarble('viola'), arabescato: laPhMarble('arabescato'), art1: laPhArt(1), art2: laPhArt(2), art3: laPhArt(3), art4: laPhArt(4), art5: laPhArt(5), art6: laPhArt(6), globe: laPhGlobe(), mirror: K.mirror, screen: std(0x07090c, null, 0, { roughness: 0.12, metalness: 0.2 }), screentwo: std(0x07090c, null, 0, { roughness: 0.12, metalness: 0.2 }), brass: K.brass, bulb: K.bulb, shade: K.shade,
        piano: std(0x100e0c, 'painted', 0, { roughness: 0.08, metalness: 0.1 }), greyglass: K.bottleClear, crystal: std(0xf4f8f8, null, 0, { roughness: 0.03, transparent: true, opacity: 0.22, depthWrite: false }), leafglass: std(0x7ea27a, null, 0, { roughness: 0.08, transparent: true, opacity: 0.6 }),
        sheer: std(0xf1ece2, null, 0, { roughness: 0.95, transparent: true, opacity: 0.55, depthWrite: false }),
        teak: laFrMat(W, 'oak', 0x9a6b43), wicker: laFrMat(W, 'wicker', 0xa8763f), rust: laFrMat(W, 'leather', 0xb0592c), pot: laFrMat(W, 'terracotta', 0xcfc4b2), potgrey: own('terracotta', 0x9a9a98),
        agave: std(0x6b8a5a, 'leaf', 0, { roughness: 0.75 }), palmleaf: std(0x587a3a, 'leaf', 0, { roughness: 0.75 }), bark: std(0x7a6248, 'bark', 0.4, { roughness: 0.95 }),
        log: std(0x4b3626, 'bark', 0.5, { roughness: 0.95 }), sedum: laFloor('sedum', {}, o.x, o.z), net: std(0xb9c4c8, null, 0, { transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false }),
        padwhite: laPhBroom(W, laFloor('concrete', { color: 0xc9c6bd, own: true, size: [3.2, 3.2], joint: 0.008, bevel: 0.002, tint: 0.025, contrast: 0.35, relief: 0.05, wear: 0.15, stains: 0.12 }, o.x + laM(21.3), o.z + laM(9.4)), 1), padred: laPhBroom(W, std(0xb53a26, 'painted', 0, { roughness: 0.85 }), 2), padyellow: laPhBroom(W, std(0xd2ab34, 'painted', 0, { roughness: 0.85 }), 2), plantgrey: std(0xc9ccca, 'painted', 0, { roughness: 0.5, metalness: 0.2 }), grate: std(0x7f858a, 'painted', 0, { roughness: 0.5, metalness: 0.7 }), lampon: laPolNightMat(W, { color: 0xfff4de, emissive: 0xffe6bd, on: 1.4, day: 1.1, roughness: 0.4 })
      };
      // (what stands indoors: lit by the day through the glass and by the hearth; not twice)
      for (const k of LA_PH_INDOORS) if (!/\|ph-warm$/.test(mats[k].customProgramCacheKey())) warm(mats[k]);
      mats.roofglass = laPhRoofGlass(W, K.glass);
      mats.screen.userData.laNoShare = mats.screentwo.userData.laNoShare = true;   // (each shows its own film)
      return mats;
    }
// Things of one even colour (their colours: tools/blender/penthouse/plib.py)
const LA_PH_PAINT = { bookred: 0x94382c, bookblue: 0x43608c, bookgreen: 0x4a7150, booktan: 0x8a5e36, bookgrey: 0x706e6e, bookcream: 0xcdbb98, ivory: 0xf1ecdf, sage: 0x8c9176, sagepillow: 0x7d8560, linenpillow: 0xe2c9ae, rugline: 0x8f7d5e, bottle: 0x23402c };
// (the later rooms' colours, as they are: those above come out darker, and their look is settled)
const LA_PH_PAINT2 = { moss: 0x8c9176, navy: 0x3b4f6b, sand: 0xd9c7a2, tan: 0xa07a52, felt: 0x5a5d62, white: 0xf3f1ec };
// (thin floors and rugs throw none: 2 cm thick, their own undersides lay as ripples on them in the sun; the slab under them does)
// One node of the model as a group (LA-local, y from the main floor), its texture laid out at real size
const LA_PH_NO_SHADOW = /^(oak|paving|rug|rugleaf|glass|acrylic|water|lava|net|downlight|padlight|gravel|sedum|soil|padred|padwhite|padyellow)$/;
// (indoors only what is big enough to be seen in the sun's patches throws one, and no door leaf: each is a drawing of its own in the shadows, 48 of them made the pool's frame a sixth longer at night)
const LA_PH_ROOM_SHADOW = /^(plaster|walnut|linen|cognac|piano|tread)$/, LA_PH_IN = new Set(['salon', 'stair', 'library', 'core', 'drum', 'wing', 'rooms']);
function laPhNode(W, parent, name, off = null) { const g = new THREE.Group(); g.name = 'la-ph-' + name; laRunAll(laPhFill(W, g, name, off)); parent.add(g); return g; }
// (its surfaces, a few at a time: laPhInside)
function* laPhFill(W, g, name, off = null) {
      const mats = laPhMaterials(W), U = LA_U, o0 = off || { x: 0, z: 0 }, painted = { paint: [], books: [] };
      const at = new THREE.Matrix4().set(U, 0, 0, LA_PH_AT.x - o0.x, 0, U, 0, 0, 0, 0, U, LA_PH_AT.z - o0.z, 0, 0, 0, 1), m = new THREE.Matrix4();
      for (const q of LA_PH_KIT.parts[name] || []) {
        if (q.what === 'oak' && LA_PH_KIT.rooms && /^(base|upper)$/.test(name)) continue;   // (its boards: js/lapenthousebaked.js)
        const mat = (name === 'roof' && q.what === 'glass' ? mats.roofglass : mats[q.what]) || (LA_PH_PAINT[q.what] || LA_PH_PAINT2[q.what] ? mats.paint : mats.plaster), geo = q.geo.clone();
        geo.applyMatrix4(m.multiplyMatrices(at, q.at));
        const n = geo.attributes.normal; for (let i = 0; i < n.count; i++) { const l = Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) || 1; n.setXYZ(i, n.getX(i) / l, n.getY(i) / l, n.getZ(i) / l); }
        if (mat.userData.laTile) laTileUVs(geo, geo.attributes.position, geo.attributes.normal, mat.userData.laTile);
        if (mat === mats.paint) { const all = painted[/^book/.test(q.what) ? 'books' : 'paint']; const c = LA_PH_PAINT2[q.what] ? new THREE.Color(LA_PH_PAINT2[q.what]) : new THREE.Color(LA_PH_PAINT[q.what]).convertSRGBToLinear(), a = new Float32Array(n.count * 3); for (let i = 0; i < n.count; i++) c.toArray(a, i * 3); geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); all.push(geo); continue; }
        const o = new THREE.Mesh(geo, mat); o.name = g.name + '-' + q.what; o.castShadow = LA_PH_IN.has(name) ? LA_PH_ROOM_SHADOW.test(q.what) : !LA_PH_NO_SHADOW.test(q.what) && !/^door_/.test(name); o.receiveShadow = true;
        g.add(o); yield;
      }
      // (paintings, keys and the like, each one even colour: one drawing; the books another)
      for (const [kind, list] of Object.entries(painted)) {
        if (!list.length) continue;
        const all = new THREE.BufferGeometry(), cnt = list.reduce((s, q) => s + q.index.count, 0);
        ['position', 'normal', 'color'].forEach(k => { const a = new Float32Array(cnt * 3); let i = 0; for (const q of list) { const from = q.attributes[k], I = q.index; for (let j = 0; j < I.count; j++, i += 3) { const v = I.getX(j); a[i] = from.getX(v); a[i + 1] = from.getY(v); a[i + 2] = from.getZ(v); } } all.setAttribute(k, new THREE.BufferAttribute(a, 3)); });
        list.forEach(q => q.dispose());
        const o = new THREE.Mesh(all, mats[kind]); o.name = g.name + '-' + kind; o.receiveShadow = true; o.userData.laKeep = true; g.add(o); yield;
      }
    }
// The sliding doors: the middle leaf of a pair slides over the one beside it, 1.5 m, and back behind him: [node, along the P-frame's x, z; the opening's middle]
const LA_PH_DOORS = { w: { leaves: [['door_w2', 0, -1.46], ['door_w3', 0, 1.46]], at: [0, 8.2] }, s: { leaves: [['door_s2', -1.46, 0]], at: [5.55, 21.9] }, k: { leaves: [['door_k2', -1.46, 0]], at: [14.85, 21.9] } };
function laPhDoorsRun(W, nodes, floorY) {
      const D = Object.values(LA_PH_DOORS).map(d => ({ ...d, open: 0, c: laPhXZ(...d.at) }));
      W.phDoors = D;
      W.ticks.push((t, dt) => {
        const p = typeof indoorTrip !== 'undefined' && indoorTrip.active ? indoorTrip.pos : null, here = p && Math.abs(p.y - floorY) < 1.5;
        for (const d of D) {
          const want = here && Math.hypot(p.x - LA_ORIGIN.x - d.c.x, p.z - LA_ORIGIN.z - d.c.z) < laM(2.4) ? 1 : 0;
          if (d.open === want) continue;
          d.open = want ? Math.min(1, d.open + Math.min(dt, 0.1) / 1.5) : Math.max(0, d.open - Math.min(dt, 0.1) / 1.8);   // (a metre a second, as a motorised one)
          const e = d.open * d.open * (3 - 2 * d.open);
          for (const [n, x, z] of d.leaves) nodes[n].position.set(laM(x) * e, 0, laM(z) * e);
        }
      });
    }

// What grows in the beds and on the roof, LA's own dry plants (js/laland.js), and three trees with their own leaves: [x from, to, z from, to, height, how many]
const LA_PH_BEDS = [[-4.25, -3.0, 0.35, 1.45, 0.38, 14], [-4.25, -3.3, 19.6, 22.2, 0.38, 24], [3.6, 10.6, 25.6, 28.7, 0.38, 110], [14.8, 19.8, 15.2, 21.6, 8.06, 34], [23.6, 29.4, 19.2, 24.2, 8.06, 34], [26.75, 29.25, 4.95, 5.55, 8.42, 12], [28.85, 29.4, 12.7, 13.9, 8.42, 8], [16.5, 16.95, 12.1, 14.3, 8.42, 9]];
const LA_PH_TREES = [[-3.75, 0.85, 0.52, 3], [-3.8, 20.8, 0.56, 1], [7.9, 27.3, 0.62, 5]];
function laPhPlants(W, floorY) {
      let s = 77; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, list = [];
      LA_PH_BEDS.forEach(([x0, x1, z0, z1, y, n], b) => {
        for (let i = 0; i < n; i++) {
          const q = laPhXZ(x0 + (x1 - x0) * rnd(), z0 + (z1 - z0) * rnd()), k = rnd();
          list.push({ x: q.x, y: floorY + laM(y), z: q.z, a: rnd() * 6.28, kind: k < 0.36 ? 'buck' : k < 0.62 ? 'sage' : 'grass', s: (b < 3 ? 0.42 : 0.5) + rnd() * 0.3 });
        }
      });
      // (the thin grasses by the corner pier)
      for (let i = 0; i < 5; i++) { const q = laPhXZ(3.7 + i * 0.35, 25.6 + rnd() * 0.5); list.push({ x: q.x, y: floorY + laM(0.38), z: q.z, a: i * 1.3, kind: 'grass', s: 1.1 }); }
      laScrubPlant(W, W.group, list);
      LA_PH_TREES.forEach(([px, pz, k, seed]) => { const q = laPhXZ(px, pz); laMakeOrganicTree(W.group, ltrKit(W).trunk, ltrKit(W).leaf, q.x, floorY + laM(0.36), q.z, k, seed); });
    }

// --- Seen from the ground: one plain shape ---
// From well under its floor (the street, the plaza, the beach) little of what stands inside or lies on the terraces and the roof can be seen, and
// what is seen is 50 m off or more: there only its faces that show from the ground are drawn (far.glb: tools/blender/penthouse/far.mjs works them out),
// as six things instead of some hundred: the solid ones with each surface's middle colour (its lamps' and daylight are worked out as close by), the big
// ones throwing its shadow and the small ones none, the glass, the water, the pool's tiles, the lamps.
const LA_PH_FAR = { below: 19, small: /^(wicker|teak|palmleaf|agave|rustpillow|rust|pot|potgrey|bronze|steel|black|curtain|sheer|padred|padyellow|grate|linen|cognac|plantgrey|mirror|paint)$/ };
const LA_PH_FAR_COLOR = { concrete: 0x9c988e, plaster: 0xddd6c8, paving: 0xc4b8a2, travertine: 0xb8a888, deck: 0x7d6248, oak: 0x7d5f3e, padwhite: 0xaaa79f, teak: 0x7a5233, sheer: 0xd8d2c6, curtain: 0xc4b8a4 };
function laPhFar(W, G, floorY, room) {
      const mats = laPhMaterials(W), sets = { solid: [], small: [], glass: [], water: [], lamp: [], tile: [] }, at = new THREE.Matrix4().set(LA_U, 0, 0, LA_PH_AT.x, 0, LA_U, 0, 0, 0, 0, LA_U, LA_PH_AT.z, 0, 0, 0, 1), m = new THREE.Matrix4(), v = new THREE.Vector3(), nm = new THREE.Matrix3();
      for (const q of LA_PH_KIT.parts.far || []) {
        const set = /^(glass|acrylic)$/.test(q.what) ? 'glass' : q.what === 'water' ? 'water' : q.what === 'pooltile' ? 'tile' : /^(downlight|bulb|padlight)$/.test(q.what) ? 'lamp' : LA_PH_FAR.small.test(q.what) ? 'small' : 'solid', P = q.geo.attributes.position, N = q.geo.attributes.normal, I = q.geo.index; m.multiplyMatrices(at, q.at); nm.getNormalMatrix(m);
        const c = new THREE.Color(LA_PH_FAR_COLOR[q.what] ?? LA_PH_PAINT2[q.what] ?? LA_PH_PAINT[q.what] ?? 0xffffff); if (LA_PH_FAR_COLOR[q.what] === undefined && LA_PH_PAINT2[q.what] === undefined && LA_PH_PAINT[q.what] === undefined && mats[q.what] && mats[q.what].color) c.copy(mats[q.what].color);
        sets[set].push({ P, N, I, m: m.clone(), nm: nm.clone(), c });
      }
      const far = new THREE.Group(); far.name = 'la-ph-far'; far.userData.laKeep = true; far.visible = false;
      const plain = laPhWarm(W, new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.75, metalness: 0 })); Object.assign(plain.userData, { finish: 'painted', keepLook: true, lookWear: true, lookWeather: 'none (seen from afar)' });
      for (const [k, list] of Object.entries(sets)) {
        const n = list.reduce((s, q) => s + q.P.count, 0), t = list.reduce((s, q) => s + q.I.count, 0); if (!n) continue;
        const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = k === 'solid' || k === 'small' ? new Float32Array(n * 3) : null, uv = new Float32Array(n * 2), idx = new Uint32Array(t); let o = 0, w = 0;
        for (const q of list) { for (let i = 0; i < q.P.count; i++) { v.fromBufferAttribute(q.P, i).applyMatrix4(q.m).toArray(pos, (o + i) * 3); v.fromBufferAttribute(q.N, i).applyMatrix3(q.nm).normalize().toArray(nor, (o + i) * 3); if (col) q.c.toArray(col, (o + i) * 3); } for (let i = 0; i < q.I.count; i++) idx[w++] = q.I.getX(i) + o; o += q.P.count; }
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); if (col) geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(new THREE.BufferAttribute(idx, 1));
        const o3 = new THREE.Mesh(geo, col ? plain : k === 'glass' ? mats.glass : k === 'water' ? mats.water : k === 'tile' ? mats.pooltile : mats.downlight); o3.name = 'la-ph-far-' + k; o3.castShadow = k === 'solid'; o3.receiveShadow = Boolean(col); o3.userData.laKeep = true; far.add(o3);
      }
      G.add(far);
      const near = G.children.filter(o => o !== far); let was = null, next = 0;
      // (a visible of its own on each part would fight with the floors' (laPhLevels) and the room's: near and far hang in the layers nobody else touches)
      const close = new THREE.Group(); close.name = 'la-ph-near'; close.userData.laKeep = true; near.forEach(o => close.add(o)); G.add(close);
      W.ticks.push(t => { if (t < next && was !== null) return; next = t + 0.2; const y = camera.position.y - (LA_ORIGIN.y || 0), below = (W.phLate && !W.phLate.done) || y < floorY - LA_PH_FAR.below - (was ? 0 : 1) && !(typeof laTrip !== 'undefined' && laTrip.room && laTrip.room === W.penthouse); if (below !== was) { was = below; far.visible = below; close.visible = !below; } });
      return far;
    }

// The shell on the tower. It gives back what the rest needs: the parts that move, and what hides while he is in it. With the town only what is seen from
// the ground is built (far.glb), and everything that works up there; its rooms, terraces and roof stand empty until somebody comes near: laPhInside
function* laPhShell(W, floorY) {
      const G = new THREE.Group(), fixed = new THREE.Group(), deck = new THREE.Group(), roof = new THREE.Group(), up = new THREE.Group(), nodes = {};
      laPhUniforms(W, floorY); G.name = 'la-penthouse-shell'; G.position.y = floorY; W.group.add(G); laPhMaterials(W);
      // (inside: merged and shown when near, like every room in LA; the library hides with the roof when he is looked in on from above)
      const c = laPhXZ(13, 11), room = laInteriorGroup(G, 0); room.position.set(c.x, 0, c.z); room.userData.far = 150; room.name = 'la-ph-room';
      [fixed, deck, up, roof].forEach(g => G.add(g)); yield;
      const hinges = laPhHinges(W, up, roof, floorY); hinges.forEach(h => { nodes[h.n] = h.g; }); laPhLevels(W, up, roof, floorY); laPhHands(W, hinges, floorY);
      for (const d of Object.values(LA_PH_DOORS)) for (const [n] of d.leaves) { nodes[n] = laPhNode(W, G, n); nodes[n].userData.laKeep = true; }
      laPhFlames(W, G); laPhDoorsRun(W, nodes, floorY); laPhPlants(W, floorY); yield;
      laPhFar(W, G, floorY, room);
      laPhWatch(W, { G, fixed, deck, roof, up, room, c, nodes, hinges, floorY });
      return { G, fixed, up, roof, nodes };
    }
// All that stands up there, in steps of a few milliseconds each, not drawn before it is whole (laPhFar: near)
function* laPhInside(W, { G, fixed, deck, roof, up, room, c, nodes, hinges, floorY }) {
      const near = G.getObjectByName('la-ph-near'), into = function* (parent, name, off = null) { const g = nodes[name] = new THREE.Group(); g.name = 'la-ph-' + name; yield* laPhFill(W, g, name, off); parent.add(g); };
      for (const n of ['base', 'front']) yield* into(fixed, n);
      yield* into(deck, 'terrace');
      for (const n of ['salon', 'stair', 'rooms']) yield* into(room, n, c);
      for (const n of ['upper', 'library', 'core', 'wing']) yield* into(up, n);
      for (const n of ['roof', 'pad', 'drum', 'plant', 'shade']) yield* into(roof, n);
      room.traverse(o => { if (o.isMesh) o.castShadow = false; });   // (js/lashops.js laFinishInteriors)
      for (const g of [fixed, deck, up, roof, room]) { yield* laMergeStaticSteps(g); yield; }
      for (const h of hinges) yield* laPhFill(W, h.g, h.n, h.at);
      const had = { ...nodes }; yield* laPhBakedRooms(W, near, up, roof, nodes, floorY);
      for (const n of Object.keys(LA_PH_KIT.parts)) {
        if (n === 'far' || hinges.some(h => h.n === n) || nodes[n] !== had[n]) continue;
        if (!nodes[n]) { nodes[n] = new THREE.Group(); nodes[n].name = 'la-ph-' + n; nodes[n].userData.laKeep = true; near.add(nodes[n]); }
        if (nodes[n].parent === near) yield* laPhFill(W, nodes[n], n);
      }
      yield* laDressAllSteps({ group: near });
      near.traverse(o => { if (o.isMesh) o.userData.castLocked = true; }); laOnLayers(near);   // (js/latrip.js laWorldIntoScene)
    }
// Somebody comes near: he, or the lens (within a few streets, or high over the town). Everything is fetched, built between the frames, its shaders and pictures
// made ready, and then it stands there from one frame to the next; from the ground nothing changes (laPhFar draws the same shape as before)
const LA_PH_NEAR = { far: 210, high: 14, wide: 900, ms: 5 };
function laPhWatch(W, parts) {
      const L = W.phLate = { parts, done: false, going: null }, mid = laPhXZ(12, 11), x = mid.x + LA_ORIGIN.x, z = mid.z + LA_ORIGIN.z; let look = 0;
      W.ticks.push(t => {
        if (L.going || t < look) return; look = t + 0.5;
        const c = camera.position, p = typeof indoorTrip !== 'undefined' && indoorTrip.active ? indoorTrip.pos : null, d = Math.hypot(c.x - x, c.z - z);
        if (d < LA_PH_NEAR.far || (d < LA_PH_NEAR.wide && c.y - (LA_ORIGIN.y || 0) > LA_PH_NEAR.high) || (p && Math.hypot(p.x - x, p.z - z) < LA_PH_NEAR.far)) laPhComeNear(W);
      });
    }
function laPhComeNear(W) {
      const L = W.phLate; if (!L) return Promise.resolve(true); if (L.going) return L.going;
      const gone = () => laWorld !== W, frame = () => (document.hidden ? new Promise(ok => setTimeout(ok, 0)) : keloNextFrame());
      return (L.going = (async () => {
        const at = performance.now(), pictures = laPicturesOn();
        if (!(await laPhKitRest()) || gone()) { L.going = null; return false; }
        const steps = laPhInside(W, L.parts); L.longest = 0;
        for (let r = {}; !r.done;) { const t0 = performance.now(); do { const t1 = performance.now(); r = steps.next(); L.longest = Math.max(L.longest, performance.now() - t1); } while (!r.done && performance.now() - t0 < LA_PH_NEAR.ms); await frame(); if (gone()) return false; }
        L.built = performance.now() - at;
        await Promise.race([pictures, new Promise(ok => setTimeout(ok, 15000))]); if (gone()) return false;
        const near = L.parts.G.getObjectByName('la-ph-near');
        if (typeof shaderWarmModel === 'function') {
          await shaderWarmModel(near); if (gone()) return false;
          near.traverse(o => { if (o.isMesh) { laMaterialsOf(o).forEach(shaderWarmTexturesOf); shaderWarmShapeOf(o); } });
          for (const until = performance.now() + 8000; shaderWarmPictures.queue.length && performance.now() < until;) await frame();
          while (!shaderWarmShapeSend(LA_PH_NEAR.ms, 6)) { await frame(); if (gone()) return false; }
        }
        L.done = true; if (typeof exploreArmKeep === 'function' && laTrip.inLA) exploreArmKeep(W.group);
        L.took = performance.now() - at; return true;
      })().catch(e => { console.warn('LA penthouse', e); return false; }));
    }
// (the lift does not leave before it all stands up there; false: it could not be fetched, he comes back another time)
async function laPhStands(W) {
      if (!W || !W.phLate) return true;
      return W.phLate.done || laPhComeNear(W);
    }

// Where he goes in the great room, as the old rooms' frame tells it (js/ladowntown.js laPhAt: metres from the old south glass's middle)
function laPhOld(px, pz) { return { x: px - 19.48125, z: pz - 24.0775 }; }
function laPhSpots(S) {
      const P = laPhOld;
      return { ...S, out: P(19.48, 15.0), hall: P(14.0, 14.8), kitchen: P(14.42, 18.14), spout: 0.7, lift: 0.02, kitchenYaw: laPhYaw(1, 0), sofaYaw: laPhYaw(-1, 0),
        toBed: laPhUpstairs().map(q => ({ ...P(q[0], q[1]), y: q[2] })).concat([[15.8, 15.0], [15.8, 17.2]].map(q => ({ ...P(...q), y: 3.8 }))), byBed: { ...P(15.3, 18.15), y: 3.8 }, inBed: { ...P(16.06, 19.20), y: 3.8 }, bedView: { ...P(12.9, 17.1), y: 3.8 }, bedYaw: laPhYaw(-1, 0),
        living: P(7.35, 15.95), sofaFront: P(7.35, 18.0), seat: P(8.22, 18.0), glass: P(1.4, 16.0) };
    }

// --- Out on the terrace ------------------------------------------------------------------------------------
// By day he swims in his pool (once he can swim, js/pastimes.js) or lies on a lounger, from five on he sits by the fire; not in the rain. In the P-frame, metres
const LA_PH_OUT = {
  door: [[1.4, 12.4], [1.4, 8.2], [-1.0, 8.2]], pool: [[-1.2, 8.9], [-4.0, 8.9], [-4.0, 3.98]], lane: -7.5, north: 6.4,
  steps: [[-5.2, 3.98, -0.25], [-5.95, 4.2, -0.25], [-5.95, 4.66, -0.516], [-5.95, 4.98, -0.782], [-5.95, 5.3, -1.048], [-5.95, 5.62, -1.314], [-5.95, 6.1, -1.58]],   // (down the broad steps, the rail on his left)
   south: 14.8, water: -0.07, floor: -1.58,
  // the rail he holds on the steps (tools/blender/penthouse/shell.py rod); the spa: along the deck, over its rim, down its three steps, onto its bench
  rail: [[-4.49, 0.92, 4.42], [-5.45, 0.70, 4.42], [-5.6, 0.62, 4.6], [-5.6, -0.44, 5.88]],
  spa: { way: [[-4.05, 8.9], [-4.05, 17.25]], steps: [[-4.75, 17.25, 0.05], [-5.05, 17.25, -0.25], [-5.35, 17.25, -0.48], [-5.65, 17.25, -0.71], [-6.15, 17.4, -0.93], [-6.2, 17.75, -0.93]], seat: [-6.2, 18.38], y: -0.5, rail: [[-4.49, 0.92, 16.6], [-5.75, 0.24, 16.6]] },
  lounger: { by: [-2.5, 8.42], seat: [-2.43, 7.5], y: 0.385 },
  fire: { way: [[1.5, 20.4], [5.55, 21.15], [5.55, 22.6], [0.2, 22.6]], steps: [[0.2, 23.2, -0.15], [0.2, 23.6, -0.3], [0.2, 24.0, -0.45], [1.5, 24.35, -0.45], [1.5, 25.0, -0.45]], seat: [2.2, 25.0], y: 0 }
};
function laPhP(ph, x, z, y = 0) { const q = laPhXZ(x, z); return { x: q.x, z: q.z, y: ph.g.position.y + laM(y) }; }
function laPhYaw(px, pz) { return Math.atan2(px, pz); }   // (facing that way in the P-frame)
function laPhOutdoorsPlan() {
      const key = laState().sit?.key, h = typeof worldNow === 'function' ? worldNow().hour : 12;
      if (key === 'la.penthouse.lounger') return 'lounger'; if (key === 'la.penthouse.fire') return 'fire';
      if (typeof rainShown !== 'undefined' && rainShown > 0.05) return null;
      if (h >= 17 || h < 7 || (typeof skyDarkness === 'function' && skyDarkness() > 0.35)) return 'fire';   // (dark: he lay by the pool under the stars at a quarter past seven)
      return typeof canSwim === 'function' && canSwim() ? 'swim' : 'lounger';
    }
// His hand on a rail (points in the P-frame, metres) as he goes along it, on whichever side of him it is: it slides with him, and lets go where the rail is out of his reach
function laPhRail(ph, rail) {
      const Q = rail.map(q => { const p = laPhP(ph, q[0], q[2], q[1]); return new THREE.Vector3(p.x + LA_ORIGIN.x, p.y, p.z + LA_ORIGIN.z); }), at = new THREE.Vector3(), best = new THREE.Vector3(), c = new THREE.Vector3(), L = new THREE.Line3(), out = { l: null, r: null };
      const hand = () => {
        const g = keloGroup.position, y = keloGroup.rotation.y, s = Math.sin(y), k = Math.cos(y); at.set(g.x + s * 0.3, g.y + 1.35, g.z + k * 0.3); let d = 9;
        for (let i = 1; i < Q.length; i++) { L.set(Q[i - 1], Q[i]).closestPointToPoint(at, true, c); const e = c.distanceTo(at); if (e < d) { d = e; best.copy(c); } }
        const across = (best.x - g.x) * k - (best.z - g.z) * s; out.l = out.r = null; if (d < 1.05) out[across > 0 ? 'r' : 'l'] = best;   // (js/kelo-ik.js keloReachSides)
        return out;
      };
      setKeloReach(hand, 10 * 60000, { held: true }); keloReach.walk = true;
      return () => { clearKeloReach(hand); keloReach.walk = false; };
    }
async function laPhOutside(W, ph) {
      const what = laPhOutdoorsPlan(), O = LA_PH_OUT, P = (q, y) => laPhP(ph, q[0], q[1], q[2] || y || 0), go = (list, v = 1.2) => laWalkLocal(list, v); if (!what) return;
      if (typeof laCalledHome === 'function' && laCalledHome()) return;
      const inside = on => laShowRoomOf(ph, on);
      if (what === 'fire') {
        const F = O.fire, way = F.way.map(q => P(q)), steps = F.steps.map(q => P(q));
        state.moodEmoji = '🔥'; state.moodTitle = 'Going out to his fire pit';
        await go(way.slice(0, 2)); inside(false);
        await go([...way.slice(2), ...steps]);
        laFace(laPhYaw(-1, 0)); state.moodTitle = 'Sitting by his fire above the city'; state.speechBubble = 'A fire, and all of LA below it.';
        const s = laPhP(ph, F.seat[0], F.seat[1], F.y); await laSitFor(s, jobMs('la.penthouse.fire', LA_TIME_SCALE), 'la.penthouse.fire');
        await go([...steps.slice().reverse(), ...way.slice(2).reverse()]); inside(true);
        await go(way.slice(0, 2).reverse());
        return;
      }
      state.moodEmoji = what === 'swim' ? '🏊' : '😎'; state.moodTitle = what === 'swim' ? 'Going out to his pool' : 'Going out to a lounger by his pool';
      const door = O.door.map(q => P(q));
      await go(door.slice(0, 2)); inside(false);
      await go(door.slice(2));
      if (what === 'swim') {
        await go(O.pool.map(q => P(q)));
        state.moodTitle = 'Swimming in his pool'; state.speechBubble = 'The pool stands out over the plaza. Nothing under it but air!';
        const w = O.steps.map(q => P(q)), t0 = Date.now(), at = (x, q) => laPhP(ph, x, q, O.floor);
        indoorTrip.pool = ph.g.position.y + laM(O.water);
        let off = laPhRail(ph, O.rail);
        try {
          await go(w, 0.9); off(); await go([at(O.lane, O.north + 0.3)], 0.9);
          for (let i = 0, far = false; i < 40 && laJobLeft('la.penthouse.swim', t0) > 14000 && !laCalledHome(); i++) { far = !far; await go([at(O.lane - (far ? 0 : 0.8), far ? O.south : O.north)], 1.3); state.speechBubble = ''; }
          await go([at(-6.4, O.north), w[w.length - 1]], 0.9); off = laPhRail(ph, O.rail); await go([...w.slice().reverse(), P(O.pool[2])], 0.9);
        } finally { off(); indoorTrip.pool = null; }
        // from the pool into the warm spa beside it for a little while
        const B = O.spa, bw = B.way.map(q => P(q)), bs = B.steps.map(q => P(q));
        await go([P(O.pool[1]), ...bw]);
        off = laPhRail(ph, B.rail); state.moodTitle = 'Warming up in his spa';
        try {
          await go(bs, 0.8); off(); laFace(laPhYaw(0, -1));
          await laSitFor(laPhP(ph, B.seat[0], B.seat[1], B.y), 20000);
          off = laPhRail(ph, B.rail); await go(bs.slice().reverse(), 0.8);
        } finally { off(); }
        await go([...bw.slice().reverse(), P(O.pool[0])]);
      }
      const L = O.lounger;
      await go([P(L.by)]); laFace(laPhYaw(-1, 0));
      state.moodTitle = what === 'swim' ? 'Drying off on a lounger by his pool' : 'Lying on a lounger by his pool'; if (what !== 'swim') state.speechBubble = 'Sun, water and sky.';
      await laSitFor(laPhP(ph, L.seat[0], L.seat[1], L.y), what === 'swim' ? 25000 : jobMs('la.penthouse.lounger', LA_TIME_SCALE), what === 'swim' ? null : 'la.penthouse.lounger', 'lounge');
      await go(door.slice(2)); inside(true);
      await go(door.slice(0, 2).reverse());
    }
