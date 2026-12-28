// Kelo-bot-1 — js/vehiclesurfaces.js
// Loaded after vehicleglb.js. What the vehicles' Blender models are made of, by the names of their materials, from
// the one table (js/surfaces.js): rubber tyres, vinyl and cloth seats, brushed steel and aluminium, painted sheet
// metal, planks. Their shine stays what each model says; glass, lamps, chrome and screens keep their own look.
// And how tyres BEHAVE: a tyre that carries weight is flat where it stands and bulges at the sides there, however the
// wheel is turned. That is worked out on the graphics card from the wheel's own place, so it costs the game nothing;
// the hub stays exactly where it was (heights, driving and collisions are unchanged).
const VEHICLE_SURFACES = [
  [/^tyre/, 'rubber'], [/^(belt|track_rubber|bedliner|grip_black|oar_grip|rubber|hose_blue|mat_black)$/, 'rubber'], [/^(seat_cloth|seat_web)$/, 'canvas'], [/^(seat|seat_passenger|saddle|armpad|seat_pad)$/, 'vinyl'], [/^leather_rim$/, 'leather'],
  [/^wicker\w*$/, 'wicker'], [/^brass$/, 'brass'], [/^tarp$/, 'canvas'], [/^(fabric_\w+|load_tape)$/, 'nylon'], [/^cable$/, 'steel'], [/^(floor_slats|floorboards|gunwale_wood|thwart|oar_wood|paddle_wood)$/, 'oak'], [/^concrete_[abc]$/, 'concrete'], [/^timber$/, 'oak'],
  [/^(alu|rim|hub)$/, 'aluminium'], [/^(steel|exhaust_steel|track|wear_steel|auger_steel|drum_steel|oarlock_steel|chain|screen_mesh|deck_tread)$/, 'steel'], [/^(iron|cast_iron|chassis_dark|frame_dark)$/, 'castiron'],
  [/^(paint_\w+|frame_teal|hull_\w+|stripe\w*|rim_cream|rim_grey|rim_yellow|chute_grey|drum_white|drum_stripe|anthracite|water_tank|console_grey|knob_\w+|lever_\w+|scooter_\w+|plate|hazard_black|shock_yellow)$/, 'paint'], [/^(black|trim_black|door_trim|boot|dark|button|interior|gunwale_vinyl|coaming|deck_orange|floor|paddle_blade|paddle_shaft)$/, 'plastic']
];
function vehicleSurfaceOf(name) {
      const n = String(name || '').replace(/[._]?\d{3}$/, ''), hit = VEHICLE_SURFACES.find(([re]) => re.test(n)); if (hit) return hit[1];
      const c = /^m[0-9a-f]{6}_(\d+)_\d+$/.exec(n); return c ? (Number(c[1]) >= 50 ? 'aluminium' : 'paint') : null; // (the airplane's parts: colour_metal_roughness)
    }
// How far a loaded tyre is pressed in, as a share of its radius: air-filled, a bicycle's, a forklift's solid ones
const TYRE_GIVE = { air: 0.05, bike: 0.018, solid: 0.012 };

// The files keep their normals as signed bytes, tools/blender/vehicles/look.py pack: floats again, as every other model's
function vehicleNormalsOpen(root) {
      root.traverse(o => { const n = o.isMesh && o.geometry.attributes.normal; if (!n || n.array instanceof Float32Array) return; const f = new Float32Array(n.count * 3); for (let i = 0; i < n.count; i++) { const x = n.getX(i), y = n.getY(i), z = n.getZ(i), l = Math.hypot(x, y, z) || 1; f[i * 3] = x / l; f[i * 3 + 1] = y / l; f[i * 3 + 2] = z / l; } o.geometry.setAttribute('normal', new THREE.BufferAttribute(f, 3)); });
    }
