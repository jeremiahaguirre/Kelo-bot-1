// Kelo-bot-1 — js/surfaces.js
// Loaded after materials.js. What every real material LOOKS like, in one table: which photo it takes (Poly Haven,
// CC0, assets/textures/cc0), how big one repeat is in the real world, how strong its relief is, how it shines, and
// (soft) how it bends when it is held or hung (js/softness.js). A thing says what it is made of; its colour stays
// its own. The photos are neutral (their average is SURFACE_MEAN of white), so any colour can be put on them.
// Low draws the light drawn textures (below) and no photo; Medium and High load a photo the first time something
// made of it is built, and show the drawn one until it is there. Pictures are shared by everything; materials too
// (surfaceMaterial), so things of one material and colour join into one draw (js/picturebatch.js).

// px: a set that covers only a hand's breadth is kept at 512 pixels (about half a millimetre each), the others at 1k.
// tile: metres of the real thing in one repeat (the photo sets' own published sizes). grain: the pattern runs along
// the thing's length (wood, brushed metal). wrap: one repeat goes once round a rope or cable.
// plain: one even colour in the real world too (paint, plastic, rubber): only its relief is drawn.
// soft: bending length in metres (the textile measure: half the overhang at which a strip droops 41.5 degrees).
const SURFACE_MEAN = 0.6;
const SURFACES = {
  leather:    { set: 'brown_leather', tile: 0.4, relief: 0.9, rough: 0.62, roughMap: true, drawn: 'pebble', soft: 0.085 },
  fineleather: { set: 'brown_leather', tile: 0.13, relief: 0.5, rough: 0.55, roughMap: true, drawn: 'fine', soft: 0.085 }, // glove and wallet hide: grain of 2 to 3 mm (the photo's own 0.4 m is furniture leather)
  vinyl:      { tile: 0.08, relief: 0.2, rough: 0.6, drawn: 'pebble', plain: true, soft: 0.1 },          // seat covers
  suede:      { set: 'scuba_suede', px: 512, tile: 0.29, relief: 1, rough: 0.95, drawn: 'nap', soft: 0.06 },
  denim:      { set: 'denim_fabric_04', px: 512, tile: 0.27, relief: 1.2, rough: 0.92, drawn: 'twill', soft: 0.05 },
  canvas:     { set: 'rough_linen', px: 512, tile: 0.27, relief: 1.3, rough: 0.92, drawn: 'cloth', soft: 0.07 },
  burlap:     { set: 'hessian_230', px: 512, tile: 0.27, relief: 1.1, rough: 0.96, drawn: 'cloth', soft: 0.06 },
  cotton:     { set: 'cotton_jersey', px: 512, tile: 0.26, relief: 1.5, rough: 0.92, drawn: 'cloth', soft: 0.035 },
  knit:       { set: 'knitted_fleece', px: 512, tile: 0.27, relief: 1.4, rough: 0.97, drawn: 'knit', soft: 0.035 },
  wool:       { set: 'poly_wool_herringbone', px: 512, tile: 0.27, relief: 1.2, rough: 0.97, drawn: 'twill', soft: 0.045 },
  terry:      { set: 'terry_cloth', px: 512, tile: 0.37, relief: 1.6, rough: 1, drawn: 'pebble', soft: 0.04 },
  nylon:      { tile: 0.02, relief: 0.35, rough: 0.55, drawn: 'cloth', soft: 0.05 },            // tents, bags, shells
  rope:       { tile: 1, wrap: 3.2, relief: 1.2, rough: 0.9, drawn: 'twist', soft: 0.055 },
  cable:      { tile: 0.1, relief: 0.12, rough: 0.5, drawn: 'fine', soft: 0.14, plain: true },
  hose:       { tile: 0.1, relief: 0.12, rough: 0.5, drawn: 'fine', soft: 0.22, plain: true },
  rubber:     { tile: 0.1, relief: 0.3, rough: 0.86, drawn: 'fine', soft: 0.2, plain: true },
  paper:      { tile: 0.12, relief: 0.2, rough: 0.94, drawn: 'fibre', soft: 0.12 },
  kraft:      { tile: 0.12, relief: 0.35, rough: 0.94, drawn: 'fibre', soft: 0.14 },               // paper sacks
  cardboard:  { tile: 0.1, relief: 0.35, rough: 0.93, drawn: 'flute', grain: true },
  plywood:    { set: 'plywood', tile: 0.5, relief: 1, rough: 0.78, drawn: 'veneer', grain: true },
  pine:       { set: 'white_maple_veneer', px: 512, tile: 1, relief: 1.4, rough: 0.74, drawn: 'wood', grain: true, gain: 0.9 },
  oak:        { set: 'oak_veneer_02', tile: 1, relief: 1.8, rough: 0.66, drawn: 'wood', grain: true },
  darkwood:   { set: 'plywood', tile: 0.5, relief: 0.7, rough: 0.5, drawn: 'wood', grain: true },  // walnut, mahogany, stained
  steel:      { tile: 0.14, relief: 0.1, rough: 0.34, metal: 0.92, drawn: 'brushed', grain: true },
  aluminium:  { tile: 0.14, relief: 0.1, rough: 0.42, metal: 0.88, drawn: 'brushed', grain: true },
  brass:      { tile: 0.14, relief: 0.06, rough: 0.28, metal: 0.95, drawn: 'brushed', grain: true },
  copper:     { tile: 0.14, relief: 0.06, rough: 0.3, metal: 0.95, drawn: 'brushed', grain: true },
  castiron:   { tile: 0.06, relief: 0.45, rough: 0.62, metal: 0.6, drawn: 'cast' },
  galvanised: { tile: 0.16, relief: 0.05, rough: 0.46, metal: 0.8, drawn: 'spangle' },
  paint:      { tile: 0.05, relief: 0.1, rough: 0.42, drawn: 'peel', plain: true },                             // sprayed or powder-coated metal
  plastic:    { tile: 0.04, relief: 0.12, rough: 0.46, drawn: 'cast', plain: true },                            // moulded, fine texture
  machined:   { tile: 0.14, relief: 0.1, rough: 0.4, metal: 0.8, drawn: 'brushed', grain: true, plain: true }, // bare or thinly coated metal of any colour
  stone:      { tile: 0.5, relief: 0.9, rough: 0.95, drawn: 'cast', plain: true },                            // boulders, rough kerbs
  masonry:    { tile: 1.25, relief: 1, rough: 0.95, drawn: 'cast', plain: true },                             // laid stone, marble slabs, beds of soil
  terracotta: { tile: 0.12, relief: 0.35, rough: 0.92, drawn: 'cast' },
  concrete:   { set: 'concrete_floor_worn_001', tile: 3, relief: 0.7, rough: 0.94, drawn: 'grit', mean: [0.336, 0.341, 0.329] },
  asphalt:    { set: 'worn_asphalt', nor: '512', tile: 2, relief: 0.8, rough: 0.94, drawn: 'grit', mean: [0.239, 0.23, 0.222], colour: 0x5a5a58 },
  // (floors and ground, js/floors.js; nor: its relief picture's size, or none)
  floorconcrete: { set: 'brushed_concrete', nor: '512', tile: 2.5, relief: 0.6, rough: 0.8, drawn: 'grit', mean: [0.395, 0.388, 0.375], colour: 0xb4b2ab },
  castconcrete: { set: 'cast_concrete', dir: 'blender', tile: 2.4, relief: 0.8, rough: 0.9, drawn: 'cast', mean: [0.625, 0.619, 0.603], colour: 0xb0aca2 },   // (our own picture, tools/blender/buildings/bridge_concrete_textures.py)
  evenplaster: { set: 'cast_concrete', dir: 'blender', nor: false, tile: 2.4, relief: 0, rough: 0.85, drawn: 'fine', mean: [0.625, 0.619, 0.603], colour: 0xefe9dc },   // smoothed by hand: Venetian plaster, fine cast concrete, honed travertine
  venetian:   { set: 'venetian', dir: 'blender', tile: 2.4, relief: 0.25, rough: 0.5, drawn: 'fine', mean: [0.915, 0.895, 0.858], colour: 0xefe9dc },   // Venetian plaster, trowel strokes in thin coats (tools/blender/penthouse/textures.py)
  travertine: { set: 'travertine', dir: 'blender', tile: 1.5, relief: 0.5, rough: 0.5, drawn: 'fine', mean: [0.816, 0.761, 0.673], colour: 0xdccdb0 },   // honed, cut across its beds (our own pictures, tools/blender/penthouse/textures.py)
  sedum:      { set: 'sedum', dir: 'blender', tile: 1.2, relief: 1, rough: 1, drawn: 'straw', mean: [0.373, 0.402, 0.208], colour: 0x68703e },
  marble:     { set: 'marble_slab', nor: false, tile: 2.4, relief: 0, rough: 0.18, drawn: 'fine', mean: [0.89, 0.888, 0.897], colour: 0xe9e6df },
  terrazzo:   { set: 'terrazzo_fine', nor: false, tile: 0.6, relief: 0, rough: 0.26, drawn: 'cast', mean: [0.798, 0.793, 0.783], colour: 0xc9c5bc },
  wicker:     { tile: 0.26, relief: 1.6, rough: 0.92, drawn: 'weave', colour: 0xa8763f },                       // a basket's withies round their stakes (32 mm apart)
  carpet:     { set: 'carpet_loop', px: 512, tile: 0.5, relief: 1, rough: 1, drawn: 'pebble', mean: [0.554, 0.554, 0.554], colour: 0x5b6470, soft: 0.05 },
  sand:       { set: 'ground_sand', px: 512, nor: false, tile: 1.25, relief: 0, rough: 0.95, drawn: 'fine', mean: [0.804, 0.73, 0.601], colour: 0xd9c8a0 },
  treadplate: { tile: 0.16, relief: 1, rough: 0.5, drawn: 'tread', colour: 0x7b8086 },                                 // steel checker plate, lozenges 40 mm apart
  soil:       { set: 'dirt', pic: 'assets/textures/terrain/dirt.jpg', nor: false, tile: 2.4, relief: 1, rough: 0.97, drawn: 'cast', mean: [0.428, 0.336, 0.248], colour: 0x6b5037 },   // dug earth: the ground's own picture (js/realism.js)
  gravel:     { set: 'gravel_floor', nor: '512', tile: 2.2, relief: 1, rough: 0.96, drawn: 'cast', mean: [0.651, 0.544, 0.418], colour: 0x8d867b },
  paintedwood: { tile: 0.4, relief: 0.3, rough: 0.6, drawn: 'wood', grain: true, plain: true },
  mdf:        { tile: 0.12, relief: 0.15, rough: 0.92, drawn: 'fibre' },
  firebrick:  { tile: 0.12, relief: 0.5, rough: 0.95, drawn: 'cast' },
  powder:     { tile: 0.05, relief: 0.3, rough: 1, drawn: 'grit' },
  straw:      { tile: 0.5, relief: 1.3, rough: 1, drawn: 'straw', colour: 0xdcb964 },                             // straw and hay: stalks 4 mm thick, lying every way
  foam:       { tile: 0.05, relief: 0.5, rough: 0.98, drawn: 'cast', soft: 0.1 }
};

