// Kelo-bot-1 — js/lasurfmark.js
// The water answers the board (Jeremiah, 2026-12-24: "Make sure the surf board will affect the wave"), on the waves of js/lasurf.js:
// a groove under the board with the water pushed up along its rails, the track it carves (it stays in the water, goes with it, softens
// and fades), white water off tail and fins, rings and splashes, a fan of spray in a turn, and the leash.
//
// One account of it, as with the waves: LA_SURF_MARK_GLSL (the shader) and laSurfMarkAt (the same lines in JS; tests/la-surf.test.js
// holds the two together). laSurfAt (js/lasurf.js) has it in, laSurfWater has not: the board asks for the waves alone and lies in its
// own groove by the depth that groove has, or it would sink after itself.
// Nothing of this is there, reckoned or drawn while nobody is on the water (laSurfMark.on).

const LA_SURF_MARK = {
  legs: 20,          // points of the track: the board's own two (front of its wetted length, tail), then what it left, newest first
  rings: 6,
  life: 2.7,         // seconds a track lasts
  every: 0.14,       // seconds between two points of it, riding (0.4 lying)
  map: { s: 28.8, q: 17.6, texel: { high: 0.1, balanced: 0.1, fast: 0.15 } },   // the picture the track is painted into: how much of the water it covers, and units a dot
  fine: { high: [9, 15], balanced: [9, 14], fast: [5, 8] }, points: { high: 20, balanced: 20, fast: 12 },   // (finer rows and columns of the water round him; points of the track)
  fan: { high: 1400, balanced: 850, fast: 340 }
};
const laSurfMark = {
  on: false, n: 0, legs: Array.from({ length: LA_SURF_MARK.legs }, () => ({ s: 0, q: 0, w: 0.4, h: 0, f: 0, h0: 0, f0: 0, age: 0 })), rings: Array.from({ length: LA_SURF_MARK.rings }, () => ({ s: 0, q: 0, age: 99, amp: 0 })),
  box: [0, 0, 0, 0], s: 0, q: 0, since: 0, ring: 0, dent: 0, still: 0, level: ''
};

// kMarkLeg: a stretch of track (or of the board) from s0, q0 to s1, q1: half its width w, depth h, foam f at either end. The deepest
// stretch is what counts at a place, and the whitest (the nearest one did: where the track came round close to itself the foam ended in a straight
// line half way between the two). kMarkTrack: that one as a groove with the water heaped up on both its sides.
// kMarkRing: a ring that spreads from s0, q0; in its middle a hole that closes and springs up again, white if it was a real splash
const LA_SURF_MARK_GLSL = `
float kMarkH; float kMarkF; float kMarkS; float kMarkQ; float kMarkNear; float kLegE; float kLegS; float kLegQ;
void kMarkClear() { kMarkH = 0.0; kMarkF = 0.0; kMarkS = 0.0; kMarkQ = 0.0; kMarkNear = 9.0; kLegE = 0.0; kLegS = 0.0; kLegQ = 0.0; }
void kMarkLeg( float s, float q, float s0, float q0, float w0, float h0, float f0, float s1, float q1, float w1, float h1, float f1 ) {
	float ls = s1 - s0; float lq = q1 - q0;
	float t = clamp( ( ( s - s0 ) * ls + ( q - q0 ) * lq ) / ( ls * ls + lq * lq + 0.0001 ), 0.0, 1.0 );
	float ds = s - s0 - ls * t; float dq = q - q0 - lq * t; float w = mix( w0, w1, t );
	float r = ( ds * ds + dq * dq ) / ( w * w );
	if ( r >= 9.0 ) return;
	kMarkF = max( kMarkF, mix( f0, f1, t ) * exp( - 0.6 * r ) );
	float e = exp( - r ) * mix( h0, h1, t );
	if ( e <= kLegE ) return;
	kLegE = e; kMarkNear = r; kLegS = ds / ( w * w ); kLegQ = dq / ( w * w );
}
void kMarkTrack() {
	float e = kLegE; float g = 2.0 * e * ( 2.6 - 1.6 * kMarkNear );
	kMarkH -= e * ( 1.0 - 1.6 * kMarkNear ); kMarkS += g * kLegS; kMarkQ += g * kLegQ;
}
void kMarkRing( float s, float q, float s0, float q0, float age, float amp ) {
	if ( amp < 0.001 || age > 4.0 ) return;
	float ds = s - s0; float dq = q - q0; float r = sqrt( ds * ds + dq * dq + 0.0001 );
	if ( r > 8.0 ) return;
	float R = 0.3 + 1.7 * age; float w = 0.3 + 0.12 * age; float u = ( r - R ) / w;
	float a = amp * 0.6 * exp( - 0.9 * age - u * u ) * kSmooth( 0.0, 0.2, age ) / ( 1.0 + 0.35 * R );
	float c = amp * exp( - r * r * 1.8 - 2.2 * age ) * kSmooth( 0.0, 0.08, age ) * cos( 4.2 * age );
	kMarkH += a * cos( 2.0 * u ) - c;
	float g = ( - 2.0 * a * ( u * cos( 2.0 * u ) + sin( 2.0 * u ) ) / w + 3.6 * r * c ) / r;
	kMarkS += g * ds; kMarkQ += g * dq;
	float wide = 0.9 + 0.7 * age;
	kMarkF = max( kMarkF, 0.95 * kSmooth( 0.12, 0.45, amp ) * exp( - r * r / ( wide * wide ) - 0.65 * age ) );
}
`;
const LA_SURF_MARK_IN = `
uniform vec4 markLeg[ ${LA_SURF_MARK.legs} ]; uniform vec4 markFoam[ ${Math.ceil(LA_SURF_MARK.legs / 4)} ]; uniform vec4 markRing[ ${LA_SURF_MARK.rings} ]; uniform float markN;
`;
// All of it at s, q as the water's shader reads it, from the picture painted of it (laSurfPaintDraw): slope along s and q, height, foam
const LA_SURF_MARK_READ = `
uniform highp sampler2D markMap; uniform vec4 markAt; uniform vec4 markBox; uniform float markN;
vec4 kMarkRead( float s, float q ) {
	if ( markN < 0.5 || s < markBox.x || s > markBox.y || q < markBox.z || q > markBox.w ) return vec4( 0.0 );
	vec2 u = ( vec2( s, q ) - markAt.xy ) * markAt.zw, e = clamp( min( u, 1.0 - u ) * 20.0, 0.0, 1.0 ); e *= e * ( 3.0 - 2.0 * e );   // (fades out at the picture's rim)
	// (and before the surf's own rim, where the flat sea begins: his rings lifted the one off the other there, and a thin pale line ran along it)
	e.x *= smoothstep( 0.0, 2.5, min( min( s - ${LA_SURF.s0.toFixed(1)}, ${LA_SURF.s1.toFixed(1)} - s ), ${LA_SURF.q1.toFixed(1)} - q ) );
	return e.x * e.y > 0.0 ? textureLod( markMap, u, 0.0 ) * e.x * e.y : vec4( 0.0 );
}
`;

