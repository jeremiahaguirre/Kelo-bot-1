// Kelo-bot-1 — js/lamap.js
// The LA world, built when he arrives (laSceneEnter, js/latrip.js) and thrown away when he leaves.
// Laid out from the owner's sheet C-102 (docs/design/la/la-whole-map-C102-FINAL.jpg on design/map-plan):
// a sheet point (px, py) in its 2000 x 1493 picture is LA-local (x, z) = ((px - 1000) * LA_K, (py - 746) * LA_K),
// north up the sheet is -z. LA_K is the sheet's own scale bar (real size): about 832 x 621 units (520 x 388 m).
// LA-local is offset by LA_ORIGIN (js/latrip.js) in the world.
//
// laBuildWorld() returns { group, floors, ground(x, z), bounds, station, line, ... }:
//   floors   invisible walkable surfaces (platforms, hall floors, shop floors) for his feet
//   station  { platformY, stopS, waitSpot, ticketMachine, toPlaza, fromPlaza } (world points)
//   line     the LA line's path (world), from inside the tunnel to past the platforms

const LA_K = 0.416;                       // C-102's scale bar: 100 m = 385 px; 1.6 units per metre (as at home)
const LA_RAIL_Y = -1.46;                 // rail top in the station (the tracks run in a shallow cutting)
const LA_PLATFORM_Y = LA_RAIL_Y + 1.76;  // = 0.3, a step up from the street
const LA_PORTAL_RAIL_Y = -7.2;           // rail top at the tunnel mouth
const LA_SEA_Y = -0.7;

// Sheet pixels -> LA-local / world
function laSheet(px, py) { return { x: (px - 1000) * LA_K, z: (py - 746) * LA_K }; }
function laW(lx, lz, y = 0) { return { x: LA_ORIGIN.x + lx, y, z: LA_ORIGIN.z + lz }; }
function laWS(px, py, y = 0) { const p = laSheet(px, py); return laW(p.x, p.z, y); }

// Where things are, in sheet pixels (C-102)
const LA_PLAN = {
  shore: 270, sandEnd: 345,                       // the waterline and the top of the beach (px x)
  hillsFoot: 160,                                 // the hills rise north of here (px y), behind the shops
  // four tracks (C-102): A and B at the platforms, C and D through tracks for trains passing or standing
  station: { trackA: 1775, trackB: 1858, trackC: 1878, trackD: 1896, platformW: [1742, 1762], island: [1790, 1843], y0: 880, y1: 1168, hall: [1668, 1738, 1000, 1110] },
  portal: { px: 1882, py: 1430 }
};
// The coast as sheet L-102 draws it (Jeremiah, 2026-12-08, option B): the waterline runs south-west to north-east.
// North of the promenade's north end (sheet y 380) it is C-102's line at x 270; from there south it bears off
// 22 degrees west of south, so the sand widens southward (19 m at the north end, 55 m at the pier, 136 m at the
// map's south edge). The top of the beach (sandEnd, the promenade and the street behind it) stays north-south.
const LA_COAST = { pivotPy: 380, slope: Math.tan(22 * Math.PI / 180) };
function laShorePx(py) { return LA_PLAN.shore - Math.max(0, py - LA_COAST.pivotPy) * LA_COAST.slope; }
// How far past the map's south edge the land goes on, low-detail, into the haze (Jeremiah, 2026-12-14, "choose what is
// best"): the ground skirt, the surf and the sea's depth map all reach this far, as the sea itself does (300 past it);
// the hills' skirt past the north edge goes as far
const LA_SOUTH_REACH = 300;
// The sea goes on this much further out and along, past where everything has faded into the sky (js/look.js edgeFade: 2350):
// it ended 900 out, and from the sand, the pier and above its corner showed as a bend in the horizon
const LA_SEA_FAR = 2400;
// The sea's sheet, seen from above ([x, z], LA-local): under the beach's edge along the land, and round behind the land's north
// and south ends, whose far corners it leaves along the line of sight from the beach (nothing of it lies under the town and
// the rail cutting)
function laSeaOutline(ext) {
      const F = LA_SEA_FAR, east = laSheet(LA_PLAN.shore, 0).x + 10, west = east - 900 - F, landX = ext.maxX + 60, zN = ext.minZ - LA_SOUTH_REACH, zS = ext.maxZ + LA_SOUTH_REACH;
      const eye = { x: laSheet(LA_PLAN.shore, 0).x, z: (ext.minZ + ext.maxZ) / 2 }, on = z => { const dx = landX - eye.x, dz = z - eye.z, k = F / Math.hypot(dx, dz); return [landX + dx * k, z + dz * k]; };
      const a = on(zN), b = on(zS);
      return [[west, zN - F], [west, zS + F], [b[0], zS + F], b, [landX, zS], [east, zS], [east, zN], [landX, zN], a, [a[0], zN - F]];
    }
// (hole: a part of it left out, [x, z] too)
function laSeaGeometry(outline, hole) {
      const v = ([x, z]) => new THREE.Vector2(x, -z), shape = new THREE.Shape(outline.map(v));
      if (hole) shape.holes.push(new THREE.Path(hole.map(v)));
      const g = new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2), uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 900, uv.getY(i) / 1200);
      return g;
    }
// The promenade (a boardwalk along the top of the sand, sheet x 318 to the sand's top at 345, y 380 to 1450): LA-local
function laPromenadePlan() { return { x0: laSheet(318, 0).x, x1: laSheet(LA_PLAN.sandEnd, 0).x, z0: laSheet(0, 380).z, z1: laSheet(0, 1450).z }; }
// The waterline's LA-local x at LA-local z (the sea is west of it)
function laBeachEdge(z) { return (laShorePx(z / LA_K + 746) - 1000) * LA_K; }
// Where the surf is heard from, for a listener at LA-local z (into out, nothing new made): the breakers 12 units out
// from the waterline level with him along the coast (z kept to where the surf runs, laSurfSpan: on past the groin)
function laSurfSoundSpot(z, out) {
      out.z = Math.max(-746 * LA_K - 60, Math.min((1493 - 746) * LA_K + LA_SOUTH_REACH, z));   // (laSurfSpan's ends: laSheet(0, 0).z - 60 and laSheet(0, 1493).z + LA_SOUTH_REACH, worked out here, no new objects)
      out.x = laBeachEdge(out.z) - 12;
      return out;
    }
// The waterline at its north end, LA-local x
const LA_BEACH_EDGE = (LA_PLAN.shore - 1000) * LA_K;

// --- Ground -----------------------------------------------------------------------------------------
// LA-local ground height: the beach falls to the sea in the west, the hills rise in the north, the
// rail cutting drops to the tunnel in the south-east; everything else is level street.
function laGroundLocal(x, z) {
      const s = laSheet(0, 0), px = x / LA_K + 1000, py = z / LA_K + 746;
      let y = 0;
      // beach and sea
      if (px < LA_PLAN.sandEnd) {
        const shore = laShorePx(py), k = (LA_PLAN.sandEnd - px) / (LA_PLAN.sandEnd - shore);
        // (the sand falls 0.7 to the waterline however wide it is; under the sea, 12 cm a metre)
        y = k <= 1 ? -1.1 * k * k * 0.6 - 0.04 * k : -0.7 - (px < shore ? (shore - px) * LA_K * 0.12 : 0);
        // (and south of the pier the sandbank the surf breaks on: js/lasurf.js)
        if (y < -3.7 && typeof laSurfBank === 'function') y = -0.7 - laSurfBank((px - 1000) * LA_K, z, -0.7 - y);
      }
      // the hills (north)
      if (py < LA_PLAN.hillsFoot) {
        const d = (LA_PLAN.hillsFoot - py) * LA_K;
        y += Math.min(30, d * 0.75 + Math.max(0, d - 12) * 0.3) * (0.85 + 0.15 * Math.sin(px * 0.012) * Math.cos(py * 0.02));
      }
      // the land beyond the town rolls up into hills (js/laland.js)
      if ((x > 440 || z > 330 || z < -560) && typeof laLandRise === 'function') y += laLandRise(x, z);
      // the rail cutting
      const c = laCuttingAt(px, py);
      if (c !== null) y = Math.min(y, c);
      return y;
    }
function laGroundWorld(x, z) { return laGroundLocal(x - LA_ORIGIN.x, z - LA_ORIGIN.z); }

// The cutting the tracks run in: its floor height at a sheet point, or null outside it
function laCuttingAt(px, py) {
      const P = LA_PLAN.station, half = 18;    // half-width in px (~7.5 u): wider than the ~4.5 u ground grid so sloped edge triangles stay behind the retaining walls and never block the tunnel mouth
      if (py < P.y0 - 40 || py > LA_PLAN.portal.py + 260 || px < P.trackA - 60) return null;
      // one cutting from track A's west side to track D's east side (north of the station, A's alone)
      // (as wide across the line where it bends: on the slant the slope up to the street stuck through the wall in white teeth)
      const x0 = py < P.y0 - 12 ? P.trackA : P.trackD, wide = t => { const h = Math.hypot(1, (laTrackCx(py + 1, t) - laTrackCx(py - 1, t)) / 2); return half * h + (h - 1) * 40; };
      const west = laTrackCx(py) - wide(P.trackA), east = laTrackCx(py, x0) + wide(x0);
      return px >= west && px <= east ? laRailYAt(py) - 0.5 : null;
    }
// The middle of a track (px x) at a sheet py: straight through the station, then curving south-east to the
// portal; the four station tracks (x0) fan in to the one line there ("rail switching", C-102), the widest
// curve (track A's) about 27 m in radius
function laTrackCx(py, x0 = LA_PLAN.station.trackA) {
      const P = LA_PLAN.station, por = LA_PLAN.portal;
      if (py <= P.y1 + 20) return x0;
      const k = Math.min(1, (py - (P.y1 + 20)) / (por.py - (P.y1 + 20)));
      return x0 + (por.px - x0) * (k * k * (3 - 2 * k));
    }
function laRailYAt(py) {
      const P = LA_PLAN.station, por = LA_PLAN.portal;
      if (py <= P.y1 + 25) return LA_RAIL_Y;
      const k = Math.min(1, (py - (P.y1 + 25)) / (por.py - (P.y1 + 25)));
      return LA_RAIL_Y + (LA_PORTAL_RAIL_Y - LA_RAIL_Y) * (k * k * (3 - 2 * k));
    }