// --- What a part is made of -----------------------------------------------------------------------------
// The words glTF materials are called by (assets/models/items/*.glb), first match wins
const SURFACE_PART_NAMES = [
  [/^leather/, 'fineleather', /baseball glove/],
  [/^(hide|cuff|saddle|leather)/, 'leather'], [/^(cotton|cloth|hem|rib|duvet|mattress|fleece)$/, 'cotton'], [/^(felt|wool|border|diamond|w[123])$/, 'wool'],
  [/^(scarf|stripe)$/, 'knit', /scarf|toque/], [/^t[123]$/, 'terry', /towel/], [/^(sail2?|stripe[12])$/, 'nylon', /kite|umbrella/], [/^(fabric|webbing|strap|leash|neoprene|pouch)$/, 'canvas'],
  [/^(rug wool|rug border wool)$/, 'wool'], [/^flag (white )?cloth$/, 'nylon'], [/^twine$/, 'rope'], [/varnish|^ash$|^walnut$|bridge maple/, 'darkwood', /cello|paddle/], [/^bamboo/, 'pine'],
  [/^rope2?$/, 'rope'], [/^(rubber|tyre|grips?|gasket|griptape)$/, 'rubber'], [/^(kraft|paper)$/, 'kraft'], [/^(card|pages|backing)$/, 'cardboard'],
  [/^(pine2?|inside|crate_\w+)$/, 'pine', /crate|stake/], [/^(oak|hickory|ash|beech|maple|frame)$/, 'oak', /chair|axe|hammer|shovel|barrel|casting|bench|bed|cube/], [/^(walnut|mahogany|wood)$/, 'darkwood'],
  [/^(steel|blade|head|edge|chuck|hoops|wheel|upright|shelf)$/, 'steel'], [/^chrome$/, null], [/^(brass|ferrule)$/, 'brass'], [/^(zinc|galvanised|galv)$/, 'galvanised'], [/^iron$/, 'castiron'],
  [/^(paint|enamel|tray|caps?|can)$/, 'paint', /toolbox|barrow|drum|machine|hydrant|jerry|filter|cruiser|thermos/], [/^(shell|body|plastic|hdpe|bucket|tote|dark|black|spool|handle|lid|cap|cooler)$/, 'plastic'],
  [/^terracotta$/, 'terracotta'], [/^cork$/, 'foam'], [/^liner$/, 'foam']
];
// Things made of one cloth, by what they are called (their buckles, soles and buttons keep their own material)
const SURFACE_THINGS = [
  [/suede|moccasin|nubuck/, 'suede'], [/baseball glove|\bmitt\b|catcher'?s|wallet/, 'fineleather'], [/leather|baseball glove|\bmitt\b|catcher'?s|wallet|work gloves|gauntlet|holster|\bbelt\b(?!.*(sander|drive|fan|conveyor|v-|timing|seat))|boots?\b(?!.*(rain|rubber|gum|ski|kit))/, 'leather'],
  [/\bjeans\b|denim/, 'denim'], [/sweater|jumper|cardigan|toque|beanie|knit|\bsocks?\b(?! wrench)|mittens?|crochet/, 'knit'],
  [/\bwool\b|blanket|scarf|tartan|plaid|\bcoat\b(?!.*(rack|hook|hanger|stand))|\bthrow\b/, 'wool'], [/towel(?!.*(paper|rail|rack))|bath ?robe|washcloth/, 'terry'],
  [/burlap|hessian|gunny/, 'burlap'], [/sleeping bag|parka|raincoat|windbreaker|life ?(jacket|vest)|\btent\b|kite|umbrella|parachute|\bflag\b/, 'nylon'],
  [/canvas|\btarp|\bsail\b|back ?pack|rucksack|duffel|hammock|apron|awning|tool (roll|bag)|tote bag/, 'canvas'],
  [/shirt|\btee\b|hoodie|sweatshirt|\bvest\b|jacket|trousers|\bpants\b|shorts|pillow|cushion|quilt|duvet|\bsheets? set|\bcloth\b|\bfabric\b|\brags?\b|cotton|curtain|gloves|linen/, 'cotton'],
  [/garden hose|\bhose\b|tubing/, 'hose'], [/extension cord|power cord|cable|\bwire\b|usb/, 'cable'], [/\bropes?\b|twine|paracord|bungee|\bcord\b(?!less)/, 'rope'],
  [/news ?paper|\bmap\b|letter|poster|envelope|magazine|\bpaper\b/, 'paper'], [/cardboard|carton/, 'cardboard'], [/plywood/, 'plywood'],
  [/(bag|sack) of|cement|mortar/, 'kraft'], [/concrete|cinder ?block/, 'concrete'], [/rubber (mat|sheet)|tyre|\btire\b/, 'rubber']
];
const SURFACE_CLOTHS = new Set(['suede', 'leather', 'fineleather', 'denim', 'knit', 'wool', 'terry', 'burlap', 'nylon', 'canvas', 'cotton', 'paper', 'kraft', 'rope', 'cardboard', 'plywood', 'concrete', 'hose', 'cable', 'rubber']);
// The table of js/materials.js (how hard, how heavy, how it breaks) -> the surface it shows
const SURFACE_OF_MATERIAL = { steel: 'steel', iron: 'castiron', copper: 'copper', brass: 'brass', aluminium: 'aluminium', gold: 'brass', silver: 'aluminium', pine: 'pine', oak: 'oak', cedar: 'pine', bamboo: 'pine',
  plastic: 'plastic', rubber: 'rubber', fabric: 'cotton', paper: 'paper', leather: 'leather', wool: 'wool', denim: 'denim', canvas: 'canvas', cardboard: 'cardboard', plywood: 'plywood', concrete: 'concrete', rope: 'rope' };

