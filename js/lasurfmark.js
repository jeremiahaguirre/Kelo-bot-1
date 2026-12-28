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

// (scratch)
const _lshP = new THREE.Vector3(), _lshT = new THREE.Vector3(), _lshU = new THREE.Vector3(), _lshV = new THREE.Vector3(), _lshQ = new THREE.Quaternion(), _lshS = { s: 0, d: 0 };
// --- The leash: from the plug before the board's tail to the ankle of his back foot --------------------------------------------
// A soft cord: a row of points, each falling, lying on the water (which holds it back: it trails), on the sand or on the board, every one as far from the next as
// the cord is long between them. Its own even steps, whatever the frame; some hundredths of a millisecond a frame.
// Off his ankle it lies coiled on the board's tail, its cuff closed round the coil (rental boards have it so in their rack): the same cord, its points held in the coil
// (c: 1 in it, 0 free; g: how far it is still drawn there). cuff: 0 round the coil, 2 open at his ankle, 3 closed round it (js/lacoast.js laStrapLeash)
const laSurfLeash = { mesh: null, strap: null, board: null, rings: 22, sub: 3, round: 5, long: 4.4, r: 0.011, step: 1 / 60, left: 0, last: 0, p: null, o: null, at: null, h: [0, 0, 0, 0], y: [0, 0, 0, 0], c: null, g: null, cuff: 0, drawn: -1, P: null, Q: null, F: null };
const LA_LEASH = { plug: [0.07, 0.05, -1.95], at: -1.6, wide: 0.17, half: 0.27, gap: 0.026, band: 0.08, thick: 0.013, cuffN: 30 };   // (u, in the board's own space, z to its nose: the plug; the coil's middle, half its width and length, from turn to turn; how broad and thick the cuff is)
const laSurfLeashRows = () => (laSurfLeash.rings - 1) * laSurfLeash.sub + 1;
// The board's own space, as js/lasurfer.js has it: its deck's middle, y up, z to its nose, from its model's. Its fins tell the tail and which side is down
function laSurfBoardFrame(b) {
      const S = keloLongShape(b); if (!S) return null;
      const sc = b.scale.x, box = new THREE.Box3(), c = new THREE.Vector3(), m = new THREE.Matrix4(), inv = b.matrixWorld.clone().invert(); let fin = null, n = 0;
      b.updateMatrixWorld(true); inv.copy(b.matrixWorld).invert();
      b.traverse(o => { if (!o.isMesh || !o.material || o.material.name !== 'fin') return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); box.copy(o.geometry.boundingBox).applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld)).getCenter(c); fin = (fin || new THREE.Vector3()).add(c); n++; });
      if (fin) fin.divideScalar(n);
      let tail = S.pt(0), nose = S.pt(S.len); const flip = Boolean(fin && fin.distanceTo(nose) < fin.distanceTo(tail)); if (flip) [tail, nose] = [nose, tail];
      const mid = S.pt(S.len / 2), Z = nose.clone().sub(tail).normalize(), Y = new THREE.Vector3(0, 0, 1).applyQuaternion(S.toFrame.clone().invert()), bow = S.bowAt(S.len / 2), down = fin && fin.clone().sub(mid).dot(Y) > bow ? -1 : 1;
      mid.addScaledVector(Y, bow + down * S.thick / 2); Y.multiplyScalar(down);
      const len = S.len * sc, N = 24, w = [], y = [];
      for (let i = 0; i <= N; i++) { const f = Math.min(0.985, Math.max(0.015, i / N)), d = S.len * (flip ? 1 - f : f); w.push(S.wideAt(d) * sc / 2); y.push((S.bowAt(d) - bow) * sc * down); }
      return { at: mid, q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(Y.clone().cross(Z), Y, Z)), shape: { len, n: N, w, y, thick: S.thick * sc } };
    }