// --- Materials (shared, built once) ---------------------------------------------------------------------
function laWaterNormalTex() {
      const c = document.createElement('canvas');
      c.width = c.height = 256;
      const g = c.getContext('2d'), img = g.createImageData(256, 256), d = img.data;
      const h = (x, y) => Math.sin(x * 0.147 + y * 0.098) * 0.45 + Math.cos(x * 0.245 - y * 0.196) * 0.35 + Math.sin(x * 0.49 + y * 0.39) * 0.2;
      for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
        const dx = (h(x + 1, y) - h(x - 1, y)) * 1.6, dy = (h(x, y + 1) - h(x, y - 1)) * 1.6;
        const len = Math.hypot(dx, dy, 1), i = (y * 256 + x) * 4;
        d[i] = Math.round((-dx / len * 0.5 + 0.5) * 255);
        d[i + 1] = Math.round((-dy / len * 0.5 + 0.5) * 255);
        d[i + 2] = Math.round((1 / len * 0.5 + 0.5) * 255);
        d[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(36, 48);
      return t;
    }

let laMats = null;
function laMaterials() {
      if (laMats) return laMats;
      const std = (color, rough = 0.85, metal = 0.02, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
      const seaNor = laWaterNormalTex();
      laMats = {
        asphalt: std(0x36393f, 0.92), curb: std(0xa9a49a, 0.85), 
        grass: std(0x638d3e, 0.95), sand: std(0xe4cdb0, 0.95),
        sea: new THREE.MeshPhysicalMaterial({ color: 0x1a6a91, roughness: 0.06, metalness: 0, ior: 1.333, reflectivity: 0.9, envMapIntensity: 1.4, normalMap: seaNor, normalScale: new THREE.Vector2(0.42, 0.42), transparent: true, opacity: 0.88 }),
        paint: std(0xe6e7e5, 0.88), yellow: std(0xf2c230, 0.88), ballast: std(0x77726a, 0.96), sleeper: std(0x5b5650, 0.9),
        rail: std(0x8e9196, 0.3, 0.88, { envMapIntensity: 1.2 }), dark: std(0x0b0c0e, 0.92),
        glass: new THREE.MeshStandardMaterial({ color: 0x92a6ab, roughness: 0.04, metalness: 0.65, envMapIntensity: 1.5, transparent: true, opacity: 0.36, depthWrite: false }),
        promenade: std(0xdcd7cd, 0.86), steel: std(0x68707a, 0.35, 0.78, { envMapIntensity: 1.25 }), boardwalk: std(0x9c7a55, 0.85), white: std(0xf1f2f4, 0.58), canopy: std(0x2f3d4c, 0.52, 0.45), brick: std(0xa65f45, 0.88), stucco: std(0xefe2cc, 0.88),
        setBrick: std(0xffffff, 0.92, 0, { vertexColors: true }), setStucco: std(0xffffff, 0.92, 0, { vertexColors: true }),   // (js/lasetfronts.js: their colours are on the corners)
        proxy: new THREE.MeshBasicMaterial({ visible: false })
      };
      laPbrMaterials(laMats);
      // the streets and yards, the concrete by the beach, the stones under the tracks (js/floors.js; their own materials: the rain changes them)
      laMats.asphalt = laFloor('asphalt', { own: true, color: 0x6a6a67 }); laMats.promenade = laFloor('concrete', { own: true, size: null, color: 0xb4aea3 }); laMats.ballast = laFloor('ballast', { color: 0x86817a });
      // the pavements: pale, sun-bleached concrete (their joints are laid by js/lacity.js laPavingDetail), and the slabs of the squares behind them
      laMats.sidewalk = laFloor('concrete', { own: true, size: null, color: 0xc4beb2 }); laMats.paving = laFloor('paving', { color: 0xc2bcb0 });
      // cast concrete, roofs and what stands on them (js/laroofs.js)
      laSurfaceMaterials(laMats);
      // the lines on the ground, worn (js/lapaving.js)
      laMats.paint = laRoadPaint(0xd9d7cf); laMats.lineYellow = laRoadPaint(0xd8a52c);
      // the boardwalk's and the pier's deck: real boards (laDeckTexture), across the way people walk
      laMats.deck = laDeckMaterial(false); laMats.deckPier = laDeckMaterial(true);
      return laMats;
    }
// A floor of js/floors.js in LA, its pieces laid from LA-local x, z (a corner of the room)
function laFloor(key, opts = {}, x = 0, z = 0) { return floorMaterial(key, { at: [LA_ORIGIN.x + x, LA_ORIGIN.z + z], ...opts }); }
// Weathered deck boards at real size, painted once: 16 boards of 140 mm with 6 mm gaps (a 5/4 x 6 deck board), each its
// own grey-brown, with grain, butt joints and their screws; the picture is 2.24 m square. Sun-bleached
// timber, about sRGB 0.6, 0.53, 0.45 (est. from how weathered softwood decks look; not measured).
const LA_DECK = { boards: 16, board: 0.14, gap: 0.006 };
let laDeckTex = null;
function laDeckTexture() {
      if (laDeckTex) return laDeckTex;
      const low = typeof graphicsLevel === 'string' && graphicsLevel === 'fast', S = low ? 512 : 1024, n = LA_DECK.boards, bh = S / n, gap = Math.max(1.5, bh * LA_DECK.gap / LA_DECK.board);
      const c = document.createElement('canvas'); c.width = c.height = S;
      const x = c.getContext('2d');
      let seed = 41; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      x.fillStyle = '#1d1712'; x.fillRect(0, 0, S, S);
      for (let i = 0; i < n; i++) {
        const cut = ((i * 7) % 16) / 16 * S, y = i * bh, h = bh - gap;
        // (one board a row, wrapping round the picture from its butt joint)
        const k = 0.88 + rnd() * 0.27, warm = (rnd() - 0.5) * 10;
        x.fillStyle = `rgb(${Math.round(156 * k + warm)},${Math.round(138 * k)},${Math.round(117 * k - warm)})`;
        x.fillRect(0, y, S, h);
        for (let g = 0; g < 26; g++) {
          const w = S * (0.08 + rnd() * 0.4), gx = rnd() * S, gy = y + rnd() * (h - 1.5), a = 0.05 + rnd() * 0.12;
          x.fillStyle = rnd() < 0.6 ? `rgba(48,36,26,${a})` : `rgba(214,196,172,${a})`;
          [gx, gx - S].forEach(q => x.fillRect(q, gy, w, S / 1024 * (0.8 + rnd() * 1.6)));
        }
        x.fillStyle = '#1d1712'; x.fillRect(cut, y, Math.max(1, gap * 0.6), h);
        x.fillStyle = '#4a4038';
        [-1, 1].forEach(sd => [0.25, 0.75].forEach(f => { x.beginPath(); x.arc(cut + sd * bh * 0.22 + gap * 0.3, y + h * f, S / 1024 * 1.6, 0, Math.PI * 2); x.fill(); }));
      }
      laDeckTex = new THREE.CanvasTexture(c);
      laDeckTex.wrapS = laDeckTex.wrapT = THREE.RepeatWrapping; laDeckTex.anisotropy = 8;
      if (typeof keloPictureTexture === 'function') keloPictureTexture(laDeckTex);
      return laDeckTex;
    }
// (turned: the boards along z instead of x)
function laDeckMaterial(turned) {
      let t = laDeckTexture();
      if (turned) { t = t.clone(); t.rotation = Math.PI / 2; t.needsUpdate = true; }
      const m = new THREE.MeshStandardMaterial({ color: 0xffffff, map: t, bumpMap: t, bumpScale: 0.6, roughness: 0.88 });
      m.userData.laTile = LA_DECK.boards * LA_DECK.board * LA_U; m.userData.finish = 'deck';
      return m;
    }

// Real surfaces (CC0 Poly Haven sets in assets/textures/cc0, see CREDITS.md): colour, normal and roughness
// maps on the shared LA materials, tiled by world size (laMergeStatic writes world-scale UVs for any
// material with userData.laTile). Loaded once, only when LA is first built; the plain colours stand in
// until they arrive and on the low graphics level.
const LA_PBR = {
  stucco: ['beige_wall_002', 5], white: ['beige_wall_002', 5], boardwalk: ['oak_veneer_02', 1.6], brick: ['red_brick', 3], setBrick: ['red_brick', 3], setStucco: ['beige_wall_002', 5],
  canopy: ['corrugated_iron', 3]
};
// Paving seen by day in its real colour: the photo's own average (sRGB, measured from the file) is divided out, so the
// surface comes out as dry, sun-bleached asphalt (it reflects about 13% of the light), weathered deck boards, light
// concrete. Tinting the dark photos with a dark colour made them nearly black.
const LA_STUCCO_MEAN = [0.514, 0.434, 0.335];   // (beige_wall_002: the fine sand-float finish of southern California, 3 m across; its slow drift of colour is taken down to a third, or a pink wall got purple clouds)
const LA_PBR_COLOUR = {
  stucco: { mean: LA_STUCCO_MEAN, noRough: true, own: [0.6, 0.52, 0.42], relief: 0.55 }, white: { mean: LA_STUCCO_MEAN, noRough: true, own: [0.945, 0.949, 0.957], relief: 0.35 },
  boardwalk: { mean: [0.797, 0.798, 0.797], noRough: true, own: [0.50, 0.41, 0.32] },
  setBrick: { mean: [0.558, 0.403, 0.315], own: [1, 1, 1] }, setStucco: { mean: LA_STUCCO_MEAN, noRough: true, own: [1, 1, 1], relief: 0.55 }
};
const LA_PBR_WEATHER = { stucco: 'plaster', brick: 'brick', setStucco: 'plaster', setBrick: 'brick' };
const laPbrCache = {};
// LA's pictures are fetched as he sets off, while he walks to the station and rides, so they are there when LA is built (BUG-741). Only
// the files: they are unpacked and sent behind the black as ever, no work while the ride is seen.
const LA_FLOORS_USED = ['asphalt', 'ballast', 'capsheet', 'cast', 'castforms', 'concrete', 'flags', 'gravel', 'marble', 'membrane', 'paving', 'porcelain', 'sand', 'shopfloor', 'wideoak', 'vinyl', 'soil', 'carpettile'];
let laPicturesHeld = null;
function laPicturesAhead() {
      if (laPicturesHeld) return;
      const want = new Set(typeof TERRAIN_TEXTURE_FILES !== 'undefined' ? Object.values(TERRAIN_TEXTURE_FILES) : []);
      if (typeof graphics === 'function' && graphics().normalDetail) {
        Object.entries(LA_PBR).forEach(([k, [set]]) => ['diff', 'nor_gl', 'rough'].forEach(kind => { if (kind !== 'rough' || !(LA_PBR_COLOUR[k] && LA_PBR_COLOUR[k].noRough)) want.add(`assets/textures/cc0/${set}_${kind}_1k.webp`); }));
        LA_FLOORS_USED.map(k => FLOORS[k] && FLOORS[k].surface).concat('carpet').forEach(k => { const S = k && SURFACES[k]; if (S && S.set && !surfacePhotos[S.set]) surfacePhotoFiles(S).forEach(([, url]) => want.add(url)); });
      }
      laPicturesHeld = [...want].map(url => { const i = document.createElement('img'); i.crossOrigin = 'anonymous'; i.src = url; return i; });   // (asked for as three.js does: the same picture is taken then)
    }
// Low has no photo sets (as at home, look.js lookCC0Material): the same materials get the drawn finish (texture
// and bump, js/materials.js) instead, never flat colour. Called again when the level changes in LA.
const LA_PBR_DRAWN = { stucco: 'plaster', white: 'plaster', boardwalk: 'wood', brick: 'brick', setStucco: 'plaster', setBrick: 'brick', canopy: 'metalroof' };
function laPbrPicture(set, kind, color, mat) {
      const key = set + '_' + kind;
      if (!laPbrCache[key]) {
        const t = new THREE.TextureLoader().load(`assets/textures/cc0/${set}_${kind}_1k.webp`, () => { mat.needsUpdate = true; });
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        if (set === LA_PBR.stucco[0]) t.repeat.set(1, 6);   // (a strip, 4 to 1: 3 m along the wall; its grain is half as long again upwards as across, so it is laid 0.5 m high)
        t.anisotropy = 4;
        if (color && typeof keloPictureTexture === 'function') keloPictureTexture(t);
        else t.colorSpace = THREE.NoColorSpace;
        laPbrCache[key] = t;
      }
      return laPbrCache[key];
    }
// A painted wall of a shop's or a house's own colour: LA's stucco in that paint. (it had the home walls' rough hand-trowelled plaster at twice its
// size: across a beach shop's front it looked like scratched wood)
const laPaintedWalls = new Set();
function laPaintWall(mat, low) {
      const u = mat.userData, own = u.laPaint || (u.laPaint = mat.color.clone()); laPaintedWalls.add(mat);
      mat.color.copy(own); u.laTile = LA_PBR.stucco[1];
      if (low) { mat.map = mat.normalMap = mat.roughnessMap = mat.bumpMap = null; delete u.finish; finishMaterial(mat, 'plaster'); return; }
      mat.map = laPbrPicture(LA_PBR.stucco[0], 'diff', true, mat); mat.normalMap = laPbrPicture(LA_PBR.stucco[0], 'nor_gl', false, mat); mat.bumpMap = mat.roughnessMap = null;
      mat.color.setRGB(own.r / LA_STUCCO_MEAN[0], own.g / LA_STUCCO_MEAN[1], own.b / LA_STUCCO_MEAN[2]); mat.normalScale.setScalar(LA_PBR_COLOUR.stucco.relief); mat.roughness = 0.92; mat.metalness = 0; u.finish = 'plaster'; u.lookCC0 = LA_PBR.stucco[0];
      if (typeof lookWeatherMaterial === 'function') lookWeatherMaterial(mat, 'plaster');
      mat.needsUpdate = true;
    }
function laPbrMaterials(M) {
      // (the graphics level's own flag, as look.js lookCC0Material reads it: photo sets with normalDetail)
      const low = typeof graphics === 'function' ? !graphics().normalDetail : typeof graphicsLevel === 'string' && graphicsLevel === 'fast';
      Object.entries(LA_PBR).forEach(([k, [set, tile]]) => {
        const mat = M[k];
        if (!mat) return;
        mat.userData.laTile = tile;
        if (!mat.userData.laBase) mat.userData.laBase = { color: mat.color.getHex(), rough: mat.roughness, metal: mat.metalness };
        const B = mat.userData.laBase;
        mat.color.setHex(B.color);
        if (low) {
          mat.map = mat.normalMap = mat.roughnessMap = mat.bumpMap = null;
          delete mat.userData.finish;
          if (typeof finishMaterial === 'function' && LA_PBR_DRAWN[k]) finishMaterial(mat, LA_PBR_DRAWN[k]);
          mat.needsUpdate = true;
          return;
        }
        const load = (kind, color) => laPbrPicture(set, kind, color, mat);
        mat.map = load('diff', true);
        mat.normalMap = load('nor_gl', false);
        mat.roughnessMap = LA_PBR_COLOUR[k] && LA_PBR_COLOUR[k].noRough ? null : load('rough', false);
        mat.bumpMap = null;
        mat.roughness = B.rough; mat.metalness = B.metal;
        // (the old flat colour becomes a tint, slightly lighter so the photo's own colour shows with rich contrast)
        const C = LA_PBR_COLOUR[k]; if (C && C.relief) mat.normalScale.setScalar(C.relief);
        if (C) mat.color.setRGB(...C.own.map((c, i) => c / C.mean[i]));
        else mat.color.lerp(new THREE.Color(0xffffff), 0.38);
        mat.needsUpdate = true;
      });
      laPaintedWalls.forEach(m => laPaintWall(m, low));   // (another graphics level)
      // the walls these make (every massing's plinth, pilaster, cornice) weather like the home walls (look.js:
      // grime and splash low down, rain streaks), on every level
      if (typeof lookWeatherMaterial === 'function') Object.entries(LA_PBR_WEATHER).forEach(([k, key]) => { if (M[k]) lookWeatherMaterial(M[k], key); });
      if (typeof finishMaterial === 'function' && !M.steel.userData.finish) {
        finishMaterial(M.steel, 'steel');
        finishMaterial(M.paint, 'painted');
        finishMaterial(M.yellow, 'painted');
        finishMaterial(M.glass, 'windowglass');
      }
    }

// A wall's picture laid at its real size by where the wall stands in its house (its own measure, stretched things too)
function laWallUVs(o) {
      const g = o.geometry, u = g.userData; if (u.laWall || !g.attributes.normal || g.attributes.position.isInterleavedBufferAttribute || (typeof MM_GEO !== 'undefined' && Object.values(MM_GEO).includes(g))) return; u.laWall = true;
      let P = g.attributes.position; if (o.scale.x !== 1 || o.scale.y !== 1 || o.scale.z !== 1) { const a = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { a[i * 3] = P.getX(i) * o.scale.x; a[i * 3 + 1] = P.getY(i) * o.scale.y; a[i * 3 + 2] = P.getZ(i) * o.scale.z; } P = new THREE.BufferAttribute(a, 3); }
      laTileUVs(g, P, g.attributes.normal, o.material.userData.laTile);
    }
function laDressAllBuildings(W) { laRunAll(laDressAllSteps(W)); }
function* laDressAllSteps(W) {
      if (!W || !W.group || typeof finishMaterial !== 'function') return;
      // (every level: Low keeps the drawn finishes, only the photo sets are Medium/High, look.js)
      const doneMats = new Set();
      let seed = 1;
      // how big the biggest thing made of each material is: wall finishes (and their grime) only for building-sized
      // things; a bench, a bin or a planter gets a painted finish (no wall grime)
      const big = new Map(), stands = new Set(), box = new THREE.Box3(), size = new THREE.Vector3();
      // (a part of the city at a time: the first look at all of it was one piece of 60 to 108 ms)
      W.group.updateWorldMatrix(true, false);
      for (const part of W.group.children.slice()) {
        part.updateMatrixWorld(true);
        yield;
        const list = [];
        part.traverse(o => { if (o.isMesh && o.material && !Array.isArray(o.material) && o.geometry) list.push(o); });
        for (let i = 0; i < list.length; i++) {
          const o = list[i];
          if (i % 100 === 99) yield;
          if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
          box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).getSize(size);
          if (size.y > 0.5 || Math.max(size.x, size.z) < 4) stands.add(o.material);
          big.set(o.material, Math.max(big.get(o.material) || 0, Math.min(size.y, Math.max(size.x, size.z))));
        }
      }
      yield;
      const all = [];
      W.group.traverse(o => { if (o.isMesh && o.material && !(o.userData && o.userData.isLabel)) all.push(o); });
      for (let i = 0; i < all.length; i++) {
        const o = all[i];
        if (i % 40 === 39) yield;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach(m => {
          if (!m || !m.isMeshStandardMaterial || m.userData.finish || m.userData.keloTerrain || m.map || m.normalMap) return;
          if (m.transparent && m.opacity < 0.85) return;
          if (!doneMats.has(m)) {
            doneMats.add(m);
            const c = m.color, building = (big.get(m) || 0) >= laM(3);
            const key = m.metalness >= 0.5 ? 'steel'
              : m.metalness >= 0.2 ? 'cladding'
              : (building && c.r > 0.55 && c.g < 0.42 && c.b < 0.38) ? 'brick'   // (walls only: the big wheel's red cabins were of brick)
              : stands.has(m) ? 'plaster' : 'stone'; // (all of it lying flat: ground, never a wall's render)
            // (small things keep the drawn finish but not the walls' grime: look.js skips a material already marked)
            if (!building && m.metalness < 0.5) m.userData.lookWeather = 'none (not a wall)';
            // (small things are painted and smooth: signs, bulbs, chairs and awnings had a wall's plaster)
            if (!building && key === 'plaster') { m.userData.finish = 'paint'; m.roughness = m.roughness < 0.7 ? 0.55 : 0.85; m.metalness = 0; return; }   // (gloss or matt and no more: what is of one look is drawn in one go, js/twins.js)
            if (key === 'plaster') laPaintWall(m, !graphics().normalDetail); else finishMaterial(m, key, { seed: seed++ });
          }
          if (m.userData.laPaint && o.geometry) { laWallUVs(o); return; }
          if (!m.userData.laTile && typeof worldScaleUVs === 'function' && o.geometry) {
            worldScaleUVs(o.geometry, 3.5);
          }
        });
      }
      yield;
      laGroundWeathering(W);
    }
// The wall grime (look.js) is measured up from the mesh's own origin: a merged group's origin is the street, but
// an unmerged box is centred, so its grime band sat at mid-height. Each such box's origin moves to its foot.
function laGroundWeathering(W) {
      // (who uses each geometry, looked up once: a walk of the whole city for each of them took 0.3 s)
      const seen = new Set(), usersOf = new Map();
      W.group.traverse(o => { if (o.isMesh && o.geometry) { const u = usersOf.get(o.geometry); if (u) u.push(o); else usersOf.set(o.geometry, [o]); } });
      W.group.traverse(o => {
        if (!o.isMesh || o.isInstancedMesh || !o.geometry || seen.has(o.geometry) || Array.isArray(o.material) || !o.material || !o.material.userData.lookWeather) return;
        if (o.rotation.x || o.rotation.z || o.geometry.userData.laFoot) return;
        seen.add(o.geometry);
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        const y0 = o.geometry.boundingBox.min.y;
        if (y0 > -0.01) return;
        // (a geometry shared by several meshes moves once, and every one of them with it)
        const users = usersOf.get(o.geometry);
        if (users.some(u => u.rotation.x || u.rotation.z)) return;
        o.geometry.translate(0, -y0, 0);
        o.geometry.userData.laFoot = true;
        users.forEach(u => { u.position.y += y0 * u.scale.y; });
      });
    }

// A piece of LA's ground from x0 to x1 and z0 to z1 (LA-local), nz rows and columns about step apart: its heights
// from laGroundLocal, its colours (hills, sand and wet sand, the track cutting, the town's ground) with a little
// noise, its uvs for the terrain detail. Each row's columns are laid so that one falls exactly on the waterline
// (laBeachEdge, on the slant south of the bend) and one on the sand's top edge (sheet x 345), wherever those lie
// inside the piece in every row: the sea meets the sand along the triangles' own edges, a straight line, not in
// steps across a square grid's cells (each row's columns spread evenly between those two and the piece's ends)
// (zSpan: the z range the columns are counted over, the same for pieces that meet, so their edges share vertices)
function laGroundGeometry(...a) { return laRunAll(laGroundGeometrySteps(...a)); }
function* laGroundGeometrySteps(x0, x1, z0, z1, step, nz, zSpan = [z0, z1]) {
      const top = laSheet(LA_PLAN.sandEnd, 0).x, zp = laSheet(0, LA_COAST.pivotPy).z;
      // (the anchors inside the piece in every row: the waterline, then the sand's top)
      const zs = [zSpan[0], zSpan[1], Math.max(zSpan[0], Math.min(zSpan[1], zp))];
      const inside = f => zs.every(z => { const x = f(z); return x > x0 + 0.5 && x < x1 - 0.5; });
      const anchors = [z => laBeachEdge(z), () => top].filter(inside);
      const at = z => [x0].concat(anchors.map(f => f(z)), [x1]);
      // (columns in each stretch between anchors: enough for the widest row at about step apart)
      const counts = [];
      for (let k = 0; k < anchors.length + 1; k++) {
        let wMax = 0;
        zs.forEach(z => { const A = at(z); wMax = Math.max(wMax, A[k + 1] - A[k]); });
        counts.push(Math.max(1, Math.ceil(wMax / step)));
      }
      const nx = counts.reduce((a, b) => a + b, 0), cols = nx + 1, rows = nz + 1;
      const posA = new Float32Array(cols * rows * 3), uvA = new Float32Array(cols * rows * 2), col = new Float32Array(cols * rows * 3);
      const c = new THREE.Color();
      for (let j = 0; j < rows; j++) {
        if (j % 30 === 29) yield;
        const z = z0 + (z1 - z0) * j / nz, A = at(z);
        let i = 0;
        for (let k = 0; k < counts.length; k++) for (let m = (k === 0 ? 0 : 1); m <= counts[k]; m++, i++) {
          const x = A[k] + (A[k + 1] - A[k]) * m / counts[k], v = j * cols + i;
          const y = laGroundLocal(x, z);
          posA[v * 3] = x; posA[v * 3 + 1] = y; posA[v * 3 + 2] = z;
          uvA[v * 2] = x * 0.08; uvA[v * 2 + 1] = z * 0.08;
          const px = x / LA_K + 1000, py = z / LA_K + 746;
          const n = Math.sin(x * 0.13) * Math.cos(z * 0.13) * 0.06 + Math.sin((x + z) * 0.31) * 0.03;
          const land = typeof laLandColour === 'function';
          if (py < LA_PLAN.hillsFoot && y > 0.4) { c.setHex(0x8f7f52);
            // (the foot is the same dry land as below it, and goes over into the slope raggedly: it was a lawn-green band 8 u high with a straight edge above and below)
            if (land) c.lerp(laLandColour(new THREE.Color(), x, y, z), Math.max(1 - laLandStep(1, 13, y + (laLandNoise(x / 9, z / 9) - 0.5) * 9), laLandStep(360, 470, x), laLandStep(480, 600, -z))); }
          else if (px < LA_PLAN.sandEnd) c.setHex(y < LA_SEA_Y + 0.12 ? 0xb0987a : 0xe3ccb0);
          else if (laCuttingAt(px, py) !== null) c.setHex(typeof laLandColour === 'function' ? 0x75664f : 0x6d6860);
          else if (land) laLandColour(c, x, y, z);
          else c.setHex(0x88847d);
          c.offsetHSL(0, n * 0.25, n);
          col[v * 3] = c.r; col[v * 3 + 1] = c.g; col[v * 3 + 2] = c.b;
        }
      }
      // (two triangles a cell, facing up: rows run +z, columns +x)
      const idx = new (cols * rows > 65535 ? Uint32Array : Uint16Array)(nx * nz * 6);
      let t = 0;
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        const a = j * cols + i, b = a + 1, d = a + cols, e = d + 1;
        idx[t++] = a; idx[t++] = d; idx[t++] = b; idx[t++] = b; idx[t++] = d; idx[t++] = e;
      }
      yield;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(posA, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uvA, 2));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      geo.setIndex(new THREE.BufferAttribute(idx, 1));
      geo.computeVertexNormals();
      return geo;
    }

