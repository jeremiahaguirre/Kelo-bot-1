// Kelo-bot-1 — js/weldlook.js
// Loaded after matterstate.js (its light needs the world position that file puts in every material). How welding looks (BUG-230):
// the arc as the point of a few millimetres it is, its light with a ceiling (hard shadows of him, never washed out), thin sparks,
// the pool and a bead like stacked dimes, his real tools at the right angles, the TIG rod fed in by hand, and the dark lens of his
// hood in front of his own eyes.
// Models: assets/models/workshop/weld-tools.glb (tools/blender/workshop/weld_tools.py). js/welding.js runs the job and calls this.
const WELD_U = 1.6;                       // units a metre
const WELD_ARC = {
  light: 12,                             // the arc's light at exposure 1 (candela): divided by the exposure, the same in the picture at every hour
  most: 16.4,                             // and never more than this in the picture (times the exposure): at 18.7, the top of its jumps at night, bright steel under it burnt out white over 43 % of the picture's height from close by, at 16.4 it does not (BUG-230)
  soft: 1.25,                             // (units squared) nearer than its root it grows no further: the ceiling on plate, gloves and chest. Light and soft go together: the plate under it as before, hood, chest and the wall behind far more (BUG-333)
  scatter: 0.55,                          // how much of it bare metal throws back all round (ground and rolled steel is no mirror: lit from beside, table and work stayed black)
  reach: 9,                               // as far as the lamp itself goes (js/scene.js)
  height: 0.08, ahead: 0.05,              // the light stands this far over the arc and ahead of it, clear of the torch: not only grazing the plate
  follow: 0.15,                           // how much of a curved seam's turning the torch goes along with
  specular: 0.45,                         // the brightest glint it may leave on polished metal
  stand: 0.78, lean: 0.12,                // how far from a seam on the table he stands and how far he leans over it: his hood clear of the work
  under: { lean: 0.12, eye: 0.06, stand: { tig: 0.69, mig: 0.76, stick: 0.72 } },       // a joint under an overhang: how far he leans to it, how high his eyes are over it, how far from it he stands
  corner: [0.55],                         // in the corner under a standing part: the electrode this far from upright, toward him
  // what each arc is like. gap: electrode to pool; glow: the glare round the point (units); push: the torch leaning back from the way it goes; work: toward him (a little away: he sees in under it);
  // sparks and spatter a second; flick: how much its light jumps
  tig: { gap: 0.0050, core: 0.0085, glow: 0.13, push: 0.26, work: -0.16, sparks: 0, spatter: 0, smoke: 0, flick: 0.03, colour: [0.90, 0.95, 1.0] },
  mig: { gap: 0.0080, core: 0.0095, glow: 0.16, push: 0.26, work: -0.12, sparks: 170, spatter: 1.5, smoke: 7.5, flick: 0.26, colour: [0.91, 0.95, 1.0] },
  stick: { lean: [0.10, 0.75], gap: 0.0060, core: 0.0100, glow: 0.15, push: -0.05, work: 0.05, sparks: 210, spatter: 3, smoke: 8, flick: 0.26, colour: [0.95, 0.93, 0.88] }
};
const WELD_BEAD = { r: 0.0062, h: 0.0030, step: 0.0042, max: 1100, cool: 6.5 };   // a ripple's radius and height, how far apart, seconds from orange to grey
const WELD_LENS = { dark: [0.27, 0.48, 0.31], light: [0.66, 0.88, 0.70], shell: 0.012 };   // what the hood lets through (linear): arc on, arc off; its inside

// --- The arc's light: softened near it, and stopped by his body and the table (hard shadows without a shadow map) ---------
// [0] where it burns, 1 when lit; [1] the table's rectangle; [2] its top, then the light's colour; then his body in WELD_BARS round bars, four each: its two
// ends as seen from the arc (w of the first: its radius) and what a direction is multiplied by to say where along the bar it points. All of that is worked out
// here once a frame: a point of a surface has a few multiplications left (it was 8 % of the whole picture, measured, whether anything was welded or not)
const WELD_BARS = 6, WELD_ARC_N = 3 + WELD_BARS * 4, weldArcU = new Float32Array(WELD_ARC_N * 4), WELD_ARC_MARK = 2.001;   // (its decay marks the light in the shader; the others have 2 or less)
const WELD_ARC_OK = (function weldPatchLight() {
      const C = typeof THREE !== 'undefined' && THREE.ShaderChunk, L = C && THREE.ShaderLib, at = 'getPointLightInfo( pointLight, geometryPosition, directLight );';
      if (!C || !L || !L.physical || !(C.lights_fragment_begin || '').includes(at) || !C.lights_fragment_begin.includes('IncidentLight directLight;') || !C.lights_fragment_end || !(C.fog_pars_fragment || '').includes('vKeloWorld')) return false;
      // (only what stands within its reach has this in its shader, weldArcSee: KELO_ARC 2, he and everything at the table; 1, the floor: the table's shadow alone.
      // The lamp lights the rest of the hall as any lamp does)
      C.lights_pars_begin += `
#if defined( STANDARD ) && defined( KELO_ARC )
uniform vec4 keloArc[ ${WELD_ARC_N} ];
float keloArcLit( vec3 P ) {
	vec3 d = P - keloArc[ 0 ].xyz; float r2 = dot( d, d ), r = sqrt( r2 ), k = r2 / ( r2 + ${WELD_ARC.soft.toFixed(3)} );
	if ( P.y < keloArc[ 2 ].x - 0.02 && d.y < 0.0 && keloArc[ 0 ].y > keloArc[ 2 ].x ) { vec2 c = keloArc[ 0 ].xz + d.xz * ( ( keloArc[ 2 ].x - keloArc[ 0 ].y ) / min( d.y, - 1e-4 ) ); if ( c.x > keloArc[ 1 ].x && c.x < keloArc[ 1 ].y && c.y > keloArc[ 1 ].z && c.y < keloArc[ 1 ].w ) return 0.0; }
	#if KELO_ARC > 1
	d /= max( r, 1e-3 ); r -= min( 0.5 * r, 0.10 ); // (up to a hand's breadth before the surface: he does not shade his own front)
	for ( int i = 0; i < ${WELD_BARS}; i ++ ) { // (how near the way there comes to the bar, in its radii)
		vec4 a = keloArc[ 3 + i * 4 ]; float x = dot( d, keloArc[ 5 + i * 4 ].xyz ), y = dot( d, keloArc[ 6 + i * 4 ].xyz );
		vec3 c = a.xyz + keloArc[ 4 + i * 4 ].xyz * clamp( y / max( x + y, 1e-4 ), 0.0, 1.0 ); c -= d * clamp( dot( c, d ), 0.0, r );
		k *= smoothstep( 0.846, 1.124, dot( c, c ) * a.w );
	}
	#endif
	return k;
}
#endif`;
      C.lights_fragment_begin = C.lights_fragment_begin.replace(at, at + `
		#if defined( STANDARD ) && defined( KELO_ARC )
		directLight.color *= pointLight.decay > 2.0005 ? keloArcK : 1.0;
		#endif`).replace('IncidentLight directLight;', `IncidentLight directLight;
#if defined( STANDARD ) && defined( KELO_ARC )
	float keloArcK = 1.0; if ( keloArc[ 0 ].w > 0.0 ) keloArcK = keloArcLit( vKeloWorld );
#endif`);
      // (bare metal throws it back all round; and its glint on polished metal has a ceiling)
      C.lights_fragment_end += `
#if defined( STANDARD ) && defined( KELO_ARC )
#if KELO_ARC > 1
	if ( keloArc[ 0 ].w > 0.0 ) {
		vec3 kD = keloArc[ 0 ].xyz - vKeloWorld; kD.y += ${(WELD_ARC.height - 0.03).toFixed(3)}; float kR = dot( kD, kD ), kW = saturate( 1.0 - kR * kR * ${(1 / Math.pow(WELD_ARC.reach, 4)).toExponential(4)} );
		reflectedLight.directDiffuse += keloArc[ 2 ].yzw * material.specularColorBlended * ( saturate( dot( geometryNormal, ( viewMatrix * vec4( kD, 0.0 ) ).xyz ) / max( sqrt( kR ), 1e-3 ) ) * keloArcK * kW * kW / max( kR, 0.01 ) * metalnessFactor * ${WELD_ARC.scatter.toFixed(2)} * RECIPROCAL_PI );
		vec3 kS = reflectedLight.directSpecular; reflectedLight.directSpecular = kS / ( 1.0 + kS * ( kR < 9.0 ? ${(1 / WELD_ARC.specular).toFixed(2)} : 0.0 ) );
	}
#endif
#endif`;
      ['standard', 'physical'].forEach(k => { if (L[k]) L[k].uniforms.keloArc = { value: weldArcU }; });
      return true;
    })();