const laSurfDeckAt = (F, z) => { const t = Math.max(0, Math.min(F.n - 1e-6, (z / F.len + 0.5) * F.n)), i = Math.floor(t), k = t - i; return { y: F.y[i] + (F.y[i + 1] - F.y[i]) * k, w: F.w[i] + (F.w[i + 1] - F.w[i]) * k }; };
// The coil on the deck, in the board's space: the cord's middle line, laSurfLeashRows() points from its ankle's end (the innermost turn) to the plug
function laSurfCoil(F) {
      const C = LA_LEASH, r = laSurfLeash.r, W = Math.min(C.wide, laSurfDeckAt(F, C.at).w - 0.05), way = [], deck = z => laSurfDeckAt(F, z).y + r + 0.014 * Math.exp(-(((z - C.at) / 0.08) ** 2));   // (over the cuff's under side)
      way.push([C.plug[0], C.plug[1], C.plug[2]]); let sum = 0;
      for (let a = 0; a < 80; a += 0.05) {
        const t = a / 6.2832, x = Math.max(0.03, W - C.gap * t), h = Math.max(0.06, C.half - C.gap * t), z = C.at - Math.cos(a) * h;
        const q = [Math.sin(a) * x, deck(z), z], l = way[way.length - 1]; if (a < 0.3) q[1] += (C.plug[1] - q[1]) * (1 - a / 0.3) * 0.5;
        sum += Math.hypot(q[0] - l[0], q[1] - l[1], q[2] - l[2]); way.push(q); if (sum > laSurfLeash.long) break;
      }
      const rows = laSurfLeashRows(), out = new Float32Array(rows * 3); let i = 0, at = 0;
      for (let k = 0; k < rows; k++) {
        const want = Math.min(sum, laSurfLeash.long) * k / (rows - 1);
        for (;;) { const a = way[i], b = way[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (at + d >= want || i + 2 >= way.length) { const f = d ? Math.min(1, (want - at) / d) : 0; for (let c = 0; c < 3; c++) out[(rows - 1 - k) * 3 + c] = a[c] + (b[c] - a[c]) * f; break; } at += d; i++; }
      }
      return out;
    }
function laSurfTubeGeo() {
      const L = laSurfLeash, rows = laSurfLeashRows(), n = rows * L.round, idx = [], g = new THREE.BufferGeometry();
      for (let i = 0; i < rows - 1; i++) for (let k = 0; k < L.round; k++) { const a = i * L.round + k, b = i * L.round + (k + 1) % L.round; idx.push(a, b, a + L.round, b, b + L.round, a + L.round); }
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx);
      return g;
    }
// A tube round a line of rows (x, y, z each)
function laSurfTube(g, line) {
      const L = laSurfLeash, rows = laSurfLeashRows(), P = g.attributes.position, N = g.attributes.normal, r = L.r;
      for (let i = 0; i < rows; i++) {
        const j = i * 3, a = Math.max(0, i - 1) * 3, b = Math.min(rows - 1, i + 1) * 3;
        _lshT.set(line[b] - line[a], line[b + 1] - line[a + 1], line[b + 2] - line[a + 2]).normalize();
        _lshU.set(0, 1, 0).cross(_lshT); if (_lshU.lengthSq() < 1e-6) _lshU.set(1, 0, 0); _lshU.normalize(); _lshV.crossVectors(_lshT, _lshU);
        for (let k = 0; k < L.round; k++) { const c = LA_LEASH_RIM[k * 2], s = LA_LEASH_RIM[k * 2 + 1], v = i * L.round + k, nx = _lshU.x * c + _lshV.x * s, ny = _lshU.y * c + _lshV.y * s, nz = _lshU.z * c + _lshV.z * s; N.setXYZ(v, nx, ny, nz); P.setXYZ(v, line[j] + nx * r, line[j + 1] + ny * r, line[j + 2] + nz * r); }
      }
      P.needsUpdate = N.needsUpdate = true;
    }
const LA_LEASH_RIM = Array.from({ length: 10 }, (_, i) => (i & 1 ? Math.sin : Math.cos)((i >> 1) * 6.2832 / 5));
// The cuff: a soft band, its middle line in the plane x z (y across the band), u 0 to 1 from the end the cord hangs on. Round the coil; open as a U; closed round his
// ankle, as that is in the skin he wears, its end laid over its beginning
function laSurfCuffLine(u, k, A, out) {   // (k: 0 to 1 round the coil to open, 2 to 3 open to closed)
      const C = LA_LEASH, R = A.r, a = (u - 0.5) * 2, W = laSurfLeash.coilW + 0.02, H = 0.018;
      // (flat round the coil: over it, round its sides, under it to the middle)
      const all = 4 * W + 4 * H, d = Math.abs(a) * all / 2, s = Math.sign(a) || 1; let x0, z0; if (d < W) { x0 = d; z0 = H; } else if (d < W + 2 * H) { x0 = W; z0 = H - (d - W); } else { x0 = W - (d - W - 2 * H); z0 = -H; } x0 *= s;
      const U = R * 1.2, e = Math.abs(a) * (Math.PI * R + 0.03), q = U * Math.PI / 2; let x1, z1; if (e < q) { x1 = U * Math.sin(e / U); z1 = U * Math.cos(e / U); } else { x1 = U; z1 = -(e - q); } x1 *= s;
      const th = a * Math.PI * 1.06, h = laSurfAnkleR(A, th) + C.thick / 2 + 0.004 + (a > 0.9 ? C.thick * Math.min(1, (a - 0.9) / 0.06) : 0), x2 = A.x + Math.sin(th) * h, z2 = A.z + Math.cos(th) * h;
      const f = laSurfSmooth(0, 1, k), g = laSurfSmooth(2, 3, k);
      out[0] = (x0 + (x1 - x0) * f) * (1 - g) + x2 * g; out[1] = (z0 + (z1 - z0) * f) * (1 - g) + z2 * g; return out;
    }