// The finishes of js/materials.js (finishMaterial) that are one of these surfaces
const SURFACE_OF_FINISH = { steel: 'steel', iron: 'castiron', copper: 'copper', brass: 'brass', gold: 'brass', painted: 'paint', paintedwood: 'paintedwood', nylon: 'nylon' };
function surfaceOfFinish(key, mat) {
      if (key === 'wood') { const c = mat.color, l = c.r * 0.3 + c.g * 0.59 + c.b * 0.11; return l < 0.36 ? 'darkwood' : l < 0.62 ? 'oak' : 'pine'; }
      return SURFACE_OF_FINISH[key] || null;
    }

function surfaceOfThing(itemName) {
      const lower = String(itemName || '').toLowerCase(), hit = SURFACE_THINGS.find(([re]) => re.test(lower));
      return hit ? hit[1] : null;
    }

// What one part of an item is made of (a SURFACES key, or null: it keeps the look it was drawn with)
function surfaceOfPart(mat, itemName, real) {
      const u = mat.userData || {}, lower = String(itemName || '').toLowerCase();
      if (/^(pine|oak|darkwood)$/.test(u.surface) && /plywood/.test(lower)) return 'plywood';
      if (u.surface === 'cardboard' && /^(kraft|paper)$/.test(surfaceOfThing(lower))) return surfaceOfThing(lower);
      if (u.surface === 'rubber' && /^(hose|cable)$/.test(surfaceOfThing(lower))) return surfaceOfThing(lower);
      if (u.surface !== undefined && u.surface !== 'cloth') return u.surface;
      if (mat.transparent || (mat.emissive && mat.emissive.getHex() && mat.emissiveIntensity > 0) || mat.vertexColors) return null;
      const thing = surfaceOfThing(lower);
      if (real) {
        const n = String(mat.name || '').toLowerCase().replace(/[._]?\d{3}$/, '');
        const hit = SURFACE_PART_NAMES.find(([re, , item]) => re.test(n) && (!item || item.test(lower)));
        return hit ? hit[1] : null;
      }
      if (u.surface === 'cloth') return thing && SURFACE_CLOTHS.has(thing) ? thing : 'cotton';
      if (u.material) return SURFACE_OF_MATERIAL[u.material] || null;
      if (mat.metalness >= 0.5) return mat.roughness <= 0.15 ? null : 'steel';
      if (mat.metalness > 0.2) return 'paint';
      if (thing && mat.roughness >= 0.5) return thing;
      return mat.roughness > 0.8 ? 'rubber' : 'plastic';
    }