// The same at s, q in JS, into o: { h, foam, ds, dq }; rings: only those (what rocks the board: not its own groove)
const _surfLeg = { near: 9, e: 0, s: 0, q: 0 };
function laSurfMarkAt(s, q, o, rings) {
      const M = laSurfMark, S = laSurfSmooth;
      o.h = o.foam = o.ds = o.dq = 0;
      if (!M.on || s < M.box[0] || s > M.box[1] || q < M.box[2] || q > M.box[3]) return o;
      if (!rings && M.n > 1) {
        const L = _surfLeg; L.near = 9; L.e = 0;
        for (let i = 1; i < M.n; i++) {
          const a = M.legs[i - 1], b = M.legs[i], ls = b.s - a.s, lq = b.q - a.q, t = Math.max(0, Math.min(1, ((s - a.s) * ls + (q - a.q) * lq) / (ls * ls + lq * lq + 0.0001)));
          const ds = s - a.s - ls * t, dq = q - a.q - lq * t, w = a.w + (b.w - a.w) * t, r = (ds * ds + dq * dq) / (w * w);
          if (r >= 9) continue;
          o.foam = Math.max(o.foam, (a.f + (b.f - a.f) * t) * Math.exp(-0.6 * r));
          const e = Math.exp(-r) * (a.h + (b.h - a.h) * t); if (e <= L.e) continue;
          L.near = r; L.e = e; L.s = ds / (w * w); L.q = dq / (w * w);
        }
        if (L.e > 0) { const e = L.e, g = 2 * e * (2.6 - 1.6 * L.near); o.h -= e * (1 - 1.6 * L.near); o.ds += g * L.s; o.dq += g * L.q; }
      }
      for (let i = 0; i < M.rings.length; i++) {
        const { s: s0, q: q0, age, amp } = M.rings[i]; if (amp < 0.001 || age > 4) continue;
        const ds = s - s0, dq = q - q0, r = Math.sqrt(ds * ds + dq * dq + 0.0001); if (r > 8) continue;
        const R = 0.3 + 1.7 * age, w = 0.3 + 0.12 * age, u = (r - R) / w, a = amp * 0.6 * Math.exp(-0.9 * age - u * u) * S(0, 0.2, age) / (1 + 0.35 * R), c = amp * Math.exp(-r * r * 1.8 - 2.2 * age) * S(0, 0.08, age) * Math.cos(4.2 * age);
        o.h += a * Math.cos(2 * u) - c;
        const g = (-2 * a * (u * Math.cos(2 * u) + Math.sin(2 * u)) / w + 3.6 * r * c) / r, wide = 0.9 + 0.7 * age;
        o.ds += g * ds; o.dq += g * dq;
        o.foam = Math.max(o.foam, 0.95 * S(0.12, 0.45, amp) * Math.exp(-r * r / (wide * wide) - 0.65 * age));
      }
      return o;
    }