// A vehicle file just loaded: its shapes (shared by every copy) get the real-size layout once
const _vsP = new THREE.Vector3(), _vsQ = new THREE.Quaternion(), _vsS = new THREE.Vector3();
function vehicleSurfaceFile(root, file) {
      root.updateMatrixWorld(true); let seed = 0;
      vehicleNormalsOpen(root);
      root.traverse(o => {
        const m = o.isMesh && !Array.isArray(o.material) && o.material; if (!m || !m.isMeshStandardMaterial || m.map || m.normalMap || m.transparent) return;
        const key = vehicleSurfaceOf(m.name); if (!key || !SURFACES[key]) return;
        o.matrixWorld.decompose(_vsP, _vsQ, _vsS);
        const g = surfaceUVs(o.geometry, key, _vsS, ++seed); if (g !== o.geometry) { o.geometry.dispose(); o.geometry = g; }
        if (/^tyre/.test(m.name)) vehicleTyreShape(o, file);
      });
      return root;
    }
// Which way a tyre's axle lies and how big round it is, from its own shape about its hub (the wheel node's own origin:
// the shape is moved there first, the picture stays the same); kept with it for the drawing
function vehicleTyreShape(o, file) {
      o.updateMatrix(); const g = o.geometry.clone().applyMatrix4(o.matrix); g.userData = { ...o.geometry.userData };
      const p = g.attributes.position; let axle = -1, R = 0, best = 0.4;
      for (let k = 0; k < 3; k++) { // round its axle a tyre is a ring: nothing near the middle
        let lo = 1e9, hi = 0; for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getComponent(i, (k + 1) % 3), p.getComponent(i, (k + 2) % 3)); lo = Math.min(lo, r); hi = Math.max(hi, r); }
        if (lo / hi > best) { best = lo / hi; axle = k; R = hi; }
      }
      if (axle < 0 || p.count < 40) { g.dispose(); return; }
      // (the bulge leaves alone the corners of long flat faces that reach across behind the rim: they would come through it)
      const T = new Float32Array(p.count * 2), a1 = (axle + 1) % 3, a2 = (axle + 2) % 3, X = g.index, n = X ? X.count : p.count, at = i => X ? X.getX(i) : i;
      for (let i = 0; i < p.count; i++) { T[i * 2] = R; T[i * 2 + 1] = 1; }
      for (let t = 0; t + 2 < n; t += 3) { let near = 1e9; for (let k = 0; k < 3; k++) { const i = at(t + k), j = at(t + (k + 1) % 3); near = Math.min(near, Math.hypot(p.getComponent(i, a1) + p.getComponent(j, a1), p.getComponent(i, a2) + p.getComponent(j, a2)) / 2); } if (near < R * 0.72) for (let k = 0; k < 3; k++) T[at(t + k) * 2 + 1] = 0; }
      g.setAttribute('keloTyre', new THREE.BufferAttribute(T, 2));
      o.geometry = g; o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.set(1, 1, 1); o.updateMatrix(); o.updateMatrixWorld(true);
      o.userData.tyre = { axle, R, give: /bike/.test(file) ? TYRE_GIVE.bike : /forklift/.test(file) ? TYRE_GIVE.solid : TYRE_GIVE.air };
    }

// One copy's own material (js/vehicleglb.js vglbMaterial made it)
function vehicleSurfaceDress(m, mesh) {
      if (!m || !m.isMeshStandardMaterial || m.map || m.normalMap || m.transparent || m.userData.surfaceKey) return m;
      const key = vehicleSurfaceOf(m.name); if (!key || !SURFACES[key]) return m;
      const rough = m.roughness, metal = m.metalness; surfaceDress(m, key);
      if (!m.roughnessMap) m.roughness = rough; m.metalness = metal;
      if (/^tyre/.test(m.name)) { m.roughness = 0.84; m.color.setRGB(0.026, 0.026, 0.028, THREE.LinearSRGBColorSpace); if (!(m.defines && 'KELO_LINEAR_COLORS' in m.defines)) m.color.setHex(0x2b2b2d); }
      if (mesh && mesh.userData.tyre) vehicleTyreMaterial(m, mesh.userData.tyre);
      return m;
    }