function laSurfCuffGeo() {
      const n = LA_LEASH.cuffN, g = new THREE.BufferGeometry(), idx = [];
      // (four faces, each with corners of its own, and the two ends)
      for (let f = 0; f < 4; f++) for (let i = 0; i < n - 1; i++) { const a = (f * n + i) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      const e = 8 * n; idx.push(e, e + 1, e + 2, e + 1, e + 3, e + 2, e + 4, e + 6, e + 5, e + 5, e + 6, e + 7);
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((e + 8) * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((e + 8) * 3), 3)); g.setIndex(idx);
      return g;
    }
function laSurfCuffShape(g, k, A) {
      const n = LA_LEASH.cuffN, P = g.attributes.position, N = g.attributes.normal, t = LA_LEASH.thick / 2, b = LA_LEASH.band / 2, m = [], q = [0, 0];
      for (let i = 0; i < n; i++) { laSurfCuffLine(i / (n - 1), k, A, q); m.push([q[0], q[1]]); }
      const set = (v, x, y, z, nx, ny, nz) => { P.setXYZ(v, x, y, z); N.setXYZ(v, nx, ny, nz); }, e = 8 * n;
      for (let i = 0; i < n; i++) {
        const a = m[Math.max(0, i - 1)], c = m[Math.min(n - 1, i + 1)], d = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, tx = (c[0] - a[0]) / d, tz = (c[1] - a[1]) / d, ox = -tz, oz = tx, [x, z] = m[i];   // (o: outward)
        const X = x + ox * t, Z = z + oz * t, x0 = x - ox * t, z0 = z - oz * t, v = i * 2;
        set(v, X, -b, Z, ox, 0, oz); set(v + 1, X, b, Z, ox, 0, oz); set(2 * n + v, X, b, Z, 0, 1, 0); set(2 * n + v + 1, x0, b, z0, 0, 1, 0);
        set(4 * n + v, x0, b, z0, -ox, 0, -oz); set(4 * n + v + 1, x0, -b, z0, -ox, 0, -oz); set(6 * n + v, x0, -b, z0, 0, -1, 0); set(6 * n + v + 1, X, -b, Z, 0, -1, 0);
        if (i === 0 || i === n - 1) { const w = i ? e + 4 : e, s = i ? 1 : -1; set(w, X, -b, Z, tx * s, 0, tz * s); set(w + 1, X, b, Z, tx * s, 0, tz * s); set(w + 2, x0, -b, z0, tx * s, 0, tz * s); set(w + 3, x0, b, z0, tx * s, 0, tz * s); }
      }
      P.needsUpdate = N.needsUpdate = true;
    }