// --- What the board does to it, every frame (js/lasurfer.js laSurferFrame) ------------------------------------------------
function laSurfMarkOn() { const M = laSurfMark; M.on = true; M.n = 0; M.since = M.still = 0; M.dent = 0; for (const r of M.rings) { r.age = 99; r.amp = 0; } laSurfFanClear(); }
function laSurfMarkOff() { laSurfMark.on = false; laSurfMark.n = 0; }
function laSurfRing(s, d, amp) { const M = laSurfMark, r = M.rings[M.ring = (M.ring + 1) % M.rings.length]; r.s = s; r.q = laSurfQ(s, d); r.age = 0; r.amp = amp; }
// How fast the water itself goes toward the sand there (u/s): hardly at all in the trough, more and more up a face, nearly with the wave in white water
function laSurfFlow(s, q) {
      const o = laSurfWater(s, q, _surfO), c = laSurfSpeed(q);
      return c * Math.min(0.62, Math.max(0, 0.5 * o.h / Math.max(1, 0.8 * laSurfNow.day)) + 0.3 * o.white);
    }
// B: { s, d } of its middle, ds, dd the way its nose points (length 1), v its speed, up: he rides, turn (-1..1, + toward the sea), press (0..1): how hard it is on the water
function laSurfMarkStep(dt, B) {
      const M = laSurfMark, L = M.legs, C = LA_SURF_MARK;
      if (!M.on) return;
      for (const r of M.rings) if (r.amp > 0) { r.age += dt; r.q -= laSurfFlow(r.s, r.q) * dt; if (r.amp * Math.exp(-0.9 * r.age) < 0.008) r.amp = 0; }   // (under 3 mm high: gone)
      // what is there already: it goes with the water, widens, softens, fades
      for (let i = 2; i < M.n; i++) {
        const p = L[i]; p.age += dt; p.q -= laSurfFlow(p.s, p.q) * dt; p.w += (0.16 + 0.1 * p.f0) * dt;
        const k = p.age / C.life, end = 1 - laSurfSmooth(0.55, 1, k); p.h = p.h0 * Math.exp(-p.age / 1.5) * end; p.f = p.f0 * (0.35 + 0.65 * Math.exp(-p.age / 0.9)) * end;
      }
      while (M.n > 2 && L[M.n - 1].age >= C.life) M.n--;
      // the board itself: riding, its back half is in the water; lying on it, nearly all of it
      const fast = laSurfSmooth(0.3, B.up ? 7 : 4, B.v), turn = Math.abs(B.turn), dent = B.press * (B.up ? 0.07 + 0.07 * fast + 0.1 * turn : 0.05 + 0.03 * fast);
      M.dent += (dent - M.dent) * (1 - Math.exp(-10 * dt));
      const put = (p, z, w, h, f) => { p.s = B.s + B.ds * z; p.q = laSurfQ(p.s, B.d + B.dd * z); p.w = w; p.h = p.h0 = h; p.f = p.f0 = f; p.age = 0; };
      const foam = B.press * (B.up ? 0.5 + 0.45 * turn : 0.32) * fast;
      if (M.n < 2) M.n = 2;
      // (deepest at the tail, nothing at the nose: a bulge before it would stand in the board)
      put(L[0], 2.25, 0.5, 0, 0); put(L[1], -1.75, 0.5, M.dent, foam);
      const most = Math.min(L.length, C.points[laSurfMark.level] || C.points.balanced);   // (fewer of them stand further apart: the track is as long)
      if (M.n > most) M.n = most;
      M.since += dt;
      if (M.n < 3 || M.since > (B.up ? C.every * 18 / (most - 2) : 0.4)) {
        M.since = 0; if (M.n < most) M.n++;
        const last = L[M.n - 1]; for (let i = M.n - 1; i > 2; i--) L[i] = L[i - 1]; L[2] = last;
        put(last, -1.75, 0.5, M.dent, foam);
      }
      M.s = B.s; M.q = laSurfQ(B.s, B.d);
      // where any of it is
      const b = M.box; b[0] = b[2] = Infinity; b[1] = b[3] = -Infinity;
      const in_ = (s, q, r) => { b[0] = Math.min(b[0], s - r); b[1] = Math.max(b[1], s + r); b[2] = Math.min(b[2], q - r); b[3] = Math.max(b[3], q + r); };
      for (let i = 0; i < M.n; i++) in_(L[i].s, L[i].q, 3 * L[i].w);
      for (const r of M.rings) if (r.amp > 0.001 && r.age < 4) in_(r.s, r.q, Math.min(8, 1.6 + 2.5 * r.age));
    }
function laSurfMarkUniforms() {
      const V4 = n => Array.from({ length: n }, () => new THREE.Vector4());
      return { markLeg: { value: V4(LA_SURF_MARK.legs) }, markFoam: { value: V4(Math.ceil(LA_SURF_MARK.legs / 4)) }, markRing: { value: V4(LA_SURF_MARK.rings) }, markBox: { value: new THREE.Vector4() }, markN: { value: 0 }, markMap: { value: null }, markAt: { value: new THREE.Vector4() } };
    }