// LA's ground as pieces ({ name, geo }): the map's mesh, from 304 units west of the map (where the slanted waterline
// has run to by the far end of the south skirt) to 60 east of it and 60 past it north and south, a cell about 4.8
// units; the skirts past the south edge (beach, waterline, the flat back of the town) and the north edge (the hills)
// on to LA_SOUTH_REACH, as far as the sea goes, fading into the haze, with the same columns and rows 16 apart, so
// where they meet the map's mesh the vertices are the same; and west of them all the sea floor out to the sea's own
// west edge, 40-unit cells under deep water (seen faintly through it: without it the floor ended in a line across
// the sea)
// The sea floor under water nothing shows through (js/lalook.js laLookSeaMaterial: from 2.7 down) is not drawn: only what
// has a corner above LA_SUNK_Y is left, a cell further out than can be seen. Its points stay, so whoever reads the ground
// finds it all. Where the plain sea is drawn instead (no water shader) the floor stays whole
const LA_SUNK_Y = -3.55;
function laGroundSunk(geo) {
      if (typeof makeRealisticWaterMaterial !== 'function') return geo;
      const ix = geo.index.array, p = geo.attributes.position; let n = 0;
      for (let i = 0; i < ix.length; i += 3) {
        if (Math.max(p.getY(ix[i]), p.getY(ix[i + 1]), p.getY(ix[i + 2])) < LA_SUNK_Y && laShorePx(p.getZ(ix[i]) / LA_K + 746) > p.getX(ix[i]) / LA_K + 1000) continue;
        ix[n++] = ix[i]; ix[n++] = ix[i + 1]; ix[n++] = ix[i + 2];
      }
      geo.setIndex(new THREE.BufferAttribute(ix.slice(0, n), 1));
      return geo;
    }
