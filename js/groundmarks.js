// Kelo-bot-1 — js/groundmarks.js
// Loaded after worldsfx.js. What the ground does when he steps on it (js/kelo-ik.js tells where each foot comes down,
// keloFootDown): the step's sound by what is under it, a print in sand, snow and soft soil that fades, a little dust
// from dry gravel. And what a place is made of (groundKindAt), for the dust behind his vehicles (js/vehicles.js).

// What a floor of js/floors.js is to a foot
const GROUND_OF_FLOOR = { herringbone: 'wood', travertine: 'stone', sedum: 'grass', soil: 'soil', cast: 'concrete', castforms: 'concrete', membrane: 'vinyl', capsheet: 'gravel', shopfloor: 'concrete', concrete: 'concrete', paving: 'concrete', flags: 'concrete', marble: 'stone', terrazzo: 'stone', porcelain: 'stone', ceramic: 'stone', vinyl: 'vinyl', oakfloor: 'wood', wideoak: 'wood', deckboards: 'wood', carpet: 'carpet', carpettile: 'carpet', asphalt: 'concrete', gravel: 'gravel', ballast: 'gravel', sand: 'sand', treadplate: 'metal' };
const GROUND_OF_ROAD = { gravel: 'gravel', path: 'gravel', paved: 'concrete' };
const _groundC = new THREE.Color();
// The ground's own colour read as the terrain's shader reads it (js/realism.js: which surface this colour means)
function groundOfColour(c) {
      const max = Math.max(c.r, c.g, c.b), sat = (max - Math.min(c.r, c.g, c.b)) / Math.max(max, 0.001), lum = c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
      if (lum > 0.8 && sat < 0.2) return 'snow';
      if (c.g - Math.max(c.r, c.b) * 0.95 > 0.04) return 'grass';
      return c.r - c.b > 0.16 && lum > 0.57 ? 'sand' : c.r - c.b > 0.095 ? 'soil' : 'gravel';
    }
// Inside a building's walls or on its apron and pads (the places the grass keeps off, js/realism.js)
let _groundRects = null, _groundRectsAt = -1e9;
function groundPaved(x, z) {
      const now = performance.now();
      if (now - _groundRectsAt > 20000) { // (without the roads' boxes: a slanting road's box is mostly grass)
        const key = r => r.minX + '|' + r.minZ + '|' + r.maxX, roads = new Set((typeof keloRoadRects === 'function' ? keloRoadRects() : []).map(key));
        _groundRectsAt = now; _groundRects = typeof grassFloorRects === 'function' ? grassFloorRects().filter(r => !roads.has(key(r))) : [];
      }
      return _groundRects.some(r => x > r.minX && x < r.maxX && z > r.minZ && z < r.maxZ);
    }
// Outdoors at (x, z), in the valley or LA. y: how high the foot is (a pier or a deck over the sand), if known
function groundKindAt(x, z, y) {
      if (typeof laWorld !== 'undefined' && laWorld && typeof laTrip !== 'undefined' && laTrip.inLA) {
        const lx = x - LA_ORIGIN.x, lz = z - LA_ORIGIN.z, edge = laSheet(LA_PLAN.sandEnd, 0).x;
        if (lx > edge) return 'concrete';
        const g = laGroundLocal(lx, lz);
        if (y !== undefined && y - g > 0.5) return 'wood';                                    // (the pier)
        if (lx > -283.8) return lx > -277.6 ? 'concrete' : 'wood';                            // (the bike path, the boardwalk)
        return laWorld.beachWalk && laBeachWalkGap(laWorld.beachWalk, lx, lz) < 0 ? 'concrete' : 'sand';
      }
      const dock = typeof dockDeckTopAt === 'function' ? dockDeckTopAt(x, z) : null;
      if (dock !== null && (y === undefined || y > dock - 0.3)) return 'wood';
      if (typeof inSnow === 'function' && (inSnow({ x, z }) || snowFar({ x, z }))) return 'snow';
      const road = typeof keloRoadAt === 'function' ? keloRoadAt(x, z) : null;
      if (road) return GROUND_OF_ROAD[road.kind] || 'gravel';
      const c = typeof grassGroundColour === 'function' ? grassGroundColour(x, z, _groundC) : null;
      if (!c) return 'gravel';                                                                // (too steep for grass: scree)
      const k = groundOfColour(c);
      if (k === 'grass' && groundPaved(x, z)) return 'concrete';
      return k === 'snow' ? 'concrete' : k;                                                   // (white, but no snow lies here: under a roof or cleared)
    }