// His ankle in the skin he wears: over his foot, where the leg is slimmest, how far it reaches each way (from its convex outline there), in his shin's space. Once a skin
const laSurfAnkles = { skin: null, n: 0, A: null };
function laSurfAnkleR(A, th) { let r = 9; const n = A.h.length; for (let i = 0; i < n; i++) { const c = Math.cos(th - i * 2 * Math.PI / n); if (c > 0.2 && A.h[i] / c < r) r = A.h[i] / c; } return r; }
function laSurfAnkle() {
      const H = laSurfAnkles, skin = typeof keloSkinBuilt !== 'undefined' && keloSkinBuilt ? keloSkinBuilt.skin : null, n = keloLeftKnee.children.length + keloLeftFoot.children.length;
      if (H.A && H.skin === skin && H.n === n) return H.A;
      const N = 24, b = LA_LEASH.band / 2, ys = [], cuts = new Map(), shoe = [], fx = typeof skinEffectParts === 'function' ? skinEffectParts() : new Set(), m = new THREE.Matrix4(), v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
      for (let i = 0; i < 7; i++) ys.push(-KELO_SHIN + 0.06 + i * 0.035);
      const planes = []; for (const y of ys) for (const o of [-b, 0, b]) { const q = Math.round((y + o) * 1e4) / 1e4; if (!cuts.has(q)) { cuts.set(q, []); planes.push(q); } }
      const go = (o, M, F) => {
        if (!o.visible || fx.has(o)) return;
        const G = o.isMesh && !(o.material && o.material.transparent && o.material.opacity < 0.5) && o.geometry.attributes.position;
        if (G) { const X = o.geometry.index, c = X ? X.count : G.count; for (let i = 0; i + 2 < c; i += 3) { for (let e = 0; e < 3; e++) v[e].fromBufferAttribute(G, X ? X.getX(i + e) : i + e).applyMatrix4(M); const lo = Math.min(v[0].y, v[1].y, v[2].y), hi = Math.max(v[0].y, v[1].y, v[2].y); for (const y of planes) if (lo <= y && hi >= y) for (let e = 0; e < 3; e++) { const a = v[e], d = v[(e + 1) % 3], k = (y - a.y) / (d.y - a.y); if (k >= 0 && k <= 1) cuts.get(y).push(a.x + (d.x - a.x) * k, a.z + (d.z - a.z) * k); } }
          if (F) for (let i = 0; i < G.count; i++) { v[0].fromBufferAttribute(G, i).applyMatrix4(M); shoe.push(v[0].x, v[0].y - F.y, v[0].z - F.z); } }
        for (const c of o.children) { if (c !== keloLeftFoot) c.updateMatrix(); go(c, c === keloLeftFoot ? m.makeTranslation(c.position.x, c.position.y, c.position.z).clone() : M.clone().multiply(c.matrix), c === keloLeftFoot ? c.position : F); }
      };
      go(keloLeftKnee, new THREE.Matrix4());
      // how deep his shoe goes into a cuff there, up past its lower edge and out of it, his foot flat or bent as he walks and kneels
      const into = A => { let most = 0; for (const p of [-0.3, 0, 0.3]) { const s = Math.sin(p), c = Math.cos(p), F = keloLeftFoot.position; for (let i = 0; i < shoe.length; i += 3) { const y = F.y + shoe[i + 1] * c - shoe[i + 2] * s, up = y - A.y + b; if (up <= most || up > 2 * b) continue; const x = shoe[i] - A.x, z = F.z + shoe[i + 1] * s + shoe[i + 2] * c - A.z; most = Math.max(most, Math.min(up, Math.hypot(x, z) - laSurfAnkleR(A, Math.atan2(x, z)) - LA_LEASH.thick)); } } return most; };
      let best = null, least = 9;
      for (const y of ys) {
        const pts = [-b, 0, b].flatMap(o => cuts.get(Math.round((y + o) * 1e4) / 1e4)); if (pts.length < 6) continue;
        let x0 = 9, x1 = -9, z0 = 9, z1 = -9; for (let i = 0; i < pts.length; i += 2) { x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]); z0 = Math.min(z0, pts[i + 1]); z1 = Math.max(z1, pts[i + 1]); }
        const A = { y, x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: 0, h: [] };
        for (let k = 0; k < N; k++) { const s = Math.sin(k * 2 * Math.PI / N), c = Math.cos(k * 2 * Math.PI / N); let h = 0; for (let i = 0; i < pts.length; i += 2) h = Math.max(h, (pts[i] - A.x) * s + (pts[i + 1] - A.z) * c); A.h.push(h); A.r = Math.max(A.r, h); }
        const cost = A.r + 1.5 * Math.max(0, into(A) - 0.012); if (cost < least - 0.004) { best = A; least = cost; }
      }
      Object.assign(H, { skin, n, A: best || { y: -KELO_SHIN + 0.12, x: 0, z: 0, r: 0.12, h: Array(N).fill(0.12) } });
      return H.A;
    }