const _wlA = new THREE.Vector3(), _wlB = new THREE.Vector3(), _wlC = new THREE.Vector3(), _wlD = new THREE.Vector3(), _wlQ = new THREE.Quaternion(), _wlQ2 = new THREE.Quaternion(), _wlM = new THREE.Matrix4(), _wlM2 = new THREE.Matrix4(), _wlS = new THREE.Vector3();
// The arc's light in the shaders of what is under root (how: see above). Long before an arc is struck; a thing already drawn goes on as it is until its new
// shader is there (js/shaderwarm.js), so no frame waits for one
const weldArcSeen = { busy: false, at: 0, turn: 0 };
async function weldArcSee(root, how = 2) {
      if (!WELD_ARC_OK || !root || weldArcSeen.busy) return;
      const has = m => Boolean(m.defines && 'KELO_ARC' in m.defines), on = m => { m.defines = { ...m.defines, KELO_ARC: how }; }, wants = m => m && m.isMeshStandardMaterial && !has(m), late = [];
      root.traverse(o => {
        if (!o.isMesh || !o.material) return; let built = false;
        [].concat(o.material).forEach(m => { if (!wants(m)) return; if (typeof renderer === 'undefined' || !renderer || !renderer.properties || renderer.properties.get(m).currentProgram === undefined) { on(m); m.needsUpdate = true; } else built = true; });
        if (built) late.push(o);
      });
      if (!late.length) return;
      weldArcSeen.busy = true;
      try {
        if (typeof shaderWarmTurned === 'function') await shaderWarmTurned(late, wants, on, m => { const d = { ...m.defines }; delete d.KELO_ARC; m.defines = d; });
        late.forEach(o => [].concat(o.material).forEach(m => { if (wants(m)) { on(m); m.needsUpdate = true; } }));
      } finally { weldArcSeen.busy = false; }
    }
// Looked through now and then while he is about: a new body, a loaded model, the next piece
function weldArcSeeFrame(dt) {
      const S = weldArcSeen; S.at -= dt; if (S.at > 0 || weldRig.arc || S.busy || !weldStudio) return; S.at = 0.5;
      const k = S.turn = (S.turn + 1) % 5;
      if (k < 4) { weldArcSee([typeof keloGroup !== 'undefined' ? keloGroup : null, weldRig.group, weldStudio.group, typeof benchWorkpiece !== 'undefined' ? benchWorkpiece : null][k]); return; }
      if (S.floor || typeof workshopSite !== 'function' || typeof floorShader !== 'function') return; const site = workshopSite(), g = site && site.group; if (!g) return;
      const b = new THREE.Box3(), x = WELD_STUDIO.x, z = WELD_STUDIO.z + 1; g.traverse(o => { if (S.floor || !o.isMesh || [].concat(o.material)[0].onBeforeCompile !== floorShader) return; b.setFromObject(o); if (b.min.x < x && b.max.x > x && b.min.z < z && b.max.z > z && Math.abs(b.max.y - weldStudio.gy) < 0.15) S.floor = o; });
      if (S.floor) weldArcSee(S.floor, 1);
    }
// Bar i from a to b, r thick: from the arc's own place; X and Y so that a direction d meets the bar's line at y / (x + y) of its length
function weldArcBar(i, a, b, r) {
      const U = weldArcU, o = (3 + i * 4) * 4, ax = a.x - U[0], ay = a.y - U[1], az = a.z - U[2]; let bx = b.x - U[0], by = b.y - U[1], bz = b.z - U[2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; if (nx * nx + ny * ny + nz * nz < 1e-8) { bx += 1e-3; bz += 1e-3; nx = ay * bz - az * by; ny = az * bx - ax * bz; nz = ax * by - ay * bx; }
      const xx = by * nz - bz * ny, xy = bz * nx - bx * nz, xz = bx * ny - by * nx, yx = ny * az - nz * ay, yy = nz * ax - nx * az, yz = nx * ay - ny * ax, xs = 1 / (ax * xx + ay * xy + az * xz || 1e-9), ys = 1 / (bx * yx + by * yy + bz * yz || 1e-9);
      U[o] = ax; U[o + 1] = ay; U[o + 2] = az; U[o + 3] = 1 / (r * r); U[o + 4] = bx - ax; U[o + 5] = by - ay; U[o + 6] = bz - az; U[o + 8] = xx * xs; U[o + 9] = xy * xs; U[o + 10] = xz * xs; U[o + 12] = yx * ys; U[o + 13] = yy * ys; U[o + 14] = yz * ys;
    }
// His body for its shadow: head, chest, two arms in two bars each (his legs stand in the shadow of the table)
function weldArcBody() {
      const put = weldArcBar;
      const near = typeof keloGroup !== 'undefined' && keloGroup && keloHead && keloGroup.position.distanceTo(_wlD.fromArray(weldArcU)) < 5;
      if (!near) { for (let i = 0; i < WELD_BARS; i++) weldArcU[(3 + i * 4) * 4 + 3] = 1e9; return; }
      keloHead.localToWorld(_wlA.set(0, 0.16, 0)); keloHead.localToWorld(_wlB.set(0, 0.34, 0)); put(0, _wlA, _wlB, 0.30);
      keloBody.localToWorld(_wlA.set(0, 0.10, 0)); keloBody.localToWorld(_wlB.set(0, 0.78, 0)); put(1, _wlA, _wlB, 0.24);
      let i = 2;
      for (const [s, e, h] of [[keloRightArm, keloRightElbow, keloRightHand], [keloLeftArm, keloLeftElbow, keloLeftHand]]) { s.getWorldPosition(_wlA); e.getWorldPosition(_wlB); put(i++, _wlA, _wlB, 0.075); h.localToWorld(_wlA.set(0, -0.03, 0)); put(i++, _wlB, _wlA, 0.07); }
    }

// --- The arc itself ---------------------------------------------------------------------------------------------------
// at: the pool's middle (world), tip: the electrode's end; on(dt) every frame it burns. One arc at a time in the whole game.
const weldArcLook = { group: null, core: null, glow: null, pool: null, on: false, heat: 0, flick: 1, seed: 0 };
function weldArcParts() {
      const A = weldArcLook;
      if (A.group) return A;
      const g = A.group = new THREE.Group(); g.name = 'weldArc'; g.frustumCulled = false; scene.add(g);   // (js/chunks.js leaves such a one alone: filed under the square of the map it was made in,
      // the world's middle, it was not drawn for the first third of a second of every first arc, table and wall already lit, BUG-333)
      const bright = o => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false, ...o });
      A.core = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 1, 1, 12), bright({ color: 0xffffff }));
      // (drawn after the hood's lens: through it the arc is still the one bright thing)
      A.core.renderOrder = 9002;
      A.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: weldGlowTexture('rgba(255,255,255,1)', 'rgba(196,218,255,0.26)', 'rgba(110,150,255,0)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false, fog: false }));
      A.glow.renderOrder = 9001;
      const pm = new THREE.MeshStandardMaterial({ color: 0xd8d4cc, metalness: 1, roughness: 0.07, emissive: 0xffffff, defines: { STANDARD: '', KELO_LINEAR_COLORS: '' } });
      A.pool = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), pm);
      [A.core, A.glow, A.pool].forEach(o => { o.visible = false; o.frustumCulled = false; g.add(o); });
      return A;
    }