function laSurfMarkDraw(U) {
      const M = laSurfMark;
      U.markN.value = M.on ? M.n : 0;
      if (!M.on) return;
      for (let i = 0; i < M.legs.length; i++) { const p = M.legs[i], on = i < M.n; U.markLeg.value[i].set(p.s, p.q, p.w, on ? p.h : 0); U.markFoam.value[i >> 2].setComponent(i & 3, on ? p.f : 0); }
      M.rings.forEach((r, i) => U.markRing.value[i].set(r.s, r.q, Math.min(r.age, 9), r.amp));
      U.markBox.value.fromArray(M.box);
    }

// The same for every dot of the water: painted once a frame into a small picture (its slope along s and q, its height, its foam) that lies over
// the track, and read from there. Each stretch paints only the strip it reaches; the depth buffer keeps the deepest, a second
// drawing puts the foam (the whitest counts) and the rings (they add up) on it
const LA_SURF_PAINT = {
  vertex: ring => `
${LA_SURF_MARK_IN}
uniform vec4 markAt; flat out int kI; out vec2 kAt;
void main() {
	kI = gl_InstanceID; vec2 p = vec2( 0.0 ); int n = int( markN + 0.5 ) - 1;
	if ( kI < ${LA_SURF_MARK.legs - 1} ) {
		if ( kI < n ) { vec4 a = markLeg[ kI ], b = markLeg[ kI + 1 ]; vec2 go = b.xy - a.xy; float l = length( go ); go = l > 0.0001 ? go / l : vec2( 1.0, 0.0 ); p = ( position.x < 0.0 ? a.xy : b.xy ) + ( go * position.x + vec2( - go.y, go.x ) * position.y ) * 3.0 * max( a.z, b.z ); }
	} ${ring ? `else { vec4 r = markRing[ kI - ${LA_SURF_MARK.legs - 1} ]; if ( r.w > 0.001 && r.z < 4.0 ) p = r.xy + position.xy * min( 8.0, 1.6 + 2.5 * r.z ); }` : ''}
	kAt = p; gl_Position = p == vec2( 0.0 ) ? vec4( 2.0, 2.0, 2.0, 1.0 ) : vec4( ( p - markAt.xy ) * markAt.zw * 2.0 - 1.0, 0.0, 1.0 );
}`,
  fragment: ring => `
float kSmooth( float a, float b, float x ) { float k = clamp( ( x - a ) / ( b - a ), 0.0, 1.0 ); return k * k * ( 3.0 - 2.0 * k ); }
${LA_SURF_MARK_GLSL}${LA_SURF_MARK_IN}
flat in int kI; in vec2 kAt; layout( location = 0 ) out highp vec4 kOut;
void main() {
	kMarkClear();
	if ( kI < ${LA_SURF_MARK.legs - 1} ) { int j = kI + 1; vec4 a = markLeg[ kI ], b = markLeg[ j ]; kMarkLeg( kAt.x, kAt.y, a.x, a.y, a.z, a.w, markFoam[ kI / 4 ][ kI % 4 ], b.x, b.y, b.z, b.w, markFoam[ j / 4 ][ j % 4 ] ); }
	${ring ? `else { vec4 r = markRing[ kI - ${LA_SURF_MARK.legs - 1} ]; kMarkRing( kAt.x, kAt.y, r.x, r.y, r.z, r.w ); }
	kOut = vec4( kMarkS, kMarkQ, kMarkH, kMarkF );` : `gl_FragDepth = 1.0 - min( 1.0, kLegE * 3.0 ); kMarkTrack();
	kOut = vec4( kMarkS, kMarkQ, kMarkH, 0.0 );`}
}`
};
const laSurfPaint = { rt: null, scene: null, cam: null, was: null };
function laSurfPaintMake(U) {
      const P = laSurfPaint, C = LA_SURF_MARK, g = new THREE.InstancedBufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
      g.instanceCount = C.legs - 1 + C.rings;
      P.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
      P.scene = new THREE.Scene(); P.scene.matrixAutoUpdate = false; P.cam = new THREE.OrthographicCamera(); P.was = new THREE.Color();
      const own = {}; for (const k of ['markLeg', 'markFoam', 'markRing', 'markN', 'markAt']) own[k] = U[k];
      for (const ring of [false, true]) {
        const mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: own, vertexShader: LA_SURF_PAINT.vertex(ring), fragmentShader: LA_SURF_PAINT.fragment(ring), side: THREE.DoubleSide, depthTest: !ring, depthWrite: !ring, transparent: ring, toneMapped: false,
          ...(ring ? { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquationAlpha: THREE.MaxEquation, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor } : { blending: THREE.NoBlending }) });
        const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = ring ? 1 : 0; P.scene.add(m);
      }
      U.markMap.value = P.rt.texture;
    }
