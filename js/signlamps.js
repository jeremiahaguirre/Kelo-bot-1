// Kelo-bot-1 — js/signlamps.js
// Loaded after signs.js, before scene.js. The lamps at the signs outside (LOOK-5; Jeremiah, 2026-12-22: "add signage lighting or lamps later",
// "signs coming out of the ground get floor flood lamps"). Real lamps (Blender: tools/blender/buildings/sign_lamps.py), on by the hour with the
// street lamps (js/roads.js). None of them is a light of the engine's: what a lamp throws on its board and the wall is worked out from where the
// lamps really are and drawn over them, so it costs a handful of small draws and no material pays for another lamp.
//   neck   goosenecks on the wall over the board, where there is wall
//   bar    a bar light along the board's top edge, right under an eave or a parapet
//   flood  flood lamps on the ground before a board on posts
// wall: the colour of the wall under the lamps (none: only the board is lit)
const SIGN_LAMPS = [
  { re: /^KELO-1'S WORKSHOP$/, kind: 'neck', wall: 0x8f959b, also: /^FABRICATION  •  ELECTRONICS/ },
  { re: /^KELO-1 WORKSHOP  •  NORTH YARD$/, kind: 'neck', wall: 0x8f959b },
  { re: /^NORTH BUILDING  •  FABRICATION$/, kind: 'bar', wall: 0x8f959b },
  { re: /^HANGAR & ASSEMBLY$/, kind: 'bar', wall: 0x3a4a68 },
  { re: /^HANGAR 2  •  ASSEMBLY/, kind: 'bar', wall: 0x3a4a68 },
  { re: /^GARAGE HALL$/, kind: 'bar', wall: 0x3a4a68 },
  { re: /^(BEAN & BYTE CAFE|NETNODE \/\/ CYBER|POST OFFICE · HUB|STOREHOUSE · AS\/RS|TRADE COUNTER|QUARRY OFFICE|PACKING SHED|MILK HOUSE)$/, kind: 'bar' },
  { re: /^(KELO-1 CONCRETE & ASPHALT|ONE WAY - TRUCKS|WEIGHBRIDGE - STOP|WASHOUT|KELO-1 READY-MIX|KELO-1 HOT MIX|KELO-1 STONE QUARRY)$/, kind: 'flood' },
  { re: /^KELO-1 MUSEUM OF ART & IDEAS$/, kind: 'bar', power: 0.16 }   // (a cream board: under the lamp of the dark ones it glowed white and its words were gone)
];
const SIGN_LAMP = { u: 1.6, near: 260, neck: 'sign-gooseneck.glb', bar: 'sign-bar.glb', flood: 'sign-flood.glb', warm: [1.0, 0.8, 0.52],
  every: 2.5,                                   // about so far apart along a board (1.6 m)
  neckUp: 0.36, neckOut: 0.70, neckMouth: 0.16, // the plate over the board's top; its mouth out from the wall and over the board's top
  barUp: 0.0, barOut: 0.44,
  floodOut: 1.9, floodUp: 0.31 };
const signLamps = { list: [], known: new WeakSet(), counted: 0, kinds: {}, lit: [], baked: new Map(), group: null, glow: { value: 0 }, shown: '', at: null, lens: null, obstacles: [] };

function signLampOf(text) { return SIGN_LAMPS.find(k => k.re.test(text)) || null; }
// Along a board `w` wide: how many lamps, and how far apart
function signLampRow(kind, w) {
      if (kind === 'bar') return { n: 0, gap: w };
      const n = Math.max(2, Math.round(w / (kind === 'flood' ? 3 : SIGN_LAMP.every)));
      return { n, gap: w / n };
    }
// Everything about one sign's lamps in its own upright frame (x along the board, y up, z out from its words; world units, 0 = the board's middle)
function signLampPlan(s, k, spec, groundY = null, floodOut = SIGN_LAMP.floodOut) {
      const w = s.w * k, h = s.h * k, L = SIGN_LAMP, mk = s.make || {}, arm = Array.isArray(mk.arms) && mk.arms.length ? Math.max(...mk.arms.map(a => a[1])) : 0, back = ((mk.thick || 0) + arm) * k, row = signLampRow(spec.kind, w), xs = [];
      for (let i = 0; i < row.n; i++) xs.push((i - (row.n - 1) / 2) * row.gap);
      if (spec.kind === 'neck') return { ...row, w, h, back, xs, foot: { y: h / 2 + L.neckUp, z: -back }, lamp: { y: h / 2 + L.neckMouth, z: L.neckOut - back }, aim: -h * 0.4, power: 1.15 };
      if (spec.kind === 'bar') return { ...row, w, h, back, xs, foot: { y: h / 2 + L.barUp, z: 0 }, lamp: { y: h / 2 + L.barUp - 0.04, z: L.barOut }, aim: -h * 0.35, power: spec.power || 0.55 };
      return { ...row, w, h, back, xs, foot: { y: groundY, z: floodOut }, lamp: { y: groundY + L.floodUp, z: floodOut }, aim: 0, power: 13 };
    }
// Is a flood lamp at (x, z) clear of every road and of the plants' truck loop (a lamp's half width and 0.7 to spare)?
function signLampClear(x, z) {
      const P = SITE.plants;
      return sitePolylineDistance(P.loop, x, z) > P.laneW / 2 + 1 && !SITE.roads.some(r => r.pts && sitePolylineDistance(r.pts, x, z) < (r.w || 0) / 2 + 1);
    }
const SIGN_LIGHT_VERT = `attribute vec2 aP; attribute vec4 aL; attribute vec4 aK; attribute vec3 aC; attribute float aT; varying vec2 vP, vUv; varying vec4 vL, vK; varying vec3 vC; varying float vFar, vT;
void main() { vT = aT; vP = aP; vL = aL; vK = aK; vC = aC; vUv = uv; vec4 mv = modelViewMatrix * vec4( position, 1.0 ); vFar = length( mv.xyz ); gl_Position = projectionMatrix * mv; }`;
// (vP: the point on the board or wall; vL: number of lamps, gap, their height, their distance out; vK: where they aim, power, half the row, the plane's own depth)
const SIGN_LIGHT_FRAG = `uniform sampler2D map0, map1, map2, map3; uniform float uGlow; uniform vec3 uWarm; varying vec2 vP, vUv; varying vec4 vL, vK; varying vec3 vC; varying float vFar, vT;
float one( float x ) { vec3 d = vec3( vP.x - x, vP.y - vL.z, - vL.w - vK.w ); float r2 = dot( d, d ), r = sqrt( r2 ); vec3 a = normalize( vec3( 0.0, vK.x - vL.z, - vL.w ) );
  return ( - d.z / r ) * smoothstep( 0.42, 0.9, dot( d / r, a ) ) / ( r2 + 0.12 ); }
void main() { float e = 0.0;
  if ( vL.x < 0.5 ) { float x = clamp( vP.x, - vK.z, vK.z ); e = one( x ) + 0.5 * ( one( clamp( vP.x - 0.5, - vK.z, vK.z ) ) + one( clamp( vP.x + 0.5, - vK.z, vK.z ) ) ); }
  else { float m = ( vL.x - 1.0 ) * 0.5, c = floor( vP.x / vL.y + m + 0.5 ); for ( int i = - 2; i <= 2; i ++ ) { float k = c + float( i ); if ( k > - 0.5 && k < vL.x - 0.5 ) e += one( ( k - m ) * vL.y ); } }
  vec3 paint = vC; vec2 dx = dFdx( vUv ), dy = dFdy( vUv );
  if ( vT < - 0.5 ) paint *= smoothstep( 0.0, 0.15, vUv.x ) * smoothstep( 0.0, 0.15, 1.0 - vUv.x ) * smoothstep( 0.0, 0.25, vUv.y ) * smoothstep( 0.0, 0.04, 1.0 - vUv.y );
  else if ( vT < 0.5 ) paint *= textureGrad( map0, vUv, dx, dy ).rgb;
  else if ( vT < 1.5 ) paint *= textureGrad( map1, vUv, dx, dy ).rgb;
  else if ( vT < 2.5 ) paint *= textureGrad( map2, vUv, dx, dy ).rgb;
  else paint *= textureGrad( map3, vUv, dx, dy ).rgb;
  gl_FragColor = vec4( paint * uWarm * ( min( e * vK.y, 1.6 ) * uGlow * exp( - vFar * 0.0025 ) ), 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
function signLightMaterial(sheets) {
      return new THREE.ShaderMaterial({ uniforms: { ...Object.fromEntries([0, 1, 2, 3].map(i => ['map' + i, { value: sheets[i] || sheets[0] || null }])), uGlow: signLamps.glow, uWarm: { value: new THREE.Vector3(...SIGN_LAMP.warm) } }, vertexShader: SIGN_LIGHT_VERT, fragmentShader: SIGN_LIGHT_FRAG,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    }
function signLampPlain(m) {
      Object.assign(m.userData, { noShadow: true, castLocked: true, keepLook: true }); m.castShadow = m.receiveShadow = false; m.frustumCulled = false; m.matrixAutoUpdate = false;
      if (typeof chunkDynamic !== 'undefined' && chunkDynamic.add) chunkDynamic.add(m);
      signLamps.group.add(m); return m;
    }
// The lit patches: one mesh for the walls and up to four sheets of words (one for each sheet was three draws in the town). Each sign has its
// four corners in it, drawn while the sign is. sheet: which of them it is painted from, -1 a wall
function signLightMesh(sheets, items) {
      const g = new THREE.BufferGeometry(), A = { position: [], uv: [], aP: [], aL: [], aK: [], aC: [], aT: [] };
      items.forEach(({ S, x0, x1, y0, y1, z, uv, col, sheet }) => { const P = S.plan; [[x0, y0, 0, 0], [x1, y0, 1, 0], [x1, y1, 1, 1], [x0, y1, 0, 1]].forEach(([x, y, a, b]) => {
        const p = new THREE.Vector3(x, y, z).applyMatrix4(S.frame); A.position.push(p.x, p.y, p.z); A.uv.push(uv ? uv[0] + (uv[2] - uv[0]) * a : a, uv ? uv[1] + (uv[3] - uv[1]) * b : b);
        A.aP.push(x, y - (S.off || 0)); A.aL.push(P.n, P.gap, P.lamp.y, P.lamp.z); A.aK.push(P.aim, P.power, P.w / 2, -z); A.aC.push(...col); A.aT.push(sheet); }); });
      Object.entries({ position: 3, uv: 2, aP: 2, aL: 4, aK: 4, aC: 3, aT: 1 }).forEach(([n, c]) => g.setAttribute(n, new THREE.Float32BufferAttribute(A[n], c)));
      g.setIndex(new THREE.BufferAttribute(new Uint16Array(items.length * 6), 1)); g.setDrawRange(0, 0);
      const m = new THREE.Mesh(g, signLightMaterial(sheets)); m.name = 'signLight'; m.visible = false; m.renderOrder = 2; m.userData.items = items;
      return signLampPlain(m);
    }
function signLampsBuild() {
      const T = signLamps, V = (x, y, z) => new THREE.Vector3(x, y, z);
      T.lit.forEach(m => { T.group.remove(m); m.geometry.dispose(); m.material.dispose(); }); T.lit = [];
      const boards = new Map(), walls = [];
      T.list.forEach(S => {
        const c = S.sign.cell, rim = (S.sign.make || {}).rim || 0, cu = (c.u1 - c.u0) * rim / S.sign.w, cv = (c.v1 - c.v0) * rim / S.sign.h, r = rim * S.k, w = S.sign.w * S.k / 2 - r, h = S.sign.h * S.k / 2 - r;
        if (!boards.has(c.s)) boards.set(c.s, []);
        boards.get(c.s).push({ S, x0: -w, x1: w, y0: -h, y1: h, z: 0.004, uv: [c.u0 + cu, c.v0 + cv, c.u1 - cu, c.v1 - cv], col: [1, 1, 1] });
        if (S.spec.wall && !S.under) {
          // (round the boards, not over them: a board as thin as the cladding's ribs lay behind the lit patch)
          const q = new THREE.Color(S.spec.wall), P = S.plan, low = T.list.filter(o => o.under && o.plan === P).reduce((y, o) => Math.min(y, -o.off - o.sign.h * o.k / 2), -P.h / 2);
          const X = P.w / 2 + 1.6, x = P.w / 2, y0 = -P.h / 2 - 2.6, y1 = P.h / 2 + (S.spec.kind === 'neck' ? 0.34 : 0.1), t = P.h / 2;
          [[-X, -x, y0, y1], [x, X, y0, y1], [-x, x, t, y1], [-x, x, y0, low]].forEach(([a, b, c, d]) => walls.push({ S, x0: a, x1: b, y0: c, y1: d, z: 0.045 - P.back, uv: [(a + X) / (2 * X), (c - y0) / (y1 - y0), (b + X) / (2 * X), (d - y0) / (y1 - y0)], col: [q.r, q.g, q.b] }));
        }
      });
      const all = [...boards];
      for (let i = 0; i < Math.max(1, all.length); i += 4) {
        const four = all.slice(i, i + 4), items = four.flatMap(([, l], t) => l.map(q => ({ ...q, sheet: t }))); if (i === 0) items.push(...walls.map(q => ({ ...q, sheet: -1 })));
        if (items.length) T.lit.push(signLightMesh(four.map(([c]) => c.tex), items));
      }
      signLampsBake();
    }
// The lamps themselves: they never move, so all of one material, of whatever kind, are one mesh, each where it stands; drawn of it are only those
// near the camera (one draw a kind, part and material was eight draws in the town)
function signLampKind(kind) {
      const T = signLamps; if (T.kinds[kind]) return T.kinds[kind];
      const K = T.kinds[kind] = { parts: [], box: null };
      if (typeof buildingModelFile !== 'function') return K;
      buildingModelFile(SIGN_LAMP[kind]).then(tmpl => {
        if (!tmpl) return;
        tmpl.updateMatrixWorld(true); K.box = new THREE.Box3().setFromObject(tmpl);
        const inv = new THREE.Matrix4().copy(tmpl.matrixWorld).invert();
        tmpl.traverse(o => { if (!o.isMesh) return; let part = 'lamp'; for (let p = o; p; p = p.parent) if (/^(arm|bar)/.test(p.name)) part = p.name.slice(0, 3);
          K.parts.push({ g: o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)), mat: o.material, part }); });
        if (kind === 'flood') signLampsSolid();
        signLampsBake();
      });
      return K;
    }
// Where each part of a sign's lamps stands
function signLampPlaces(S, part) {
      const P = S.plan, u = SIGN_LAMP.u, q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), S.ry);
      const put = (x, y, z, sx = u, world = null) => new THREE.Matrix4().compose(world || new THREE.Vector3(x, y, z).applyMatrix4(S.frame), q, new THREE.Vector3(sx, u, u));
      if (S.spec.kind === 'bar') return part === 'arm' ? [-1, 1].map(e => put(e * (P.w / 2 + 0.006), P.foot.y, P.foot.z)) : [put(0, P.foot.y, P.foot.z, P.w)];
      return S.spec.kind === 'flood' ? S.feet.map(f => put(0, 0, 0, u, f)) : P.xs.map(x => put(x, P.foot.y, P.foot.z));
    }
function signLampsBake() {
      const T = signLamps, by = new Map(), v = new THREE.Vector3(), N = new THREE.Matrix3(); if (!T.group) return;
      T.list.forEach(S => { const K = !S.under && T.kinds[S.spec.kind]; if (K) K.parts.forEach(({ g, mat, part }) => {
        const n = mat.name || mat.uuid; if (!by.has(n)) by.set(n, { mat, pos: [], nor: [], ix: [], runs: [] }); const B = by.get(n), from = B.ix.length;
        signLampPlaces(S, part).forEach(M => { const at = B.pos.length / 3, p = g.attributes.position, m = g.attributes.normal; N.getNormalMatrix(M);
          for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); B.pos.push(v.x, v.y, v.z); v.fromBufferAttribute(m, i).applyMatrix3(N).normalize(); B.nor.push(v.x, v.y, v.z); }
          for (let i = 0; i < (g.index ? g.index.count : p.count); i++) B.ix.push(at + (g.index ? g.index.getX(i) : i)); });
        B.runs.push({ S, from, n: B.ix.length - from }); }); });
      T.baked.forEach(m => { T.group.remove(m); m.geometry.dispose(); }); T.baked.clear();
      by.forEach((B, n) => {
        const g = new THREE.BufferGeometry(), lens = /lens/.test(n); g.setAttribute('position', new THREE.Float32BufferAttribute(B.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(B.nor, 3));
        g.setIndex(new THREE.BufferAttribute(new Uint32Array(B.ix.length), 1).setUsage(THREE.DynamicDrawUsage)); g.setDrawRange(0, 0);
        if (lens && !T.lens) { T.lens = B.mat.clone(); T.lens.emissive = new THREE.Color(0xffc978); T.lens.emissiveIntensity = 0; }
        const m = new THREE.Mesh(g, lens ? T.lens : B.mat); m.name = 'signLamp ' + n; m.visible = false; Object.assign(m.userData, { ix: Uint32Array.from(B.ix), runs: B.runs });
        T.baked.set(n, signLampPlain(m)); });
      T.shown = '';
    }
// A flood lamp stands in the way: its collider is its model's own size
function signLampsSolid() {
      const b = signLamps.kinds.flood && signLamps.kinds.flood.box; if (!b || typeof obstacleBox !== 'function' || typeof addObstacle !== 'function') return;
      const r = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2 * SIGN_LAMP.u;
      signLamps.list.forEach(S => { if (S.spec.kind !== 'flood' || S.solid) return; S.solid = true;
        S.feet.forEach(f => { const o = obstacleBox(f.x, f.z, r, r, { signLamp: true }); signLamps.obstacles.push(o); addObstacle(o); }); });
    }
function signLampsFind() {
      const T = signLamps; if (T.counted === signList.length && !signList.some(s => s.mounted && !T.known.has(s))) return;
      T.counted = signList.length; let fresh = false;
      for (const s of signList) {
        if (T.known.has(s) || !s.mounted) continue; T.known.add(s);
        const spec = signLampOf(s.text), main = !spec && SIGN_LAMPS.find(k => k.also && k.also.test(s.text));
        if (!spec && !main) continue;
        if (!T.group) { T.group = new THREE.Group(); T.group.name = 'signLamps'; scene.add(T.group); }
        const M = s.at && s.root ? new THREE.Matrix4().multiplyMatrices(s.root.matrixWorld, s.at) : (s.mesh.updateWorldMatrix(true, false), s.mesh.matrixWorld), k = new THREE.Vector3().setFromMatrixScale(M).x, at = new THREE.Vector3().setFromMatrixPosition(M), n = new THREE.Vector3(0, 0, 1).transformDirection(M), ry = Math.atan2(n.x, n.z);
        const S = { sign: s, k, spec: spec || main, at, frame: new THREE.Matrix4().makeRotationY(ry).setPosition(at), ry, feet: [], off: 0, plan: null };
        if (spec) {
          const out = (x, z) => new THREE.Vector3(x, 0, z).applyMatrix4(S.frame), plan = o => signLampPlan(s, k, spec, spec.kind === 'flood' ? getIslandGroundHeight(at.x, at.z) - at.y : null, o);
          // (as far before the board as the roads leave room for)
          const fits = o => plan(o).xs.every(x => { const p = out(x, o); return signLampClear(p.x, p.z); }), P = S.plan = plan(spec.kind === 'flood' ? [1.9, 1.6, 1.3, 1.0].find(fits) || 1.0 : undefined);
          if (spec.kind === 'flood') S.feet = P.xs.map(x => { const p = out(x, P.foot.z); p.y = getIslandGroundHeight(p.x, p.z); return p; });
          signLampKind(spec.kind);
        } else S.wait = main;
        T.list.push(S); fresh = true;
      }
      // (a smaller board under a big one is lit by the big one's lamps)
      T.list = T.list.filter(S => { if (S.plan) return true; const B = T.list.find(q => q.plan && q.spec === S.wait && q.at.distanceTo(S.at) < 3); if (B) { S.plan = B.plan; S.off = B.at.y - S.at.y; S.under = true; } else T.known.delete(S.sign); return Boolean(B); });
      if (fresh) { signLampsBuild(); signLampsSolid(); }
    }
function signLampShown(S) {
      const s = S.sign, m = s.mesh; let o = m;
      if (!m.parent) { o = s.host || s.root; }   // (joined with its building's other parts)
      for (; o; o = o.parent) if (!o.visible) return false;
      return !m.material || m.material.opacity === undefined || m.material.opacity > 0.6;
    }
// Is any sign with lamps in the lens? (as the last picture had it, with room for a turn of the head since; they were drawn from inside his house
// with none in view. What the mirror in the house shows is seen by another eye: all of them then)
const signLens = { f: null, m: null, b: null };
function signLampsInLens() {
      const L = signLens; if (typeof houseMirror !== 'undefined' && houseMirror.mesh && houseMirror.mesh.visible) return true;
      if (!L.f) { L.f = new THREE.Frustum(); L.m = new THREE.Matrix4(); L.b = new THREE.Sphere(); }
      L.f.setFromProjectionMatrix(L.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      return signLamps.list.some(S => { if (!S.on) return false; L.b.center.copy(S.at); L.b.radius = S.plan.w / 2 + 6 + 0.3 * S.at.distanceTo(camera.position); return L.f.intersectsSphere(L.b); });
    }
function signLampsFrame() {
      const T = signLamps; if (typeof scene === 'undefined' || !scene || typeof camera === 'undefined' || !camera) return;
      const now = performance.now(); if (now - (T.looked || 0) > 700) { T.looked = now; signLampsFind(); }
      if (!T.list.length) return;
      const away = typeof laIsAway === 'function' && laIsAway(), dark = typeof skyDarkness === 'function' ? skyDarkness() : 0, glow = away ? 0 : Math.max(0, Math.min(1, (dark - 0.15) / 0.55));
      T.glow.value = glow; if (T.lens) T.lens.emissiveIntensity = glow * 1.5;
      T.group.visible = !away; if (away) return;
      let key = glow > 0.01 ? 'on' : 'off';
      for (const S of T.list) { S.on = signLampShown(S); S.near = S.on && S.at.distanceToSquared(camera.position) < SIGN_LAMP.near * SIGN_LAMP.near; key += S.on ? (S.near ? 2 : 1) : 0; }
      const some = signLampsInLens();
      T.baked.forEach(m => { m.visible = some && m.geometry.drawRange.count > 0; }); T.lit.forEach(m => { m.visible = some && glow > 0.01 && m.geometry.drawRange.count > 0; });
      if (key === T.shown) return; T.shown = key;
      T.lit.forEach(m => { const ix = m.geometry.index; let n = 0;
        m.userData.items.forEach((it, i) => { if (it.S.on) [0, 1, 2, 0, 2, 3].forEach(q => { ix.array[n++] = i * 4 + q; }); }); ix.needsUpdate = true; m.geometry.setDrawRange(0, n); m.visible = some && glow > 0.01 && n > 0; });
      T.baked.forEach(m => { const ix = m.geometry.index, U = m.userData; let n = 0;
        U.runs.forEach(r => { if (r.S.near) { ix.array.set(U.ix.subarray(r.from, r.from + r.n), n); n += r.n; } }); ix.needsUpdate = true; m.geometry.setDrawRange(0, n); m.visible = some && n > 0; });
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(signLampsFrame);