// (what the arc is divided by. In the evening the whole hall is nearly twice as bright in the picture, its lamps shine the same and the exposure is higher:
// the arc goes a third of the way along, or it was the dullest thing there, BUG-333)
const weldArcEx = ex => 0.6 * Math.pow(ex / 0.6, 0.65);
const weldExposure = () => (typeof renderer !== 'undefined' && renderer && renderer.toneMappingExposure > 0.05 ? renderer.toneMappingExposure : 0.6);
const weldHdr = () => Boolean(typeof postComposer !== 'undefined' && postComposer);
// (a material's colour is read as an sRGB one here, js/lighting.js keloToLinear: so much light, written as such a colour)
const weldSrgb = v => Math.pow(v, 1 / 2.2);
function weldArcShow(pool, tip, kind, dir, dt, over = false) {
      const A = weldArcParts(), K = WELD_ARC[kind] || WELD_ARC.mig, ex = weldArcEx(weldExposure());
      A.on = true; A.heat = Math.min(1, A.heat + dt / 0.35);
      // (its light: steady for TIG, a small unrest for the others, eased so that the room never flashes)
      A.next = (A.next || 0) - dt;
      if (A.next <= 0) { A.next = 0.05 + Math.random() * 0.07; A.want = 1 + (Math.random() * 2 - 1) * K.flick; }
      A.flick += ((A.want || 1) - A.flick) * (1 - Math.exp(-14 * dt));
      const jump = 1 + (Math.random() * 2 - 1) * K.flick * 1.6;   // (the point itself, a few pixels, may)
      const see = weldLens.see, hd = weldHdr() ? weldSrgb((see < 1 ? 16 : 8) / ex) : 1, eye = camera.position.distanceTo(pool);
      _wlA.subVectors(tip, pool); const gap = Math.max(K.gap, Math.min(0.02, _wlA.length())); if (_wlA.lengthSq() < 1e-8) _wlA.set(0, 1, 0); _wlA.normalize();
      A.core.visible = A.glow.visible = true;
      A.core.position.copy(pool).addScaledVector(_wlA, gap * 0.5); A.core.quaternion.setFromUnitVectors(_wlB.set(0, 1, 0), _wlA);
      // (from across the hall still a point one can see: never under a thousandth of the distance)
      const wide = see < 1 ? 0 : 1, w = Math.max(K.core * 0.5, eye * (wide ? 0.0042 : 0.0016)) * jump;   // (through his own lens the point it is; from outside the glare of it)
      A.core.scale.set(w, Math.max(gap, eye * 0.002), w);
      A.core.material.color.setRGB(hd, hd, hd);
      const size = (wide ? Math.min(0.24, Math.max(eye * 0.036, Math.min(K.glow, eye * 0.058))) : Math.min(0.15, Math.max(eye * 0.022, Math.min(0.040, eye * 0.034))))   // (a share of the picture, never more: also right before the lens)
      * (0.97 + 0.03 * jump);
      A.glow.position.copy(A.core.position).addScaledVector(_wlC.subVectors(camera.position, A.core.position).normalize(), Math.max(size * 0.9, 0.05));   // (3 cm nearer the eye: it spills round the thin cup and the plate does not cut it in half; a glove or his body still covers it)
      A.glow.scale.setScalar(size * 2);
      const gl = weldSrgb((weldHdr() ? 11 / ex : 1.7) * (see < 1 ? 1 - 0.68 * see : 0.62) * A.flick); A.glow.material.color.setRGB(K.colour[0] * gl, K.colour[1] * gl, K.colour[2] * gl);
      if (dir) weldPoolAt(pool, dir);
      if (typeof forgeArcLight !== 'undefined' && forgeArcLight) {
        forgeArcLight.decay = WELD_ARC_OK ? WELD_ARC_MARK : 2;
        forgeArcLight.position.copy(pool); forgeArcLight.position.y += over ? -WELD_ARC.height * 0.4 : WELD_ARC.height;
        if (over) forgeArcLight.position.addScaledVector(_wlA, WELD_ARC.height); if (dir) forgeArcLight.position.addScaledVector(dir, WELD_ARC.ahead);
        forgeArcLight.color.setRGB(0.80, 0.89, 1.0);
        const I = forgeArcLight.intensity = Math.min(WELD_ARC.light / ex * A.flick, WELD_ARC.most / weldExposure()); weldArcU[9] = 0.80 * I; weldArcU[10] = 0.89 * I; weldArcU[11] = I;
      }
      weldArcU[0] = pool.x; weldArcU[1] = pool.y + 0.03; weldArcU[2] = pool.z; weldArcU[3] = 1;
      weldArcBody();
    }
function weldArcTable(x0, x1, z0, z1, top) { weldArcU[4] = x0; weldArcU[5] = x1; weldArcU[6] = z0; weldArcU[7] = z1; weldArcU[8] = top; }
// The molten pool under the arc: a small mirror, white-hot in the middle of its glow; it freezes when the arc goes out
function weldPoolAt(p, dir) {
      const P = weldArcLook.pool; P.visible = true; P.position.copy(p); if (dir) P.rotation.y = Math.atan2(-dir.z, dir.x);
    }
function weldArcRest(dt) {
      const A = weldArcLook;
      if (!A.group) return;
      if (!A.on) { A.core.visible = A.glow.visible = false; A.heat = Math.max(0, A.heat - dt / 0.9); weldArcU[3] = 0; }
      const h = A.heat, e = h * h, ex = weldExposure() / 0.6, t = performance.now() / 1000, r = WELD_BEAD.r * (0.55 + 0.55 * h), wob = A.on ? 0.05 * Math.sin(t * 23) + 0.04 * Math.sin(t * 37) : 0;
      A.pool.visible = h > 0.02 && A.pool.visible; A.pool.scale.set(r * 1.25, WELD_BEAD.h * (0.9 + wob + (weldRig.rodAdd || 0) * 0.5) * h + 0.0002, r * (1 - wob));
      A.pool.material.emissive.setRGB(1.75 * e / ex, 0.72 * e * h / ex, 0.24 * e * e / ex);
      A.on = false;
    }

// --- Sparks: thin short streaks that fall and bounce, never round spots near the lens -------------------------------------------
const WELD_SPARKS = 280;
function weldSparksMake(parent) {
      const g = new THREE.BufferGeometry(), n = WELD_SPARKS * 6;
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n), 3));
      const s = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
      s.frustumCulled = false; s.visible = false; s.userData.p = Array.from({ length: WELD_SPARKS }, () => ({ life: 1, max: 1, x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0 }));
      parent.add(s); return s;
    }
// floorAt(x, z): what they land on
function weldSparksFrame(s, dt, floorAt) {
      const pos = s.geometry.attributes.position, col = s.geometry.attributes.color, hot = weldHdr() ? weldSrgb(4 / weldExposure()) : 1; let n = 0;
      for (const p of s.userData.p) {
        if (p.life >= p.max) continue;
        p.life += dt; p.vy -= 15.7 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;   // (9.81 m a second squared)
        const f = floorAt(p.x, p.z); if (p.y < f) { p.y = f; p.vy *= -0.32; p.vx *= 0.55; p.vz *= 0.55; }
        const k = Math.max(0, 1 - p.life / p.max), l = 0.020, sp = Math.hypot(p.vx, p.vy, p.vz), q = Math.min(l, 0.09 / Math.max(sp, 0.01));   // (no streak over 6 cm)
        pos.setXYZ(n * 2, p.x, p.y, p.z); pos.setXYZ(n * 2 + 1, p.x - p.vx * q, p.y - p.vy * q, p.z - p.vz * q);
        col.setXYZ(n * 2, hot * k, hot * (0.62 * k * k + 0.04), hot * 0.30 * k * k * k); col.setXYZ(n * 2 + 1, hot * 0.35 * k, hot * 0.10 * k * k, 0); n++;
      }
      s.visible = n > 0; s.geometry.setDrawRange(0, n * 2); if (n) { pos.needsUpdate = true; col.needsUpdate = true; }
      return n;
    }
function weldSparksThrow(s, rate, dt, make) {
      s.userData.due = Math.min(12, (s.userData.due || 0) + rate * dt);
      for (const p of s.userData.p) { if (s.userData.due < 1) break; if (p.life < p.max) continue; s.userData.due--; make(p); p.life = 0; }
    }

// --- Away from the bench: the same arc, light, smoke and sparks wherever else he welds or cuts (the garage's frames, the bicycle stand, the plasma table). Solid
// yellow chips flew there (js/cnc.js wsSpray, made for swarf). Asked for every frame it burns --------------------------------------
// at: the seam (the world); tip: the wire's end; floor: what the sparks land on
function weldLooseArc(at, tip, floor) {
      if (typeof weldRig === 'undefined' || !weldRig.built || !at) return false;
      const near = tip && tip.distanceTo(at) < 0.06; weldRig.loose = { at: near || !tip ? at : tip, tip: near ? tip : null, on: Boolean(near), kind: 'mig', floor }; return true;
    }
// Sparks alone, for what has an arc of its own. out: how fast they fly out, up: and up or down, life: seconds, rate: how many a second
function weldLooseSparks(at, floor, { rate = 150, out = 1.4, up = -1.2, life = 0.5 } = {}) {
      if (typeof weldRig === 'undefined' || !weldRig.built || !at) return false;
      const j = weldRig.jet || (weldRig.jet = { at: new THREE.Vector3() }); j.at.copy(at); Object.assign(j, { floor, rate, out, up, life, on: true }); return true;
    }