function laSurfPaintOff() { const P = laSurfPaint; if (!P.rt) return; P.rt.dispose(); P.scene.children[0].geometry.dispose(); for (const m of P.scene.children) m.material.dispose(); P.rt = P.scene = null; }
function laSurfPaintDraw(U) {
      const P = laSurfPaint, M = laSurfMark, C = LA_SURF_MARK.map, T = C.texel[M.level] || C.texel.balanced, w = C.s, h = C.q;
      if (typeof renderer === 'undefined' || !renderer) return;
      if (!P.rt) laSurfPaintMake(U);
      P.rt.setSize(Math.round(w / T), Math.round(h / T));   // (nothing if it is that already)
      // (it moves by whole dots, or the track would tremble; all of the track in it, or as much as there is room for behind him)
      const on = M.on, s0 = on ? Math.max(M.box[0], Math.min(M.box[1], M.s + 9) - w + T) : 0, q0 = on ? M.q - h / 2 : 0;
      U.markAt.value.set(Math.floor(s0 / T) * T, Math.floor(q0 / T) * T, 1 / w, 1 / h);
      const rt = renderer.getRenderTarget(), a = renderer.getClearAlpha(), auto = renderer.autoClear; renderer.getClearColor(P.was);
      renderer.setRenderTarget(P.rt); renderer.setClearColor(0x000000, 0); renderer.autoClear = true;
      try { renderer.render(P.scene, P.cam); } finally { renderer.setRenderTarget(rt); renderer.setClearColor(P.was, a); renderer.autoClear = auto; }
    }

// --- The spray he throws -------------------------------------------------------------------------------------------------
// Drops and puffs, each born with a place and a way to go and then left to fall: the graphics card reckons where it is
const laSurfFan = { mesh: null, at: 0, max: 0, a: null, b: null, c: null, owed: 0, n: 0, over: 0, t0: 0 };
const LA_SURF_FAN = `
attribute vec4 fanA; attribute vec4 fanB; attribute vec2 fanC; uniform float fanTime;
varying vec3 vSpray; vec3 kFanGo;
vec3 kFanPlace() {
	float age = fanTime - fanA.w; vSpray = vec3( 0.0 ); kFanGo = vec3( 0.0 );
	if ( age < 0.0 || age > fanC.x ) return vec3( 0.0, -50.0, 0.0 );
	float slow = ( 1.0 - exp( -1.1 * age ) ) / 1.1; bool mist = fanC.y > 0.5; float k = age / fanC.x;
	vSpray.x = mist ? fanB.w * ( 0.7 + 1.5 * k ) : fanB.w; vSpray.y = ( mist ? 0.36 : 0.95 ) * kSmooth( 0.0, 0.05, age ) * ( 1.0 - kSmooth( mist ? 0.25 : 0.75, 1.0, k ) ); vSpray.z = fract( fanA.w * 7.31 + fanB.x );
	kFanGo = vec3( fanB.x, fanB.y - 15.7 * age, fanB.z ) * ( mist ? 0.045 : 0.018 );   // (drawn out along its way, as a fast drop is)
	return fanA.xyz + vec3( fanB.x * slow, fanB.y * age - 7.85 * age * age, fanB.z * slow );
}
`;
function laSurfFanMake(S) {
      const F = laSurfFan, n = LA_SURF_MARK.fan.high, g = new THREE.InstancedBufferGeometry(), own = S.spray.geometry;
      for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, own.getAttribute(k).clone());
      g.setIndex([0, 1, 2, 0, 2, 3]);
      const attr = (name, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; };
      F.a = attr('fanA', 4); F.b = attr('fanB', 4); F.c = attr('fanC', 2); g.instanceCount = 0;
      const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, transparent: true, depthWrite: false }), U = { fanTime: { value: 0 }, surfFoam: S.U.surfFoam };
      mat.userData.U = U; mat.envMap = S.spray.material.envMap; mat.envMapIntensity = S.spray.material.envMapIntensity;
      mat.onBeforeCompile = shader => {
        Object.assign(shader.uniforms, U);
        shader.vertexShader = 'float kSmooth( float a, float b, float x ) { float k = clamp( ( x - a ) / ( b - a ), 0.0, 1.0 ); return k * k * ( 3.0 - 2.0 * k ); }' + LA_SURF_FAN + 'varying vec2 vPuff;\n' + shader.vertexShader
          .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3( 0.0, 1.0, 0.0 );')
          .replace('#include <begin_vertex>', 'vec3 transformed = kFanPlace(); vPuff = position.xy;')
          .replace('#include <project_vertex>', `vec4 mvPosition = modelViewMatrix * vec4( transformed, 1.0 );
	vec2 kWay = ( modelViewMatrix * vec4( kFanGo, 0.0 ) ).xy; float kLong = length( kWay ); vec2 kAlong = kLong > 0.0001 ? kWay / kLong : vec2( 0.0, 1.0 );
	mvPosition.xy += kAlong * position.y * ( vSpray.x + kLong ) + vec2( kAlong.y, - kAlong.x ) * position.x * vSpray.x;
	gl_Position = projectionMatrix * mvPosition;`);
        shader.fragmentShader = 'varying vec3 vSpray; varying vec2 vPuff; uniform sampler2D surfFoam;\n' + shader.fragmentShader
          .replace('#include <color_fragment>', `float kR = length( vPuff ), kP = texture2D( surfFoam, vPuff * 0.09 + vSpray.z * 7.0 ).g;
	diffuseColor.a = vSpray.y * ( 1.0 - smoothstep( 0.2, 1.0, kR ) ) * ( vSpray.x < 0.11 ? 1.0 : smoothstep( 0.18, 0.75, kP + 0.35 * ( 1.0 - kR ) ) );
	if ( diffuseColor.a < 0.01 ) discard;`);
      };
      const m = F.mesh = new THREE.Mesh(g, mat);
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4); g.boundingBox = new THREE.Box3(new THREE.Vector3(-1, -1, -1), new THREE.Vector3(1, 1, 1)); g.computeBoundingSphere = g.computeBoundingBox = () => {};
      m.name = 'la-ground-fan'; m.raycast = () => {}; m.renderOrder = 2; m.frustumCulled = false; m.visible = false;
      m.userData = { fx: 'LA surf spray', laKeep: true, noShadow: true }; m.layers.mask = S.patch.layers.mask;
      S.patch.parent.add(m);
      return m;
    }
