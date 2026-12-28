// Kelo-bot-1 — js/roaddrain.js
// Loaded after earthworks.js. The drain under a road he builds, laid the way it is done: the excavator digs a trench across the road, the pipe that lies
// beside it is rolled in, he sets forms at both ends and fills them with concrete from the mixer truck, then shovels the trench shut. While it is open,
// machines keep off it. How far he is stands in the road's own record, e.culvert:
//   { d, open, k, dug: 0..6, pipe: 0 (beside) .. 1 (in), forms: 0..2, wall: 0..2, fill: 0..3 }
// A culvert without `open` (an older save, or one shut again) lies under the ground.

const RW_DRAIN = { wide: 1.6, deep: 1.05, over: 0.75, wall: 0.5, bank: 0.74, r: 0.36, spots: 6, beside: 2.1, heap: 2.35, stand: 7.6, back: 5, edge: 1.1 };   // units (k: the side of the trench the pipe and the mixer are on, along the road)
const rwDrains = new Map();   // road id -> { e, g, ... } as drawn
function rwDrainOpen(e) { return Boolean(e && e.culvert && e.culvert.open); }

// Where the trench lies: its middle, how it is turned (local x along the road, z across it), half its length, and the ground's height over it
function rwDrainAt(e) {
      const W = e.width || RW_LANE_UNITS, half = W / 2 + RW_DRAIN.over, c = rwAlong(e, e.culvert.d), rot = Math.atan2(-(e.toZ - e.z), e.toX - e.x);
      const at = (x, z) => ({ x: c.x + Math.cos(rot) * x + Math.sin(rot) * z, z: c.z - Math.sin(rot) * x + Math.cos(rot) * z });
      let y = -Infinity;
      for (const x of [-1, 0, 1]) for (let i = -4; i <= 4; i++) { const p = at(x * RW_DRAIN.wide / 2, i / 4 * half); y = Math.max(y, getIslandGroundHeight(p.x, p.z)); }
      return { ...c, rot, half, W, y: y + 0.075, at };
    }
// How far under T.y the ground's top is along the trench (local z from end to end; the road lies lower than the banks at its sides, up to 0.3: at one
// height the pipe, the spoil and the edge hung over the road)
const RW_TOPS = 13;
function rwDrainTops(T) {
      return Array.from({ length: RW_TOPS }, (_, i) => { const z = (i / (RW_TOPS - 1) * 2 - 1) * T.half; const near = [-1, 0, 1].flatMap(x => [-0.5, 0, 0.5].map(k => { const p = T.at(x * RW_DRAIN.wide / 2, Math.max(-T.half, Math.min(T.half, z + k * T.half * 2 / (RW_TOPS - 1)))); return getIslandGroundHeight(p.x, p.z); }));   // (the highest thereabouts: the drawn ground must not stand in the opening)
        return Math.min(0, Math.max(...near) + 0.075 - T.y); });
    }
function rwTopAt(tops, half, z) { const q = Math.max(0, Math.min(0.99999, (z / half + 1) / 2)) * (RW_TOPS - 1), i = Math.floor(q); return tops[i] + (tops[i + 1] - tops[i]) * (q - i); }