const VEHICLE_TYRE_GLSL = axle => `
{ // (js/vehiclesurfaces.js: flat where it stands, bulging at the sides)
  vec3 kAx = vec3(${[0, 1, 2].map(k => (k === axle ? '1.0' : '0.0')).join(',')});
  vec3 kDn = transpose(mat3(modelMatrix)) * vec3(0.0, -1.0, 0.0); kDn -= kAx * dot(kDn, kAx);
  float kL = length(kDn);
  if (kL > 1e-5) {
    kDn /= kL;
    float kZ = dot(transformed, kAx); vec3 kQ = transformed - kAx * kZ; float kR = length(kQ);
    float kC = dot(kQ, kDn) / max(kR, 1e-5), kTread = smoothstep(0.66, 0.95, kR / keloTyre.x), kLow = smoothstep(0.35, 0.97, kC);
    kQ *= 1.0 + keloTyreGive * kLow * kTread;
    float kOver = max(0.0, dot(kQ, kDn) - keloTyre.x); kQ -= kDn * kOver;
    float kSide = smoothstep(0.76, 0.88, kR / keloTyre.x) * (1.0 - smoothstep(0.93, 1.0, kR / keloTyre.x));
    transformed = kQ + kAx * (kZ + dot(normal, kAx) * keloTyreGive * keloTyre.x * keloTyre.y * 0.9 * kSide * smoothstep(0.7, 1.0, kC));
  }
}`;
function vehicleTyreMaterial(m, T) {
      const give = { value: T.give }; m.userData.tyreGive = give; m.userData.tyreRest = T.give;
      m.onBeforeCompile = sh => {
        sh.uniforms.keloTyreGive = give;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 keloTyre;\nuniform float keloTyreGive;').replace('#include <begin_vertex>', '#include <begin_vertex>' + VEHICLE_TYRE_GLSL(T.axle));
      };
      m.customProgramCacheKey = () => 'keloTyre' + T.axle;
    }

// More weight, flatter tyres: him on a bicycle, a load in the bed. Looked at twice a second, only for his own vehicles.
const vehicleTyreLoads = new Map();
function vehicleTyreTick() {
      if (typeof state === 'undefined' || !state.vehicles || typeof vehicleMeshes === 'undefined') return;
      for (const v of state.vehicles) {
        const mesh = vehicleMeshes[v.id]; if (!mesh) continue;
        const want = 1 + (state.riding === v.id ? (/bike|bicycle|scooter/i.test(v.kind + ' ' + v.name) ? 0.8 : 0.06) : 0) + ((v.load || 0) > 0 ? 0.35 : 0);
        const had = vehicleTyreLoads.get(v.id); if (had && had.want === want && had.glb === mesh.userData.tyreLook) continue;
        let n = 0; mesh.traverse(o => { const m = o.isMesh && o.material && o.material.userData; if (m && m.tyreGive) { m.tyreGive.value = m.tyreRest * want; n++; } });
        mesh.userData.tyreLook = n; vehicleTyreLoads.set(v.id, { want, glb: n });
      }
    }
if (typeof perfEvery === 'function') perfEvery(500, vehicleTyreTick);