function laSurfFanClear() { const F = laSurfFan; F.at = F.n = F.over = 0; F.owed = 0; if (F.c) { F.c.array.fill(0); F.c.needsUpdate = true; } }
// One of them from (x, y, z) (LA-local, y in the world) off at (vx, vy, vz); it lives until it is down on the water again
function laSurfFanOne(x, y, z, vx, vy, vz, size, mist, late = 0) {
      const F = laSurfFan; if (!F.a || !F.max) return;
      // (into the first place whose drop has fallen, so that the list is no longer than what is in the air: only so many are drawn)
      const t = laSurfNow.t - F.t0, live = Math.max(0.12, vy / 7.85 + 0.06) * (mist ? 0.95 : 1);
      let i = F.at; while (i < F.max && F.a.array[i * 4 + 3] + F.c.array[i * 2] > t) i++;
      if (i >= F.max) { i = F.over = (F.over + 1) % F.max; F.at = F.max; } else F.at = i + 1;
      F.a.array.set([x, y, z, t + late], i * 4); F.b.array.set([vx, vy, vz, size], i * 4);
      F.c.array[i * 2] = live; F.c.array[i * 2 + 1] = mist ? 1 : 0;
      F.dirty = true; if (i >= F.n) F.n = i + 1;
    }
// So many of them this frame: k a second
function laSurfFanDue(k, dt) { const F = laSurfFan; F.owed += k * dt * (F.max / LA_SURF_MARK.fan.high); const n = Math.floor(F.owed); F.owed -= n; return n; }
// A splash where something goes into the water: a crown of drops all round, k: how big (1: he falls in)
function laSurfSplash(s, d, k) {
      const p = laSurfXZ(s, d, {}), y = LA_SEA_Y + laSurferH(s, d), n = Math.round(420 * k * (laSurfFan.max / LA_SURF_MARK.fan.high));
      laSurfRing(s, d, 0.55 * k);
      for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = 0.25 + 0.4 * Math.random(), out = (0.8 + 2.4 * Math.random()) * Math.sqrt(k), mist = Math.random() < 0.16; laSurfFanOne(p.x + Math.cos(a) * r, y + 0.05, p.z + Math.sin(a) * r, Math.cos(a) * out, (2.2 + 5 * Math.random() * Math.random() + 1.5 * Math.random()) * Math.sqrt(k), Math.sin(a) * out, mist ? 0.14 + 0.2 * Math.random() : 0.015 + 0.03 * Math.random(), mist, 0.12 * Math.random()); }
    }
// Drawn with the patch (js/lasurf.js laSurfFrame)
function laSurfFanDraw(S, level) {
      const F = laSurfFan, on = laSurfMark.on; laSurfMark.level = level;
      if (!on) { if (F.mesh && F.mesh.visible) F.mesh.visible = false; return; }
      if (!F.mesh || F.mesh.parent !== S.patch.parent) { laSurfFanMake(S); F.t0 = laSurfNow.t; F.n = F.over = 0; }
      F.max = LA_SURF_MARK.fan[level] || LA_SURF_MARK.fan.balanced; F.at = 0; F.n = Math.min(F.n, F.max);
      const now = laSurfNow.t - F.t0; while (F.n > 0 && F.a.array[F.n * 4 - 1] + F.c.array[F.n * 2 - 2] <= now) F.n--;
      const m = F.mesh, from = S.spray.material; m.visible = true; m.geometry.instanceCount = F.n;
      if (m.material.envMap !== from.envMap) { m.material.envMap = from.envMap; m.material.needsUpdate = true; }
      m.material.envMapIntensity = from.envMapIntensity; m.material.emissive.copy(from.emissive);
      m.material.userData.U.fanTime.value = laSurfNow.t - F.t0;
      if (F.dirty) { F.a.needsUpdate = F.b.needsUpdate = F.c.needsUpdate = true; F.dirty = false; }
    }