// --- The bead: ripple on ripple like stacked dimes, orange behind the pool, grey a little later -----------------------------------
function weldBeadMeshes(g) {
      const dome = new THREE.SphereGeometry(1, 10, 3, 0, Math.PI * 2, 0, Math.PI / 2), M = WELD_BEAD.max;
      // (each dime: dark in the groove round it, straw to bright steel on its crown, so that the ripples can be told apart at arm's length)
      const dp = dome.attributes.position, dc = new Float32Array(dp.count * 3); for (let i = 0; i < dp.count; i++) { const k = Math.pow(Math.max(0, dp.getY(i)), 0.8), e = 1 - k; dc[i * 3] = 0.16 + 0.84 * k; dc[i * 3 + 1] = 0.15 + 0.80 * k; dc[i * 3 + 2] = 0.20 * e + 0.70 * k + 0.02; }
      dome.setAttribute('color', new THREE.BufferAttribute(dc, 3));
      const m = new THREE.MeshStandardMaterial({ roughness: 0.30, metalness: 0.90, vertexColors: true });
      const heat = new THREE.InstancedBufferAttribute(new Float32Array(M), 1); heat.setUsage(THREE.DynamicDrawUsage); dome.setAttribute('aHeat', heat);
      m.onBeforeCompile = sh => {
        sh.vertexShader = 'attribute float aHeat; varying float vWeldT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvWeldT = aHeat;');
        sh.fragmentShader = 'varying float vWeldT;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += vec3( 1.75 * vWeldT * vWeldT + 0.12 * vWeldT, 0.62 * vWeldT * vWeldT * vWeldT, 0.16 * pow( vWeldT, 6.0 ) );');
      };
      m.customProgramCacheKey = () => 'weldBead';
      const solid = new THREE.InstancedMesh(dome, m, M);
      // The heat's colours in the plate beside it: an oxide film, so it only takes light away (it is laid over the plate by multiplying, and never shines).
      // From the bead out as the steel was less hot: grey, blue, purple, straw, bare
      const c = document.createElement('canvas'); c.width = 4; c.height = 128; const x = c.getContext('2d'), q = x.createLinearGradient(0, 0, 0, 128);
      [[0, '255,255,255'], [0.10, '252,242,220'], [0.18, '238,208,158'], [0.24, '204,154,150'], [0.30, '158,138,184'], [0.36, '148,166,208'], [0.42, '178,186,198'], [0.5, '168,170,174']].forEach(([k, rgb]) => { q.addColorStop(k, `rgb(${rgb})`); q.addColorStop(1 - k, `rgb(${rgb})`); });
      x.fillStyle = q; x.fillRect(0, 0, 4, 128);
      const flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), bend = new THREE.InstancedBufferAttribute(new Float32Array(M), 1); bend.setUsage(THREE.DynamicDrawUsage); flat.setAttribute('aBend', bend);
      const film = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      // (round a curve each strip is wider outside than inside: no gaps and no two over each other)
      film.onBeforeCompile = sh => { sh.vertexShader = 'attribute float aBend;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\ttransformed.x *= 1.0 + aBend * position.z;'); };
      film.customProgramCacheKey = () => 'weldFilm';
      const tint = new THREE.InstancedMesh(flat, film, M);
      const white = new THREE.Color(0.4, 0.4, 0.4);
      for (let i = 0; i < M; i++) solid.setColorAt(i, white);
      [solid, tint].forEach(o => { o.frustumCulled = false; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.count = 0; g.add(o); });
      tint.renderOrder = 1; solid.receiveShadow = true;
      return { solid, tint, bend, heat, ripples: [], MAXB: M, drawn: 0, frames: new Map() };
    }
// Ripples on the seam from u0 to u1 of it: how many fit it, a real 2.6 mm apart
function weldRippleCount() {
      const a = weldSeamAt(0, new THREE.Vector3()), b = new THREE.Vector3(); let l = 0;
      for (let i = 1; i <= 8; i++) { weldSeamAt(i / 8, b); l += a.distanceTo(b); a.copy(b); }
      return Math.max(10, Math.min(140, Math.round(l / WELD_BEAD.step)));
    }
// The strip of heat colour at ripple i: as long as from halfway to the one before it to halfway to the next, and how much it is bent there
const weldTintBeside = (R, i, d, k) => { const a = R[i], b = R[i + d]; return b && b.frame === a.frame && a.p.distanceTo(b.p) * k < WELD_BEAD.step * 3 ? b : null; };   // (k: how big a unit of the piece's own frame is)
function weldTintGap(R, i, k) {
      const r = R[i], a = weldTintBeside(R, i, -1, k), b = weldTintBeside(R, i, 1, k), l = q => q.p.distanceTo(r.p) * k;
      return a && b ? (l(a) + l(b)) / 2 : a || b ? l(a || b) : WELD_BEAD.step;
    }
function weldTintBend(R, i, k) {
      const r = R[i], a = weldTintBeside(R, i, -1, k) || r, b = weldTintBeside(R, i, 1, k) || r; if (a === b || !a.q || !b.q) return 0;
      let t = 2 * (Math.atan2(b.q.y, b.q.w) - Math.atan2(a.q.y, a.q.w)); t = Math.atan2(Math.sin(t), Math.cos(t)); if (a !== r && b !== r) t /= 2;
      return Math.max(-1.6, Math.min(1.6, t * 0.056 / Math.max(1e-4, weldTintGap(R, i, k))));
    }
const _wlN = new THREE.Vector3(), _wlUp = new THREE.Vector3(0, 1, 0);
function weldBeadFrame() {
      const b = weldRig.bead, R = b.ripples; let dirty = b.drawn !== R.length;
      // (only what still glows, was ground, or moved with its piece is worked out again)
      const F = b.frames; F.forEach(f => { f.seen = false; });
      for (const r of R) {
        let f = F.get(r.frame); if (!f) F.set(r.frame, f = { m: new THREE.Matrix4(), q: new THREE.Quaternion(), show: 1, seen: false, moved: true });
        if (f.seen) continue; f.seen = true; f.moved = false;
        if (r.frame) { r.frame.updateWorldMatrix(true, false); const show = weldFrameShown(r.frame) ? 1 : 0; if (show !== f.show || !f.m.equals(r.frame.matrixWorld)) { f.m.copy(r.frame.matrixWorld); r.frame.getWorldQuaternion(f.q); f.show = show; f.k = f.m.getMaxScaleOnAxis(); f.moved = true; } }
      }
      F.forEach((f, k) => { if (!f.seen) F.delete(k); });
      for (let i = 0; i < R.length; i++) {
        const r = R[i], f = F.get(r.frame), T = Math.pow(Math.max(0, 1 - (weldRig.clock - r.born) / WELD_BEAD.cool), 1.4);
        if (i < b.drawn && T <= 0 && r.cold && !f.moved && r.ground === r.groundDrawn) continue;
        dirty = true; r.cold = T <= 0; r.groundDrawn = r.ground;
        const gk = 1 - 0.75 * r.ground, k = (r.big || 1) * f.show;
        _wlQ.copy(f.q).multiply(r.q || _wlQ2.identity()); _wlA.copy(r.p); if (r.frame) _wlA.applyMatrix4(f.m);
        // (flat under each: the plate's own heat colours, one strip after another; ground away with the bead)
        _wlB.copy(_wlA); _wlB.y += 0.0006; b.tint.setMatrixAt(i, _wlM.compose(_wlB, _wlQ, _wlS.set(weldTintGap(R, i, f.k || 1) * k, 1, 0.056 * k * (r.ground > 0.5 ? 0.0001 : 1)))); b.bend.setX(i, weldTintBend(R, i, f.k || 1));
        _wlQ.multiply(_wlQ2.setFromAxisAngle(_wlN.set(0, 0, 1), -0.20 * gk));   // (each lies up on the one before it)
        b.solid.setMatrixAt(i, _wlM.compose(_wlA, _wlQ, _wlS.set(WELD_BEAD.r * k, WELD_BEAD.h * gk * k, WELD_BEAD.r * k * (1 + 0.05 * Math.sin(i * 2.3)))));
        const g = 0.40 + 0.40 * r.ground; b.solid.setColorAt(i, _weldC.setRGB(g + 0.05 * (1 - r.ground), g, g - 0.05 * (1 - r.ground)));
        b.heat.setX(i, T);
      }
      b.drawn = R.length; b.solid.count = b.tint.count = R.length;
      if (dirty) { b.solid.instanceMatrix.needsUpdate = b.tint.instanceMatrix.needsUpdate = b.bend.needsUpdate = b.heat.needsUpdate = true; if (b.solid.instanceColor) b.solid.instanceColor.needsUpdate = true; }
    }

// --- What it all costs to draw ------------------------------------------------------------------------------------------------------
// A shadow needs only an outline: each of his welding things casts one coarse shape (points nearer each other than the shadow map can tell
// apart are one), drawn in the shadow pass alone, in place of all its rounded parts a second time. Joined by js/shadowbatch.js like any other still thing
const WeldShadowLayers = typeof KeloChunkLayers === 'undefined' ? THREE.Layers : class extends KeloChunkLayers { constructor() { super(null, 1); this.nofog = true; } test(layers) { return chunkShadowPhase && super.test(layers); } };
let weldShadowMat = null;
function weldShadowMesh(geo) {
      if (!weldShadowMat) { weldShadowMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); weldShadowMat.name = 'weldShadow'; weldShadowMat.onBeforeCompile = () => {}; weldShadowMat.userData.keepLook = true; }   // (a hook of its own: never joined into a picture)
      const m = new THREE.Mesh(geo, weldShadowMat); m.name = 'weldShadow'; m.castShadow = true; m.receiveShadow = false; m.raycast = () => {}; m.layers = new WeldShadowLayers(); m.userData.sharedGeometry = true; m.userData.eyeKeep = true; return m;
    }