// What his foot is on now
function groundUnderKelo(x, y, z) {
      if (typeof laWorld !== 'undefined' && laWorld && laWorld.inside && typeof LA_SHOP_FLOORS !== 'undefined') { const f = LA_SHOP_FLOORS[laWorld.inside]; return (f && GROUND_OF_FLOOR[f[0]]) || (/lounge|penthouse/i.test(laWorld.inside) ? 'wood' : 'stone'); }
      if (typeof interiorVisitNow !== 'undefined' && interiorVisitNow) return { cafe: 'wood', cyber: 'vinyl' }[interiorVisitNow.key] || 'stone';
      if (typeof indoorTrip !== 'undefined' && indoorTrip.active) {
        const o = keloIK.under, m = o && (Array.isArray(o.material) ? o.material[0] : o.material);
        return (m && GROUND_OF_FLOOR[m.userData.floor]) || (m && m.metalness > 0.4 ? 'metal' : 'concrete');
      }
      if (Math.abs(x - HOUSE.x) < HOUSE.w / 2 && Math.abs(z - HOUSE.z) < HOUSE.d / 2) return 'wood';
      return groundKindAt(x, z, y);
    }
const groundIsDry = () => typeof matterWet === 'undefined' || matterWet[0] < 0.15;

// --- The prints: one mesh of quads, one draw, hidden while there is none -----------------------------------------
const PRINTS = { max: 128, tick: 0.25, w: 0.2, len: 0.46,
  sand: { colour: [0.87, 0.79, 0.62], alpha: 0.7, life: 90 }, snow: { colour: [0.86, 0.90, 0.96], alpha: 0.85, life: 240 }, soil: { colour: [0.27, 0.20, 0.14], alpha: 0.6, life: 70 } };
let printMesh = null; const prints = { next: 0, live: 0, age: new Float32Array(PRINTS.max).fill(1e9), life: new Float32Array(PRINTS.max), alpha: new Float32Array(PRINTS.max), since: 0 };
function printPictures() { // his sole pressed in: a heel and a ball with two bars across, a raised rim; a = where the print is
      const W = 64, H = 128, h = new Float32Array(W * H), a = new Float32Array(W * H), soft = (e, d) => Math.max(0, Math.min(1, 0.5 - d / e));
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const u = (x + 0.5 - W / 2) / 21, part = (cy, r, k) => { const v = (y + 0.5 - cy) / r; return Math.pow(Math.pow(Math.abs(u / k), 3) + Math.pow(Math.abs(v), 3), 1 / 3) - 1; };
        const d = Math.min(part(38, 25, 1), part(95, 17, 0.84)), bar = Math.max(soft(0.2, Math.abs(y - 31) / 3 - 1), soft(0.2, Math.abs(y - 45) / 3 - 1));
        h[y * W + x] = -soft(0.34, d) * (1 - 0.4 * bar) + 0.35 * Math.exp(-Math.pow((d - 0.26) / 0.16, 2)); a[y * W + x] = soft(0.5, d - 0.28);
      }
      const make = f => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), I = g.createImageData(W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) I.data.set(f(x, y), (y * W + x) * 4); g.putImageData(I, 0, 0); return new THREE.CanvasTexture(c); };
      const at = (x, y) => h[Math.max(0, Math.min(H - 1, y)) * W + Math.max(0, Math.min(W - 1, x))];
      const map = make((x, y) => { const v = 255 * (1 + 0.3 * Math.min(0, at(x, y))); return [v, v, v, 255 * a[y * W + x]]; });
      const nor = make((x, y) => { const nx = (at(x - 1, y) - at(x + 1, y)) * 2.2, ny = (at(x, y + 1) - at(x, y - 1)) * 2.2, l = Math.hypot(nx, ny, 1); return [(nx / l * 0.5 + 0.5) * 255, (ny / l * 0.5 + 0.5) * 255, (1 / l * 0.5 + 0.5) * 255, 255]; });
      return { map: typeof keloPictureTexture === 'function' ? keloPictureTexture(map) : map, nor };
    }
function buildPrints() {
      const n = PRINTS.max, g = new THREE.BufferGeometry(), idx = [], uv = new Float32Array(n * 8), P = printPictures();
      for (let i = 0; i < n; i++) { uv.set([0, 0, 1, 0, 0, 1, 1, 1], i * 8); idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); }
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 12), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 12).map((v, i) => i % 3 === 1 ? 1 : 0), 3).setUsage(THREE.DynamicDrawUsage));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 16), 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
      const m = printMesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: P.map, normalMap: P.nor, vertexColors: true, transparent: true, depthWrite: false, roughness: 0.95, metalness: 0, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
      m.name = 'footprints'; m.renderOrder = 2; m.frustumCulled = false; m.visible = false; m.receiveShadow = true; Object.assign(m.userData, { castLocked: true, noShadow: true }); Object.assign(m.material.userData, { finish: 'footprints', keepLook: true, lookWear: true, lookWeather: 'none (a print)' });
      if (typeof LA_LAYER === 'number') m.layers.enable(LA_LAYER);
      if (typeof chunkDynamic !== 'undefined' && chunkDynamic.add) chunkDynamic.add(m);
      scene.add(m);
    }