// --- The leash: from the plug before the board's tail to the ankle of his back foot --------------------------------------------
// A soft cord: a row of points, each falling, lying on the water (which holds it back: it trails) or on the board, every one as far from the next as
// the cord is long between them. Its own even steps, whatever the frame; some hundredths of a millisecond a frame
const laSurfLeash = { mesh: null, rings: 22, round: 5, long: 4.4, r: 0.011, step: 1 / 60, left: 0, p: null, o: null, at: null, h: [0, 0, 0, 0] };
function laSurfLeashOn() {
      const L = laSurfLeash;
      if (L.mesh) return L.mesh;
      const rows = L.rings * 2 - 1, n = rows * L.round, idx = [], g = new THREE.BufferGeometry();
      for (let i = 0; i < rows - 1; i++) for (let k = 0; k < L.round; k++) { const a = i * L.round + k, b = i * L.round + (k + 1) % L.round; idx.push(a, b, a + L.round, b, b + L.round, a + L.round); }
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx);
      const m = L.mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.55 }));
      m.name = 'la-surf-leash'; m.frustumCulled = false; m.raycast = () => {}; m.layers.enable(LA_LAYER); m.userData = { laKeep: true };
      scene.add(m);
      return m;
    }
function laSurfLeashOff() { const L = laSurfLeash; if (L.mesh) { scene.remove(L.mesh); L.mesh.geometry.dispose(); L.mesh.material.dispose(); L.mesh = null; } L.p = L.o = null; }
// S: him (js/lasurfer.js: the board's place P, its turn Q, its shape); a: his ankle, b: the plug (world); (bx, bz): the way the board's tail points
const _lshP = new THREE.Vector3(), _lshT = new THREE.Vector3(), _lshU = new THREE.Vector3(), _lshV = new THREE.Vector3(), _lshQ = new THREE.Quaternion(), _lshS = { s: 0, d: 0 };
function laSurfLeashStep(S, a, b, bx, bz, dt) {
      const L = laSurfLeash, n = L.rings, seg = L.long / (n - 1), e = n - 1, G = 14, B = S.P;
      let p = L.p, o = L.o, first = !p;
      if (first) { p = L.p = new Float64Array(n * 3); o = L.o = new Float64Array(n * 3); L.at = new THREE.Vector3().copy(B); }
      if (first || B.distanceToSquared(L.at) > 9) {
        // laid out behind the board in one bow, and half a second to come to rest
        const far = Math.max(0, L.long - a.distanceTo(b)) / 2, wide = 0.12;
        for (let i = 0; i < n; i++) { const t = i / e, u = Math.sin(t * Math.PI) * far, w = Math.cos(t * Math.PI) * wide; p[i * 3] = o[i * 3] = a.x + (b.x - a.x) * t + bx * u - bz * w; p[i * 3 + 1] = o[i * 3 + 1] = a.y + (b.y - a.y) * t + 0.05; p[i * 3 + 2] = o[i * 3 + 2] = a.z + (b.z - a.z) * t + bz * u + bx * w; }
        L.at.copy(B); L.left = 0; dt = 0.5; first = true;
      }
      // the water under it, asked for at four places along it
      for (let i = 0; i < 4; i++) { const j = Math.round(e * i / 3) * 3; laSurfSD(p[j] - LA_ORIGIN.x, p[j + 2] - LA_ORIGIN.z, _lshS); L.h[i] = LA_SEA_Y + laSurferH(_lshS.s, _lshS.d); }
      L.left = Math.min(first ? 0.5 : 0.1, L.left + dt);
      const steps = Math.floor(L.left / L.step + 1e-6); if (!steps) { laSurfLeashEnds(p, a, b, e); return; }
      L.left -= steps * L.step;
      const vx = (B.x - L.at.x) / steps, vy = (B.y - L.at.y) / steps, vz = (B.z - L.at.z) / steps, ax = p[0], ay = p[1], az = p[2], cx = p[e * 3], cy = p[e * 3 + 1], cz = p[e * 3 + 2], F = S.shape, inv = _lshQ.copy(S.Q).invert();
      L.at.copy(B);
      for (let q = 1; q <= steps; q++) {
        const k = q / steps;
        for (let i = 1; i < e; i++) {
          const j = i * 3, u = i / e * 3, c = Math.min(2, Math.floor(u)), sea = L.h[c] + (L.h[c + 1] - L.h[c]) * (u - c), wet = p[j + 1] < sea + 0.02, x = p[j], y = p[j + 1], z = p[j + 2], keep = wet ? 1 - 0.14 / (1 + 20 * (Math.abs(x - o[j]) + Math.abs(z - o[j + 2]))) : 0.97, keepY = wet ? 0.5 : 0.97;   // (the faster it goes the more it skips over the water)
          p[j] += (x - o[j]) * keep; p[j + 2] += (z - o[j + 2]) * keep;
          p[j + 1] += (y - o[j + 1]) * keepY + (wet ? Math.min(0.1, (sea - y) * 0.25) : -G * L.step * L.step);
          o[j] = x; o[j + 1] = y; o[j + 2] = z;
        }
        p[0] = ax + (a.x - ax) * k; p[1] = ay + (a.y - ay) * k; p[2] = az + (a.z - az) * k; p[e * 3] = cx + (b.x - cx) * k; p[e * 3 + 1] = cy + (b.y - cy) * k; p[e * 3 + 2] = cz + (b.z - cz) * k;
        for (let it = 0; it < 10; it++) for (let m = 0; m < e; m++) {
          const i = it & 1 ? e - 1 - m : m, j = i * 3, x = p[j + 3] - p[j], y = p[j + 4] - p[j + 1], z = p[j + 5] - p[j + 2], d = Math.sqrt(x * x + y * y + z * z) || 1e-6, w0 = i ? 1 : 0, w1 = i + 1 < e ? 1 : 0, f = (d - seg) / d / (w0 + w1 || 1);
          p[j] += x * f * w0; p[j + 1] += y * f * w0; p[j + 2] += z * f * w0; p[j + 3] -= x * f * w1; p[j + 4] -= y * f * w1; p[j + 5] -= z * f * w1;
          // (it bends, it does not fold: no point nearer to the next but one than this)
          if (i + 2 <= e) { const X = p[j + 6] - p[j], Y = p[j + 7] - p[j + 1], Z = p[j + 8] - p[j + 2], D = Math.sqrt(X * X + Y * Y + Z * Z) || 1e-6; if (D < seg * 1.72) { const h = (D - seg * 1.72) / D * 0.25, v1 = i + 2 < e ? 1 : 0; p[j] += X * h * w0; p[j + 1] += Y * h * w0; p[j + 2] += Z * h * w0; p[j + 6] -= X * h * v1; p[j + 7] -= Y * h * v1; p[j + 8] -= Z * h * v1; } }
        }
        // never in the board: on its deck, held a little by the wax, or under it
        if (F) for (let i = 1; i < e; i++) {
          const j = i * 3; _lshP.set(p[j] - B.x + vx * (steps - q), p[j + 1] - B.y + vy * (steps - q), p[j + 2] - B.z + vz * (steps - q)); if (_lshP.lengthSq() > F.len * F.len) continue; _lshP.applyQuaternion(inv);
          const t = _lshP.z / F.len + 0.5; if (t <= 0 || t >= 1) continue;
          const c = Math.min(F.n - 1, Math.floor(t * F.n)), g = t * F.n - c, wide = F.w[c] + (F.w[c + 1] - F.w[c]) * g, deck = F.y[c] + (F.y[c + 1] - F.y[c]) * g, top = deck + L.r, low = deck - F.thick - L.r;
          if (Math.abs(_lshP.x) > wide + L.r || _lshP.y > top || _lshP.y < low) continue;
          const up = _lshP.y > deck - F.thick * 0.6; _lshP.set(0, (up ? top : low) - _lshP.y, 0).applyQuaternion(S.Q);
          p[j] += _lshP.x; p[j + 1] += _lshP.y; p[j + 2] += _lshP.z;
          if (up) { const h = 0.35; o[j] += (p[j] - vx - o[j]) * h; o[j + 1] = p[j + 1] - vy; o[j + 2] += (p[j + 2] - vz - o[j + 2]) * h; }
        }
      }
      laSurfLeashEnds(p, a, b, e);
    }