// The index of a coarser shape over the same points: at(i, v) is point i, cell the size within which they are one
function weldCoarse(n, at, idx, cell) {
      const of = new Map(), rep = new Uint32Array(n), v = new THREE.Vector3(), out = [], seen = new Set();
      for (let i = 0; i < n; i++) { at(i, v); const k = Math.round(v.x / cell) + ',' + Math.round(v.y / cell) + ',' + Math.round(v.z / cell); if (!of.has(k)) of.set(k, i); rep[i] = of.get(k); }
      for (let t = 0; t + 2 < idx.length; t += 3) {
        const a = rep[idx[t]], b = rep[idx[t + 1]], c = rep[idx[t + 2]]; if (a === b || b === c || a === c) continue;
        const k = [a, b, c].sort((x, y) => x - y).join(); if (seen.has(k)) continue; seen.add(k); out.push(a, b, c);
      }
      return out;
    }
const weldShadowGeo = new Map();   // (once for each thing in the files, whatever number of copies there are)
// node: a copy of a thing out of a file, just made; cell: metres. Its parts cast nothing themselves from then on
function weldShadowOf(node, key, cell) {
      const parts = []; node.updateWorldMatrix(true, true); node.traverse(o => { if (o.isMesh && o.castShadow) parts.push(o); }); if (!parts.length) return;
      parts.forEach(o => { o.castShadow = false; o.userData.noShadow = true; });
      let geo = weldShadowGeo.get(key);
      if (!geo) {
        const inv = new THREE.Matrix4().copy(node.matrixWorld).invert(), m = new THREE.Matrix4(), v = new THREE.Vector3(), P = [], I = [];
        for (const o of parts) { const p = o.geometry.attributes.position, ix = o.geometry.index, base = P.length / 3, n = ix ? ix.count : p.count; m.multiplyMatrices(inv, o.matrixWorld); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); P.push(v.x, v.y, v.z); } for (let i = 0; i < n; i++) I.push(base + (ix ? ix.getX(i) : i)); }
        const C = weldCoarse(P.length / 3, (i, q) => q.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), I, cell), own = new Map(), Q = [], idx = C.map(i => { let q = own.get(i); if (q === undefined) { own.set(i, q = Q.length / 3); Q.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); } return q; });
        geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(Q), 3)); geo.setIndex(idx); weldShadowGeo.set(key, geo);
      }
      node.add(weldShadowMesh(geo));
    }
// Parts that differ only in plain colour, shine and metal are one draw: each looks its own up in a little palette (colour; roughness and metal)
const weldPalette = { list: [], keys: new Map(), n: 32, map: null, rm: null, mat: null, geo: new Map() };
function weldPaletteSpot(m) {
      const L = weldPalette, k = [m.color.r, m.color.g, m.color.b, m.roughness, m.metalness].map(v => v.toFixed(4)).join(); let i = L.keys.get(k); if (i !== undefined) return i;
      if (!L.map) {
        const tex = () => { const t = new THREE.DataTexture(new Uint8Array(L.n * 4), L.n, 1); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t; }; L.map = tex(); L.rm = tex();
        L.mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 1, map: L.map, roughnessMap: L.rm, metalnessMap: L.rm, side: THREE.DoubleSide }); L.mat.name = 'weld_palette'; Object.assign(L.mat.userData, { keepLook: true, keepMap: true, shared: true });
      }
      if (L.list.length >= L.n) return -1;
      i = L.list.length; L.list.push(k); L.keys.set(k, i);
      const lin = m.defines && 'KELO_LINEAR_COLORS' in m.defines, c = v => Math.round(255 * Math.max(0, Math.min(1, lin ? (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055) : v)));   // (a picture is read as sRGB, js/lighting.js)
      L.map.image.data.set([c(m.color.r), c(m.color.g), c(m.color.b), 255], i * 4); L.rm.image.data.set([255, Math.round(m.roughness * 255), Math.round(m.metalness * 255), 255], i * 4); L.map.needsUpdate = L.rm.needsUpdate = true;
      return i;
    }
const weldPlain = m => m && !/lens|lamp/.test(m.name) && !Array.isArray(m) && m.isMeshStandardMaterial && !m.isMeshPhysicalMaterial && !m.transparent && !m.map && !m.normalMap && !m.bumpMap && !m.roughnessMap && !m.vertexColors && !(m.emissive && m.emissive.getHex()) && m.onBeforeCompile === THREE.Material.prototype.onBeforeCompile;
// The plain parts right under one node, all in its own place, as one
function weldJoinPlain(node, key) {
      const parts = node.children.filter(o => o.isMesh && !o.children.length && weldPlain(o.material) && o.position.lengthSq() < 1e-12 && Math.abs(o.quaternion.w) > 0.999999 && o.scale.x === 1 && o.scale.y === 1 && o.scale.z === 1); if (parts.length < 2) return null;
      const at = parts.map(o => weldPaletteSpot(o.material)); if (at.some(i => i < 0)) return null;
      let geo = weldPalette.geo.get(key);
      if (!geo) {
        const P = [], N = [], U = [], I = [];
        parts.forEach((o, k) => { const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, base = P.length / 3, c = g.index ? g.index.count : p.count; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); U.push((at[k] + 0.5) / weldPalette.n, 0.5); } for (let i = 0; i < c; i++) I.push(base + (g.index ? g.index.getX(i) : i)); });
        geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(U), 2)); geo.setIndex(I); geo.userData.surfaceUV = 'palette'; weldPalette.geo.set(key, geo);
      }
      const j = parts[0].clone(false); j.geometry = geo; j.material = weldPalette.mat; j.castShadow = parts.some(o => o.castShadow); j.name = node.name + '_joined'; parts.forEach(o => node.remove(o)); node.add(j); return j;
    }

// --- His tools ------------------------------------------------------------------------------------------------------------------
const WELD_TOOL = { mig: 'mig_gun', tig: 'tig_torch', stick: 'stick_holder' };
const WELD_TOOL_SHADOW = { mig_gun: 0.012, tig_torch: 0.010, stick_holder: 0.012 };   // (how coarse, metres)
const weldTool = { host: null, name: '', node: null, src: null, asked: false, drawn: new THREE.Matrix4() };
const weldProcessNowOn = () => (weldLastPlan && WELD_TOOL[weldLastPlan.process] ? weldLastPlan.process : 'mig');
function weldToolsLoad() {
      if (weldTool.src || weldTool.asked || typeof wshGlb !== 'function') return weldTool.src;
      weldTool.asked = true;
      const rec = wshGlb('weld-tools'), got = s => { if (s) { weldTool.src = s; if (weldRig.built) syncWeldRig(); } };
      if (rec.scene) got(rec.scene); else if (rec.promise) rec.promise.then(got);
      return weldTool.src;
    }
// (the file's colours are linear and say so, js/lighting.js; steel, brass and black plastic are the Workshop's own)
function weldToolMat(m) {
      const own = typeof woodGlbMat === 'function' ? woodGlbMat(m) : m;
      if (own === m && !(m.defines && 'KELO_LINEAR_COLORS' in m.defines)) { m.defines = { ...m.defines, KELO_LINEAR_COLORS: '' }; m.needsUpdate = true; }
      return own;
    }
// One of the things in the file, its own copy at 1.6 units a metre
function weldToolMake(name) {
      const s = weldToolsLoad(), o = s && s.getObjectByName(name);
      if (!o) return null;
      const g = new THREE.Group(), c = o.clone(true); c.scale.setScalar(WELD_U); g.add(c); g.name = name;
      c.traverse(q => { if (q.userData) delete q.userData.name; if (q.isMesh) { q.castShadow = q.receiveShadow = true; q.userData.sharedGeometry = true; q.material = weldToolMat(q.material); } });
      const mark = n => { const q = c.getObjectByName(name + '_' + n); if (!q) return null; q.updateWorldMatrix(true, false); return q; };
      if (WELD_TOOL_SHADOW[name]) weldShadowOf(c, name, WELD_TOOL_SHADOW[name]);
      g.userData = { weldTool: name, tip: mark('tip'), axis: mark('axis'), back: mark('back') };
      if (g.userData.back) g.userData.back.name = 'back';
      return g;
    }