// --- The pictures ------------------------------------------------------------------------------------------
// Small drawn textures, near white, 256 px, made once: all of Low, and what has no free photo
const surfaceDrawnTex = {};
function surfaceDrawn(kind) {
      if (surfaceDrawnTex[kind]) return surfaceDrawnTex[kind];
      const N = kind === 'brushed' ? 512 : 256, cv = document.createElement('canvas');   // (brushed metal: 512, its lines a quarter of a millimetre; at 256 they were half a millimetre wide and read as scratches close up)
      cv.width = cv.height = N;
      const g = cv.getContext('2d'), img = g.createImageData(N, N), H = new Float32Array(N * N).fill(0.86);
      let seed = 17 + kind.length * 131 + kind.charCodeAt(0);
      const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      const T = Math.PI * 2 / N, add = (x, y, a) => { H[((y | 0) + N) % N * N + ((x | 0) + N) % N] += a; };
      const each = f => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) H[y * N + x] += f(x, y); };
      // round dents or bumps that wrap at the edges
      const blobs = (n, lo, hi, a) => { for (let k = 0; k < n; k++) { const cx = r() * N, cy = r() * N, R = lo + r() * (hi - lo), q = a * (0.5 + r() * 0.5), c = Math.ceil(R);
        for (let y = -c; y <= c; y++) for (let x = -c; x <= c; x++) { const d = (x * x + y * y) / (R * R); if (d < 1) add(cx + x + N, cy + y + N, q * (1 - d) * (1 - d)); } } };
      const streaks = (n, a, len) => { for (let k = 0; k < n; k++) { const y = r() * N, x0 = r() * N, L = len * (0.4 + r()), q = (r() - 0.5) * a; const row = ((y | 0) + N) % N * N; for (let x = 0; x < L; x++) H[row + (((x0 + x) | 0) + N) % N] += q * Math.sin(Math.PI * x / L); } };
      const noise = a => each(() => (r() - 0.5) * a);
      if (kind === 'pebble') { blobs(5200, 2, 4, -0.16); noise(0.05); }
      else if (kind === 'nap') { blobs(160, 10, 26, 0.035); blobs(160, 10, 26, -0.035); streaks(9000, 0.10, 4); noise(0.09); }   // split leather: short fine fibres, a little darker where it was rubbed
      else if (kind === 'cloth') { each((x, y) => ((x >> 2) + (y >> 2)) % 2 ? 0.05 * Math.sin((x % 4 + 0.5) * Math.PI / 4) : 0.05 * Math.sin((y % 4 + 0.5) * Math.PI / 4) - 0.03); noise(0.07); }
      else if (kind === 'twill') { each((x, y) => 0.07 * Math.sin((x + y) * T * 64)); noise(0.08); }
      else if (kind === 'knit') { each((x, y) => { const c = (x % 8) / 8; return 0.13 * Math.abs(Math.sin(c * Math.PI)) * (0.6 + 0.4 * Math.sin((y + Math.abs(c - 0.5) * 7) * T * 64)) - 0.08; }); noise(0.05); }
      else if (kind === 'twist') { each((x, y) => { const s = ((x + y) * 3 / N) % 1; return 0.2 * Math.sin(Math.PI * s) - 0.16 + 0.03 * Math.sin((x * 3 - y) * T * 12); }); noise(0.06); }
      else if (kind === 'straw') { H.fill(0.42); for (let k = 0; k < 2600; k++) { const a = r() * Math.PI, c = Math.cos(a), s = Math.sin(a), x0 = r() * N, y0 = r() * N, L = 24 + r() * 70, v = 0.5 + 0.5 * (k / 2600) * (0.55 + 0.45 * r()); for (let t = 0; t < L; t += 0.7) for (let w = -1; w <= 1; w++) H[((y0 + s * t + c * w + 2 * N) | 0) % N * N + ((x0 + c * t - s * w + 2 * N) | 0) % N] = v * (w ? 0.78 : 1); } }
      else if (kind === 'fibre') { streaks(900, 0.1, 14); noise(0.035); }
      else if (kind === 'flute') { each((x, y) => 0.014 * Math.sin(y * T * 14)); streaks(700, 0.09, 12); noise(0.03); }
      else if (kind === 'brushed') { streaks(7000, 0.05, 260); streaks(500, 0.05, 90); noise(0.01); }
      else if (kind === 'cast') { blobs(2200, 1.5, 4, 0.08); blobs(1200, 1.5, 4, -0.09); noise(0.03); }
      else if (kind === 'grit') { blobs(40, 14, 40, 0.03); blobs(40, 14, 40, -0.03); noise(0.1); }
      else if (kind === 'peel') { blobs(900, 5, 10, 0.02); blobs(900, 5, 10, -0.02); }
      else if (kind === 'spangle') { // zinc crystals: flat patches, each its own shade
        const P = []; for (let k = 0; k < 90; k++) P.push([r() * N, r() * N, (r() - 0.5) * 0.17]);
        each((x, y) => { let b = 1e9, v = 0; for (const p of P) { let dx = Math.abs(x - p[0]), dy = Math.abs(y - p[1]); if (dx > N / 2) dx = N - dx; if (dy > N / 2) dy = N - dy; const d = dx * dx + dy * dy; if (d < b) { b = d; v = p[2]; } } return v; });
      } else if (kind === 'veneer') { // a peeled sheet: fine close grain (2 mm a point at half a metre), no bands a hand wide
        each((x, y) => 0.016 * Math.sin((y + 3 * Math.sin(x * T)) * T * 41) + 0.012 * Math.sin((y + 2 * Math.sin(x * T * 2)) * T * 73)); streaks(3000, 0.11, 46); noise(0.03);
      } else if (kind === 'wood') { // straight grain along x, a few darker late-wood lines and pores
        const w = []; for (let y = 0; y < N; y++) w.push(0.05 * Math.sin(y * T * 9 + 2 * Math.sin(y * T * 3)) + 0.03 * Math.sin(y * T * 31));
        each((x, y) => w[((y + 5 * Math.sin(x * T) + N) | 0) % N]); streaks(900, 0.14, 60);
      } else if (kind === 'tread') { // raised lozenges, every other one turned
        each((x, y) => { const c = 64, i = x / c | 0, j = y / c | 0, dx = x % c - c / 2, dy = y % c - c / 2, s = (i + j) % 2 ? 1 : -1, u = (dx + s * dy) / 1.414, v = (dx - s * dy) / 1.414; return 0.16 * Math.max(0, Math.min(1, (1 - (u * u / 720 + v * v / 62)) * 3)) - 0.06; }); streaks(500, 0.05, 40); noise(0.03);
      } else if (kind === 'weave') { // withies before one stake and behind the next, each row the other way round
        each((x, y) => { const row = y >> 3, d = (y % 8 + 0.5) / 4 - 1; return 0.36 * Math.sqrt(1 - d * d) * (0.66 + 0.34 * Math.cos((x / 32 + row) * Math.PI)) - 0.36; }); noise(0.05);
      } else if (kind === 'boards') { // planed floorboards: fine straight grain, no wide waves (those read as stripes on a whole floor)
        each((x, y) => 0.012 * Math.sin(y * T * 5 + 0.5 * Math.sin(x * T))); streaks(2600, 0.13, 170); streaks(1200, -0.07, 24); noise(0.03);
      } else { blobs(700, 2, 5, 0.03); noise(0.04); } // 'fine'
      let sum = 0;
      for (let i = 0; i < N * N; i++) { const v = Math.max(0, Math.min(1, H[i])); sum += v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); const q = Math.round(v * 255); img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = q; img.data[i * 4 + 3] = 255; }
      g.putImageData(img, 0, 0);
      const tex = new THREE.CanvasTexture(cv);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = 4;
      return surfaceDrawnTex[kind] = { map: tex, mean: sum / (N * N) };
    }