function laGroundPieces(ext) { return laRunAll(laGroundPieceSteps(ext)); }
// The hill street (js/lacity.js laBuildStreets: straight pieces of asphalt up the slope): the land stays under it, as the home
// ground does under its roads (js/roads.js roadsCutGround, BUG-236; it stood up to 1.9 m over the asphalt)
function* laGroundUnderStreets(geo) {
      if (typeof roadsCutSteps !== 'function') return;
      const U = { x: [], z: [], y: [], lift: [], own: [], cells: new Map() }, H = LA_ROAD_HALF, n = 16;
      LA_STREETS.diag.forEach(d => {
        const a = laSheet(...d.a), b = laSheet(...d.b), l = Math.hypot(b.x - a.x, b.z - a.z), nx = -(b.z - a.z) / l, nz = (b.x - a.x) / l, P = Array.from({ length: n + 1 }, (_, i) => { const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n; return [x, z, laGroundLocal(x, z) + 0.03]; });
        for (let i = 0; i < n; i++) { const p = P[i], q = P[i + 1], m = Math.ceil(l / n); for (let k = 0; k <= m; k++) for (let o = -H - 0.3; o <= H + 0.3; o += (H + 0.3) / 12) { const t = k / m; roadUnderPut(U, p[0] + (q[0] - p[0]) * t + nx * o, p[1] + (q[1] - p[1]) * t + nz * o, p[2] + (q[2] - p[2]) * t, 0); } }
      });
      const p = geo.attributes.position; let W = 1; while (W < p.count && p.getZ(W) === p.getZ(0)) W++;
      yield* roadsCutSteps(p.array, W, p.count / W, null, U);
      yield;
      geo.computeVertexNormals();
      yield;
    }
function* laGroundPieceSteps(ext) {
      const gx0 = ext.minX - 304, gx1 = ext.maxX + 60, gz0 = ext.minZ - 60, gz1 = ext.maxZ + 60, step = 4.83;
      const span = [ext.minZ - LA_SOUTH_REACH, ext.maxZ + LA_SOUTH_REACH], skL = LA_SOUTH_REACH - 60, skN = Math.ceil(skL / 16);
      const seaW = laSheet(LA_PLAN.shore, 0).x - 890, sz = ext.maxZ - ext.minZ;
      const town = yield* laGroundGeometrySteps(gx0, gx1, gz0, gz1, step, 160, span);
      yield* laGroundUnderStreets(town);
      // (the skirts and the seabed are cut the same way)
      const cut = function* (geo) { laGroundSunk(geo); yield; return geo; };
      yield* cut(town);
      return [
        { name: 'la-ground', geo: town },
        { name: 'la-ground-skirt', geo: yield* cut(yield* laGroundGeometrySteps(gx0, gx1, gz1, gz1 + skL, step, skN, span)) },
        { name: 'la-ground-skirt-n', geo: yield* cut(yield* laGroundGeometrySteps(gx0, gx1, gz0 - skL, gz0, step, skN, span)) },
        { name: 'la-ground-seabed', geo: yield* cut(yield* laGroundGeometrySteps(seaW, gx0, span[0], span[1], 40, Math.ceil((sz + 2 * LA_SOUTH_REACH) / 40))) }
      ];
    }
// How far the surf runs along the coast (z): 60 past the map's north end, LA_SOUTH_REACH past its south end
function laSurfSpan(ext) { return { zN: ext.minZ - 60, zS: ext.maxZ + LA_SOUTH_REACH }; }

// --- The world ----------------------------------------------------------------------------------------
// In steps (each a few milliseconds; the longest are listed by scripts/la-entry-probe.cjs), so that the trip can build
// it over many frames behind the tunnel's black (js/latrip.js laSceneEnterSteps); laBuildWorld() builds it in one go.
// Nothing of it is in the scene until it is whole.
function laBuildWorld() { return laRunAll(laBuildWorldSteps()); }
function* laBuildWorldSteps() {
      if (typeof laInteriorList !== 'undefined') laInteriorList.length = 0;   // (left by a build that was called off)
      laMaterials();
      const group = new THREE.Group();
      group.name = 'la-world';
      group.position.set(LA_ORIGIN.x, 0, LA_ORIGIN.z);
      const floors = new THREE.Group();
      floors.name = 'la-floors';
      floors.position.copy(group.position);
      const W = { group, floors, parts: {}, ground: laGroundWorld, lights: [], ticks: [], plantLater: typeof laPlantAll === 'function' ? { palms: [], brush: [] } : null };
      const ext = { minX: laSheet(0, 0).x, maxX: laSheet(2000, 0).x, minZ: laSheet(0, 0).z, maxZ: laSheet(0, 1493).z };
      W.bounds = { minX: LA_ORIGIN.x + ext.minX, maxX: LA_ORIGIN.x + ext.maxX, minZ: LA_ORIGIN.z + ext.minZ, maxZ: LA_ORIGIN.z + ext.maxZ };
      W.buildTimes = {};
      yield W;   // (the first step hands out W, so a build called off half way can be thrown away)
      yield* laBuildGround(W, ext);
      yield* laBuildStation(W);
      // more of LA (js/lacity.js and the rest), each in its own function
      // (a builder may be a generator: it yields between its own parts)
      for (const fn of (typeof LA_BUILDERS !== 'undefined' ? LA_BUILDERS : [])) {
        const t0 = performance.now();
        try { const more = fn(W); if (more && typeof more.next === 'function') yield* more; } catch (e) { console.warn('LA build', fn.name, e); }
        W.buildTimes[fn.name] = Math.round(performance.now() - t0);
        yield true;   // (true: the next one is long, it starts in a fresh frame)
      }
      if (typeof laFinishInteriors === 'function') try { yield* laFinishInteriors(W); } catch (e) { console.warn('LA interiors', e); }
      // whatever no detailed builder has done yet stands as a plain massing
      if (typeof laBuildMassings === 'function') try { laBuildMassings(W); } catch (e) { console.warn('LA massings', e); }
      yield;
      if (typeof laPlantAll === 'function') try { laPlantAll(W); } catch (e) { console.warn('LA plants', e); }
      yield;
      yield* laDressAllSteps(W);
      if (typeof laFrRooms === 'function') try { yield* laFrRooms(W); } catch (e) { console.warn('LA rooms', e); }   // (the shops lit from inside, js/lafronts.js)
      try { yield* laSolidPieces(W); } catch (e) { console.warn('LA solid pieces', e); }
      try { yield* laTownJoin(W); } catch (e) { console.warn('LA town join', e); }
      try { laDrawOrder(W); } catch (e) { console.warn('LA draw order', e); }
      // the waves he rides, south of the pier (js/lasurf.js); last, so that nobody settles, joins or measures them: their shape is made on the graphics card
      if (typeof laBuildSurf === 'function') try { laBuildSurf(W, W.parts.sea); } catch (e) { console.warn('LA surf', e); }
      yield;
      // lamps, string lights and windows glow after dark: from the sky, as the home windows do (look.js
      // lookUpdateWindows: night, and the dusk of the evening more than the morning's), so a dark winter
      // afternoon or a storm lights them too; his clock only where the sky state is missing
      let nextNight = 0;
      W.ticks.push(t => {
        if (t < nextNight) return;
        nextNight = t + 1;
        let night;
        if (typeof SKY_STATE !== 'undefined' && Number.isFinite(SKY_STATE.night)) {
          const S = SKY_STATE;
          night = Math.min(1, Math.max(S.night, (S.dusk || 0) * (S.hour > 12 ? 0.7 : 0.2), (S.overcast || 0) * 0.35));
        } else {
          const h = typeof worldNow === 'function' ? worldNow().hour : 12;
          night = h < 6 || h > 20 ? 1 : h < 7.5 ? (7.5 - h) / 1.5 : h > 18.5 ? (h - 18.5) / 1.5 : 0;
        }
        (W.nightMats || []).forEach(n => { n.mat[n.prop || 'emissiveIntensity'] = n.on * night + (n.day || 0) * (1 - night); });
      });
      return W;
    }

// What is drawn first hides what comes after it, and what is hidden is not worked out. By itself three.js draws one material after the other:
// in the arcade the streets, the town's walls and the hall's bare floor were painted whole, and then the hall and its carpet over them (BUG-790:
// 40 % of the picture's time). So the big things, which mostly lie behind, come after the small ones, the biggest last; then the brush (5e4,
// js/laland.js) and the ground (1e5). Only as long as they are solid: what fades before the lens is drawn among the clear things as ever
const LA_ORDER = { FROM: 1e4, WIDE: 40, UNDER: 1e3 };
function laDrawLate(o, order) {
      if (o.renderOrder !== 0) return false;
      let set = order; Object.defineProperty(o, 'renderOrder', { configurable: true, enumerable: true, get() { const m = this.material; return set === order && (Array.isArray(m) || m.transparent) ? 0 : set; }, set(v) { set = v; } });
      // (and it loses where something lies exactly level with it, as when it was drawn first)
      const before = o.onBeforeRender, after = o.onAfterRender; let was = null;
      o.onBeforeRender = function (r, s, c, g, m) { before.apply(this, arguments); was = m.depthFunc; if (was === THREE.LessEqualDepth && !m.transparent) m.depthFunc = THREE.LessDepth; };
      o.onAfterRender = function (r, s, c, g, m) { m.depthFunc = was; after.apply(this, arguments); };
      return true;
    }