function printClear() { prints.age.fill(1e9); prints.live = 0; if (printMesh) { printMesh.geometry.attributes.color.array.fill(0); printMesh.geometry.attributes.color.needsUpdate = true; printMesh.visible = false; } }
const _printN = new THREE.Vector3(), _printF = new THREE.Vector3(), _printS = new THREE.Vector3();
function printPut(kind, x, y, z, yaw, life) {
      if (!printMesh) return;
      // (kept near his own prints' middle, so they stay exact far from the middle of the world: LA)
      if (Math.hypot(x - printMesh.position.x, z - printMesh.position.z) > 300) { printClear(); printMesh.position.set(Math.round(x), 0, Math.round(z)); printMesh.updateMatrixWorld(true); }
      const K = PRINTS[kind], i = prints.next, A = printMesh.geometry.attributes, sy = Math.sin(yaw), cy = Math.cos(yaw), hx = 0.4, g = (a, b) => (typeof laWorld !== 'undefined' && laWorld && typeof laTrip !== 'undefined' && laTrip.inLA ? laGroundWorld(a, b) : getIslandGroundHeight(a, b));
      prints.next = (i + 1) % PRINTS.max;
      _printN.set(g(x - hx, z) - g(x + hx, z), 2 * hx, g(x, z - hx) - g(x, z + hx)).normalize();
      _printF.set(sy, 0, cy); _printF.y = -(_printF.x * _printN.x + _printF.z * _printN.z) / _printN.y; _printF.normalize(); _printS.crossVectors(_printF, _printN);
      const ox = x - printMesh.position.x + _printF.x * 0.05, oy = y + 0.012, oz = z - printMesh.position.z + _printF.z * 0.05;
      for (let k = 0; k < 4; k++) {
        const s = (k % 2 ? 0.5 : -0.5) * PRINTS.w, v = (k > 1 ? 0.5 : -0.5) * PRINTS.len;
        A.position.setXYZ(i * 4 + k, ox + _printS.x * s + _printF.x * v, oy + _printS.y * s + _printF.y * v, oz + _printS.z * s + _printF.z * v);
        A.normal.setXYZ(i * 4 + k, _printN.x, _printN.y, _printN.z); A.color.setXYZW(i * 4 + k, K.colour[0], K.colour[1], K.colour[2], K.alpha);
      }
      A.position.needsUpdate = A.normal.needsUpdate = A.color.needsUpdate = true;
      if (prints.age[i] >= prints.life[i]) prints.live++;
      prints.age[i] = 0; prints.life[i] = life; prints.alpha[i] = K.alpha; printMesh.visible = true;
    }
// Four times a second while there are any: they stay, then go over the last third of their time; falling snow and rain take them sooner
function printFrame(dt) {
      if (!prints.live || (prints.since += dt) < PRINTS.tick) return;
      const C = printMesh.geometry.attributes.color, gone = (typeof snowfall !== 'undefined' && snowfall && snowfall.visible ? 1.6 : 1) * (groundIsDry() ? 1 : 3), step = prints.since * gone; prints.since = 0;
      let changed = false;
      for (let i = 0; i < PRINTS.max; i++) {
        if (prints.age[i] >= prints.life[i]) continue;
        const k = (prints.age[i] += step) / prints.life[i]; if (k < 0.66) continue;
        const a = k >= 1 ? 0 : prints.alpha[i] * (1 - k) / 0.34; if (k >= 1) prints.live--;
        for (let q = 0; q < 4; q++) C.setW(i * 4 + q, a); changed = true;
      }
      if (changed) C.needsUpdate = true;
      if (!prints.live) printMesh.visible = false;
    }

// A foot of his comes down (js/kelo-ik.js), walking or running
function keloFootDown(x, y, z, yaw, speed) {
      const kind = groundUnderKelo(x, y, z);
      if (typeof keloStepSound === 'function') keloStepSound(kind, speed);
      if (kind === 'snow' && typeof gearWorn === 'function' && gearWorn()) return;   // (his boots do not touch it: js/snowgear.js)
      if (PRINTS[kind]) {
        // (at the water's edge the next wave takes it)
        const wave = kind === 'sand' && typeof LA_SEA_Y !== 'undefined' && typeof laTrip !== 'undefined' && laTrip.inLA && y < LA_SEA_Y + 0.14;
        printPut(kind, x, kind === 'snow' && typeof snowSink === 'function' ? y + snowSink(state.botPos) + (typeof snowKind === 'function' && snowKind(x, z) === 'street' ? SNOW_DEEP * 1.2 : 0) : y, z, yaw, wave ? 9 : PRINTS[kind].life);
      } else if (kind === 'gravel' && groundIsDry() && typeof _vehEmitPuff === 'function') _vehEmitPuff(x, y + 0.05, z, 0xb3a68f, 0.16 + 0.05 * Math.min(3, speed || 0), 0.7, 0, 0.12, 0);
    }
let printLast = 0;
if (typeof keloEveryFrame === 'function') keloEveryFrame(() => {
  const now = performance.now(), dt = Math.min(0.25, (now - printLast) / 1000); printLast = now;
  if (!printMesh) { if (typeof scene !== 'undefined' && scene) { buildPrints(); if (typeof _vehPuffPool === 'function') _vehPuffPool(); } return; } // (there from the start, hidden: nothing is first painted while he walks)
  printFrame(dt);
});