// A photo set, loaded once, late: whoever asks before it is there is called when it is
const surfacePhotos = {};
function surfacePhotoFiles(S) {
      const files = [['map', 'diff']]; if (S.nor !== false) files.push(['normal', 'nor_gl']);
      if (S.roughMap) files.push(['rough', 'rough']);
      return files.map(([slot, name]) => [slot, S.pic || `assets/textures/${S.dir || 'cc0'}/${S.set}_${name}_${(name === 'nor_gl' && S.nor) || S.px || '1k'}.webp`]);
    }
function surfacePhoto(key, then) {
      const S = SURFACES[key];
      if (!S.set || typeof graphics !== 'function' || !graphics().normalDetail) return null;
      let P = surfacePhotos[S.set];
      if (P && P.ready) return P;
      if (!P) {
        P = surfacePhotos[S.set] = { ready: false, waits: [] };
        const L = new THREE.TextureLoader(), files = surfacePhotoFiles(S);
        let left = files.length;
        const one = ok => { if (!ok) P.failed = true; if (--left) return; if (P.failed) { P.waits = []; return; } P.ready = true; const w = P.waits; P.waits = []; w.forEach(f => f(P)); };
        try { files.forEach(([slot, url]) => {
          const t = P[slot] = L.load(url, () => one(true), undefined, () => one(false));
          t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
          if (slot === 'map') keloPictureTexture(t); else t.colorSpace = THREE.NoColorSpace;
        }); } catch (e) { P.failed = true; P.waits = []; } // (no pictures here: the drawn ones stay)
      }
      if (then && !P.failed) P.waits.push(then);
      return null;
    }

const surfaceLin = c => c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
const surfaceSrgb = c => c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
// The material's own colour, brightened by what the picture takes away (so a red glove stays that red)
function surfaceTint(mat, mean) {
      const own = mat.userData.surfaceOwn || (mat.userData.surfaceOwn = [mat.color.r, mat.color.g, mat.color.b]);
      const lin = Boolean(mat.defines && 'KELO_LINEAR_COLORS' in mat.defines), m = Array.isArray(mean) ? mean.map(surfaceLin) : [mean, mean, mean];
      const f = (c, k) => lin ? Math.min(4, c / k) : surfaceSrgb(Math.min(4, surfaceLin(c) / k));
      mat.color.setRGB(f(own[0], m[0]), f(own[1], m[1]), f(own[2], m[2]));
    }

// Give a material the surface `key`: picture, relief and shine; its colour stays its own
function surfaceDress(mat, key) {
      const S = SURFACES[key];
      if (!S || !mat || !mat.isMeshStandardMaterial || mat.userData.surfaceKey) return mat;
      mat.userData.surfaceKey = key; mat.userData.lookWear = true; // (no scuff texture on top: js/look.js)
      const rich = typeof graphics !== 'function' || graphics().normalDetail !== false;
      if (!S.metal) mat.roughness = S.rough; else { if (!mat.userData.madeOf) mat.roughness = Math.min(mat.roughness, S.rough + 0.12); mat.metalness = Math.max(mat.metalness, S.metal * 0.8); }
      if (S.metal && typeof materialReflections === 'function' && !mat.envMap) { mat.envMap = materialReflections(); mat.envMapIntensity = 1; }
      const D = surfaceDrawn(S.drawn);
      mat.map = S.plain ? null : D.map; mat.bumpMap = null; mat.roughnessMap = null;
      if (rich && typeof surfNormalFor === 'function') { mat.normalMap = surfNormalFor(D.map); mat.normalScale.set(S.relief, S.relief); }
      if (S.plain) { mat.needsUpdate = true; return mat; }
      surfaceTint(mat, D.mean);
      const photo = P => {
        mat.map = P.map; mat.normalMap = P.normal || null; mat.normalScale.set(S.relief, S.relief);
        if (P.rough) { mat.roughnessMap = P.rough; mat.roughness = 1; }
        surfaceTint(mat, S.mean || SURFACE_MEAN * (S.gain || 1)); mat.needsUpdate = true;
      };
      const P = surfacePhoto(key, photo); if (P) photo(P);
      mat.needsUpdate = true;
      return mat;
    }

// The one shared material for a surface in a colour (for anything drawn in the game's own code). Never change its
// colour afterwards: ask for another. extra: { side, roughness }
const surfaceShared = new Map();
function surfaceMaterial(key, color, extra = {}) {
      const id = key + '|' + new THREE.Color(color).getHexString() + '|' + (extra.side || 0) + '|' + (extra.roughness ?? '');
      let m = surfaceShared.get(id);
      if (!m) {
        m = surfaceDress(new THREE.MeshStandardMaterial({ color, side: extra.side || THREE.FrontSide }), key);
        if (extra.roughness !== undefined) m.roughness = extra.roughness;
        m.userData.keepLook = true; surfaceShared.set(id, m);
      }
      return m;
    }