// --- How it is drawn -------------------------------------------------------------------------------------
// The ground's own mesh stays whole (its cells are far too wide for a trench): what lies under the ground is seen through the opening only, at the depth where
// the look goes through it, a hair nearer the nearer it is to that. What stands above the ground is drawn as anything else
function rwInGround(m, U) {
      m.onBeforeCompile = s => {
        Object.assign(s.uniforms, U);
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRwAt; varying vec2 vRwP;')
          .replace('#include <project_vertex>', '#include <project_vertex>\nvRwAt = (modelMatrix * vec4(transformed, 1.0)).xyz; vRwP = vec2(projectionMatrix[2][2], projectionMatrix[3][2]);');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRwAt; varying vec2 vRwP; uniform vec3 rwO; uniform vec2 rwDir; uniform vec4 rwBox; uniform float rwTops[' + RW_TOPS + ']; uniform float rwHalf;\nvec2 rwLocal(vec2 l) { return vec2(l.x * rwDir.x - l.y * rwDir.y, l.x * rwDir.y + l.y * rwDir.x); }\nfloat rwTop(float z) { float q = clamp((z / rwHalf + 1.0) * 0.5, 0.0, 1.0) * ' + (RW_TOPS - 1) + '.0, t = 0.0; for (int i = 0; i < ' + RW_TOPS + '; i++) t += rwTops[i] * max(0.0, 1.0 - abs(q - float(i))); return rwO.y + t; }\nfloat rwHash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }\nfloat rwNoise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(rwHash(i), rwHash(i + vec3(1, 0, 0)), f.x), mix(rwHash(i + vec3(0, 1, 0)), rwHash(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(rwHash(i + vec3(0, 0, 1)), rwHash(i + vec3(1, 0, 1)), f.x), mix(rwHash(i + vec3(0, 1, 1)), rwHash(i + vec3(1, 1, 1)), f.x), f.y), f.z); }')
          .replace('#include <color_fragment>', `#include <color_fragment>
#ifdef RW_SOIL
  diffuseColor.rgb *= 0.6 + 0.8 * rwNoise(vRwAt * 9.0);
#endif
  // (less of the sky reaches down into it)
  diffuseColor.rgb *= 1.0 - 0.5 * smoothstep(0.0, 1.0, rwO.y - vRwAt.y);`)
          .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
  float rwDepth = gl_FragCoord.z;
  if (rwHalf > 0.0 && vRwAt.y < rwTop(rwLocal(vRwAt.xz - rwO.xz).y)) {
    if (cameraPosition.y <= rwO.y) discard;
    vec3 rwLook = vRwAt - cameraPosition;
    // (the ground's top there is not one height: from its highest down to it in a few goes)
    float rwT = (rwO.y - cameraPosition.y) / rwLook.y; vec3 rwQ; vec2 rwXZ;
    for (int i = 0; i < 4; i++) { rwQ = cameraPosition + rwLook * min(rwT, 1.0); rwXZ = rwLocal(rwQ.xz - rwO.xz); rwT = (rwTop(rwXZ.y) - cameraPosition.y) / rwLook.y; }
    rwT = min(rwT, 1.0); rwQ = cameraPosition + rwLook * rwT; rwXZ = rwLocal(rwQ.xz - rwO.xz);
    if (rwXZ.x < rwBox.x || rwXZ.x > rwBox.y || rwXZ.y < rwBox.z || rwXZ.y > rwBox.w) discard;
    float rwZ = (viewMatrix * vec4(rwQ - normalize(rwLook) * (0.004 + 0.03 * rwT), 1.0)).z;
    rwDepth = clamp((vRwP.x * rwZ + vRwP.y) / (-rwZ) * 0.5 + 0.5, 0.0, 1.0);
  }
  gl_FragDepth = rwDepth;`);
      };
      m.customProgramCacheKey = () => 'rw-in-ground' + (m.defines && m.defines.RW_SOIL !== undefined ? '-soil' : '');
      return m;
    }
function rwDrainPaint(geo, f) {
      const P = geo.attributes.position, col = new Float32Array(P.count * 3), c = new THREE.Color();
      for (let i = 0; i < P.count; i++) { f(c, P.getX(i), P.getY(i), P.getZ(i)); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); return geo;
    }
const rwDrainRough = (a, b) => Math.sin(a * 3.1 + b * 1.7) * 0.5 + Math.sin(a * 7.3 - b * 5.1) * 0.3 + Math.sin(a * 17 + b * 13) * 0.2;
// Where the pipe is, so far in (0..1): it lies along the road, clear of the ditches he digs first (beside the trench its end lay where the bucket goes: 43 cm);
// he swings it round, and rolls it over the edge. Local: its middle, how far it is still turned, how it has rolled, where he stands to it
const RW_PIPE_TURN = 0.45;
function rwPipeAt(W, k, p) {
      const D = RW_DRAIN, a = Math.min(1, p / RW_PIPE_TURN), b = Math.max(0, (p - RW_PIPE_TURN) / (1 - RW_PIPE_TURN)), half = W / 2 + 0.65, yaw = (1 - a) * Math.PI / 2, x = a < 1 ? D.beside + (1 - a) * (half - 1) : D.beside * (1 - b);
      const by = D.r + 0.75, hx = x + Math.sin(yaw) * (half - 0.4) + Math.cos(yaw) * by, hz = Math.cos(yaw) * (half - 0.4) - Math.sin(yaw) * by;
      // (rolling it he is at its middle: he walks there along it once it is swung round, rwPipeIn)
      if (b > 0) return { x: k * x, yaw: 0, he: { x: k * Math.max(x + by, D.wide / 2 + D.edge), z: 0 }, to: { x: k * x, z: 0 } };
      return { x: k * x, yaw: k * yaw, he: { x: k * hx, z: hz }, to: { x: k * x + k * Math.sin(yaw) * (half - 0.4), z: Math.cos(yaw) * (half - 0.4) } };
    }
// Where his palms are on it: on the back of it, high up, either side of what he looks at (null: it is over the edge, out of his hands)
const RW_PALM = { up: 0.9, apart: 0.3 };
function rwPipePalms(T, k, p) {
      const P = rwPipeAt(T.W, k, p), D = RW_DRAIN, a = RW_PALM.up;
      if (p > RW_PIPE_TURN && Math.abs(P.x) < D.wide / 2 - 0.1) return null;
      const ax = Math.sin(P.yaw), az = Math.cos(P.yaw), y = T.y + rwPipeLies(T, P) + D.r, dx = P.he.x - P.to.x, dz = P.he.z - P.to.z, along = dx * ax + dz * az, bx = dx - along * ax, bz = dz - along * az, n = Math.hypot(bx, bz) || 1, r = D.r * 1.03;
      const at = s => { const q = T.at(P.to.x + bx / n * r * Math.cos(a) + ax * s * RW_PALM.apart, P.to.z + bz / n * r * Math.cos(a) + az * s * RW_PALM.apart); return new THREE.Vector3(q.x, y + r * Math.sin(a), q.z); };
      return { l: at(1), r: at(-1) };
    }
// He moves it so far with his hands on it; it goes on only as he comes along with it. False: broken off, 'unreachable': he could not come along
async function rwPipePush(e, T, to, ms) {
      const c = e.culvert, k = c.k, hands = () => rwPipePalms(T, k, c.pipe || 0); let last = Date.now(), held = 0;
      const turn = () => { const P = rwPipeAt(T.W, k, c.pipe || 0), q = T.at(P.to.x, P.to.z); return Math.atan2(q.x - state.botPos.x, q.z - state.botPos.z); };
      rwPipeHeld = e.id; rwDrainLook = -1e9; rwDrainFrame(); keloDoing('rollPipe'); setKeloReach(hands, 60000); keloReach.walk = true;
      try {
        state.botRotY = turn(); await earthWait(900); last = Date.now();
        while ((c.pipe || 0) < to) {
          await keloNextFrame(); const now = Date.now(), dt = Math.min(100, now - last); last = now;
          if (e.culvert !== c || !(state.worldEdits || []).includes(e)) return false;
          const P = rwPipeAt(T.W, k, c.pipe || 0), h = T.at(P.he.x, P.he.z), off = Math.hypot(h.x - state.botPos.x, h.z - state.botPos.z);
          state.targetPos = h; if (off < 0.15) state.botRotY = turn();
          if (off > RW_PIPE_LAG) { held += dt; if (held > 15000) return 'unreachable'; continue; }
          held = 0; c.pipe = Math.min(to, (c.pipe || 0) + dt / ms); const R = rwDrains.get(e.id); if (R) rwDrainPose(R);
        }
        return true;
      } finally { rwPipeHeld = null; clearKeloReach(hands); keloReach.walk = false; keloDoing(null); }
    }
const RW_PIPE_LAG = 0.3;   // units: so far may he be behind it
// Swung round by one end, then from its middle rolled over the edge
async function rwPipeIn(e, T) {
      const c = e.culvert;
      for (const [from, to] of [[0, RW_PIPE_TURN], [RW_PIPE_TURN, 1]]) {
        if ((c.pipe || 0) >= to) continue;
        c.pipe = Math.max(c.pipe || 0, from ? from + 1e-6 : 0); const P = rwPipeAt(T.W, c.k, c.pipe);
        if (!(await rwDrainStand(T, P.he.x, P.he.z, P.to.x, P.to.z))) return 'unreachable';
        const r = await rwPipePush(e, T, to, 14000); if (r !== true) return r;
      }
      return true;
    }
// How high over T.y the ground is under it, lying there (its highest along it: it is stiff)
function rwPipeLies(T, at) {
      const half = T.W / 2 + 0.65; let y = -Infinity;
      for (const z of [-0.95, -0.5, 0, 0.5, 0.95]) { const p = T.at(at.x + Math.sin(at.yaw) * z * half, Math.cos(at.yaw) * z * half); y = Math.max(y, getIslandGroundHeight(p.x, p.z)); }
      return y - T.y + 0.02;
    }
function rwDrainMesh(e) {
      const T = rwDrainAt(e), D = RW_DRAIN, tops = rwDrainTops(T), top = z => rwTopAt(tops, T.half, z), g = new THREE.Group(), n = D.spots, L = T.half * 2, seg = L / n, w = D.wide / 2;
      g.position.set(T.x, T.y, T.z); g.rotation.y = T.rot; g.name = 'road drain';
      const U = { rwO: { value: new THREE.Vector3(T.x, T.y, T.z) }, rwDir: { value: new THREE.Vector2(Math.cos(T.rot), Math.sin(T.rot)) }, rwBox: { value: new THREE.Vector4(-w, w, -T.half, -T.half) }, rwTops: { value: tops }, rwHalf: { value: T.half } }, U2 = { ...U, rwHalf: { value: 0 } };   // (U2: the pipe's own, beside the trench it is a thing on the ground as any: 0)
      const mat = (o, u = U) => rwInGround(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, ...o }), u), soil = mat({ defines: { STANDARD: '', RW_SOIL: '' } }), steel = mat({ roughness: 0.42, metalness: 0.65 }, U2), pale = mat({ roughness: 0.85 });
      const add = (geo, m, name, to = g) => { const q = new THREE.Mesh(geo, m); q.name = name; q.receiveShadow = true; q.renderOrder = -2; to.add(q);   // (first: the ground behind the opening is not worked out as well)
        return q; };
      const dirt = (c, x, y, z) => { const k = rwDrainRough(x * 2 + y * 3, z * 2); c.setHex(y > -0.3 ? 0x7a6047 : 0xc79a6a).multiplyScalar(1 + k * 0.12); };   // (the dark topsoil above, clay under it)
      // the four sides, facing in
      const side = (len, x, z, ry) => { const q = new THREE.PlaneGeometry(len, D.deep, Math.ceil(len * 4), 5); q.translate(0, -D.deep / 2, 0); q.rotateY(ry); q.translate(x, 0, z); { const P = q.attributes.position; for (let k = 0; k < P.count; k++) P.setY(k, P.getY(k) + top(P.getZ(k)) * (1 + P.getY(k) / D.deep)); } rwDrainPaint(q, dirt); return add(q, soil, 'road drain trench'); };
      side(L, -w, 0, Math.PI / 2); side(L, w, 0, -Math.PI / 2); side(D.wide, 0, -T.half, 0); side(D.wide, 0, T.half, Math.PI);
      const floors = [], heaps = [], lips = [];
      // (the crumbled edge along it)
      const lip = (s, z0) => { const rows = 9, P = [], I = []; for (let i = 0; i <= rows; i++) { const z = z0 + i / rows * seg, k = rwDrainRough(z * 3, s * 5); [[-0.05 + k * 0.05, -0.05], [0.08 + k * 0.06, 0.045 + k * 0.03], [0.34 + k * 0.14, -0.08]].forEach(q => P.push(s * (w + q[0]), q[1] + top(z), z)); }
        for (let i = 0; i < rows; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j, b = a + 3; if (s > 0) I.push(a, b, a + 1, a + 1, b, b + 1); else I.push(a, a + 1, b, a + 1, b + 1, b); }
        const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); rwDrainPaint(q, c => c.setHex(0x6b5338)); return add(q, soil, 'road drain trench'); };
      for (let i = 0; i < n; i++) {
        const z = -T.half + (i + 0.5) * seg, f = new THREE.PlaneGeometry(D.wide, seg, 6, 5); f.rotateX(-Math.PI / 2);
        for (let k = 0; k < f.attributes.position.count; k++) { const P = f.attributes.position; P.setY(k, -0.03 + rwDrainRough(P.getX(k) * 2, (P.getZ(k) + z) * 2) * 0.03); }
        rwDrainPaint(f, (c, x, y, zz) => c.setHex(0x7d6143).multiplyScalar(1 + rwDrainRough(x * 3, (zz + z) * 3) * 0.2)); f.computeVertexNormals();
        const m = add(f, soil, 'road drain trench'); m.position.z = z; floors.push(m); lips.push([lip(-1, z - seg / 2), lip(1, z - seg / 2)]);
        const h = new THREE.SphereGeometry(1, 16, 7, 0, Math.PI * 2, 0, Math.PI / 2), P = h.attributes.position;
        for (let k = 0; k < P.count; k++) { const y = P.getY(k), r = 1 + rwDrainRough(P.getX(k) * 3 + i, P.getZ(k) * 3) * 0.12; P.setXYZ(k, P.getX(k) * r, y * y * (1 + rwDrainRough(P.getX(k) * 4, P.getZ(k) * 4 + i) * 0.12), P.getZ(k) * r); }
        rwDrainPaint(h, (c, x, y, zz) => c.setHex(0x745b41).multiplyScalar(0.88 + rwDrainRough(x * 6 + i, zz * 6 + y * 5) * 0.22)); h.computeVertexNormals();
        const q = add(h, soil, 'road drain spoil'); q.castShadow = true; q.position.set(-(e.culvert.k || 1) * D.heap, -0.12 + top(z * D.bank), z * D.bank); heaps.push(q);
      }
      // the pipe: corrugated steel, open at both ends
      const pl = T.W + 2 * 0.65, bore = new THREE.CylinderGeometry(D.r, D.r, pl, 28, Math.round(pl * 12), true), B = bore.attributes.position;
      for (let k = 0; k < B.count; k++) { const s = 1 + Math.sin(B.getY(k) * Math.PI * 12) * 0.035; B.setX(k, B.getX(k) * s); B.setZ(k, B.getZ(k) * s); }
      bore.computeVertexNormals(); rwDrainPaint(bore, (c, x, y, z) => c.setHex(0xaeb4b8).multiplyScalar(1 + Math.sin(y * Math.PI * 12) * 0.14 + rwDrainRough(Math.atan2(x, z) * 3, y * 2) * 0.05)); bore.rotateX(Math.PI / 2);
      const pipe = new THREE.Group(); pipe.name = 'culvert pipe'; add(bore, steel, 'culvert pipe', pipe).castShadow = true;
      const inside = bore.clone(); inside.setIndex(new THREE.BufferAttribute(Uint16Array.from(bore.index.array).reverse(), 1)); for (let k = 0; k < inside.attributes.normal.count; k++) inside.attributes.normal.setXYZ(k, -bore.attributes.normal.getX(k), -bore.attributes.normal.getY(k), -bore.attributes.normal.getZ(k));
      rwDrainPaint(inside, c => c.setHex(0x3b3e40)); const bore2 = add(inside, steel, 'culvert pipe', pipe); g.add(pipe);
      // the forms at both ends, and the concrete that rises in them
      const forms = [], walls = [], wood = (c, x, y, z) => c.setHex(0xb98f5c).multiplyScalar(1 + rwDrainRough(z * 9 + x * 0.7, y * 9) * 0.12);
      for (const s of [-1, 1]) {
        const z = s * (T.W / 2 + D.wall), F = new THREE.Group();
        for (const o of [-0.2, 0.2]) { const b = new THREE.BoxGeometry(D.wide - 0.06, D.deep + 0.1, 0.06, 6, 4, 1); b.translate(0, -D.deep / 2 + 0.05, z + o); rwDrainPaint(b, wood); add(b, pale, 'road drain form', F).castShadow = true; }
        for (const x of [-0.55, 0.55]) { const b = new THREE.BoxGeometry(0.08, 0.06, 0.62); b.translate(x, 0.12, z); rwDrainPaint(b, wood); add(b, pale, 'road drain form', F); }
        g.add(F); forms.push(F);
        const c = new THREE.BoxGeometry(D.wide - 0.08, D.deep, 0.33, 6, 1, 2); c.translate(0, D.deep / 2, 0); rwDrainPaint(c, (q, x, y, zz) => q.setHex(0x9d9b94).multiplyScalar(1 + rwDrainRough(x * 5, zz * 5 + y) * 0.06));
        const m = add(c, pale, 'culvert headwall'); m.position.set(0, -D.deep, z); walls.push(m);
      }
      const R = { e, g, T, U, U2, top, floors, heaps, lips, pipe, bore: bore2, forms, walls, seg };
      rwDrains.set(e.id, R); rwDrainPose(R);
      return g;
    }
// As far as it is: e.culvert says it all
function rwDrainPose(R) {
      const c = R.e.culvert, D = RW_DRAIN, k = c.k || 1, on = (v, i) => Math.max(0, Math.min(1, v - i)), dug = c.dug || 0, fill = c.fill || 0, pipe = c.pipe || 0;
      R.lips.forEach((q, i) => q.forEach(m => { m.visible = on(dug, i) > 0.5 && on(fill, Math.floor(i / 2)) < 0.9; }));
      R.floors.forEach((m, i) => { const f = on(dug, i), b = on(fill, Math.floor(i / 2)); m.visible = f > 0; m.position.y = -D.deep * f * (1 - b) + R.top(-R.T.half + (i + 0.5) * R.seg) * (1 - f * (1 - b)); const h = R.heaps[i], a = f * (1 - b); h.visible = a > 0.02; h.scale.set(1.08 + 0.08 * Math.sin(i * 2.3), 0.12 + (0.66 + 0.1 * Math.sin(i * 1.7)) * a, 1.15); });
      R.U.rwBox.value.w = -R.T.half + R.seg * Math.min(D.spots, Math.max(0, dug));
      // (rolled over the edge it goes down into it: on the ground, over the lip, down on the floor)
      const at = rwPipeAt(R.T.W, k, pipe), x = at.x, lip = D.wide / 2 - 0.1, down = Math.max(0, Math.min(1, (lip - Math.abs(x)) / (lip * 0.75))), low = -D.deep + D.r + 0.04;
      const on0 = down < 1 ? rwPipeLies(R.T, at) + D.r : 0, y = on0 + (low - on0) * down * down;
      R.U2.rwHalf.value = down > 0 ? R.T.half : 0;
      R.pipe.position.set(x, y, 0); R.pipe.rotation.set(0, at.yaw, pipe > RW_PIPE_TURN || !pipe ? -x / D.r : 0, 'YXZ');
      R.bore.visible = pipe < 0.6 || pipe >= 1;   // (half in, its dark inside showed as a line where it goes under)
      R.forms.forEach((m, i) => { m.visible = (c.forms || 0) > i && fill < 0.02; });
      R.walls.forEach((m, i) => { const w = on(c.wall || 0, i); m.visible = w > 0; m.scale.y = Math.max(0.01, w * 1.03); });
      // (what stands still is not worked out anew each frame, so it is told)
      for (const m of [...R.floors, ...R.heaps, R.pipe, ...R.walls]) { m.updateMatrix(); m.updateMatrixWorld(true); }
    }

// --- Machines keep off while it is open, and he walks round it ----------------------------------------------
// What lies there now: the open trench, the spoil beside it, the pipe until it is in
let rwPipeHeld = null;   // (the road whose pipe he has his hands on: it goes where he goes, not in his way. Still in it, he could not come after it: LA 9 stood still there)
function rwDrainBoxes(e) {
      const c = e.culvert, D = RW_DRAIN, T = rwDrainAt(e), k = c.k || 1, box = (x, hw, z0, z1) => ({ ...T.at(x, (z0 + z1) / 2), hw, hd: (z1 - z0) / 2, rot: T.rot, roadDrain: e.id }), out = [], seg = T.half * 2 / D.spots;
      const dug = Math.ceil((c.dug || 0) - 1e-6), left = 2 * Math.floor((c.fill || 0) + 1e-6);
      if (dug > left) out.push(box(0, D.wide / 2, -T.half + left * seg, -T.half + dug * seg), box(-k * D.heap, 1.45, (-T.half + (left + 0.5) * seg) * D.bank - 1.25, (-T.half + (dug - 0.5) * seg) * D.bank + 1.25));
      if ((c.pipe || 0) < 0.02 && rwPipeHeld !== e.id) out.push(box(rwPipeAt(T.W, k, 0).x, T.W / 2 + 0.65, -D.r, D.r));
      return out;
    }
// (put back whenever the list was made anew: a load, LA's coming or going)
let rwDrainLook = 0, rwDrainSet = '';
function rwDrainFrame() {
      const now = performance.now(); if (now - rwDrainLook < 400) return; rwDrainLook = now;
      if (typeof worldObstacles === 'undefined') return;
      const open = (state.worldEdits || []).filter(e => e.type === 'road' && rwDrainOpen(e));
      if (!open.length && !rwDrainSet) return;
      for (const id of rwDrains.keys()) if (!open.some(e => e.id === id)) rwDrains.delete(id);
      const list = open.flatMap(rwDrainBoxes), key = JSON.stringify(list);
      if (key === (list.length ? rwDrainSet : '[]') && worldObstacles.filter(o => o.roadDrain).length === list.length) return;
      rwDrainSet = list.length ? key : '';
      worldObstacles = worldObstacles.filter(o => !o.roadDrain).concat(list);
      if (typeof currentPathKey !== 'undefined') currentPathKey = '';
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(rwDrainFrame);

// --- The work ---------------------------------------------------------------------------------------------
// One value of the record from here to there in so long, drawn as it goes; false: he was broken off
async function rwDrainMove(e, key, to, ms, each = null) {
      const c = e.culvert, from = c[key] || 0; let k = 0, last = Date.now();
      while (k < 1) {
        await keloNextFrame();
        const now = Date.now(); k = Math.min(1, k + Math.min(100, now - last) / ms); last = now;
        if (e.culvert !== c || !(state.worldEdits || []).includes(e)) return false;
        c[key] = from + (to - from) * k; const R = rwDrains.get(e.id); if (R) rwDrainPose(R);
        if (each) each(k);
      }
      return true;
    }
// One bucket out of the trench at local z (dug: how many spots are dug then), laid on the heap beside it
async function rwDrainBucket(ex, e, T, i) {
      const m = vehicleMeshes[ex.id], u = m && m.userData, k = e.culvert.k, z = -T.half + (i + 0.5) * T.half * 2 / RW_DRAIN.spots, y = T.y - m.position.y;
      const ang = p => Math.atan2(-(p.z - m.position.z), p.x - m.position.x) - m.rotation.y, far = p => Math.hypot(p.x - m.position.x, p.z - m.position.z);
      const dig = T.at(k * 0.45, z), near = T.at(-k * 0.35, z), heap = T.at(-k * RW_DRAIN.heap, z * RW_DRAIN.bank), P = (p, d, low, bucket) => { const q = rwDrainReach(m, d, y + low, bucket); return { swing: ang(p), boom: q.boom, stick: q.stick, bucket }; };
      const go = (p, ms) => excavatorArm(ex, p, ms, T);
      if (!(await go(P(dig, far(dig), 1.3, -0.5), 1300))) return false;
      if (!(await go(P(dig, far(dig), -0.55, -0.1), 900))) return false;
      if (typeof _vehEmitPuff === 'function') _vehEmitPuff(dig.x, T.y + 0.15, dig.z, 0x7d5a38, 0.9, 0.7, 0.2, 0.6, 0.2);
      const cut = rwDrainMove(e, 'dug', i + 1, 1100, null), pull = await go(P(near, far(near), -RW_DRAIN.deep + 0.1, 0.5), 1100);
      if (!(await cut) || !pull) return false;
      if (!(await go(P(near, far(near), 1.5, 1), 1000))) return false;
      if (!(await go(P(heap, far(heap), 1.5, 1), 700))) return false;
      return go(P(heap, far(heap), 1.3, -0.5), 700);
    }
// Its arm so that the bucket, turned like this, is so far out and so low (found by trying it, once for each way it is turned)
const rwDrainReaches = new WeakMap();
function rwDrainReach(m, far, low, bucket) {
      const u = m.userData; let all = rwDrainReaches.get(m); if (!all) rwDrainReaches.set(m, all = {});
      let T = all[bucket];
      if (!T) {
        T = all[bucket] = []; const was = excavatorArmNow(u), box = new THREE.Box3(), c = new THREE.Vector3();
        for (let boom = 0; boom <= 1.2; boom += 0.05) for (let stick = -2.6; stick <= -0.8; stick += 0.1) { excavatorArmSet(u, { swing: 0, boom, stick, bucket }); u.house.updateMatrixWorld(true); box.setFromObject(u.bucket); box.getCenter(c); T.push({ boom, stick, x: Math.hypot(c.x - m.position.x, c.z - m.position.z), y: box.min.y - m.position.y }); }
        excavatorArmSet(u, was); m.updateMatrixWorld(true);
      }
      let best = null; for (const q of T) { const n = Math.abs(q.x - far) + Math.abs(q.y - low) * 1.5; if (!best || n < best.n) best = { ...q, n }; }
      return best;
    }
// He stands by the trench at local (x, z) and looks at (lx, lz); false: he did not get there
async function rwDrainStand(T, x, z, lx, lz) {
      const p = T.at(x, z), q = T.at(lx, lz), dx = state.botPos.x - T.x, dz = state.botPos.z - T.z, hx = Math.cos(T.rot) * dx - Math.sin(T.rot) * dz, hz = Math.sin(T.rot) * dx + Math.cos(T.rot) * dz;
      // (over to the other side: well clear round the nearer end of it. Close along what lies there he turned to and fro and gave up)
      const near = Math.hypot(hx, hz) < 14;
      if (x * hx < 0 || !near) {
        const end = (hz + z < 0 ? -1 : 1) * (T.half + 2.2), off = q => (q < 0 ? -1 : 1) * Math.max(Math.abs(q), q * (T.k || 1) < 0 ? 4.6 : 1.9);   // (the spoil lies on the side away from k)
        for (const at of [near && T.at(off(hx), end), T.at(off(x), end)].filter(Boolean)) await walkToJobSpot(at, 30000);
      }
      if (!(await walkToJobSpot(p, 60000))) return false;
      state.botRotY = Math.atan2(q.x - state.botPos.x, q.z - state.botPos.z); return true;
    }
function rwDrainSpade() { if (typeof carriedObject !== 'undefined' && carriedObject && carriedObject.userData.rwSpade) return;   // (the one he has: he laid it down and took another at every end)
      if (typeof setCarriedObject === 'function' && typeof buildItemModel3D === 'function') { const o = buildItemModel3D('A digging shovel', { label: false }); if (o && o.userData) o.userData.rwSpade = true; setCarriedObject(o, 0, { inHand: true }); } }
function rwDrainHandsFree() { state.microPose = 'normal'; if (typeof setCarriedObject === 'function') setCarriedObject(null); }
// By which side of it the pipe lies and the mixer comes: where there is room for the truck, its back to the trench
function rwDrainSide(e, mixer) {
      const len = Math.hypot(e.toX - e.x, e.toZ - e.z) || 1, rot = Math.atan2(-(e.toZ - e.z), e.toX - e.x);
      if (!mixer || typeof rwRoomFor !== 'function') return 1;
      return [1, -1].find(k => rwRoomFor(mixer, rwAlong(e, 0.5 + k * RW_MIXER_OFF / len), k > 0 ? rot : rot + Math.PI)) || 1;
    }
const RW_MIXER_OFF = 12.6;   // units: its own middle from the trench's, the chute's end 3 u from it
// The parts, one a call: true when it lies there, shut; false: more to do; 'unreachable' and the like as any step
async function rwLayDrain(t, e, mixer, pour) {
      const c = e.culvert, T = rwDrainAt(e), D = RW_DRAIN, k = c.k = c.k || rwDrainSide(e, mixer), len = Math.hypot(e.toX - e.x, e.toZ - e.z) || 1, rot = T.rot; T.k = k;
      rwDrainLook = 0; rwDrainFrame();
      const say = (title, speech) => rwSay(t, `${t.title}: ${title}`, speech), kept = () => { savePersistentBrainState(); return false; };
      if (!rwDrains.has(e.id)) rwRender(e);
      // 1. the trench, across the road
      if ((c.dug || 0) < D.spots) {
        c.dug = Math.floor(c.dug || 0);
        const ex = rwGearOwned('excavator'), at = rwAlong(e, c.d - k * D.stand / len), face = k > 0 ? rot : rot + Math.PI;
        say('the trench for the drain', 'A trench right across the road for the pipe, a little deeper on the low side.');
        const there = ex && !c.byHand && (await driveVehicle(ex, at, 'Bringing the excavator to the drain', { rotY: face })) !== false && Math.hypot(ex.x - at.x, ex.z - at.z) < 1.6 && Math.abs(Math.sin(((ex.rotY || 0) - face) / 2)) < 0.15 && keloAtVehicle(ex);
        if (there) {
          const type = vehicleTypeFor(ex.name); state.riding = ex.id; state.ridingMode = 'land'; state.ridingSpeed = type ? type.speed : 1; state.botRotY = (ex.rotY || 0) + Math.PI / 2;
          let ok = true;
          try { await vehClimbIn(ex); for (let i = c.dug; i < D.spots && ok; i++) ok = await rwDrainBucket(ex, e, T, i); if (ok) await excavatorRest(ex, T);
            // (and back a little: left where it dug, he found no way between its blade and the spoil)
            if (ok && typeof tripReverse === 'function') { state.botRotY = (ex.rotY || 0) + Math.PI / 2; await tripReverse(ex, { x: state.botPos.x - Math.cos(face) * D.back, z: state.botPos.z + Math.sin(face) * D.back }, 1.6); } }
          finally { c.dug = Math.floor(c.dug + 1e-6); state.riding = null; state.ridingMode = null; state.ridingSpeed = 1; await vehClimbOut(ex); state.targetPos = { ...state.botPos }; }
          if (!ok) c.byHand = true;
          // (and off the road at once, he stands by its door: left there its boom reached to where he shovels the trench shut, and he had to come round for it)
          else { if (typeof gainSkill === 'function') gainSkill('excavator', 'driving the excavator', 2); await rwClearLine(e, []); }
        } else c.byHand = true;   // (no room for the machine there: with the shovel, then)
        if (c.byHand && c.dug < D.spots) {
          say('the trench for the drain, by hand', 'No room for the excavator here. Then I dig it with the shovel, backwards along the line.');
          try { for (let i = c.dug; i < D.spots; i++) { const z = -T.half + (i + 0.5) * T.half * 2 / D.spots; rwDrainSpade(); if (!(await rwDrainStand(T, 0, z + 1.5, 0, z))) return 'unreachable'; state.microPose = 'digging'; if (!(await rwDrainMove(e, 'dug', i + 1, 9000))) return false; state.microPose = 'normal'; } } finally { rwDrainHandsFree(); }
        }
        return kept();
      }
      // 2. the pipe rolled in from beside it
      if ((c.pipe || 0) < 1) {
        say('the pipe goes in', 'Corrugated steel, 45 centimetres across. Swing it round, over the edge and down.');
        { const r = await rwPipeIn(e, T); if (r !== true) return r; }
        const need = rwNeeds(t.data); { const a = rwShare(t.data, need, 'culvert'); rwUse('culvert', a); rwUsedFor(t.data, 'culvert', a); }
        return kept();
      }
      // 3. the headwalls: the mixer backed up short of the trench, forms, concrete
      if ((c.wall || 0) < 2 || (c.forms || 0) > 0) {
        const r = await pour(); if (r !== true) return r;
        const to = rwAlong(e, c.d + k * RW_MIXER_OFF / len);
        await rwClearLine(e, [mixer.id]);
        if (Math.hypot(mixer.x - to.x, mixer.z - to.z) > 2.5 && !(await rwDrive(mixer, to, 'Backing the ready-mix up to the drain', { rotY: k > 0 ? rot : rot + Math.PI }))
          && !(await rwDrive(mixer, rwAlong(e, k > 0 ? 1 : 0), 'Taking the ready-mix to the road', undefined, 8))) return 'unreachable';
        say('pouring the headwalls', 'Forms at each end of the pipe, chute down, pour. The headwalls hold the fill and stop the water washing it out.');
        const x = k * (D.wide / 2 + D.edge);
        try {
          if ((c.wall || 0) < 0.5) for (let i = Math.floor(c.forms || 0); i < 2; i++) { const z = (i ? 1 : -1) * (T.W / 2 + D.wall); if (!(await rwDrainStand(T, x, z, 0, z))) return 'unreachable'; state.microPose = 'kneel'; await earthWait(1500); c.forms = i + 1; const R = rwDrains.get(e.id); if (R) rwDrainPose(R); await earthWait(1500); state.microPose = 'normal'; }
          mixer.pouring = true;
          for (let i = Math.floor(c.wall || 0); i < 2; i++) { const z = (i ? 1 : -1) * (T.W / 2 + D.wall); rwDrainSpade(); if (!(await rwDrainStand(T, x, z, 0, z))) return 'unreachable'; state.microPose = 'digging'; if (!(await rwDrainMove(e, 'wall', i + 1, 7000))) return false; state.microPose = 'normal'; }
          // (the forms out again, by hand, the one he is at first)
          state.microPose = 'normal';
          for (let i = 1; i >= 0; i--) { const z = (i ? 1 : -1) * (T.W / 2 + D.wall); if (!(await rwDrainStand(T, x, z, 0, z))) return 'unreachable'; state.microPose = 'kneel'; await earthWait(1500); c.forms = i; const R = rwDrains.get(e.id); if (R) rwDrainPose(R); state.microPose = 'normal'; }
        } finally { c.wall = Math.floor((c.wall || 0) + 1e-6); mixer.pouring = false; state.microPose = 'normal'; }
        if (typeof useReadyMixFor === 'function') useReadyMixFor('the culvert headwalls');
        return kept();
      }
      // 4. shut again, from the heap beside it
      say('shovelling the drain shut', 'Earth back in round the pipe in layers, trodden down, and the road is whole again.');
      try {
        for (let i = Math.floor(c.fill || 0); i < 3; i++) { const z = (i - 1) * T.half * 2 / 3 * D.bank; rwDrainSpade(); if (!(await rwDrainStand(T, -k * (D.heap + 2.15), z, 0, z))) return 'unreachable'; state.microPose = 'digging'; if (!(await rwDrainMove(e, 'fill', i + 1, 7000))) return false; state.microPose = 'normal'; }
      } finally { c.fill = Math.floor((c.fill || 0) + 1e-6); rwDrainHandsFree(); }
      e.culvert = { d: c.d }; e.headwalls = true; t.data.headwalls = true; rwDrains.delete(e.id); rwDrainLook = 0; rwRender(e); rwDrainFrame(); savePersistentBrainState();
      return true;
    }
// The pipe is laid out beside the line while he is off for the excavator, not before his eyes
const RW_PIPE_FAR = 40;
if (typeof RW_STEP_RUN !== 'undefined' && RW_STEP_RUN.drain) {
  const rwDrainBase = RW_STEP_RUN.drain;
  RW_STEP_RUN.drain = async function (t) {
      const J = t.data, e = rwEdit(t);
      if (J.runway || !e || e.culvert || J.ditched) return rwDrainBase(t);
      const timer = setInterval(() => {
        const p = rwAlong(e, 0.5); if (e.culvert || Math.hypot(state.botPos.x - p.x, state.botPos.z - p.z) < RW_PIPE_FAR) return;
        e.culvert = { d: 0.5, open: true, k: rwDrainSide(e, findVehicle('mixer')) }; rwRender(e); clearInterval(timer);
      }, 1000);
      try { return await rwDrainBase(t); } finally { clearInterval(timer); }
    };
}