function laDrawOrder(W) {
      let n = 0; W.group.updateMatrixWorld(true);
      W.group.traverse(o => {
        if (!o.isMesh || o.isInstancedMesh || o.isBatchedMesh || o.isSkinnedMesh || Array.isArray(o.material) || o.material.transparent || o.userData.solidKept) return;
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        const r = o.geometry.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis(); if (r > LA_ORDER.WIDE && laDrawLate(o, LA_ORDER.FROM + r)) n++;
      });
      // (the arcade's own floor under its carpet)
      if (W.arcade && W.arcade.g) W.arcade.g.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material) && !o.material.transparent && o.material.userData.finish === 'floor' && laDrawLate(o, LA_ORDER.UNDER)) n++; });
      return n;
    }

// What is joined over half the town (the pier's rails, the hedges on the boulevard, the studio's walls) is wider than js/solid.js takes a thing
// (SOLID.WIDE): 84 shapes were in nobody's way (BUG-421). Their faces once more in pieces of LA_SOLID_TILE, never drawn (solidKept: there all the same)
const LA_SOLID_TILE = 48, LA_SOLID_GROUND = /^la-ground/;
function* laSolidPieces(W) {
      W.group.updateMatrixWorld(true);
      const box = new THREE.Box3(), wide = [], m = new THREE.Matrix4(), T = LA_SOLID_TILE, sets = new Map(), seen = new Map();
      W.group.traverse(o => {
        if (!o.isMesh || o.isInstancedMesh || LA_SOLID_GROUND.test(o.name) || !o.geometry || typeof solidThing !== 'function' || !solidThing(o)) return;
        const g = o.geometry;
        if (!g.boundingBox) g.computeBoundingBox();
        box.copy(g.boundingBox).applyMatrix4(o.matrixWorld);
        if (Math.max(box.max.x - box.min.x, box.max.z - box.min.z) > SOLID.WIDE && !(/Plane|Circle|Shape/.test(g.type) || o.userData.solidWide)) wide.push(o);
      });
      let n = 0;
      const put = (part, mat, t) => {   // (cut in two at its longest side until it fits)
        const x = [t[0], t[3], t[6]], z = [t[2], t[5], t[8]], w = Math.max(Math.max(...x) - Math.min(...x), Math.max(...z) - Math.min(...z));
        if (w > T) {
          let a = 0, far = -1;
          for (let i = 0; i < 3; i++) { const j = (i + 1) % 3, d = Math.hypot(t[i * 3] - t[j * 3], t[i * 3 + 1] - t[j * 3 + 1], t[i * 3 + 2] - t[j * 3 + 2]); if (d > far) { far = d; a = i; } }
          const P = i => t.slice(i * 3, i * 3 + 3), A = P(a), B = P((a + 1) % 3), C = P((a + 2) % 3), M = A.map((v, i) => (v + B[i]) / 2);
          put(part, mat, [...A, ...M, ...C]); put(part, mat, [...M, ...B, ...C]); return;
        }
        const cx = (x[0] + x[1] + x[2]) / 3, cz = (z[0] + z[1] + z[2]) / 3, lo = Math.min(t[1], t[4], t[7]), hi = Math.max(t[1], t[4], t[7]);
        // (paving, and the trees' crowns over his head, are left out. Every face of a square metre is asked about the same ground)
        const gk = Math.round(cx / 2) * 10007 + Math.round(cz / 2); let y = seen.get(gk);
        if (y === undefined) seen.set(gk, y = laGroundLocal(cx, cz));
        if ((hi < y + 0.3 && lo > y - 1) || (part.name === 'la-trees' && lo > y + 2.4)) return;
        const k = part.id + ':' + Math.floor(cx / T) + ':' + Math.floor(cz / T);
        let S = sets.get(k); if (!S) sets.set(k, S = { part, mat, p: [] });
        for (const v of t) S.p.push(v);
      };
      const inv = new THREE.Matrix4().copy(W.group.matrixWorld).invert(), v = new THREE.Vector3();
      for (const o of wide) {
        let part = o; while (part.parent && part.parent !== W.group) part = part.parent;
        if (part === o) part = W.group;
        const pos = o.geometry.attributes.position, ix = o.geometry.index, all = ix ? ix.count : pos.count;
        m.multiplyMatrices(inv, o.matrixWorld);
        for (let i = 0; i + 2 < all; i += 3) {
          const t = [];
          for (let j = 0; j < 3; j++) { v.fromBufferAttribute(pos, ix ? ix.getX(i + j) : i + j).applyMatrix4(m); t.push(v.x, v.y, v.z); }
          put(part, o.material, t);
          if (++n % 1500 === 0) yield;
        }
      }
      W.solidPieces = [];
      for (const S of sets.values()) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(S.p), 3));
        g.computeBoundingBox(); g.computeBoundingSphere();
        const q = new THREE.Mesh(g, S.mat);
        q.name = 'la-solid'; q.visible = false; q.userData = { solidKept: true, laKeep: true, noShadow: true, keloStandIn: true };   // (keloStandIn: not in the follow view's lists, js/explore.js)
        if (S.part !== W.group) q.applyMatrix4(m.copy(S.part.matrixWorld).invert().multiply(W.group.matrixWorld));
        q.updateMatrix(); q.matrixAutoUpdate = false;
        S.part.add(q); W.solidPieces.push(q);
      }
      W.solidWideCount = wide.length;
    }

function laWorldDispose(W) { laRunAll(laWorldDisposeSteps(W)); }
function* laWorldDisposeSteps(W) {
      if (W.group.parent) W.group.parent.remove(W.group);
      if (W.floors.parent) W.floors.parent.remove(W.floors);
      if (typeof shaderWarmForget === 'function') shaderWarmForget(W.group, W.floors);   // (none of it is prepared for drawing any more)
      const shared = new Set(Object.values(laMaterials()).concat(Object.values(laTrainMaterials())));
      if (typeof laLookTreeMats !== 'undefined') laLookTreeMats.forEach(m => shared.add(m));
      const drop = o => {
        // (crowd people share their meshes and materials, but each clone has its own skeleton: its bone texture goes,
        // and a copy dressed in its own colours has its own material, which goes too: js/lacrowd.js laDressCopy)
        if (o.userData && o.userData.laShared) { o.traverse(c => { if (c.isSkinnedMesh && c.skeleton) c.skeleton.dispose(); if (c.userData.laOwnMaterial) c.material.dispose(); }); return; }
        if (o.geometry) o.geometry.dispose();
        if (o.isInstancedMesh || o.isBatchedMesh) o.dispose();   // (where its copies stand: a buffer of its own on the graphics card)
        const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
        mats.forEach(m => { if (!shared.has(m) && !(m.userData.surfaceKey && m.userData.keepLook)) { if (m.map) m.map.dispose(); if (m.emissiveMap) m.emissiveMap.dispose(); m.dispose(); } });
        o.children.forEach(drop);
      };
      if (W.crowd && W.crowd.people) W.crowd.people.forEach(p => { if (p.server && !p.root.parent) W.group.add(p.root); });   // (those out of the scene for being far off, js/lacrowd.js)
      for (const root of [W.group, W.floors]) for (const part of root.children) { drop(part); yield; }
      if (typeof laMatCanon !== 'undefined') laMatCanon.clear(); laPaintedWalls.clear();
      if (typeof laCrowdNearList !== 'undefined') { laCrowdNearList.length = 0; laCrowdGrid.clear(); }   // (kept between frames: its people are gone)
      if (typeof W.dispose === 'function') try { W.dispose(); } catch (e) {}
    }

// The ground: one height-field mesh over the whole map (vertex colours: street grey, sand, hill grass),
// and the sea
// The town's ground is one mesh for whoever stands on it or looks for it, drawn in tiles: those out of the picture cost nothing (BUG-790)
const LA_GROUND_TILES = [4, 4];
function laGroundTiles(W, whole) {
      const G = whole.geometry, I = G.index, P = G.attributes.position; if (!I || typeof LaUndrawn !== 'function' || typeof camera === 'undefined') return;
      if (!G.boundingBox) G.computeBoundingBox(); const B = G.boundingBox, [nx, nz] = LA_GROUND_TILES, lists = Array.from({ length: nx * nz }, () => []);
      for (let i = 0; i < I.count; i += 3) {
        const a = I.getX(i), b = I.getX(i + 1), c = I.getX(i + 2), at = (g, lo, hi, n) => Math.max(0, Math.min(n - 1, Math.floor((g / 3 - lo) / (hi - lo) * n)));
        lists[at(P.getZ(a) + P.getZ(b) + P.getZ(c), B.min.z, B.max.z, nz) * nx + at(P.getX(a) + P.getX(b) + P.getX(c), B.min.x, B.max.x, nx)].push(a, b, c);
      }
      for (const list of lists) {
        if (!list.length) continue;
        const g = new THREE.BufferGeometry(); for (const k in G.attributes) g.setAttribute(k, G.attributes[k]);   // (the same points, not a copy)
        g.setIndex(list); const box = new THREE.Box3(), v = new THREE.Vector3(); for (const i of list) box.expandByPoint(v.fromBufferAttribute(P, i));
        g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
        const m = new THREE.Mesh(g, whole.material); m.name = 'la-ground-tile'; m.receiveShadow = true; m.renderOrder = whole.renderOrder; m.raycast = () => {};
        Object.assign(m.userData, { laKeep: true, solidPass: 'the ground as drawn (la-ground)' }); W.group.add(m);
      }
      const L = new LaUndrawn(); L.mask = whole.layers.mask; whole.layers = L;
    }