// --- Real size on the thing ----------------------------------------------------------------------------------
// Texture coordinates from the shape's own size, so one repeat is SURFACES[key].tile metres everywhere, the grain runs
// along the length, and nothing is stretched. scale: metres per unit of the geometry on x, y, z. Returns the geometry
// to use (the same one, or a copy when it is shared or a corner needs two coordinates).
function surfaceUVs(geo, key, scale, seed = 0) {
      const S = SURFACES[key], P0 = geo && geo.attributes.position;
      if (!S || !P0 || geo.isInstancedBufferGeometry || Object.keys(geo.morphAttributes).length) return geo;
      const sc = scale || { x: 1, y: 1, z: 1 }, sx = Math.abs(sc.x) || 1, sy = Math.abs(sc.y) || 1, sz = Math.abs(sc.z) || 1;
      const tag = `${S.tile}|${S.wrap || ''}|${Boolean(S.grain)}|${sx.toPrecision(2)},${sy.toPrecision(2)},${sz.toPrecision(2)}`;
      if (geo.userData.surfaceUV === tag) return geo;
      if (geo.userData.surfaceUV || (typeof MM_GEO !== 'undefined' && Object.values(MM_GEO).includes(geo))) { geo = geo.clone(); geo.userData = {}; }
      if (!geo.attributes.normal) geo.computeVertexNormals();
      const idx = geo.index, n = idx ? idx.count : P0.count, at = i => idx ? idx.getX(i) : i;
      const long = /Tube|Torus/.test(geo.type) ? 'u' : /Cylinder|Cone|Lathe/.test(geo.type) ? 'v' : null, uv0 = geo.attributes.uv;
      const X = new Float64Array(P0.count), Y = new Float64Array(P0.count), Z = new Float64Array(P0.count);
      for (let i = 0; i < P0.count; i++) { X[i] = P0.getX(i) * sx; Y[i] = P0.getY(i) * sy; Z[i] = P0.getZ(i) * sz; }
      const px = i => X[i], py = i => Y[i], pz = i => Z[i];
      if (!geo.boundingBox) geo.computeBoundingBox();
      const b = geo.boundingBox, size = [(b.max.x - b.min.x) * sx, (b.max.y - b.min.y) * sy, (b.max.z - b.min.z) * sz];
      const L = size.indexOf(Math.max(...size)), off = S.grain ? (Math.sin(seed * 12.9898 + size[0] * 78.2 + size[2] * 37.7) * 43758.5) % 1 : 0;
      // round things: how many metres one unit of u and of v is, from the triangles themselves
      let lu = 0, lv = 0, w = 0;
      const cap = i => long === 'v' && Math.abs(geo.attributes.normal.getY(i)) > 0.99;
      if (long && uv0) for (let t = 0; t + 2 < n; t += 3) {
        const a = at(t), c = at(t + 1), d = at(t + 2); if (cap(a) && cap(c) && cap(d)) continue;
        const u1 = uv0.getX(c) - uv0.getX(a), v1 = uv0.getY(c) - uv0.getY(a), u2 = uv0.getX(d) - uv0.getX(a), v2 = uv0.getY(d) - uv0.getY(a), det = u1 * v2 - u2 * v1;
        if (Math.abs(det) < 1e-12) continue;
        const e1 = [px(c) - px(a), py(c) - py(a), pz(c) - pz(a)], e2 = [px(d) - px(a), py(d) - py(a), pz(d) - pz(a)];
        const du = Math.hypot(...e1.map((e, k) => (e * v2 - e2[k] * v1) / det)), dv = Math.hypot(...e1.map((e, k) => (e2[k] * u1 - e * u2) / det)), A = Math.abs(det);
        lu += du * A; lv += dv * A; w += A;
      }
      if (w) {
        lu /= w; lv /= w;
        const len = long === 'u' ? lu : lv, round = long === 'u' ? lv : lu;
        // (metal that is no longer than it is round, a disc, a boss, a flange, was turned: its lines run round it, and in circles on its ends; a bar or pipe keeps them along it)
        const turned = S.grain && S.metal && long === 'v' && len < round;
        const nr = S.wrap ? 1 : Math.max(1, Math.round(round / S.tile));
        let nl = len / (S.wrap ? round * S.wrap / 3 : S.tile); if (geo.type === 'TorusGeometry' || (geo.parameters && geo.parameters.closed)) nl = Math.max(1, Math.round(nl));
        const uv = new Float32Array(P0.count * 2), ends = new Map();
        // (the way round on an end: from slice to slice on, so it never jumps back a turn; the middle point of a slice half way along it)
        if (turned) for (let t = 0; t + 2 < n; t += 3) {
          const T = [at(t), at(t + 1), at(t + 2)]; if (!T.every(cap)) continue;
          const rim = T.filter(i => Math.hypot(px(i), pz(i)) > 1e-7), mid = T.filter(i => !rim.includes(i)); rim.sort((a, b) => ends.has(b) - ends.has(a));
          let was = ends.get(rim[0]); rim.forEach(i => { if (ends.has(i)) { was = ends.get(i); return; } let a = Math.atan2(pz(i), px(i)) / (2 * Math.PI) * nr; if (was !== undefined) a += Math.round((was - a) / nr) * nr; ends.set(i, was = a); });
          mid.forEach(i => { if (!ends.has(i)) ends.set(i, rim.reduce((q, j) => q + ends.get(j), 0) / rim.length); });
        }
        for (let i = 0; i < P0.count; i++) {
          if (cap(i) && turned) { uv[i * 2] = ends.get(i) || 0; uv[i * 2 + 1] = Math.hypot(px(i), pz(i)) / S.tile; continue; }
          if (cap(i)) { uv[i * 2] = px(i) / S.tile; uv[i * 2 + 1] = pz(i) / S.tile; continue; }
          if (turned) { uv[i * 2] = uv0.getX(i) * nr; uv[i * 2 + 1] = uv0.getY(i) * nl + off; continue; }
          uv[i * 2] = (long === 'u' ? uv0.getX(i) : uv0.getY(i)) * nl + off; uv[i * 2 + 1] = (long === 'u' ? uv0.getY(i) : uv0.getX(i)) * nr;
        }
        geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        geo.userData.surfaceUV = tag;
        return geo;
      }
      // everything else: each triangle flat onto the side it faces; a corner between two sides is split
      const seen = new Int32Array(P0.count * 3).fill(-1), src = [], ax = [], out = new Uint32Array(n);
      for (let t = 0; t + 2 < n; t += 3) {
        const a = at(t), c = at(t + 1), d = at(t + 2);
        const x1 = px(c) - px(a), y1 = py(c) - py(a), z1 = pz(c) - pz(a), x2 = px(d) - px(a), y2 = py(d) - py(a), z2 = pz(d) - pz(a);
        const nx = Math.abs(y1 * z2 - z1 * y2), ny = Math.abs(z1 * x2 - x1 * z2), nz = Math.abs(x1 * y2 - y1 * x2), k = ny >= nx && ny >= nz ? 1 : nx >= nz ? 0 : 2;
        for (let j = 0; j < 3; j++) { const i = j ? j === 1 ? c : d : a, id = i * 3 + k; let q = seen[id]; if (q < 0) { q = seen[id] = src.length; src.push(i); ax.push(k); } out[t + j] = q; }
      }
      const uv = new Float32Array(src.length * 2), pts = [X, Y, Z];
      const sides = [[2, 1], [0, 2], [0, 1]].map(([u, v]) => (v === L ? [pts[v], pts[u]] : [pts[u], pts[v]]));
      for (let q = 0; q < src.length; q++) { const [u, v] = sides[ax[q]], i = src[q]; uv[q * 2] = u[i] / S.tile + off; uv[q * 2 + 1] = v[i] / S.tile + off * 0.7; }
      if (src.length === P0.count && src.every((i, q) => i === q)) { geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.userData.surfaceUV = tag; return geo; }
      const g2 = new THREE.BufferGeometry();
      Object.keys(geo.attributes).forEach(name => {
        if (name === 'uv') return;
        const a = geo.attributes[name], z = a.itemSize, arr = new ((a.data || a).array.constructor)(src.length * z);
        // (the numbers as they are stored. getComponent gives a packed normal back as a fraction, and 0.98 put into whole numbers is 0: the lawn mower's and the
        // snow blower's normals were all nothing, and the mower in its shelter flared white over a third of the picture from 65 u away, BUG-688)
        const D = a.isInterleavedBufferAttribute ? a.data : null, from = D ? D.array : a.array, wide = D ? D.stride : z, first = D ? a.offset : 0;
        for (let q = 0; q < src.length; q++) { const i = src[q]; for (let c = 0; c < z; c++) arr[q * z + c] = from[i * wide + first + c]; }
        g2.setAttribute(name, new THREE.BufferAttribute(arr, z, a.normalized));
      });
      g2.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g2.setIndex(new THREE.BufferAttribute(src.length > 65535 ? out : new Uint16Array(out), 1));
      geo.groups.forEach(q => g2.addGroup(q.start, q.count, q.materialIndex));
      g2.userData.surfaceUV = tag;
      return g2;
    }