const laSurfLeashMat = () => new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.55, side: THREE.DoubleSide });
// The coil with its cuff as one thing in the model's own space, for the boards that stand in the rack (js/lahollywood.js laGarmentStock)
function laSurfCoilGeo(b) {
      const F = laSurfBoardFrame(b); if (!F) return null;
      const L = laSurfLeash, g = laSurfTubeGeo(), c = laSurfCuffGeo(), line = laSurfCoil(F.shape), M = new THREE.Matrix4().compose(F.at, F.q, new THREE.Vector3(1, 1, 1));
      L.coilW = Math.min(LA_LEASH.wide, laSurfDeckAt(F.shape, LA_LEASH.at).w - 0.05); laSurfTube(g, line); laSurfCuffShape(c, 0, laSurfAnkle());
      const at = laSurfCuffHome(F.shape, new THREE.Vector3(), new THREE.Quaternion()); c.applyMatrix4(new THREE.Matrix4().compose(at.p, at.q, new THREE.Vector3(1, 1, 1)));
      const out = new THREE.BufferGeometry(), n = g.attributes.position.count, join = k => { const a = new Float32Array((n + c.attributes.position.count) * 3); a.set(g.attributes[k].array); a.set(c.attributes[k].array, n * 3); return new THREE.BufferAttribute(a, 3); };
      out.setAttribute('position', join('position')); out.setAttribute('normal', join('normal')); out.setIndex([...g.index.array, ...Array.from(c.index.array, i => i + n)]); g.dispose(); c.dispose();
      return out.applyMatrix4(M);
    }
// Where the cuff is while it holds the coil, in the board's space: across the coil's middle, the band's width along the board
const LA_CUFF_TURN = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0)));
function laSurfCuffHome(F, p, q) { p.set(0, laSurfDeckAt(F, LA_LEASH.at).y + 0.0245, LA_LEASH.at); q.copy(LA_CUFF_TURN); return { p, q }; }
// On the board b: coiled, or with worn already round his ankle (a proof that begins on the water)
function laSurfLeashOn(b, worn) {
      const L = laSurfLeash;
      if (L.board !== b) {
        laSurfLeashOff();
        const F = laSurfBoardFrame(b); if (!F) return null;
        const make = (g, name) => { const m = new THREE.Mesh(g, laSurfLeashMat()); m.name = name; m.frustumCulled = false; m.raycast = () => {}; m.layers.enable(LA_LAYER); m.userData = { laKeep: true }; scene.add(m); return m; };
        Object.assign(L, { board: b, F, shape: F.shape, coilW: Math.min(LA_LEASH.wide, laSurfDeckAt(F.shape, LA_LEASH.at).w - 0.05), coil: laSurfCoil(F.shape), line: new Float32Array(laSurfLeashRows() * 3), c: new Float32Array(L.rings).fill(1), g: new Float32Array(L.rings).fill(1), s0: new Float32Array(L.rings * 3), cuff: 0, drawn: -1, still: false, last: performance.now() / 1000, P: L.P || new THREE.Vector3(), Q: L.Q || new THREE.Quaternion(), tip: L.tip || new THREE.Vector3(), from: null });
        L.mesh = make(laSurfTubeGeo(), 'la-surf-leash'); L.strap = make(laSurfCuffGeo(), 'la-surf-leash-cuff');
      }
      if (worn && L.cuff < 3) { L.cuff = 3; L.c.fill(0); L.g.fill(0); L.p = L.o = null; }
      laSurfLeashFrame();
      return L.mesh;
    }
function laSurfLeashOff() { const L = laSurfLeash; for (const k of ['mesh', 'strap']) if (L[k]) { scene.remove(L[k]); L[k].geometry.dispose(); L[k].material.dispose(); L[k] = null; } L.p = L.o = L.board = null; }
const laSurfLeashWorn = () => Boolean(laSurfLeash.board) && laSurfLeash.cuff > 0;
// The board's own place and turn just now
function laSurfLeashBoard() { const L = laSurfLeash, b = L.board; b.updateWorldMatrix(true, false); b.matrixWorld.decompose(L.P, _lshQ, _lshV); L.P.copy(L.F.at).applyMatrix4(b.matrixWorld); L.Q.copy(_lshQ).multiply(L.F.q); }
// The cuff's place: round the coil; at his ankle; and between them the way his hand takes it, up off the deck and from before him on to his leg
const _lshCA = new THREE.Vector3(), _lshCB = new THREE.Vector3(), _lshCC = new THREE.Vector3(), _lshCD = new THREE.Vector3(), _lshCQ = new THREE.Quaternion(), _lshCR = new THREE.Quaternion(), _lshCM = [0, 0];
function laSurfCuffPlace(k, p, q) {
      const L = laSurfLeash, A = laSurfAnkle();
      laSurfCuffHome(L.shape, _lshCA, _lshCQ); _lshCA.applyQuaternion(L.Q).add(L.P); _lshCQ.premultiply(L.Q);
      if (k <= 0) { p.copy(_lshCA); q.copy(_lshCQ); return; }
      keloLeftKnee.updateWorldMatrix(true, false); keloLeftKnee.matrixWorld.decompose(_lshCD, _lshCR, _lshCB); _lshCD.set(0, A.y, 0).applyMatrix4(keloLeftKnee.matrixWorld);
      if (k >= 2) { p.copy(_lshCD); q.copy(_lshCR); return; }
      const t = laSurfSmooth(0, 2, k), i = 1 - t;
      _lshCB.set(0, 1, 0).applyQuaternion(L.Q).multiplyScalar(0.3).add(_lshCA); _lshCC.set(0, 0.04, 0.42 + A.r).applyQuaternion(_lshCR).add(_lshCD);
      p.set(0, 0, 0).addScaledVector(_lshCA, i * i * i).addScaledVector(_lshCB, 3 * i * i * t).addScaledVector(_lshCC, 3 * i * t * t).addScaledVector(_lshCD, t * t * t);
      q.copy(_lshCQ).slerp(_lshCR, laSurfSmooth(0.05, 0.75, t));
      if (L.layK > 0) { const r = L.lay * (laSurfLeashRows() - 1), i0 = Math.min(laSurfLeashRows() - 2, Math.floor(r)) * 3; _lshCB.fromArray(L.coil, i0).lerp(_lshCC.fromArray(L.coil, i0 + 3), r - i0 / 3); _lshCB.y += 0.13; p.lerp(_lshCB.applyQuaternion(L.Q).add(L.P), L.layK); }   // (lay: how far along the cord he is winding it up)
    }