function* laBuildGround(W, ext) {
      const M = laMaterials();
      const sz = ext.maxZ - ext.minZ, cz = (ext.minZ + ext.maxZ) / 2;
      const groundPieces = yield* laGroundPieceSteps(ext);
      yield;
      const norMap = laPbrCache['rock_face_03_nor_gl'] || (typeof finishTexture === 'function' ? finishTexture('stone') : null);
      const rghMap = laPbrCache['rock_face_03_rough'] || null;
      // the home terrain shader (js/lalook.js): dirt patches, scree and rock up the hills, sand and wet sand,
      // strata, moss, cloud shadows, long terrain shadows; the plain material where it is missing
      const gMat = (typeof laLookTerrain === 'function' && laLookTerrain(W)) || new THREE.MeshStandardMaterial({
        vertexColors: true, roughness: 0.92, metalness: 0,
        normalMap: laPbrCache['rock_face_03_nor_gl'] || null,
        normalScale: new THREE.Vector2(0.45, 0.45),
        bumpMap: !laPbrCache['rock_face_03_nor_gl'] ? norMap : null,
        bumpScale: 0.04,
        roughnessMap: rghMap
      });
      gMat.depthFunc = THREE.LessDepth;   // (drawn last it must still lose where something lies exactly level with it, as when it was drawn first)
      groundPieces.forEach(({ name, geo }) => {
        const m = new THREE.Mesh(geo, gMat);
        m.receiveShadow = true;
        m.name = name;
        m.renderOrder = 1e5;   // (after everything that stands on it, only the sky later: the ground under houses, pier and cars is never worked out)
        if (name === 'la-ground' && gMat.userData.laLook) m.userData.fx = 'LA ground blend';
        W.group.add(m);
        if (name === 'la-ground') laGroundTiles(W, m);
      });
      yield;
      // the Pacific with animated wave ripples & shoreline surf
      // (the home water shader with LA's own depth map: reflections, sun glitter, shore foam, rain rings; js/lalook.js)
      const seaMat = (typeof laLookSeaMaterial === 'function' && laLookSeaMaterial(W)) || M.sea;
      const sea = new THREE.Mesh(laSeaGeometry(laSeaOutline(ext)), seaMat);
      if (seaMat !== M.sea) sea.userData.fx = 'LA sea (reflections, glitter)';
      yield;
      sea.userData.outline = laSeaOutline(ext);
      sea.position.y = LA_SEA_Y;
      sea.receiveShadow = true;
      sea.name = 'la-sea';
      W.group.add(sea);
      W.parts.sea = sea;
      // the surf along the waterline (laShorePx): foam, a second fainter line out at sea, the wet sand (swash);
      // a straight piece north of the coast's bend, a diagonal one south of it, each moving to and from the beach
      const foamMat = new THREE.MeshBasicMaterial({ color: 0xf0f9ff, transparent: true, opacity: 0.42, depthWrite: false });
      const foam2Mat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.25, depthWrite: false });
      const swashMat = new THREE.MeshStandardMaterial({
        color: 0x9c8454, roughness: 0.16, metalness: 0.12, envMapIntensity: 1.35,
        transparent: true, opacity: 0.45, depthWrite: false,
        // (flat at the sea's height while the sand under it slopes as little as 0.006 a unit south of the pier: drawn
        // pulled toward the eye, so it wins over the sand where they meet rather than flickering with it)
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
      });
      if (typeof materialReflections === 'function') swashMat.envMap = materialReflections();
      const zPivot = laSheet(0, LA_COAST.pivotPy).z, { zN, zS } = laSurfSpan(ext);
      const pieces = [[zN, zPivot], [zPivot, zS]].map(([z0, z1]) => {
        const a = { x: laBeachEdge(z0 + 0.01), z: z0 }, b = { x: laBeachEdge(z1 - 0.01), z: z1 }, l = Math.hypot(b.x - a.x, b.z - a.z);
        // (nx, nz: the way to the beach, square to the waterline)
        return { a, b, l, yaw: Math.atan2(b.x - a.x, b.z - a.z), nx: (b.z - a.z) / l, nz: -(b.x - a.x) / l };
      });
      const strips = [];
      const strip = (w, mat, off, y, amp, ph) => pieces.forEach(pc => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, pc.l + 2).rotateX(-Math.PI / 2), mat);
        m.rotation.y = pc.yaw;
        const bx = (pc.a.x + pc.b.x) / 2 + pc.nx * off, bz = (pc.a.z + pc.b.z) / 2 + pc.nz * off;
        m.position.set(bx, y, bz);
        m.name = 'la-surf-foam';
        W.group.add(m);
        strips.push({ m, bx, bz, nx: pc.nx, nz: pc.nz, amp, ph, foam: mat !== swashMat });
      });
      strip(3.2, foamMat, 1.1, LA_SEA_Y + 0.03, 0.85, 0);
      strip(1.8, foam2Mat, -2.4, LA_SEA_Y + 0.025, 0.65, 1.8);
      strip(5.5, swashMat, 3.6, LA_SEA_Y + 0.035, 0, 0);
      // (the home water shader draws its own shore foam and lapping line: the foam strips go, the wet sand stays)
      if (seaMat !== M.sea) strips.forEach(q => { if (q.foam) q.m.visible = false; });
      W.ticks.push((t, dt) => {
        if (M.sea && M.sea.normalMap) {
          M.sea.normalMap.offset.x = (M.sea.normalMap.offset.x + dt * 0.035) % 1;
          M.sea.normalMap.offset.y = (M.sea.normalMap.offset.y + dt * 0.022) % 1;
        }
        const wave = Math.sin(t * 1.15);
        const wave2 = Math.sin(t * 1.15 + 1.8);
        for (let i = 0; i < strips.length; i++) { const q = strips[i], w = Math.sin(t * 1.15 + q.ph) * q.amp; q.m.position.x = q.bx + q.nx * w; q.m.position.z = q.bz + q.nz * w; }
        foamMat.opacity = 0.28 + (wave * 0.5 + 0.5) * 0.26;
        foam2Mat.opacity = 0.14 + (wave2 * 0.5 + 0.5) * 0.22;
        swashMat.opacity = 0.34 + (1 - (wave * 0.5 + 0.5)) * 0.22;
        // (wet streets and puddles in the rain: js/lalook.js laLookWetFrame, from the weather's own wetShown)
      });
    }