// A glTF model just loaded: every copy shares its shapes, so they get their real-size coordinates once, here; the
// materials only learn what they are made of (each copy dresses its own, js/realmodels.js copyRealModel)
function surfaceRealModel(root, file) {
      const name = String(file).replace(/^.*\/|\.glb$/g, '').replace(/-/g, ' ');
      root.updateMatrixWorld(true);
      let seed = 0;
      root.traverse(o => {
        const m = o.isMesh && !o.isSkinnedMesh && o.material;
        if (!m || Array.isArray(m) || !m.isMeshStandardMaterial || m.map || m.normalMap) return;
        const key = surfaceOfPart(m, name, true);
        if (!key || !SURFACES[key]) return;
        m.userData.surface = key;
        o.matrixWorld.decompose(_surfP, _surfQ, _surfScale);
        const g = surfaceUVs(o.geometry, key, _surfScale, ++seed);
        if (g !== o.geometry) { o.geometry.dispose(); o.geometry = g; }
        if (SURFACES[key].soft) root.userData.soft = true;
      });
      return root;
    }

const _surfScale = new THREE.Vector3(), _surfQ = new THREE.Quaternion(), _surfP = new THREE.Vector3();
// Every part of an item gets its real surface at its real size. The item stands alone here (not in the world yet).
function surfaceItem(model, itemName) { const S = surfaceItemSteps(model, itemName); let r; do r = S.next(); while (!r.done); return r.value; }
function* surfaceItemSteps(model, itemName) {   // (part by part)
      if (!model) return model;
      if (typeof inferMaterials === 'function' && inferMaterials(itemName).includes('food')) return model;
      model.updateMatrixWorld(true);
      let seed = 0;
      const parts = []; model.traverse(o => { if (o.isMesh) parts.push(o); });
      for (const o of parts) {
        const m = o.material;
        if (!m || Array.isArray(m) || !m.isMeshStandardMaterial || (o.userData && o.userData.isLabel) || (o.userData && o.userData.realModel)) continue;
        if (!m.userData.surfaceKey) {
          if ((m.map && !m.userData.material) || m.normalMap) continue; // it has its own picture
          const key = surfaceOfPart(m, itemName, false);
          if (!key || !SURFACES[key]) continue;
          surfaceDress(m, key);
        }
        if (SURFACES[m.userData.surfaceKey].soft) model.userData.soft = true;
        if (m.userData.ownUVs) continue; // a printed page keeps its print
        o.matrixWorld.decompose(_surfP, _surfQ, _surfScale);
        const g = surfaceUVs(o.geometry, m.userData.surfaceKey, _surfScale, ++seed);
        if (g !== o.geometry) { if (!o.userData.sharedGeometry) o.geometry.dispose(); o.geometry = g; yield; }
      }
      return model;
    }

// --- In the world ----------------------------------------------------------------------------------------------
// Things built in the game's own code come in every size with a 0..1 layout on each face: whatever has one of these
// surfaces gets its real-size layout as it is registered (js/chunks.js chunkConsider), a little in every frame. The
// shape's points are shared with the old one, only the layout is new; alike parts share theirs.
const surfaceFitQueue = [], surfaceFitted = new WeakMap(), _surfInst = new THREE.Matrix4();
function surfaceFitTree(root, still = false) { surfaceFitQueue.push([root, still]); }

// The valley's own things drawn in one flat colour (posts, rails, signs, benches, boulders, sheds): what they are made of,
// from how the colour, the shine and the metal were set. Only their relief is added; colour and shine stay. Not glass,
// lamps, screens, leaves, and not LA or the rooms of the Workshop and the north building (their machines have their own).
const SURFACE_LOOK_OWN = /led|bulb|lamp|screen|glass|lens|light|glow|leaf|leaves|crown|foliage|grass|water|snow|sign|label/i;
function surfaceOfFlat(m) {
      if (!m.isMeshStandardMaterial || m.isMeshPhysicalMaterial || m.map || m.normalMap || m.bumpMap || m.roughnessMap || m.transparent || m.vertexColors || m.userData.surfaceKey || m.userData.keepLook) return null;
      if (m.emissive && m.emissive.getHex() && m.emissiveIntensity > 0) return null;
      if (m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile || SURFACE_LOOK_OWN.test(m.name || '') || m.roughness < 0.2 || m.flatShading) return null;
      const c = m.color, hi = Math.max(c.r, c.g, c.b), lo = Math.min(c.r, c.g, c.b), sat = hi ? (hi - lo) / hi : 0, l = (hi + lo) / 2;
      if (c.g === hi && sat > 0.25) return null; // leaves, moss
      if (m.metalness >= 0.5) return 'machined';
      if (m.metalness > 0.1) return 'paint';
      const hue = hi === lo ? -1 : c.r === hi ? 60 * (c.g - c.b) / (hi - lo) : 200;
      if (m.roughness >= 0.5 && sat > 0.28 && sat < 0.75 && hue > 18 && hue < 42 && l < 0.75) return 'paintedwood';
      if (m.roughness >= 0.84 && sat < 0.25 && l > 0.3) return 'stone';
      return m.roughness > 0.8 && l < 0.2 ? 'rubber' : 'plastic';
    }