// At the end of every frame, he and his board in their places (js/animations.js finishKeloPose)
function laSurfLeashFrame() {
      const L = laSurfLeash, b = L.board; if (!b) return;
      let top = b; while (top.parent) top = top.parent; if (top !== scene) { laSurfLeashOff(); return; }   // (the board is gone, its leash with it)
      const now = performance.now() / 1000, dt = Math.max(0, Math.min(0.1, now - L.last)), e = L.rings - 1; L.last = now;
      laSurfLeashBoard();
      const A = laSurfAnkle(); if (L.drawn !== L.cuff || L.ankle !== A) { laSurfCuffShape(L.strap.geometry, L.cuff, A); L.drawn = L.cuff; L.ankle = A; }
      laSurfCuffPlace(L.cuff, L.strap.position, L.strap.quaternion);
      let coiled = true; for (let i = 0; i <= e; i++) { if (L.c[i] < 1) coiled = false; L.g[i] = Math.max(0, Math.min(1, L.g[i] + (L.c[i] >= 1 ? dt : -dt) / 0.2)); if (L.g[i] < 1) coiled = false; }
      if (coiled) { L.p = L.o = null; L.mesh.position.copy(L.P); L.mesh.quaternion.copy(L.Q); if (!L.still) { laSurfTube(L.mesh.geometry, L.coil); L.still = true; } return; }
      L.still = false; L.mesh.quaternion.identity();
      // (the cord's end: on the cuff's own end, and as long as that holds the coil at the coil's inner end)
      laSurfCuffLine(0.03, L.cuff, A, _lshCM); const h = Math.hypot(_lshCM[0], _lshCM[1]) || 1, a = L.tip.set(_lshCM[0] * (1 + 0.012 / h), 0, _lshCM[1] * (1 + 0.012 / h)).applyQuaternion(L.strap.quaternion).add(L.strap.position), k = laSurfSmooth(0, 0.4, L.cuff);
      if (k < 1) a.lerp(_lshP.fromArray(L.coil, 0).applyQuaternion(L.Q).add(L.P), 1 - k);
      const plug = _lshCC.fromArray(L.coil, (laSurfLeashRows() - 1) * 3).applyQuaternion(L.Q).add(L.P); _lshCD.set(0, 0, -1).applyQuaternion(L.Q);
      laSurfLeashDraw(L, a, plug, _lshCD.x, _lshCD.z, dt);
    }