// --- LA Station (C-104): the line in its cutting from the tunnel portal, two platform tracks, the
// side platform by the transit hall and the island platform; the hall opens west onto the street -----
function* laBuildStation(W) {
      const M = laMaterials(), TM = laTrainMaterials(), P = LA_PLAN.station, g = new THREE.Group();
      g.name = 'la-station';
      const F = W.floors;
      const S = (px, py) => laSheet(px, py);
      const y0 = S(0, P.y0).z, y1 = S(0, P.y1).z, len = y1 - y0, cz = (y0 + y1) / 2;
      const ax = S(P.trackA, 0).x, bx = S(P.trackB, 0).x;
      // The line: from inside the tunnel (south-east) up the cutting into the station, and on north
      const linePx = [];
      for (let py = LA_PLAN.portal.py + 220; py >= P.y0 - 40; py -= 6) linePx.push([laTrackCx(py), py]);
      const lineLocal = linePx.map(([px, py]) => ({ ...S(px, py), y: laRailYAt(py) }));
      const lineWorld = lineLocal.map(p => laW(p.x, p.z, p.y));
      W.line = laMakePath(lineWorld);
      // the line's track (ballast, sleepers, rails), and track B through the station
      const lay = function* (pts) {
        const path = laMakePath(pts);
        for (let s = 0; s < path.len; s += 1.0) {
          if (s % 60 === 59) yield;
          const p = laPathAt(path, s);
          laBox(g, 0.4, 0.16, 4.0, M.sleeper, p.x, p.y - 0.22, p.z, { ry: p.yaw + Math.PI / 2, shadow: false });
        }
        for (let i = 1; i < path.pts.length; i++) {
          if (i % 20 === 0) yield;
          const a = path.pts[i - 1], b = path.pts[i], l = Math.hypot(b.x - a.x, b.z - a.z) + 0.05, yaw = Math.atan2(-(b.z - a.z), b.x - a.x);
          const my = (a.y + b.y) / 2, pitch = Math.atan2(b.y - a.y, l);
          laBox(g, l, 0.3, 4.6, M.ballast, (a.x + b.x) / 2, my - 0.45, (a.z + b.z) / 2, { ry: yaw, rz: pitch, shadow: false });
          [-1, 1].forEach(sd => {
            const ox = Math.sin(yaw) * sd * 1.15, oz = Math.cos(yaw) * sd * 1.15;
            const r = laBox(g, l, 0.16, 0.12, M.rail, (a.x + b.x) / 2 + ox, my - 0.08, (a.z + b.z) / 2 + oz, { ry: yaw, shadow: false });
            r.rotation.set(0, yaw, pitch);
          });
        }
      };
      yield* lay(lineLocal);
      // tracks B, C and D: from buffer stops at the north end, through the station, fanning in to the line
      // south of it (they join it at the portal)
      for (const x0 of [P.trackB, P.trackC, P.trackD]) {
        const pts = [];
        for (let py = P.y0 - 6; py <= LA_PLAN.portal.py; py += 6) pts.push({ ...S(laTrackCx(py, x0), py), y: laRailYAt(py) });
        yield* lay(pts);
        const bs = S(x0, P.y0 - 6);
        laBox(g, 3.4, 1.0, 0.8, M.yellow, bs.x, LA_RAIL_Y + 0.4, bs.z - 0.3);
        laBox(g, 0.5, 0.5, 0.3, M.dark, bs.x - 1.1, LA_RAIL_Y + 0.75, bs.z + 0.2, { shadow: false });
        laBox(g, 0.5, 0.5, 0.3, M.dark, bs.x + 1.1, LA_RAIL_Y + 0.75, bs.z + 0.2, { shadow: false });
      }
      yield;
      // the cutting's retaining walls: west of track A south of the platforms, east of track D all along; on
      // top of each a 3 m concrete service strip and a 1.2 m safety fence (the strip also covers the ground
      // mesh's steps where it meets the cutting's slanting edge)
      for (let py = P.y0 - 12; py < LA_PLAN.portal.py; py += 6) {
        yield;
        const py2 = Math.min(LA_PLAN.portal.py, py + 6);
        [[P.trackA, 1], [P.trackD, -1]].forEach(([x0, sd]) => {
          if (x0 === P.trackA && py < P.y1 + 2) return;
          const a = S(laTrackCx(py, x0), py), b = S(laTrackCx(py2, x0), py2);
          const l = Math.hypot(b.x - a.x, b.z - a.z) + 0.1, yaw = Math.atan2(-(b.z - a.z), b.x - a.x);
          const top = 0.4, bot = Math.min(laRailYAt(py), laRailYAt(py2)) - 0.6, h = top - bot, mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
          const off = k => [Math.sin(yaw) * sd * k, Math.cos(yaw) * sd * k];
          const [ox, oz] = off(8.6 * LA_K + 0.1), [sx2, sz2] = off(8.6 * LA_K + 0.3 + 4.5), [fx, fz] = off(8.6 * LA_K + 0.15);
          laBox(g, l, h, 0.4, M.castWall, mx + ox, bot + h / 2, mz + oz, { ry: yaw });
          laBox(g, l, 0.12, 9.0, laFloor('concrete', { size: null, color: 0xaaa69d }), mx + sx2, 0.36, mz + sz2, { ry: yaw, shadow: false });
          laBox(g, l, 0.06, 0.06, M.steel, mx + fx, 1.95, mz + fz, { ry: yaw, shadow: false });
          laBox(g, 0.08, 1.6, 0.08, M.steel, mx + fx, 1.2, mz + fz, { shadow: false });
        });
      }
      // the wall across the north end of tracks B to D (track A runs on north)
      {
        const a = S(P.trackA + 8.6, P.y0 - 12), b = S(P.trackD + 8.6, P.y0 - 12), h = 0.4 - (LA_RAIL_Y - 0.6);
        laBox(g, b.x - a.x, h, 0.4, M.castWall, (a.x + b.x) / 2, 0.4 - h / 2, a.z);
        laBox(g, b.x - a.x, 0.06, 0.06, M.steel, (a.x + b.x) / 2, 1.95, a.z - 0.05, { shadow: false });
      }
      yield;
      const por = S(LA_PLAN.portal.px, LA_PLAN.portal.py), porY = LA_PORTAL_RAIL_Y;
      const head = new THREE.Group();
      head.name = 'la-tunnel-portal';
      head.position.set(por.x, 0, por.z);
      const dirA = laPathAt(laMakePath(lineLocal), 0), dirYaw = dirA.yaw;
      head.rotation.y = dirYaw + Math.PI / 2;
      // Hollow portal opening: 6.4 u (4.0 m) wide x 6.4 u (4.0 m) tall above rail top (clears 4.64 u x 5.61 u train).
      // In head-local frame (head.rotation.y = PI for northbound tracks), +z faces north (LA Station) and -z goes into the tunnel.
      const openHalfW = 3.2, openTopY = porY + 6.4, headTopY = 2.8, pierBotY = porY - 0.6;
      const pierW = 4.2, pierH = headTopY - pierBotY, pierMidY = (headTopY + pierBotY) / 2;
      const lintelH = headTopY - openTopY, lintelMidY = (headTopY + openTopY) / 2;
      [-1, 1].forEach(sd => {
        laBox(head, pierW, pierH, 1.6, M.castWall, sd * (openHalfW + pierW / 2), pierMidY, 0);
        laBox(head, 0.14, openTopY - pierBotY, 1.66, M.steel, sd * (openHalfW + 0.07), (openTopY + pierBotY) / 2, 0, { shadow: false });
      });
      laBox(head, (openHalfW + pierW) * 2, lintelH, 1.6, M.castWall, 0, lintelMidY, 0);
      laBox(head, openHalfW * 2 + 0.28, 0.16, 1.66, M.steel, 0, openTopY + 0.08, 0, { shadow: false });
      laBox(head, 15.2, 0.5, 2.2, M.concrete, 0, headTopY + 0.25, 0);
      yield;
      // Sign and amber warning beacons on the north (+z) portal face visible from LA Station and approaching trains
      const tsign = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 0.9), new THREE.MeshBasicMaterial({ map: laSignTexture('VALLEY TUNNEL', { bg: '#334155', font: 'bold 54px Inter, Arial, sans-serif' }) }));
      tsign.position.set(0, 1.4, 0.83);
      tsign.rotation.y = 0;
      head.add(tsign);
      const tunWarn = laPolNightMat(W, { color: 0x451a03, emissive: 0xf59e0b, on: 2.2, day: 0.2 });
      [-4.6, 4.6].forEach(wx => laCyl(head, 0.2, 0.2, 0.16, tunWarn, wx, 2.1, 0.85, 10, { rx: Math.PI / 2, shadow: false }));
      // Hollow dark tunnel bore extending south (-z) behind the portal, capped at its far end and buried beneath embankment cover
      const tun = laMakePath(lineLocal.filter(p => p.z >= por.z - 1));
      const tunLen = Math.max(40, tun.len + 4);
      const tunMidZ = -0.8 - tunLen / 2;
      const boreH = openTopY - pierBotY, boreMidY = (openTopY + pierBotY) / 2;
      [-1, 1].forEach(sd => laBox(head, 0.5, boreH + 0.6, tunLen, M.dark, sd * (openHalfW + 0.25), boreMidY, tunMidZ, { shadow: false }));
      laBox(head, openHalfW * 2 + 1.0, 0.5, tunLen, M.dark, 0, openTopY + 0.25, tunMidZ, { shadow: false });
      laBox(head, openHalfW * 2 + 1.0, 0.4, tunLen, M.dark, 0, pierBotY - 0.1, tunMidZ, { shadow: false });
      laBox(head, openHalfW * 2 + 1.0, boreH + 0.8, 0.6, M.dark, 0, boreMidY, -0.8 - tunLen, { shadow: false });
      // Ground/embankment deck over the buried tunnel flush with the cutting service strips (y = 0.42)
      laBox(head, 26.0, 0.8, tunLen, M.concrete, 0, 0.02, tunMidZ, { shadow: false });
      [-1, 1].forEach(sd => laBox(head, 9.2, 0.42 - pierBotY, tunLen, M.concreteDark, sd * (openHalfW + 0.5 + 4.6), (0.42 + pierBotY) / 2, tunMidZ, { shadow: false }));
      g.add(head);
      // Platforms: the side platform by the hall (west of track A) and the island between A and B
      yield;
      const PY = LA_PLATFORM_Y, base = LA_RAIL_Y - 0.5;
      const plat = (x0, x1) => {
        const w = x1 - x0, x = (x0 + x1) / 2;
        laBox(g, w, PY - base, len, laFloor('concrete', { color: 0xaaa69d }, x - w / 2, cz - len / 2), x, (PY + base) / 2, cz);
        const f = laBox(F, w, 0.1, len, M.proxy, x, PY - 0.05, cz, { shadow: false });
        return { x0, x1, x };
      };
      const side = plat(S(P.platformW[0], 0).x, ax - LA_CAR.w / 2 - 0.12);
      const island = plat(ax + LA_CAR.w / 2 + 0.12, bx - LA_CAR.w / 2 - 0.12);
      yield;
      // yellow edge lines and tactile strips
      [[side.x1 - 0.35], [island.x0 + 0.35], [island.x1 - 0.35]].forEach(([x]) => laBox(g, 0.3, 0.02, len, M.yellow, x, PY + 0.01, cz, { shadow: false }));
      // canopies over both platforms, on steel columns, with night-lit strip lights
      const platLamp = laPolNightMat(W, { color: 0xfff8e6, emissive: 0xffe4a8, on: 1.8, day: 0.15 });
      [side, island].forEach((p, k) => {
        const w = p.x1 - p.x0 + 1.4;
        laBox(g, w, 0.25, len - 4, M.canopy, p.x, PY + 5.4, cz);
        laBox(g, w - 0.8, 0.06, len - 6, M.white, p.x, PY + 5.25, cz, { shadow: false });
        laBox(g, 0.28, 0.05, len - 8, platLamp, p.x, PY + 5.2, cz, { shadow: false });
        for (let z = y0 + 5; z < y1 - 3; z += 9) laCyl(g, 0.16, 0.16, 5.3, M.steel, p.x + (k ? 0 : -0.6), PY + 2.65, z, 10);
        // benches & waste bins
        for (let z = y0 + 9.5; z < y1 - 6; z += 18) {
          const bx = p.x - 0.4 + (k ? 0.4 : 0);
          laBox(g, 0.6, 0.08, 2.4, M.steel, bx, PY + 0.69, z);
          laBox(g, 0.5, 0.65, 0.12, M.steel, bx, PY + 0.33, z);
          laCyl(g, 0.4, 0.36, 1.5, M.concreteDark, bx, PY + 0.75, z + 2.2, 10);   // a waste bin 0.94 m tall, 0.5 m across (was 0.53 m)
        }
        // safety railings at both ends of each platform
        [y0 + 0.5, y1 - 0.5].forEach(ez => {
          laBox(g, p.x1 - p.x0 - 0.4, 0.08, 0.08, M.yellow, p.x, PY + 1.05, ez);
          [-0.35, 0, 0.35].forEach(rx => laBox(g, 0.08, 1.05, 0.08, M.steel, p.x + rx * (p.x1 - p.x0), PY + 0.52, ez));
        });
      });
      yield;
      // station signs and hanging track wayfinding signs on the canopy columns
      [side.x, island.x].forEach((x, k) => [cz - 10, cz + 10].forEach(z => {
        const s = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.7), new THREE.MeshBasicMaterial({ map: laSignTexture('LA STATION', { bg: '#1e3a5f' }) }));
        laSignBack(s, true);
        s.position.set(x + (k ? 0 : -0.6), PY + 3.6, z);
        s.rotation.y = Math.PI / 2;
        g.add(s);
      }));
      const trackSign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.65), new THREE.MeshBasicMaterial({ map: laSignTexture('TRACK 1 · VALLEY', { bg: '#0f172a', fg: '#fbbf24' }) }));
      laSignBack(trackSign, true);
      trackSign.position.set(side.x + 0.2, PY + 4.4, cz);
      trackSign.rotation.y = Math.PI / 2;
      g.add(trackSign);
      yield;
      // The transit hall: a glass-fronted hall west of the side platform, its floor level with it
      const hx0 = S(P.hall[0], 0).x, hx1 = side.x0, hz0 = S(0, P.hall[2]).z, hz1 = S(0, P.hall[3]).z;
      // (7.75 m high: the footbridge (js/labridge.js) comes in on a mezzanine 5.6 m up, at sheet y 1015)
      const hw = hx1 - hx0, hd = hz1 - hz0, hcx = (hx0 + hx1) / 2, hcz = (hz0 + hz1) / 2, HH = 12.4;
      const bz0 = S(0, 1015).z - 2.7, bz1 = S(0, 1015).z + 2.7, by0 = 9.0 - 0.7, by1 = 9.0 + 3.6;
      laBox(g, hw, PY + 0.28, hd, M.concrete, hcx, (PY - 0.32) / 2, hcz);
      yield* laHallInside(W, g, { x0: hx0, x1: hx1, z0: hz0, z1: hz1, cx: hcx, cz: hcz, H: HH }, PY, platLamp);
      laBox(F, hw, 0.1, hd, M.proxy, hcx, PY - 0.05, hcz, { shadow: false });
      laBox(g, hw + 1, 0.5, hd + 1, M.canopy, hcx, PY + HH, hcz);
      laPolRooftopUnits(g, hw, hd, PY + HH + 0.25, { cx: hcx, cz: hcz, count: 1 });
      yield;
      // its walls: glass with steel mullions, a doorway west (to the street) and east (to the platform)
      const doorW = 4.2;
      [hz0, hz1].forEach(z => {
        laBox(g, hw, HH, 0.25, M.stucco, hcx, PY + HH / 2, z);
      });
      [hx0, hx1].forEach((x, k) => {
        const segs = [[hz0, hcz - doorW / 2], [hcz + doorW / 2, hz1]];
        segs.forEach(([a, b]) => {
          // (the west wall stays open where the footbridge comes in)
          const gap = k === 0 && bz0 < b && bz1 > a ? [Math.max(a, bz0), Math.min(b, bz1)] : null;
          const pane = (z0, z1, y0, y1) => { if (z1 - z0 > 0.05 && y1 - y0 > 0.05) laBox(g, 0.2, y1 - y0, z1 - z0, M.glass, x, (y0 + y1) / 2, (z0 + z1) / 2, { shadow: false }); };
          if (gap) { pane(a, gap[0], PY, PY + HH); pane(gap[1], b, PY, PY + HH); pane(gap[0], gap[1], PY, by0); pane(gap[0], gap[1], by1, PY + HH); }
          else pane(a, b, PY, PY + HH);
          for (let z = a; z <= b + 0.01; z += 2.2) if (!gap || z < gap[0] - 0.1 || z > gap[1] + 0.1) laBox(g, 0.28, HH, 0.16, M.steel, x, PY + HH / 2, Math.min(b, z));
        });
        laBox(g, 0.3, HH - 3.6, doorW, M.steel, x, PY + 3.6 + (HH - 3.6) / 2, hcz);
      });
      // the hall's sign over the west door + sconces
      const hs = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.3), new THREE.MeshBasicMaterial({ map: laSignTexture('LA STATION', { bg: '#0f172a', fg: '#f8fafc', font: 'bold 76px Inter, Arial, sans-serif' }) }));
      hs.position.set(hx0 - 0.2, PY + HH - 1.2, hcz);
      hs.rotation.y = -Math.PI / 2;
      g.add(hs);
      [-doorW / 2 - 0.5, doorW / 2 + 0.5].forEach(dz => laPolSconce(W, g, hx0 - 0.15, PY + 3.2, hcz + dz, -Math.PI / 2));
      // steps down from the hall's west door to the street
      for (let i = 0; i < 2; i++) laBox(g, 1.2, 0.15, doorW + 2, laFloor('concrete', { size: null, color: 0xaaa69d }), hx0 - 0.6 - i * 1.2, PY - 0.15 * (i + 1) + 0.075, hcz);
      laBox(F, 2.6, 0.1, doorW + 2, M.proxy, hx0 - 1.2, PY / 2 - 0.05, hcz, { shadow: false, rz: 0 });
      // the ticket machines and departure board inside the hall
      const tm = { x: hcx + 1.5, y: PY, z: hz0 + 1.2, rotY: 0 };
      laBuildTicketMachine(g, tm);
      laBuildTicketMachine(g, { x: hcx - 1.5, y: PY, z: hz0 + 1.2, rotY: 0 });
      const board = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.4), new THREE.MeshBasicMaterial({ map: laSignTexture('VALLEY  ·  PLATFORM 1  ·  ON TIME', { bg: '#0a0a0a', fg: '#ffb020', w: 1024, h: 192, font: 'bold 64px Inter, Arial, sans-serif' }) }));
      board.position.set(hcx, PY + 4.6, hz1 - 0.2);
      board.rotation.y = Math.PI;
      g.add(board);
      yield;
      yield* laMergeStaticSteps(g);
      W.group.add(g);
      // What the trip needs (world points)
      const tmW = laW(tm.x, tm.z, PY);
      const ticketMachine = { x: tmW.x, y: PY, z: tmW.z, rotY: 0, stand: { x: tmW.x, z: tmW.z + 0.85, faceY: Math.PI }, screen: { x: tmW.x, y: PY + 1.5, z: tmW.z + 0.34 }, slot: { x: tmW.x + 0.18, y: PY + 1.08, z: tmW.z + 0.36 } };
      const stopZ = cz;
      let stopS = 0, bd = Infinity, portalS = 0, pbd = Infinity;
      for (let s = 0; s <= W.line.len; s += 0.5) {
        const p = laPathAt(W.line, s);
        const d = Math.abs(p.z - (LA_ORIGIN.z + stopZ)) + Math.abs(p.x - (LA_ORIGIN.x + ax)) * 0.2;
        if (d < bd) { bd = d; stopS = s; }
        const pd = Math.abs(p.z - (LA_ORIGIN.z + por.z)) + Math.abs(p.x - (LA_ORIGIN.x + por.x)) * 0.2;
        if (pd < pbd) { pbd = pd; portalS = s; }
      }
      const T = 2 * LA_CAR.len + LA_CAR.gap;
      const waitL = { x: side.x1 - 1.6, z: cz };
      const street = laW(hx0 - 3.0, hcz, 0.15);
      W.station = {
        platformY: PY, stopS: stopS + T / 2, portalS,
        waitSpot: laW(waitL.x, waitL.z, PY),
        ticketMachine,
        hallDoorEast: laW(hx1 + 0.2, hcz, PY), hallDoorWest: laW(hx0 - 0.1, hcz, PY), street,
        // from getting off the train to the street outside, and back
        toPlaza: [laW(side.x1 - 2.2, hcz + 6, PY), laW(hx1 + 1.0, hcz, PY), laW(hcx, hcz, PY), laW(hx0 + 0.6, hcz, PY), laW(hx0 - 0.4, hcz, PY), laW(hx0 - 2.2, hcz, 0.15), street],
        fromPlaza: [laW(hx0 - 2.2, hcz, 0.15), laW(hx0 - 0.4, hcz, PY), laW(hcx, hcz + 2, PY)],
        toPlatform: [laW(hcx, hcz, PY), laW(hx1 - 0.6, hcz, PY), laW(hx1 + 1.2, hcz, PY), laW(waitL.x - 1.86, hcz - 2.5, PY)],   // (round the platform's bench: straight to the edge he walked with a leg in it)
        hall: { x0: hx0, x1: hx1, z0: hz0, z1: hz1, h: HH }
      };
      // (js/roomsight.js: its north and south walls and its roof are solid, the street's and the platform's sides glass)
      { const O = LA_ORIGIN, b = { x0: O.x + hx0, x1: O.x + hx1, z0: O.z + hz0, z1: O.z + hz1, y0: PY, y1: PY + HH }; (W.glassRooms = W.glassRooms || []).push({ key: 'hall', box: b, walls: [b.z0, b.z1].map(at => ({ axis: 'x', at, a: b.x0, b: b.x1, y0: b.y0, y1: b.y1, holes: [] })), lid: () => true }); }
    }