// The torch of the day in his fist instead of the plain one of his body (js/kelo-body.js); a new body or another process: again
function weldToolInHand() {
      const G = typeof keloWeldTorchGroup !== 'undefined' ? keloWeldTorchGroup : null;
      if (!G || !weldToolsLoad()) return null;
      const name = WELD_TOOL[weldProcessNowOn()];
      if (weldTool.host === G && weldTool.name === name) return weldTool.node;
      if (weldTool.node && weldTool.node.parent) weldTool.node.parent.remove(weldTool.node);
      const n = weldToolMake(name); if (!n) return null;
      G.children.forEach(c => { if (c !== keloWeldTipGlow) c.visible = false; });
      n.traverse(o => { if (o.isMesh) o.userData.eyeKeep = true; });
      G.updateWorldMatrix(true, false); n.scale.setScalar(1 / Math.max(0.01, G.getWorldScale(_wlS).x)); G.add(n);
      // (the mark every step goes by is this tool's own working end; the blue ball that stood for the arc is never drawn)
      n.updateWorldMatrix(true, true); n.userData.tip.getWorldPosition(_wlA); keloWeldTipGlow.position.copy(G.worldToLocal(_wlA)); keloWeldTipGlow.material.visible = false;
      const ax = n.userData.axis.getWorldPosition(new THREE.Vector3()); G.worldToLocal(ax); n.userData.up = ax.sub(keloWeldTipGlow.position).normalize();   // (from the tip back along the electrode, in the fist's frame)
      Object.assign(weldTool, { host: G, name, node: n });
      return n;
    }
// The way the seam goes at u (level, unit), and level from it toward him
function weldSeamDir(u, d, out) {
      weldSeamAt(Math.min(1, u + 0.04), d); weldSeamAt(Math.max(0, u - 0.04), out); d.sub(out); d.y = 0; if (d.lengthSq() < 1e-10) d.set(1, 0, 0); d.normalize();
      out.set(-d.z, 0, d.x); const to = _wlD.set(keloGroup.position.x, 0, keloGroup.position.z).sub(weldSeamAt(u, _wlC)); if (out.x * to.x + out.z * to.z < 0) out.negate();
      return d;
    }
// How the torch stands at the seam: its electrode leaning back from the way it goes and toward him, the handle away from him
const weldAim = { right: new THREE.Quaternion(), left: new THREE.Quaternion(), torch: new THREE.Quaternion(), rod: new THREE.Vector3(), rodTip: new THREE.Vector3(), fore: { right: new THREE.Vector3(), left: new THREE.Vector3() }, drawn: { right: new THREE.Vector3(), left: new THREE.Vector3() }, w: { right: 0, left: 0 }, want: { right: false, left: false } };
function weldTorchAim(u, kind, k = 1) {
      const n = weldTool.node, K = WELD_ARC[kind] || WELD_ARC.mig, d = _wlA, out = _wlB; weldSeamDir(u, d, out);
      // (round a curve his wrist follows it only in part: turned all the way with it his arm ran into its limit in the second half, 12 cm off the pool, live)
      const side = Math.sign(-d.z * out.x + d.x * out.z) || 1, chord = weldSeamAt(1, new THREE.Vector3()).sub(weldSeamAt(0, _wlC)); chord.y = 0; if (chord.lengthSq() > 1e-6) { d.multiplyScalar(WELD_ARC.follow).addScaledVector(chord.normalize(), 1 - WELD_ARC.follow).normalize(); out.set(-d.z * side, 0, d.x * side); }
      // (butted plates: nearly upright; a part standing on something: in the corner between the two; one that overhangs what carries it: from below)
      const J = weldRig.seam, work = J ? (J.over ? 1.72 : (K.lean || WELD_ARC.corner)[0]) : K.work, push = J && !J.over ? (K.lean || [0, K.push * 1.5])[1] : K.push, up = new THREE.Vector3(0, Math.cos(work), 0).addScaledVector(out, Math.sin(work)).addScaledVector(d, -Math.tan(push)).normalize();
      const H = new THREE.Vector3().copy(out).multiplyScalar(-0.75).addScaledVector(d, 0.75), L = n ? n.userData.up : _wlUp;
      // the frame (x, electrode, x × electrode) of the tool laid on the same in the world, x across the handle and the electrode
      const zl = new THREE.Vector3(0, 0, 1), xl = new THREE.Vector3().crossVectors(L, zl).normalize(), xw = new THREE.Vector3().crossVectors(up, H).normalize();
      _wlM.makeBasis(xl, L, new THREE.Vector3().crossVectors(xl, L)); _wlM2.makeBasis(xw, up, new THREE.Vector3().crossVectors(xw, up));
      _wlQ.setFromRotationMatrix(_wlM2.multiply(_wlM.invert())); if (k >= 1) weldAim.torch.copy(_wlQ); else weldAim.torch.slerp(_wlQ, k);   // (turned over a moment: from tack to tack the way of a curved seam changes at once)
      (weldAim.electrode || (weldAim.electrode = new THREE.Vector3())).copy(L).applyQuaternion(weldAim.torch);
    }
// A hand closed round a bar along z (world): its wrist in line with his forearm as far as the bar lets it. The bar lies a little aslant through his
// fist (up to WELD_GRIP.tilt) before his wrist bends. (The wrist went toward his shoulder instead: his elbow is far below that, so both hands were
// folded back 110 to 160 degrees and stood inside their own cuffs, live)
const WELD_GRIP = { tilt: 0.42, ease: 5 };
// The way from his hand to his elbow. Read once he is drawn: when the hands are aimed his arms still hang at rest, before they are solved
function weldForeWay(side, out) { const h = weldHandOf(side); return h && h.parent ? h.parent.getWorldPosition(out).sub(h.getWorldPosition(_wlD)).normalize() : out; }
function weldForesDrawn() { weldForeWay('right', weldAim.drawn.right); weldForeWay('left', weldAim.drawn.left); }
function weldHandRound(side, z, q, dt = 0) {
      const Z = new THREE.Vector3().copy(z).normalize(), D = weldAim.drawn[side], F = new THREE.Vector3().copy(D);
      // (eased: his elbow follows his hand, and his hand his elbow)
      if (F.lengthSq() < 0.5) weldForeWay(side, F);
      const was = weldAim.fore[side]; if (dt > 0 && was.lengthSq() > 0) F.lerpVectors(was, F, 1 - Math.exp(-WELD_GRIP.ease * dt)).normalize(); was.copy(F);
      const along = Math.asin(Math.max(-1, Math.min(1, F.dot(Z)))), t = Math.max(-WELD_GRIP.tilt, Math.min(WELD_GRIP.tilt, along)), Y = F.addScaledVector(Z, -F.dot(Z));
      if (Y.lengthSq() < 1e-6) Y.set(0, 1, 0).addScaledVector(Z, -Z.y); Y.normalize();
      const y = new THREE.Vector3().copy(Y).multiplyScalar(Math.cos(t)).addScaledVector(Z, Math.sin(t)); Z.multiplyScalar(Math.cos(t)).addScaledVector(Y, -Math.sin(t));
      return q.setFromRotationMatrix(_wlM.makeBasis(new THREE.Vector3().crossVectors(y, Z), y, Z));
    }
// His free hand (MIG, stick): flat on the table beside the piece, palm down, the fingers away from him and a little toward the work. (It hung open in the air)
const WELD_FLAT = { high: 0.024, grip: 0.15, toward: 0.35 };   // (measured on the glove as drawn: palm and fingers 0.2 cm off the steel, the thumb on it)
function weldHandFlat(q) {
      const f = new THREE.Vector3(-WELD_FLAT.toward, 0, -1).normalize(), up = _wlUp;
      return q.setFromRotationMatrix(_wlM.makeBasis(new THREE.Vector3().copy(up).negate(), new THREE.Vector3().copy(f).negate(), new THREE.Vector3().crossVectors(up, f)));
    }
const weldHandOf = side => (side === 'right' ? (typeof keloRightHand !== 'undefined' ? keloRightHand : null) : typeof keloLeftHand !== 'undefined' ? keloLeftHand : null);
// From a to b by w, on round the way it began (mem: that way, kept while the turn lasts). Quaternion.slerp takes the shorter way each time it is asked:
// a hand nearly half a turn from its rest changed sides from one frame to the next, and the rod's end leapt 45 cm (live)
function weldTurnBy(out, a, b, w, mem) {
      let d = b.x * mem.x + b.y * mem.y + b.z * mem.z + b.w * mem.w, s = d < 0 || d === 0 && a.dot(b) < 0 ? -1 : 1;
      mem.set(b.x * s, b.y * s, b.z * s, b.w * s); d = Math.max(-1, Math.min(1, a.dot(mem)));
      const t = Math.acos(d), n = Math.sin(t), ka = n < 1e-4 ? 1 - w : Math.sin((1 - w) * t) / n, kb = n < 1e-4 ? w : Math.sin(w * t) / n;
      return out.set(a.x * ka + mem.x * kb, a.y * ka + mem.y * kb, a.z * ka + mem.z * kb, a.w * ka + mem.w * kb).normalize();
    }