// S: him (js/lasurfer.js: the board's place P, its turn Q, its shape); a: his ankle, b: the plug (world); (bx, bz): the way the board's tail points
function laSurfLeashStep(S, a, b, bx, bz, dt) {
      const L = laSurfLeash, n = L.rings, seg = L.long / (n - 1), e = n - 1, G = 14, B = S.P, held = L.fix || (L.fix = new Uint8Array(n));
      for (let i = 0; i < n; i++) held[i] = i === 0 || i === e || L.c && L.c[i] > 0 ? 1 : 0;
      let p = L.p, o = L.o, first = !p;
      if (first) {
        p = L.p = new Float64Array(n * 3); o = L.o = new Float64Array(n * 3); L.at = new THREE.Vector3().copy(B); L.left = 0;
        // (out of the coil: from where it lies in it)
        if (L.c && L.c[e] > 0) { for (let i = 0; i < n; i++) laSurfCoilAt(S, i, p); o.set(p); first = false; }
      }
      if (first || B.distanceToSquared(L.at) > 9 && !(L.c && L.c[e] > 0)) {
        // laid out behind the board in one bow, and half a second to come to rest
        const far = Math.max(0, L.long - a.distanceTo(b)) / 2, wide = 0.12;
        for (let i = 0; i < n; i++) { const t = i / e, u = Math.sin(t * Math.PI) * far, w = Math.cos(t * Math.PI) * wide; p[i * 3] = o[i * 3] = a.x + (b.x - a.x) * t + bx * u - bz * w; p[i * 3 + 1] = o[i * 3 + 1] = a.y + (b.y - a.y) * t + 0.05; p[i * 3 + 2] = o[i * 3 + 2] = a.z + (b.z - a.z) * t + bz * u + bx * w; }
        L.at.copy(B); L.left = 0; dt = 0.5; first = true;
      }
      // the water under it, asked for at four places along it
      for (let i = 0; i < 4; i++) { const j = Math.round(e * i / 3) * 3; laSurfSD(p[j] - LA_ORIGIN.x, p[j + 2] - LA_ORIGIN.z, _lshS); L.y[i] = _lshS.d < 14 ? laGroundLocal(p[j] - LA_ORIGIN.x, p[j + 2] - LA_ORIGIN.z) + L.r : -1e9; L.h[i] = L.y[i] > LA_SEA_Y + 0.9 ? -1e9 : LA_SEA_Y + laSurferH(_lshS.s, _lshS.d); }   // (dry sand higher than any wave runs)
      L.left = Math.min(first ? 0.5 : 0.1, L.left + dt);
      const steps = Math.floor(L.left / L.step + 1e-6); if (!steps) { laSurfLeashEnds(p, a, b, e); laSurfLeashHeld(S, p, o); return; }
      L.left -= steps * L.step;
      const vx = (B.x - L.at.x) / steps, vy = (B.y - L.at.y) / steps, vz = (B.z - L.at.z) / steps, ax = p[0], ay = p[1], az = p[2], cx = p[e * 3], cy = p[e * 3 + 1], cz = p[e * 3 + 2], F = S.shape, inv = _lshQ.copy(S.Q).invert();
      L.at.copy(B);
      laSurfLeashHeld(S, p, o);
      for (let q = 1; q <= steps; q++) {
        const k = q / steps;
        for (let i = 1; i < e; i++) {
          if (held[i]) continue;
          const j = i * 3, u = i / e * 3, c = Math.min(2, Math.floor(u)), sea = L.h[c] + (L.h[c + 1] - L.h[c]) * (u - c), wet = p[j + 1] < sea + 0.02, x = p[j], y = p[j + 1], z = p[j + 2], keep = wet ? 1 - 0.14 / (1 + 20 * (Math.abs(x - o[j]) + Math.abs(z - o[j + 2]))) : 0.97, keepY = wet ? 0.5 : 0.97;   // (the faster it goes the more it skips over the water)
          p[j] += (x - o[j]) * keep; p[j + 2] += (z - o[j + 2]) * keep;
          p[j + 1] += (y - o[j + 1]) * keepY + (wet ? Math.min(0.1, (sea - y) * 0.25) : -G * L.step * L.step);
          o[j] = x; o[j + 1] = y; o[j + 2] = z;
          const low = L.y[c] + (L.y[c + 1] - L.y[c]) * (u - c); if (p[j + 1] < low) { p[j + 1] = low; o[j + 1] = low; o[j] += (p[j] - o[j]) * 0.5; o[j + 2] += (p[j + 2] - o[j + 2]) * 0.5; }   // (the sand drags at it)
        }
        p[0] = ax + (a.x - ax) * k; p[1] = ay + (a.y - ay) * k; p[2] = az + (a.z - az) * k; p[e * 3] = cx + (b.x - cx) * k; p[e * 3 + 1] = cy + (b.y - cy) * k; p[e * 3 + 2] = cz + (b.z - cz) * k;
        for (let it = 0; it < 10; it++) for (let m = 0; m < e; m++) {
          const i = it & 1 ? e - 1 - m : m, j = i * 3, x = p[j + 3] - p[j], y = p[j + 4] - p[j + 1], z = p[j + 5] - p[j + 2], d = Math.sqrt(x * x + y * y + z * z) || 1e-6, w0 = held[i] ? 0 : 1, w1 = held[i + 1] ? 0 : 1, f = (d - seg) / d / (w0 + w1 || 1);
          p[j] += x * f * w0; p[j + 1] += y * f * w0; p[j + 2] += z * f * w0; p[j + 3] -= x * f * w1; p[j + 4] -= y * f * w1; p[j + 5] -= z * f * w1;
          // (it bends, it does not fold: no point nearer to the next but one than this)
          if (i + 2 <= e) { const X = p[j + 6] - p[j], Y = p[j + 7] - p[j + 1], Z = p[j + 8] - p[j + 2], D = Math.sqrt(X * X + Y * Y + Z * Z) || 1e-6; if (D < seg * 1.72) { const h = (D - seg * 1.72) / D * 0.25, v1 = held[i + 2] ? 0 : 1; p[j] += X * h * w0; p[j + 1] += Y * h * w0; p[j + 2] += Z * h * w0; p[j + 6] -= X * h * v1; p[j + 7] -= Y * h * v1; p[j + 8] -= Z * h * v1; } }
        }
        // never in the board: on its deck, held a little by the wax, or under it
        if (F) for (let i = 1; i < e; i++) {
          if (held[i]) continue;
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
// Its point i in the coil, and those that lie there or are being laid there (c between 0 and 1: from s0 to its place)
function laSurfCoilAt(S, i, out) { const L = laSurfLeash; _lshP.fromArray(L.coil, i * L.sub * 3).applyQuaternion(S.Q).add(S.P); out[i * 3] = _lshP.x; out[i * 3 + 1] = _lshP.y; out[i * 3 + 2] = _lshP.z; }
function laSurfLeashHeld(S, p, o) {
      const L = laSurfLeash; if (!L.c) return;
      for (let i = 1; i < L.rings - 1; i++) { const c = L.c[i], j = i * 3; if (!(c > 0)) continue; laSurfCoilAt(S, i, p); if (c < 1) { const k = laSurfSmooth(0, 1, c); for (let h = 0; h < 3; h++) p[j + h] = L.s0[j + h] + (p[j + h] - L.s0[j + h]) * k; p[j + 1] += 0.1 * Math.sin(Math.PI * k); } for (let h = 0; h < 3; h++) o[j + h] = p[j + h]; }
    }
function laSurfLeashDraw(S, a, b, bx, bz, dt) {
      const L = laSurfLeash, m = L.mesh, e = L.rings - 1, sub = L.sub, line = L.line; if (!m) return;
      laSurfLeashStep(S, a, b, bx, bz, dt);
      const p = L.p; m.position.copy(S.P);   // (its numbers from the board: LA lies far out, where they would be too coarse for a cord)
      // (a smooth line through its points; where it still lies in the coil, the coil's own)
      for (let i = 0; i <= e; i++) for (let h = 0; h < (i < e ? sub : 1); h++) {
        const t = h / sub, j0 = Math.max(0, i - 1) * 3, j = i * 3, j1 = Math.min(e, i + 1) * 3, j2 = Math.min(e, i + 2) * 3, r = (i * sub + h) * 3, t2 = t * t, t3 = t2 * t;
        const k0 = (2 * t2 - t - t3) / 2, k1 = (3 * t3 - 5 * t2 + 2) / 2, k2 = (4 * t2 + t - 3 * t3) / 2, k3 = (t3 - t2) / 2, w = L.g ? h ? Math.min(L.g[i], L.g[Math.min(e, i + 1)]) : L.g[i] : 0;
        line[r] = p[j0] * k0 + p[j] * k1 + p[j1] * k2 + p[j2] * k3 - S.P.x; line[r + 1] = p[j0 + 1] * k0 + p[j + 1] * k1 + p[j1 + 1] * k2 + p[j2 + 1] * k3 - S.P.y; line[r + 2] = p[j0 + 2] * k0 + p[j + 2] * k1 + p[j1 + 2] * k2 + p[j2 + 2] * k3 - S.P.z;
        if (w > 0) { _lshP.fromArray(L.coil, r).applyQuaternion(S.Q); line[r] += (_lshP.x - line[r]) * w; line[r + 1] += (_lshP.y - line[r + 1]) * w; line[r + 2] += (_lshP.z - line[r + 2]) * w; }
      }
      laSurfTube(m.geometry, line);
    }