// The pillar's poster: how the train runs, and a map of the city with its places by number (drawn again once all of them stand)
const LA_TIMES_PLACES = ['station', 'cafe', 'bank', 'park', 'officeTower', 'skyLounge', 'motors', 'sunsetThreads', 'brightByte', 'starLane', 'studioGate', 'stage2', 'pacificSurf', 'beach', 'arcade', 'wheel'];
function laTimesMap(W) {
      const c = document.createElement('canvas'), w = c.width = 1024, h = c.height = 1530, g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.anisotropy = 8;
      const text = (s, x, y, px, o = {}) => { g.fillStyle = o.c || '#0f172a'; g.font = `${o.b === false ? '' : 'bold '}${px}px Inter, Arial, sans-serif`; g.textAlign = o.a || 'left'; g.textBaseline = 'middle'; g.fillText(s, x, y, o.w); };
      const draw = () => {
        g.fillStyle = '#f8fafc'; g.fillRect(0, 0, w, h); g.fillStyle = '#0f3d5c'; g.fillRect(0, 0, w, 130); text('TIMES · MAP', 48, 68, 72, { c: '#ffffff' }); text('LA STATION', w - 48, 70, 44, { c: '#fbbf24', a: 'right' });
        text('Trains to the Valley', 48, 190, 50); text('Platform 1', w - 48, 190, 50, { a: 'right' });
        text('The train waits in the station and leaves when you are on board.', 48, 252, 32, { b: false, w: w - 96 }); g.fillStyle = '#0f3d5c'; g.fillRect(48, 292, w - 96, 5);
        // the streets, north up, as they lie (js/lacity.js laStreetsPlan)
        const S = laStreetsPlan(), xs = S.hs.flatMap(s => [s.a, s.b]), zs = S.vs.flatMap(s => [s.a, s.b]), x0 = Math.min(...xs) - 60, x1 = Math.max(...xs) + 40, z0 = Math.min(...zs), z1 = Math.max(...zs), B = { x: 48, y: 330, w: w - 96, h: 690 };
        const k = Math.min(B.w / (x1 - x0), B.h / (z1 - z0)), X = x => B.x + (B.w - k * (x1 - x0)) / 2 + (x - x0) * k, Y = z => B.y + (B.h - k * (z1 - z0)) / 2 + (z - z0) * k;
        g.save(); g.beginPath(); g.rect(B.x, B.y, B.w, B.h); g.clip(); g.fillStyle = '#e8ecdf'; g.fillRect(B.x, B.y, B.w, B.h);
        if (W.promenade) { g.fillStyle = '#f0dfae'; g.fillRect(B.x, B.y, X(W.promenade.x0) - B.x, B.h); }
        g.strokeStyle = '#9aa7b4'; g.lineWidth = 24; for (const pass of [0, 1]) { if (pass) { g.strokeStyle = '#ffffff'; g.lineWidth = 18; } g.beginPath(); S.hs.forEach(s => { g.moveTo(X(s.a), Y(s.z)); g.lineTo(X(s.b), Y(s.z)); }); S.vs.forEach(s => { g.moveTo(X(s.x), Y(s.a)); g.lineTo(X(s.x), Y(s.b)); }); g.stroke(); }
        S.hs.forEach(s => text(s.name, X(s.a) + 60, Y(s.z), 17, { c: '#475569' })); S.vs.forEach(s => { g.save(); g.translate(X(s.x), Y(s.b) - 24); g.rotate(-Math.PI / 2); text(s.name, 0, 0, 17, { c: '#475569' }); g.restore(); });
        g.restore(); g.strokeStyle = '#0f3d5c'; g.lineWidth = 4; g.strokeRect(B.x, B.y, B.w, B.h);
        const P = LA_TIMES_PLACES.map(id => W.places && W.places[id]).filter(Boolean), at = [];
        P.forEach((p, i) => { let x = X(p.door.x), y = Y(p.door.z); for (let n = 0; n < 12 && at.some(q => Math.hypot(q[0] - x, q[1] - y) < 38); n++) { x += Math.cos(n * 2.4) * 20; y += Math.sin(n * 2.4) * 20; } x = Math.max(B.x + 22, Math.min(B.x + B.w - 22, x)); at.push([x, y]);
          g.beginPath(); g.arc(x, y, 18, 0, Math.PI * 2); g.fillStyle = p.id === 'station' ? '#dc2626' : '#0f3d5c'; g.fill(); text(String(i + 1), x, y + 1, 21, { c: '#ffffff', a: 'center' });
          const cx = 48 + (i % 2) * 476, cy = 1078 + Math.floor(i / 2) * 53; text(String(i + 1), cx + 34, cy, 30, { c: p.id === 'station' ? '#dc2626' : '#0f3d5c', a: 'right' }); const n = p.name.replace(/^the /, ''); text((n[0].toUpperCase() + n.slice(1)) + (p.id === 'station' ? ' · you are here' : ''), cx + 52, cy, 30, { b: false, w: 410 }); });
        t.needsUpdate = true;
      };
      draw(); laOnReady(async () => { for (let i = 0; i < 600 && !(W.places && LA_TIMES_PLACES.every(id => W.places[id])); i++) await new Promise(r => setTimeout(r, 500)); draw(); });
      return t;
    }

// The transit hall inside: a polished terrazzo floor in 1.2 m slabs with metal strips between them, a skirting, lit panels in
// the ceiling, and in its south half, off the ways he walks (the middle, door to door, and the footbridge's stair to the
// north), a waiting area: rows of real waiting chairs back to back, bins, the timetable pillar, plants.
// (js/labridge.js puts its mezzanine, stair and lift in the north half.)
function laHallPlan(R) {
      const m = LA_U, seats = [], bins = [], plants = [];
      // three double rows of eight, the first 4.4 m from the middle way, chairs 0.6 m apart, a 2 m aisle between rows
      for (let r = 0; r < 3; r++) {
        const z = R.cz + (4.6 + r * 3.4) * m;
        for (let k = 0; k < 8; k++) { const x = R.cx + (k - 3.5) * 0.6 * m; [[-0.3, 0], [0.3, Math.PI]].forEach(([dz, ry]) => seats.push({ x, z: z + dz * m, ry })); }
        bins.push({ x: R.cx + 2.9 * m, z });
      }
      [[R.x0 + 1.1 * m, R.z1 - 1.0 * m], [R.x1 - 1.1 * m, R.z1 - 1.0 * m], [R.x0 + 1.1 * m, R.cz + 3.0 * m], [R.x1 - 1.1 * m, R.cz + 3.0 * m]].forEach(([x, z]) => plants.push({ x, z }));
      return { seats, bins, plants, pillar: { x: R.cx - 4.6 * m, z: R.cz + 4.6 * m } };
    }
function* laHallInside(W, g, R, PY, lampMat) {
      const M = laMaterials(), K = ltrKit(W), hw = R.x1 - R.x0, hd = R.z1 - R.z0, slab = 1.2 * LA_U, plan = laHallPlan(R);
      laBox(g, hw - 0.2, 0.02, hd - 0.24, K.lobbyFloor, R.cx, PY - 0.01, R.cz, { shadow: false });
      for (let x = R.x0 + slab; x < R.x1 - 0.3; x += slab) laBox(g, 0.02, 0.004, hd - 0.3, M.steel, x, PY + 0.002, R.cz, { shadow: false });
      for (let z = R.z0 + slab; z < R.z1 - 0.3; z += slab) laBox(g, hw - 0.3, 0.004, 0.02, M.steel, R.cx, PY + 0.002, z, { shadow: false });
      yield;
      // the skirting along the two solid walls, a painted lining with a rail over it
      [[R.z0, 1], [R.z1, -1]].forEach(([z, s]) => {
        laBox(g, hw - 0.4, R.H - 0.3, 0.04, M.white, R.cx, PY + R.H / 2 - 0.1, z + s * 0.145, { shadow: false });
        laBox(g, hw - 0.4, 0.24, 0.06, M.steel, R.cx, PY + 0.12, z + s * 0.19, { shadow: false });
      });
      yield;
      // the ceiling: white panels, long lamps (lit after dark: the platforms' lamp material)
      laBox(g, hw - 0.4, 0.06, hd - 0.4, M.white, R.cx, PY + R.H - 0.29, R.cz, { shadow: false });
      for (let k = 0; k < 5; k++) for (let j = 0; j < 3; j++) laBox(g, 5.6, 0.05, 0.35, lampMat, R.cx + (j - 1) * 8.6, PY + R.H - 0.34, R.z0 + (k + 0.5) * hd / 5, { shadow: false });
      yield;
      // the timetable pillar: both faces of it
      const p = plan.pillar, U = LA_U;
      laBox(g, 1.1 * U, 2.1 * U, 0.16 * U, M.steel, p.x, PY + 1.05 * U, p.z, { shadow: false });
      const face = new THREE.MeshBasicMaterial({ map: laTimesMap(W) });
      [1, -1].forEach(s => { const q = new THREE.Mesh(new THREE.PlaneGeometry(0.95 * U, 1.42 * U), face); q.position.set(p.x, PY + 1.25 * U, p.z + s * 0.085 * U); if (s < 0) q.rotation.y = Math.PI; g.add(q); });
      plan.plants.forEach((q, i) => ltrPlant(ltrIn(g, q.x, q.z, i * 1.3, PY), K, 1.8));
      laGarmentStock(g, plan.seats.map(s => ({ kind: 'seat', color: 0x1f2937, x: s.x, y: PY, z: s.z, ry: s.ry })).concat(plan.bins.map(b => ({ kind: 'bin', color: 0xb8bec6, x: b.x, y: PY, z: b.z, ry: 0 }))));
    }

// More of LA registers its builders here (each gets the world W while it is built)
const LA_BUILDERS = [];