const weldTurnMem = { right: new THREE.Quaternion(0, 0, 0, 0), left: new THREE.Quaternion(0, 0, 0, 0), torch: new THREE.Quaternion(0, 0, 0, 0) }, _wlNone = new THREE.Quaternion();
// The hands turned to their tools (weight w, eased): called wherever the arms are solved, before the tip or palm is read
function weldWristSet(side) {
      const w = weldAim.w[side], hand = weldHandOf(side);
      if (w <= 0) { weldTurnMem[side].set(0, 0, 0, 0); if (side === 'right') weldTurnMem.torch.set(0, 0, 0, 0); }
      if (w <= 0 || !hand || !hand.parent) return;
      const rest = hand.userData.weldRest || (hand.userData.weldRest = new THREE.Quaternion());
      hand.parent.getWorldQuaternion(_wlQ).invert().multiply(weldAim[side]); weldTurnBy(hand.quaternion, rest, _wlQ, w, weldTurnMem[side]); hand.updateMatrixWorld(true);
      if (side === 'right' && weldTool.node) { hand.getWorldQuaternion(_wlQ).invert().multiply(weldAim.torch); weldTurnBy(weldTool.host.quaternion, _wlNone, _wlQ, w, weldTurnMem.torch); weldTool.host.updateMatrixWorld(true); }
    }
const weldTipAt = v => { weldWristSet('right'); return keloWeldTipGlow.getWorldPosition(v); };
const weldLeftPalmTurned = v => { weldWristSet('left'); return weldPalmWorld(v, keloLeftHand); };
// Once a frame, before the arms are solved: what the hands are to be turned to (still: the torch stays as it is while his other hand fetches the rod)
function weldWristFrame(dt) {
      const P = weldRig.pose, still = Boolean(P && P.kind === 'reach' && P.side === 'left' && weldRig.hand.right && weldRig.hand.right.userData === 'tip'), weld = Boolean(P && (P.kind === 'weld' || still) && weldRig.holdingGun && weldTool.node), rod = weld && !still && weldRod.at === 'hand' && !weldRig.leftAt, flat = weld && !still && weldRod.at !== 'hand' && !weldRig.leftAt && !weldRig.steadyAt, kind = weldProcessNowOn();
      // (how each hand is when nothing turns it: read only while nothing does)
      ['right', 'left'].forEach(s => { const h = weldHandOf(s); if (!h) return; const r = h.userData.weldRest || (h.userData.weldRest = new THREE.Quaternion()); if (weldAim.w[s] <= 0) r.copy(h.quaternion); });
      if (weld && !still) { weldTorchAim(P.u || 0, kind, weldAim.w.right > 0 ? 1 - Math.exp(-6 * dt) : 1); weldHandRound('right', _wlC.set(0, 0, 1).applyQuaternion(weldAim.torch), weldAim.right, weldAim.w.right > 0 ? dt : 0); }
      if (rod) { weldRodAim(P.u || 0, weldAim.w.left > 0 ? dt : 0); weldHandRound('left', weldAim.rod, weldAim.left, weldAim.w.left > 0 ? dt : 0); }
      if (flat) weldHandFlat(weldAim.left);
      const ease = (k, on) => { const was = weldAim.w[k]; weldAim.w[k] = on ? Math.min(1, was + dt / 0.6) : Math.max(0, was - dt / 0.95); if (was > 0 && weldAim.w[k] <= 0) { const h = weldHandOf(k); if (h) h.quaternion.copy(h.userData.weldRest); } };
      ease('right', weld); ease('left', rod || flat);
      if (weldTool.host && weldAim.w.right <= 0) weldTool.host.quaternion.identity();
    }

// --- The TIG filler rod: out of its tray in his other hand, dabbed into the front of the pool, laid back ------------------------------
// (way: nearly along the seam and low. Leaning toward him his glove stood 7 cm inside his hood, live)
const WELD_ROD = { way: [[0.96, 0.15, 0.18], [0.70, 0.50, -0.45]], rest: { x: 0.24, z: 0.625 }, len: 0.96, grab: 0.34, r: 0.0019 };   // (units; the tray along the table's front edge, right of the torch)
const weldRod = { obj: null, tray: null, at: 'tray', len: 0.62, free: 0.42, dab: 0, ease: null };
function weldRodsShow() {
      if (!weldToolsLoad() || !weldRig.group) return;
      const have = weldProcessNowOn() === 'tig' && weldRig.active || (state.toolInventory || []).some(n => /\btig\b.*\brods?\b/i.test(n));
      if (!have && !weldRod.tray) return;
      if (!weldRod.tray) {
        weldRod.tray = weldToolMake('rod_tube'); weldRod.obj = weldToolMake('filler_rod'); if (!weldRod.tray || !weldRod.obj) { weldRod.tray = null; return; }
        weldRig.group.add(weldRod.tray, weldRod.obj); weldLocal(WELD_ROD.rest.x, WELD_TOP, WELD_ROD.rest.z, weldRod.tray.position);
      }
      weldRod.tray.visible = have; if (weldRod.at === 'tray') weldRodRest();
    }
function weldRodRest() { const o = weldRod.obj; if (!o) return; weldLocal(WELD_ROD.rest.x + 0.006, WELD_TOP + 0.0092, WELD_ROD.rest.z, o.position); o.quaternion.identity(); o.scale.set(weldRod.len, 1, 1); o.visible = weldRod.tray.visible; }
async function weldRodUp() {
      if (weldProcessNowOn() !== 'tig' || !weldRod.obj || weldRod.at === 'hand') return;
      if (weldRod.len < 0.50) weldRod.len = 0.62;   // (cut to 37 cm, as welders do, so its end is not in his face; the stub stays in the tray, the next one out of it)
      weldRodRest();
      weldSay(null, 'Filler rod in my other hand.');
      const g = weldRod.obj; await weldReach(v => v.copy(g.position).add(_wlD.set(WELD_ROD.grab, 0.01, 0)), 600, { side: 'left', grip: 0.7 });
      weldEase(g, 600); weldRod.at = 'hand'; weldRod.free = 0.40;
      const P = weldRig.pose = { kind: 'reach', side: 'left', grip: 0.95, target: v => weldLocal(WELD_ROD.rest.x + 0.12, WELD_TOP + 0.24, WELD_ROD.rest.z + 0.06, v), left: null }; await weldWait(750); if (weldRig.pose === P) weldRig.pose = null;   // (up out of the tray and in his hand before he steps away)
    }
async function weldRodDown() {
      if (weldRod.at !== 'hand') return;
      await weldReach(v => weldLocal(WELD_ROD.rest.x + WELD_ROD.grab, WELD_TOP + 0.03, WELD_ROD.rest.z, v), 600, { side: 'left', grip: 0.7 });
      weldEase(weldRod.obj, 600); weldRod.at = 'tray'; weldRodRest();
    }
// Where the rod's end is at u: at the pool's front edge, in and out of it (a dab every 0.9 s) while the arc burns
// (dt: no faster than his hand goes; 0 at once)
function weldRodAim(u, dt = 0) {
      const d = _wlA, out = _wlB, was = _wlN.copy(weldAim.rodTip), dir = _wlS.copy(weldAim.rod); weldSeamDir(u, d, out); weldSeamAt(u, weldAim.rodTip);
      const in01 = weldRig.arc ? weldRod.dab : 0, off = 0.007 + 0.017 * (1 - in01);
      const low = weldRig.seam && weldRig.seam.over, W = WELD_ROD.way[low ? 1 : 0];   // (along the seam, toward him, down to the pool)
      weldAim.rod.copy(d).multiplyScalar(-W[0]).addScaledVector(out, -W[1]).addScaledVector(_wlUp, -W[2]).normalize(); if (dt > 0) weldAim.rod.lerp(dir, Math.exp(-6 * dt)).normalize();
      weldAim.rodTip.addScaledVector(d, WELD_BEAD.r * 0.8).addScaledVector(weldAim.rod, -off); weldAim.rodTip.y += 0.003;
      if (dt > 0) { const go = _wlC.subVectors(weldAim.rodTip, was), far = WELD_HAND_SPEED * dt; if (go.length() > far) weldAim.rodTip.copy(was).add(go.setLength(far)); }
      return weldAim.rodTip;
    }