function laSurfLeashEnds(p, a, b, e) { p[0] = a.x; p[1] = a.y; p[2] = a.z; p[e * 3] = b.x; p[e * 3 + 1] = b.y; p[e * 3 + 2] = b.z; }
function laSurfLeashDraw(S, a, b, bx, bz, dt) {
      const L = laSurfLeash, m = L.mesh; if (!m) return;
      laSurfLeashStep(S, a, b, bx, bz, dt);
      const P = m.geometry.attributes.position, N = m.geometry.attributes.normal, p = L.p, r = L.r; m.position.copy(S.P);   // (its numbers from the board: LA lies far out, where they would be too coarse for a cord)
      // (a smooth line through its points: each of them, and one between every two)
      for (let i = 0; i < L.rings * 2 - 1; i++) {
        const c = i >> 1, h = i & 1, j = c * 3, j0 = Math.max(0, c - 1) * 3, j1 = Math.min(L.rings - 1, c + 1) * 3, j2 = Math.min(L.rings - 1, c + 2) * 3;
        if (h) { for (let k = 0; k < 3; k++) _lshP.setComponent(k, (9 * (p[j + k] + p[j1 + k]) - p[j0 + k] - p[j2 + k]) / 16); _lshT.set(p[j1] - p[j], p[j1 + 1] - p[j + 1], p[j1 + 2] - p[j + 2]).normalize(); }
        else { _lshP.fromArray(p, j); _lshT.set(p[j1] - p[j0], p[j1 + 1] - p[j0 + 1], p[j1 + 2] - p[j0 + 2]).normalize(); }
        _lshP.sub(S.P);
        _lshU.set(0, 1, 0).cross(_lshT); if (_lshU.lengthSq() < 1e-6) _lshU.set(1, 0, 0); _lshU.normalize(); _lshV.crossVectors(_lshT, _lshU);
        for (let k = 0; k < L.round; k++) { const c = Math.cos(k * 6.2832 / L.round), s = Math.sin(k * 6.2832 / L.round), j = i * L.round + k, nx = _lshU.x * c + _lshV.x * s, ny = _lshU.y * c + _lshV.y * s, nz = _lshU.z * c + _lshV.z * s; N.setXYZ(j, nx, ny, nz); P.setXYZ(j, _lshP.x + nx * r, _lshP.y + ny * r, _lshP.z + nz * r); }
      }
      P.needsUpdate = N.needsUpdate = true;
    }