function surfaceFlatHere(o) {
      if (typeof SITE === 'undefined' || !SITE.valley || (typeof LA_LAYER !== 'undefined' && o.layers.isEnabled(LA_LAYER))) return false;
      _surfP.copy(perfBallOf(o).center).applyMatrix4(o.matrixWorld);
      const { x, z } = _surfP, V = SITE.valley, room = B => typeof B !== 'undefined' && Math.abs(x - B.x) < B.w / 2 - 0.3 && Math.abs(z - B.z) < B.d / 2 - 0.3;
      if (x < V.minX || x > V.maxX || z < V.minZ || z > V.maxZ) return false;
      return !(typeof WORKSHOP_SITE !== 'undefined' && room(WORKSHOP_SITE)) && !(typeof NORTH_BUILDING !== 'undefined' && room(NORTH_BUILDING));
    }
function surfaceFlatMesh(o) {
      const m = o.isMesh && !o.isSkinnedMesh && !Array.isArray(o.material) && o.material;
      if (!m || (o.userData && (o.userData.isLabel || o.userData.realModel)) || (typeof graphics === 'function' && !graphics().normalDetail)) return;
      const key = surfaceOfFlat(m); if (!key || !surfaceFlatHere(o)) return;
      const rough = m.roughness, metal = m.metalness, env = m.envMap, envI = m.envMapIntensity;
      // (shine and metal to the nearest tenth and fifth: nobody sees that, and what is alike then joins into one draw)
      surfaceDress(m, key); m.roughness = Math.round(rough * 10) / 10; m.metalness = Math.round(metal * 5) / 5; m.envMap = env; m.envMapIntensity = envI;
    }

// The plain-coloured parts of the building models (js/buildingmodels.js, before the first copy is made; in metres): lamp
// posts, roof membranes, lead, brushed poles, the mail boxes, the yard's machines. First by name, else as above.
const SURFACE_MODEL_NAMES = [[/membrane|rubber|tyre/, 'rubber'], [/_drop_|yellow|navy|lamp_metal|paint/, 'paint'], [/lead|steel|alu|brushed|mast/, 'machined'], [/ct_(black|grey|green)/, 'plastic']];
function surfaceModelMesh(o) {
      const m = o.material, name = m.name || '';
      if (/:|canvas/.test(name) || m.transparent || m.userData.surfaceKey || (typeof graphics === 'function' && !graphics().normalDetail)) return;
      const own = SURFACE_MODEL_NAMES.find(([re]) => re.test(name)), flat = m.isMeshStandardMaterial && !m.map && !m.normalMap && !m.bumpMap && !(m.emissive && m.emissive.getHex());
      const key = own && flat ? own[1] : surfaceOfFlat(m); if (!key) return;
      const rough = m.roughness, metal = m.metalness, env = m.envMap, envI = m.envMapIntensity;
      surfaceDress(m, key); m.roughness = rough; m.metalness = metal; m.envMap = env; m.envMapIntensity = envI; // (only the relief is new)
    }

function surfaceFitMesh(o, still = false) {
      const m = o.isMesh && !o.isSkinnedMesh && !Array.isArray(o.material) && o.material;
      // (stone, marble and soil finishes were stretched over each face, 0.16 to 3 m a repeat: now 1.25 m, as the building models have)
      const key = m && m.userData && (m.userData.surfaceKey || (still && /^(stone|riverstone|marble|soil)$/.test(m.userData.finish) && m.map && m.map.repeat.x === 1 && surfaceFlatHere(o) ? 'masonry' : null));
      if (!key || m.userData.ownUVs || !SURFACES[key] || (o.userData && (o.userData.joinedParts || o.userData.isLabel))) return false;
      const g = o.geometry; if (!g || !g.attributes.position || !g.attributes.uv || g.userData.surfaceUV) return false;
      o.matrixWorld.decompose(_surfP, _surfQ, _surfScale);
      if (o.isInstancedMesh) { if (!o.count) return false; o.getMatrixAt(0, _surfInst); const s = new THREE.Vector3(); _surfInst.decompose(_surfP, _surfQ, s); _surfScale.multiply(s); }
      _surfScale.divideScalar(1.6);
      const tag = key + _surfScale.x.toPrecision(2) + ',' + _surfScale.y.toPrecision(2) + ',' + _surfScale.z.toPrecision(2);
      let made = surfaceFitted.get(g); if (!made) surfaceFitted.set(g, made = {});
      if (!made[tag]) {
        const c = new THREE.BufferGeometry(); c.type = g.type; c.parameters = g.parameters;
        for (const n in g.attributes) c.setAttribute(n, g.attributes[n]);
        c.setIndex(g.index); g.groups.forEach(q => c.addGroup(q.start, q.count, q.materialIndex));
        made[tag] = surfaceUVs(c, key, _surfScale); made[tag].userData.surfaceUV = made[tag].userData.surfaceUV || tag;
        // (the old one may have been drawn already: it is let go of on the graphics card when this one is. Not before,
        // they share their points there)
        if (made[tag] !== g) made[tag].addEventListener('dispose', () => g.dispose());
      }
      o.geometry = made[tag];
      return true;
    }
// (thing by thing: all of LA is one root, 280 ms in one frame. More at a time behind the black)
const surfaceFitList = [];
function surfaceFitWaits() { return surfaceFitQueue.length + surfaceFitList.length > 0; }
// Something big was thrown away (LA, js/lamap.js laWorldDispose): none of it waits here any longer (it kept all of it in memory)
function surfaceFitForget(...roots) {
      const gone = o => { for (; o; o = o.parent) if (roots.includes(o)) return true; return false; };
      for (const list of [surfaceFitQueue, surfaceFitList]) { const keep = list.filter(([o]) => !gone(o)); list.length = 0; for (const q of keep) list.push(q); }
    }
function surfaceFitFrame() {
      if (!surfaceFitWaits()) return;
      const until = performance.now() + (typeof steadyLightsInTheDark === 'function' && steadyLightsInTheDark() ? 12 : 1.5);
      do {
        if (!surfaceFitList.length) { const [r, still] = surfaceFitQueue.shift(); r.traverse(o => { if (o.isMesh) surfaceFitList.push([o, still]); }); surfaceFitList.reverse(); continue; }
        const [o, still] = surfaceFitList.pop();
        // (where and how big it stands, now: what was hung up since the last picture still says size 1, and the stone of his house, in metres
        // under a scale of 1.6, came out 1.6 times too coarse from one start to the next, BUG-748)
        o.updateWorldMatrix(true, false);
        if (still) surfaceFlatMesh(o);
        surfaceFitMesh(o, still);
      } while (surfaceFitWaits() && performance.now() < until);
    }