// where his other hand is for it
function weldRodHand(out) { return out.copy(weldAim.rodTip).addScaledVector(weldAim.rod, -weldRod.free); }
function weldRodFrame(dt) {
      const o = weldRod.obj; if (!o) return;
      const on = weldRig.arc && weldRod.at === 'hand' && weldAim.w.left > 0.9;
      weldRod.t = on ? (weldRod.t || 0) + dt : 0; const p = (weldRod.t / 0.9) % 1; weldRod.dab = on ? (p < 0.25 ? p / 0.25 : p < 0.45 ? 1 : p < 0.7 ? 1 - (p - 0.45) / 0.25 : 0) : 0;
      weldRig.rodAdd = weldRod.dab;
      // (it melts away at 9 mm a dab; he feeds it on through his fingers once it is short)
      if (on) { const used = 0.0016 * dt / 0.9 * WELD_U; weldRod.len = Math.max(0.44, weldRod.len - used / WELD_ROD.len); weldRod.free = weldRod.free - used < 0.27 ? 0.40 : weldRod.free - used; }
      if (weldRod.at !== 'hand') return;
      const w = weldAim.w.left, palm = weldPalmWorld(_wlA, keloLeftHand), aims = w > 0 && weldRig.pose && weldRig.pose.kind === 'weld';
      // which way it points: at the pool while he welds, else as his hand holds it; it turns there no faster than a wrist does
      const z = _wlB.set(0, 0, 1).applyQuaternion(keloLeftHand.getWorldQuaternion(_wlQ)), way = weldRod.way || (weldRod.way = new THREE.Vector3(0, 0, 1)); let on01 = false;
      if (aims) { _wlC.subVectors(weldAim.rodTip, palm); const l = _wlC.length(); if (l > 1e-3) { z.lerp(_wlC.divideScalar(l), w).normalize(); on01 = w >= 1; } }
      const was = _wlD.copy(way).applyQuaternion(_wlQ), off = was.angleTo(z), most = (on01 ? 9 : 3.5) * Math.max(dt, 1e-3);   // (way: in his hand's own frame)
      if (off > most) { _wlC.crossVectors(was, z); if (_wlC.lengthSq() < 1e-8) _wlC.set(0, 1, 0); z.copy(was).applyAxisAngle(_wlC.normalize(), most); }
      way.copy(z).applyQuaternion(_wlQ.invert());
      // (the rod's end at 0 of its model is the one that melts)
      weldRod.shown = weldRod.shown === undefined ? weldRod.free : weldRod.shown + (weldRod.free - weldRod.shown) * (1 - Math.exp(-6 * dt)); const want = aims && w >= 1 ? Math.min(0.55, palm.distanceTo(weldAim.rodTip)) : weldRod.shown; weldRod.out = weldRod.out === undefined ? want : weldRod.out + Math.max(-0.6 * dt, Math.min(0.6 * dt, want - weldRod.out)); const reach = weldRod.out;
      o.visible = true; o.position.copy(palm).addScaledVector(z, reach); o.quaternion.setFromUnitVectors(_wlC.set(-1, 0, 0), z); o.scale.set(weldRod.len, 1, 1);
    }

// --- Nothing jumps from table to hand: a thing changes over from where it was drawn ------------------------------------------------
const weldEases = [];
function weldEase(o, ms = 350, from = null) { if (!o) return; if (!from) { o.updateWorldMatrix(true, false); from = o.matrixWorld; } const e = { o, m: from.clone(), t: 0, s: ms / 1000 }; const i = weldEases.findIndex(q => q.o === o); if (i >= 0) weldEases[i] = e; else weldEases.push(e); }
function weldEasesFrame(dt) {
      for (let i = weldEases.length - 1; i >= 0; i--) {
        const e = weldEases[i]; e.t += dt; const k = Math.min(1, e.t / e.s), f = k * k * (3 - 2 * k), o = e.o;
        if (!e.home) e.home = { p: o.position.clone(), q: o.quaternion.clone() };
        const p = o === weldRod.obj && weldRod.at === 'hand' ? o.position.clone() : e.home.p, q = o === weldRod.obj && weldRod.at === 'hand' ? o.quaternion.clone() : e.home.q;
        if (o.parent) { o.parent.updateWorldMatrix(true, false); _wlM.copy(o.parent.matrixWorld).invert().multiply(e.m); } else _wlM.copy(e.m);
        _wlM.decompose(_wlA, _wlQ, _wlS); o.position.lerpVectors(_wlA, p, f); o.quaternion.copy(_wlQ).slerp(q, f);
        if (k >= 1) { o.position.copy(p); o.quaternion.copy(q); weldEases.splice(i, 1); }
      }
    }

// --- Through the hood: his own eyes behind the lens ---------------------------------------------------------------------------------
// see: how much light the lens lets through, 0 dark to 1 none in the way; zoom: he bends his mind to the pool
const weldLens = { quad: null, see: 1, dark: 0, zoom: 1 };
// (made with the rig, so its shader is ready long before the first arc)
function weldLensMake() {
      const L = weldLens;
      const m = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor,
        uniforms: { tint: { value: new THREE.Vector3(1, 1, 1) }, lift: { value: 0 }, aspect: { value: 1.78 }, shell: { value: WELD_LENS.shell }, off: { value: 0 } },
        vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
        fragmentShader: `varying vec2 vP; uniform vec3 tint; uniform float lift, aspect, shell, off;
void main() {
	vec2 h = vec2( min( aspect, 2.4 ) - 0.12, 0.86 ), p = vec2( vP.x * aspect, vP.y - lift ), q = abs( p ) - ( h - 0.16 );
	float d = length( max( q, 0.0 ) ) - 0.16, win = 1.0 - smoothstep( -0.05, 0.05, d ), under = smoothstep( -1.30, -1.38, p.y );
	gl_FragColor = vec4( max( mix( mix( vec3( shell ), tint, win ), vec3( 1.0 ), under ), vec3( off ) ), 1.0 );
}` });
      L.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); L.quad.frustumCulled = false; L.quad.renderOrder = 9000; L.quad.name = 'weldLens'; L.quad.visible = false;
      L.quad.onBeforeRender = (r, sc, cam) => { m.uniforms.off.value = cam === camera ? 0 : 1; m.uniformsNeedUpdate = true; };   // (a mirror's picture is not seen through it)
      scene.add(L.quad);
    }
function weldLensFrame(dt) {
      const L = weldLens, eyes = state.cameraMode === 'eyes' && typeof eyeCam !== 'undefined' && eyeCam.on, worn = Boolean(weldRig.active && weldRig.hood && weldRig.hood.visible);
      const lit = weldRig.arc && weldRig.holdingGun; L.dark = lit ? Math.min(1, L.dark + dt / 0.04) : Math.max(0, L.dark - dt / 0.25);   // (an auto-darkening lens: at once, and clear again a moment after)
      const down = worn ? Math.max(0, Math.min(1, 1 + weldRig.hoodAngle / 1.75)) : 0;
      L.zoom += ((eyes && down > 0.8 ? 0.74 : 1) - L.zoom) * (1 - Math.exp(-3.5 * dt));
      L.see = eyes ? 1 - down * L.dark * 0.8 : 1;
      if (!eyes || down < 0.02) { if (L.quad) L.quad.visible = false; return; }
      if (!L.quad) weldLensMake();
      const U = L.quad.material.uniforms, g = weldHdr() ? 1 : 1 / 2.2;   // (Low draws a finished picture, not light)
      ['x', 'y', 'z'].forEach((k, i) => { U.tint.value[k] = Math.pow(WELD_LENS.light[i] + (WELD_LENS.dark[i] - WELD_LENS.light[i]) * L.dark, g); });
      U.shell.value = Math.pow(WELD_LENS.shell, g); U.lift.value = (1 - down) * 2.5; U.aspect.value = camera.aspect || 1.78; L.quad.visible = true;
    }
const weldEyeZoom = () => weldLens.zoom;
// What he looks at while he welds: the pool, a little toward his hands
const weldLookAt = () => (weldRig.pose && weldRig.pose.kind === 'weld' ? weldSeamAt(weldRig.pose.u || 0, weldLens.look || (weldLens.look = new THREE.Vector3())).add(_wlN.set(0, 0.05, 0.02)) : null);
// In a welding glove his forearm is always there in the cuff: so near the lens the rest of him is left out (js/eyecam.js eyeCamHideNear), and the
// sleeve stood open and empty before his eyes
const weldSleeve = { on: false, of: null };
function weldSleevesFill() {
      const on = Boolean(weldRig.active && weldGloves.left && weldGloves.left.at === 'on'); if (typeof keloRightElbow === 'undefined' || !keloRightElbow || on === weldSleeve.on && keloRightElbow === weldSleeve.of) return;
      weldSleeve.on = on; weldSleeve.of = keloRightElbow;
      const arm = (o, hand) => { if (o === hand) return; if (o.isMesh) o.userData.eyeKeep = on; o.children.forEach(c => arm(c, hand)); };
      arm(keloRightElbow, keloRightHand); arm(keloLeftElbow, keloLeftHand);
    }