// Further off than the grain of a surface can be seen (the orange peel of the paint repeats every 5 cm: below 100 dots a metre that is
// five dots), its relief and its picture are not drawn, the colour they come to is: they cost the graphics card two pictures more on every dot and show nothing. The nearest part of
// a vehicle decides for all of it; the shader for the plain look is made ahead (js/shaderwarm.js), so turning it stops nothing.
// window.KELO_VEHICLE_GRAIN_ON = true keeps it everywhere (for comparisons).
const VEHICLE_GRAIN_DOTS = 5;                               // dots one repeat of the grain must have to be drawn
const vehicleGrain = { wraps: [], busy: false, maps: new WeakMap() };   // (maps: material -> what is not drawn of it now)
function vehicleGrainWatch(wrap) { if (!vehicleGrain.wraps.some(r => r.deref() === wrap)) vehicleGrain.wraps.push(new WeakRef(wrap)); }
// The materials of one vehicle whose relief should go (gone: true) or come back, at so many dots a metre
function vehicleGrainTurns(meshes, dots) {
      const out = { go: [], back: [] }, had = new Set();
      for (const o of meshes) {
        const m = o.material, S = m && !Array.isArray(m) && SURFACES[m.userData.surfaceKey]; if (!S || had.has(m)) continue; had.add(m);
        const gone = vehicleGrain.maps.get(m), limit = VEHICLE_GRAIN_DOTS / S.tile;
        if (gone ? dots > limit * 1.1 || window.KELO_VEHICLE_GRAIN_ON : false) out.back.push(o); else if (!gone && vehicleGrainHas(m) && dots < limit && !window.KELO_VEHICLE_GRAIN_ON) out.go.push(o);
      }
      return out;
    }
const vehicleGrainHas = m => Boolean(m.normalMap || (m.map && m.userData.surfaceOwn && !m.roughnessMap));
const vehicleGrainOff = m => {
  const had = { relief: m.normalMap, map: m.map && m.userData.surfaceOwn && !m.roughnessMap ? m.map : null, by: null }, own = m.userData.surfaceOwn;
  // (js/surfaces.js surfaceTint made the colour lighter by as much as the picture darkens it: without the picture, back by that)
  if (had.map) { had.by = ['r', 'g', 'b'].map((c, i) => (m.color[c] > 1e-4 && own[i] > 1e-4 ? own[i] / m.color[c] : 1)); m.color.setRGB(m.color.r * had.by[0], m.color.g * had.by[1], m.color.b * had.by[2]); m.map = null; }
  m.normalMap = null; vehicleGrain.maps.set(m, had);
};
const vehicleGrainOn = m => {
  const had = vehicleGrain.maps.get(m); if (had.map) { m.map = had.map; m.color.setRGB(m.color.r / had.by[0], m.color.g / had.by[1], m.color.b / had.by[2]); }
  m.normalMap = had.relief; vehicleGrain.maps.delete(m);
};
async function vehicleGrainTick() {
      if (vehicleGrain.busy || typeof camera === 'undefined' || !camera || typeof renderer === 'undefined' || !renderer || typeof vehicleDots !== 'function') return;
      vehicleGrain.busy = true;
      try {
        vehicleGrain.wraps = vehicleGrain.wraps.filter(r => r.deref());
        for (const r of vehicleGrain.wraps) {
          const wrap = r.deref(); if (!wrap) continue; let top = wrap; while (top.parent) top = top.parent; if (top !== scene) continue;
          const meshes = []; wrap.traverse(o => { if (o.isMesh && o.userData.vglb && !o.keloShadow) meshes.push(o); });
          let dots = 0; for (const o of meshes) dots = Math.max(dots, vehicleDots(renderer, o, camera));
          const T = vehicleGrainTurns(meshes, dots); if (!T.go.length && !T.back.length) continue;
          T.back.forEach(o => { vehicleGrainOn(o.material); o.material.needsUpdate = true; });   // (its shader is still there)
          if (!T.go.length) continue;
          if (typeof shaderWarmTurned === 'function') await shaderWarmTurned(T.go, vehicleGrainHas, vehicleGrainOff, vehicleGrainOn);
          T.go.forEach(o => { if (vehicleGrainHas(o.material)) { vehicleGrainOff(o.material); o.material.needsUpdate = true; } });
        }
      } finally { vehicleGrain.busy = false; }
    }
if (typeof perfEvery === 'function') perfEvery(400, vehicleGrainTick);
