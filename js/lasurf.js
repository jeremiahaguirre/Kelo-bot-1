// Kelo-bot-1 — js/lasurf.js
// The surf (Jeremiah, 2026-12-24: "I want waves for him to actually surf in la expansion"): one spot on LA's beach
// south of the pier where swell comes in from outside in sets, stands up over a sandbank, breaks along its length from
// its south end to its north (a peel to ride) and runs in to the sand as white water. Everywhere else the sea is as it was.
//
// Where: along the coast s (0 at the peak, + north toward the pier), out to sea d (0 at the waterline), both in units,
// from LA_SURF.at. laSurfSD turns a place on the map into s and d. The crests bend a little: q is d with that bend taken
// out (laSurfQ), so a crest is a line of equal q.
// One account of the water: LA_SURF_GLSL (the shader) and laSurfWater (the same lines in JS; tests/la-surf.test.js turns
// the shader's text into JS and holds the two together). What stands on the water asks laSurfAt(x, z, out).
// The waves are a plain function of time: wave n reaches the sand at laSurfTime(n); nothing is simulated and nothing saved.

const LA_SURF = {
  py: 1420,                               // the peak's sheet row; the spot ends at s1, north of the lines he walks in by
  s0: -30, s1: 142, q0: -12, q1: 215, rim: 0.01,     // the drawn patch: past the waterline on the sand, out to where the swell begins
  a: 16, b: 0.344,                        // a wave's speed over the ground: c * c = a + b * d (4 u/s at the sand, 7.4 where it breaks: 4.6 m/s)
  period: 9.6, jitter: 1.4,               // seconds between two waves, and how uneven that is
  set: [0.42, 0.5, 0.78, 0.95, 1, 0.9, 0.97, 0.7, 0.5, 0.4, 0.38],   // a set and the calmer spell after it, over and over
  most: 6, crests: 4,                     // waves reckoned with at once, and those that still stand
  near: 330, far: 390,                    // from the camera: all of it nearer than this, none of it past that
  day: [1.45, 2.8]                        // the set waves' height on a small day and on a big one (0.9 m and 1.75 m; he is 1.7 m)
};
const laSurfNow = {
  at: null, k: 0, t: 0, day: 2.2, n0: null, waves: Array.from({ length: LA_SURF.most }, () => ({ n: null, D: 0, H: 0, B0: 0, kB: 0, B1: 0, seed: 0, T: 0 })), run: [0, 0, 0, 0], heights: new Map()
};

// --- The place -------------------------------------------------------------------------------------------
function laSurfPlace() {
      if (laSurfNow.at) return laSurfNow.at;
      const p = laSheet(0, LA_SURF.py), th = Math.atan(LA_COAST.slope);
      // (n: out to sea, square to the waterline; t: along it, northward)
      return (laSurfNow.at = { x: laBeachEdge(p.z), z: p.z, nx: -Math.cos(th), nz: -Math.sin(th), tx: Math.sin(th), tz: -Math.cos(th) });
    }
// An LA-local place as { s, d } (into out), and back
function laSurfSD(x, z, out) {
      const P = laSurfPlace(), dx = x - P.x, dz = z - P.z;
      out.s = dx * P.tx + dz * P.tz; out.d = dx * P.nx + dz * P.nz;
      return out;
    }
function laSurfXZ(s, d, out) {
      const P = laSurfPlace();
      out.x = P.x + s * P.tx + d * P.nx; out.z = P.z + s * P.tz + d * P.nz;
      return out;
    }

// --- The water, for the shader ------------------------------------------------------------------------------
// surfW[i]: where wave i's crest is (q), its height, how far out it breaks at the peak, how fast that comes in going north
// surfX[i]: how far out it breaks at the least, its own number (0..1), when it is at the sand (seconds from now)
// surfRun: how far up the sand the last two waves run, and their numbers
const LA_SURF_GLSL = `
float kSmooth( float a, float b, float x ) { float k = clamp( ( x - a ) / ( b - a ), 0.0, 1.0 ); return k * k * ( 3.0 - 2.0 * k ); }
// how much of the waves there is along the coast: all of them at the peak and north of it, none at the spot's ends
float kSurfA( float s ) { return kSmooth( -28.0, 0.0, s ) * ( 1.0 - kSmooth( 90.0, 140.0, s ) ); }
float kSurfBend( float s, float q ) { return ( 3.0 * sin( s * 0.041 + 0.6 ) + 1.2 * sin( s * 0.113 + 2.0 ) ) * kSurfA( s ) * kSmooth( 5.0, 70.0, q ) * ( 1.0 - kSmooth( 170.0, 212.0, q ) ); }
// how far out a wave breaks at s: furthest at the peak, nearer and nearer the sand to the north (the peel), quickly nearer to the south
float kSurfBreak( float s, float B0, float kB, float B1, float seed ) {
	float w = ( s < 0.0 ? B0 + s * 2.2 : B0 - kB * s ) + 2.2 * sin( s * 0.16 + seed * 6.28 ) - B1;
	return B1 + 0.5 * ( w + sqrt( w * w + 36.0 ) );
}
// seconds a wave still has from q to the sand
float kSurfT( float q ) { return 5.81395 * ( sqrt( max( 16.0 + 0.344 * q, 0.5 ) ) - 4.0 ); }
float kLight; float kH; float kFoam; float kWhite; float kTop; float kNear; float kBroke;
// one wave's share of the water at s, q (Tq: kSurfT there, A: kSurfA there); adds to the k numbers above
void kSurfWave( float s, float q, float Tq, float A, float t, float D, float H, float B0, float kB, float B1, float seed, float TD ) {
	float x = q - D;
	if ( x < -36.0 || H * A < 0.01 || ( kLight > 0.5 && ( x > 46.0 || D < -2.0 ) ) ) return;   // (kLight: only the height is asked for)
	float B = kSurfBreak( s, B0, kB, B1, seed );
	// the foam it left where it had broken: whole, then lace, then threads
	if ( x > 0.0 && kLight < 0.5 ) {
		float left = 0.86 * kSmooth( -1.0, 4.0, B - q ) * exp( -( Tq - TD ) / 5.2 ) * kSmooth( 0.0, 0.5, H * A ) * kSmooth( -30.0, -22.0, D );
		kFoam = 1.0 - ( 1.0 - kFoam ) * ( 1.0 - left );
	}
	if ( x > 46.0 || D < -2.0 ) return;
	float b = B - D;                                       // (past its breaking by so much; below 0: not yet)
	float w = kSmooth( 1.0, 10.0, b ), k = kSmooth( -42.0, 1.0, b );
	float Hs = H * A * ( 1.0 - kSmooth( 140.0, 212.0, D ) ) * ( 1.0 - kSmooth( 165.0, 214.0, q ) ) * ( 0.5 + 0.5 * kSmooth( -60.0, 0.0, b ) ) * ( 1.0 + 0.07 * sin( s * 0.09 + seed * 9.0 ) );
	Hs *= ( 1.0 - 0.4 * w ) * ( 1.0 - w * 0.6 * ( 1.0 - kSmooth( 2.0, 50.0, D ) ) ) * kSmooth( -1.5, 9.0, D );
	float size = 0.55 + 0.19 * H;
	float wf = size * mix( mix( 12.0, 1.9, k ), 1.7, w ), wb = size * mix( 16.0, 7.5, k );
	float h;
	if ( x < 0.0 ) {
		float u = - x / wf, e = exp( - u ), r = 2.0 / ( exp( u * 0.95 ) + exp( - u * 0.95 ) );
		h = mix( mix( r * r, e, k ), exp( - u * u * 0.75 ), w );
	} else {
		float u = x / wb, r = 2.0 / ( exp( u ) + exp( - u ) );
		h = mix( r * r, exp( - u * 0.9 ), w * 0.75 );
	}
	float dip = ( x + 2.7 * wf ) / ( 1.7 * wf );
	h -= 0.17 * k * ( 1.0 - w ) * exp( - dip * dip );      // (the water drawn out of the trough in front of it)
	h *= Hs;
	// the broken water: heaps that roll, and where the lip comes down a wall of it thrown up
	float white = w * kSmooth( -3.6 * wf, -1.1 * wf, x ) * ( 1.0 - kSmooth( 2.0, 11.0, x ) );
	float land = kSmooth( 3.0, 5.0, b ) * ( 1.0 - kSmooth( 6.0, 12.0, b ) ), at = ( x + 1.9 * size ) / ( 1.1 * size );
	float heap = sin( s * 1.31 + q * 0.9 + t * 3.1 + seed * 20.0 ) * sin( q * 1.7 - s * 0.63 - t * 2.3 ) + 0.6 * sin( s * 2.7 - t * 4.1 + seed * 7.0 ) * sin( s * 0.47 + q * 2.3 + t * 1.9 );
	h += Hs * ( 0.17 * heap * white + 0.42 * land * exp( - at * at ) * ( 0.75 + 0.35 * sin( s * 1.9 + seed * 30.0 + t * 2.0 ) ) );
	kH += h;
	if ( kLight > 0.5 ) return;
	float lip = kSmooth( -7.0, 1.0, b ) * ( 1.0 - w ) * kSmooth( 0.8, 1.6, Hs ) * exp( - x * x * 1.6 );   // (it feathers just before it goes)
	float f = max( max( white, 0.75 * lip ), land * exp( - at * at * 0.5 ) ) * kSmooth( 0.0, 0.5, H * A );   // (to nothing where the surf ends along the coast: it was cut off there in one straight line)
	kFoam = 1.0 - ( 1.0 - kFoam ) * ( 1.0 - f );
	kWhite = max( kWhite, white );
	kTop = max( kTop, k * ( 1.0 - w ) * h );
	if ( x > - 3.0 * wf && x < 14.0 && Hs > 0.25 && Hs > kNear ) { kNear = Hs; kBroke = b; }
}
`;
// (the uniforms, and the whole of it at one place)
const LA_SURF_GLSL_SUM = `
uniform vec4 surfW[ ${LA_SURF.most} ]; uniform vec4 surfX[ ${LA_SURF.most} ]; uniform float surfTime; uniform float surfK;
void kSurfWater( float s, float q ) {
	kH = 0.0; kFoam = 0.0; kWhite = 0.0; kTop = 0.0; kNear = 0.0; kBroke = -99.0;
	float A = kSurfA( s ) * surfK, Tq = kSurfT( q );
	for ( int i = 0; i < ${LA_SURF.most}; i ++ ) kSurfWave( s, q, Tq, A, surfTime, surfW[ i ].x, surfW[ i ].y, surfW[ i ].z, surfW[ i ].w, surfX[ i ].x, surfX[ i ].y, surfX[ i ].z );
}
`;

// --- The same in JS -------------------------------------------------------------------------------------------
const laSurfSmooth = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const laSurfLerp = (a, b, k) => a + (b - a) * k;
function laSurfA(s) { return laSurfSmooth(-28, 0, s) * (1 - laSurfSmooth(90, 140, s)); }
function laSurfBend(s, q) { return (3 * Math.sin(s * 0.041 + 0.6) + 1.2 * Math.sin(s * 0.113 + 2)) * laSurfA(s) * laSurfSmooth(5, 70, q) * (1 - laSurfSmooth(170, 212, q)); }
function laSurfQ(s, d) { let q = d; for (let i = 0; i < 6; i++) q = d + laSurfBend(s, q); return q; }
function laSurfBreak(s, B0, kB, B1, seed) {
      const w = (s < 0 ? B0 + s * 2.2 : B0 - kB * s) + 2.2 * Math.sin(s * 0.16 + seed * 6.28) - B1;
      return B1 + 0.5 * (w + Math.sqrt(w * w + 36));
    }
function laSurfT(q) { return 5.81395 * (Math.sqrt(Math.max(16 + 0.344 * q, 0.5)) - 4); }
// Where a crest is, sec seconds before it reaches the sand (the other way round)
function laSurfCrest(sec) { const u = Math.max(0.71, 4 + sec / 5.81395); return (u * u - 16) / 0.344; }
function laSurfSpeed(q) { return Math.sqrt(LA_SURF.a + LA_SURF.b * Math.max(0, q)); }
// The water at s, q, into o: { h, foam, white, top, near, broke }
function laSurfWater(s, q, o) {
      o.h = 0; o.foam = 0; o.white = 0; o.top = 0; o.near = 0; o.broke = -99;
      const N = laSurfNow, A = laSurfA(s) * N.k, t = N.t;
      if (A <= 0) return o;
      const Tq = laSurfT(q), S = laSurfSmooth, L = laSurfLerp;
      for (let i = 0; i < N.waves.length; i++) {
        const { D, H, B0, kB, B1, seed, T: TD } = N.waves[i], x = q - D;
        if (x < -36 || H * A < 0.01) continue;
        const B = laSurfBreak(s, B0, kB, B1, seed);
        if (x > 0) o.foam = 1 - (1 - o.foam) * (1 - 0.86 * S(-1, 4, B - q) * Math.exp(-(Tq - TD) / 5.2) * S(0, 0.5, H * A) * S(-30, -22, D));
        if (x > 46 || D < -2) continue;
        const b = B - D, w = S(1, 10, b), k = S(-42, 1, b);
        let Hs = H * A * (1 - S(140, 212, D)) * (1 - S(165, 214, q)) * (0.5 + 0.5 * S(-60, 0, b)) * (1 + 0.07 * Math.sin(s * 0.09 + seed * 9));
        Hs *= (1 - 0.4 * w) * (1 - w * 0.6 * (1 - S(2, 50, D))) * S(-1.5, 9, D);
        const size = 0.55 + 0.19 * H, wf = size * L(L(12, 1.9, k), 1.7, w), wb = size * L(16, 7.5, k);
        let h;
        if (x < 0) { const u = -x / wf, r = 1 / Math.cosh(u * 0.95); h = L(L(r * r, Math.exp(-u), k), Math.exp(-u * u * 0.75), w); }
        else { const u = x / wb, r = 1 / Math.cosh(u); h = L(r * r, Math.exp(-u * 0.9), w * 0.75); }
        const dip = (x + 2.7 * wf) / (1.7 * wf);
        h = (h - 0.17 * k * (1 - w) * Math.exp(-dip * dip)) * Hs;
        const white = w * S(-3.6 * wf, -1.1 * wf, x) * (1 - S(2, 11, x)), land = S(3, 5, b) * (1 - S(6, 12, b)), at = (x + 1.9 * size) / (1.1 * size);
        const heap = Math.sin(s * 1.31 + q * 0.9 + t * 3.1 + seed * 20) * Math.sin(q * 1.7 - s * 0.63 - t * 2.3) + 0.6 * Math.sin(s * 2.7 - t * 4.1 + seed * 7) * Math.sin(s * 0.47 + q * 2.3 + t * 1.9);
        h += Hs * (0.17 * heap * white + 0.42 * land * Math.exp(-at * at) * (0.75 + 0.35 * Math.sin(s * 1.9 + seed * 30 + t * 2)));
        o.h += h;
        const lip = S(-7, 1, b) * (1 - w) * S(0.8, 1.6, Hs) * Math.exp(-x * x * 1.6);
        o.foam = 1 - (1 - o.foam) * (1 - Math.max(white, 0.75 * lip, land * Math.exp(-at * at * 0.5)) * S(0, 0.5, H * A));
        o.white = Math.max(o.white, white);
        o.top = Math.max(o.top, k * (1 - w) * h);
        if (x > -3 * wf && x < 14 && Hs > 0.25 && Hs > o.near) { o.near = Hs; o.broke = b; }
      }
      return o;
    }
// The water at an LA-local place, now: out = { y (its height in the world), dx, dz (how it rises per unit along x and z),
// state ('green': unbroken, 'breaking': the lip is going over here, 'white': broken, 'flat': no wave here), h, foam }
const _surfSD = { s: 0, d: 0 }, _surfO = {}, _surfM = {};
function laSurfAt(x, z, out) {
      const P = laSurfPlace(), e = 0.12, hAt = (s, d) => laSurfWater(s, laSurfQ(s, d), _surfO).h;
      laSurfSD(x, z, _surfSD);
      const { s, d } = _surfSD, inside = laSurfNow.k > 0 && s > LA_SURF.s0 && s < LA_SURF.s1 && d > LA_SURF.q0 && d < LA_SURF.q1;
      if (!inside) { out.y = LA_SEA_Y; out.h = out.dx = out.dz = out.foam = 0; out.state = 'flat'; return out; }
      const hs = (hAt(s + e, d) - hAt(s - e, d)) / (2 * e), hd = (hAt(s, d + e) - hAt(s, d - e)) / (2 * e), o = laSurfWater(s, laSurfQ(s, d), _surfO);
      out.h = o.h; out.foam = o.foam;
      out.dx = hs * P.tx + hd * P.nx; out.dz = hs * P.tz + hd * P.nz;
      // (what a board has done to it, js/lasurfmark.js)
      if (typeof laSurfMark !== 'undefined' && laSurfMark.on) {
        const m = laSurfMarkAt(s, laSurfQ(s, d), _surfM); out.h += m.h; out.foam = 1 - (1 - out.foam) * (1 - m.foam);
        out.dx += m.ds * P.tx + m.dq * P.nx; out.dz += m.ds * P.tz + m.dq * P.nz;
      }
      out.y = LA_SEA_Y + out.h;
      out.state = o.near < 0.25 ? 'flat' : o.broke < -1 ? 'green' : o.broke < 6 ? 'breaking' : 'white';
      return out;
    }

// --- The waves of the day ---------------------------------------------------------------------------------------
function laSurfRnd(n, k) { const v = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }
function laSurfTime(n) { return n * LA_SURF.period + (laSurfRnd(n, 1) - 0.5) * LA_SURF.jitter; }
// The set waves' height today: the swell differs from day to day, wind and rain put some on it
function laSurfDay(world, wind, rain) {
      const [lo, hi] = LA_SURF.day, swell = laSurfRnd((world && world.day) || 1, 5);
      return lo + (hi - lo) * Math.max(0, Math.min(1, 0.12 + 0.62 * swell + 0.45 * ((wind && wind.strength) || 0) + 0.15 * (rain || 0)));
    }
// Wave n's height, settled when it is first seen out there (a change of wind never changes a wave on its way in)
function laSurfHeight(n) {
      const M = laSurfNow.heights;
      let h = M.get(n);
      if (h === undefined) {
        const S = LA_SURF.set;
        // (while he is out there on a board the calm between two sets is two small waves long: the rest of it is left out, far outside, where nobody has seen them yet)
        const N = laSurfNow, of = k => S[(((k + (N.skip || 0)) % S.length) + S.length) % S.length];
        if (N.keen && M.has(n - 1) && of(n) < 0.6 && of(n - 1) < 0.6 && of(n - 2) < 0.6) for (let k = 0; k < S.length && of(n) < 0.7; k++) N.skip = (N.skip || 0) + 1;
        h = N.day * of(n) * (0.94 + 0.12 * laSurfRnd(n, 2));
        if (M.size > 40) M.delete(M.keys().next().value);   // (the oldest: never one that is still on its way)
        M.set(n, h);
      }
      return h;
    }
// The waves at time t (seconds), nearest the sand first; k: how much of them is there (0..1)
function laSurfStep(t, k) {
      const N = laSurfNow, first = Math.floor((t - 9) / LA_SURF.period) - 1;
      N.t = t % 10000; N.k = k;
      let i = 0; const run = N.run; run[0] = run[1] = 0;
      for (let n = first; i < N.waves.length; n++) {
        const T = laSurfTime(n) - t;
        if (T < -9.6) continue;
        const w = N.waves[i++], H = laSurfHeight(n), of = H / N.day, big = laSurfSmooth(0.5, 0.82, of), day = laSurfSmooth(LA_SURF.day[0] - 0.7, LA_SURF.day[1], N.day);
        w.n = n; w.T = Math.max(T, laSurfT(-45)); w.D = laSurfCrest(T); w.H = H; w.seed = laSurfRnd(n, 3);
        w.B1 = 11 * H; w.B0 = laSurfLerp(w.B1 + 8, Math.max(w.B1 + 10, 48 + 66 * day), big); w.kB = laSurfLerp(0.2, 0.88, big);
        // (up the sand for 1.8 s, down again more slowly)
        const up = -T + 0.6; if (up > 0) { const r = (2.6 + 2.6 * H) * (up / 1.8) * Math.exp(1 - up / 1.8), j = r > run[0] ? 0 : r > run[1] ? 1 : -1; if (j === 0) { run[1] = run[0]; run[3] = run[2]; } if (j >= 0) { run[j] = r; run[j + 2] = w.seed; } }
      }
      return N;
    }
// The sandbank the waves break on: how deep the sea is at an LA-local place where it would be `deep` (js/lamap.js laGroundLocal)
function laSurfBank(x, z, deep) {
      const o = laSurfSD(x, z, _surfSD), A = laSurfA(o.s);
      if (A <= 0 || deep < 3 || o.d > 215) return deep;
      const edge = laSurfBreak(o.s, 118, 0.88, 28, 0) + 8;
      return laSurfLerp(deep, Math.min(deep, 3 + 0.25 * Math.max(0, o.d - edge)), A);
    }
// How loud the surf is here (0..1.6) for a listener at an LA-local place: with each wave that breaks and rolls in, by its size
function laSurfLoud(x, z) {
      const N = laSurfNow;
      if (!(N.k > 0)) return 0;
      const o = laSurfSD(x, z, _surfSD); let sum = 0;
      for (let i = 0; i < N.waves.length; i++) {
        const w = N.waves[i]; if (w.D < -2 || w.D > w.B0 + 6) continue;
        // (where it is breaking now, and how much of it is broken)
        const s = Math.max(0, Math.min(95, (w.B0 - w.D) / Math.max(0.2, w.kB))), far = Math.hypot(o.s - s, o.d - w.D);
        sum += w.H / 2.4 * laSurfSmooth(-6, 8, w.B0 - w.D) * laSurfSmooth(-2, 14, w.D) * (0.45 + 0.55 * s / 95) * 40 / (40 + far);
      }
      return Math.min(1.6, sum) * N.k;
    }

// --- Drawn ---------------------------------------------------------------------------------------------------------
// The patch: rows along the crests, columns across them. The rows go with the waves (laSurfRows, each frame, about 160
// numbers), closest together where a wave is steep; eleven of each wave's rows lie on its crest and are the lip: thrown
// forward and falling where it breaks, folded away to nothing everywhere else.
const LA_SURF_ROWS = {
  front: [-16, -11, -7.5, -5.2, -3.8, -2.9, -2.2, -1.65, -1.2, -0.8, -0.5, -0.25], back: [0.35, 0.9, 1.7, 2.8, 4.4, 6.5, 9.5, 13.5], wide: 4,
  lip: [[0, 1], [0.2, 1], [0.42, 1], [0.64, 1], [0.84, 1], [1, 1], [0.92, -1], [0.7, -1], [0.48, -1], [0.24, -1], [0, -1]]   // (tip side, under side: from the tip back to the crest)
};
const LA_SURF_LOOK = { high: { step: 1.3, spray: 1400 }, balanced: { step: 1.75, spray: 800 }, fast: { step: 3.4, spray: 200 } };
function laSurfRowPlan() {
      const R = LA_SURF_ROWS, rows = [{ w: -1 }];
      for (let w = 0; w < LA_SURF.crests; w++) {
        for (let i = 0; i < R.wide; i++) rows.push({ w, lo: i / R.wide });
        R.front.forEach(x => rows.push({ w, x }));
        // (going out to sea the lip comes first, its under side from the crest to the tip, then its top back to the crest)
        R.lip.slice().reverse().forEach(([q, side]) => rows.push({ w, x: 0, q, side }));
        R.back.forEach(x => rows.push({ w, x }));
        for (let i = 1; i <= R.wide; i++) rows.push({ w, hi: i / R.wide });
      }
      return rows;
    }
// How far up the sand there is water at all now (the shader's kEdge): the grid begins there. Up to its full 12 u it lay unseen on the dry sand, right before the lens,
// every dot of it worked out as water
const laSurfWet = () => Math.max(LA_SURF.q0, -1.04 * Math.max(laSurfNow.run[0], laSurfNow.run[1], 0) - 0.1);
function laSurfRows(plan, out) {
      const V = laSurfNow.waves, R = LA_SURF_ROWS, n = LA_SURF.crests, { q1 } = LA_SURF, q0 = laSurfWet(), F = R.front[0], K = R.back[R.back.length - 1];
      let first = 0; while (first < V.length - n && V[first].D < -2) first++;
      laSurfNow.first = first;
      const at = i => Math.max(q0 + 0.1, Math.min(q1 - 0.1, V[first + i].D));
      for (let r = 0; r < plan.length; r++) {
        const p = plan[r];
        if (p.w < 0) { out[r] = q0; continue; }
        const D = at(p.w), lo = p.w ? (at(p.w - 1) + D) / 2 : q0, hi = p.w < n - 1 ? (D + at(p.w + 1)) / 2 : q1;
        const a = Math.max(lo, D + F), b = Math.min(hi, D + K);
        out[r] = p.lo !== undefined ? lo + (a - lo) * p.lo : p.hi !== undefined ? b + (hi - b) * p.hi : Math.max(lo, Math.min(hi, D + p.x));
      }
      return out;
    }
// Far off, most of the grid's triangles were a dot or two of the picture, and each was paid for as if it were several (24 u up the sand: a tenth to a sixth of the frame).
// So by how large the nearest wave looks (at: how many of 360 lines one unit of it takes, however fine the screen is), first every other row and column, then three in four,
// glide on to their neighbours, and only when they lie on them, with nothing between, are they left out: nothing jumps. Never with him on a board.
// [begins, done]; drops: the same for the spray's drops, in real dots; ease: how fast, a second; pass: ms for a wave to get the rows of the place it moved up to
const LA_SURF_THIN = { at: [[14, 12.5], [12, 10.5]], drops: [9, 5.5], near: 12, ease: 1.2, pass: 1400 };
// (which rows stay: 2 always, 1 until three in four go, 0 the first to go; in the plan's order for one wave; laSurfThinPlan has the rest)
const LA_SURF_KEEP = { lo: [0, 0, 1, 0], front: [2, 0, 1, 0, 2, 0, 1, 0, 2, 0, 1, 0], lip: [2, 0, 1, 0, 0, 2, 0, 1, 0, 0, 2], back: [0, 1, 0, 2, 0, 1, 0, 2], hi: [0, 1, 0, 2] };
function laSurfThinPlan(plan, C, bands, wide) {
      const K = LA_SURF_KEEP, one = [...K.lo, ...K.front, ...K.lip, ...K.back, ...K.hi], side = p => p.side || 0;
      // (the first wave: with all the rows before and behind it, the lace of foam lies there and was gone without them. The next: its own shape. Those outside do not break
      // yet: their crests. The whole sea out there is a few lines of the picture)
      const stays = (p, r) => {
        const k = one[(r - 1) % one.length]; if (!p.w) return p.lo > 0 || p.hi ? 2 : k;
        return p.w === 1 ? (p.lo === 0.5 ? 2 : p.x === 13.5 || p.hi ? Math.min(1, k) : k) : p.side === -1 && !p.q ? 2 : Math.min(1, k);
      };
      const rk = plan.map((p, r) => !r || r === plan.length - 1 ? 2 : stays(p, r));
      // (a row goes to the nearest one that stays, so none past another; one of the lip to one of its own side of it)
      const find = (r, l, f) => { for (let d = 1; d < plan.length; d++) for (const i of [r - d, r + d]) if (plan[i] && rk[i] >= l && f(plan[i])) return i; return -1; };
      const near = (r, l) => { const p = plan[r], a = side(p) ? find(r, l, o => o.w === p.w && side(o) === side(p)) : -1; return a >= 0 ? a : find(r, l, () => true); };
      // (columns: a band's two ends stay; on a level whose columns are wide apart already one step less goes)
      const ck = new Array(C).fill(0), ct = [new Array(C), new Array(C)];
      for (const B of bands) for (let c = B.c0; c <= B.c1; c++) { const j = c - B.c0; ck[c] = c === B.c1 || j % 4 === 0 ? 2 : j % 2 === 0 ? 1 : 0; if (wide && ck[c] < 2) ck[c]++; }
      for (let c = 0; c < C; c++) for (const l of [1, 2]) { let i = c; while (ck[i] < l) i--; ct[l - 1][c] = i; }
      const pick = (k, l, a, z) => { const o = []; for (let i = a; i <= z; i++) if (k[i] >= l) o.push(i); return o; };
      const rt = [1, 2].map(l => plan.map((p, r) => rk[r] >= l ? r : near(r, l)));
      return { rk, ck, ct, same: rt.map(t => t.map((i, r) => plan[i].w === plan[r].w && side(plan[i]) === side(plan[r]))), rt, rows: [0, 1, 2].map(l => pick(rk, l, 0, plan.length - 1)), cols: bands.map(B => [0, 1, 2].map(l => pick(ck, l, B.c0, B.c1))) };
    }
// How much of it is left out now, 0 to 2
let laSurfThinDots = 99;   // (dots of the picture to a unit of the nearest wave)
function laSurfThinWant(cam) {
      const e = laSurfSD(cam.position.x - LA_ORIGIN.x, cam.position.z - LA_ORIGIN.z, _surfSD), T = LA_SURF_THIN, over = (v, a, b) => Math.max(a - v, v - b, 0);
      const far = Math.hypot(over(e.s, LA_SURF.s0, LA_SURF.s1), over(e.d, T.near, LA_SURF.q1), cam.position.y - LA_SEA_Y), dots = 180 * cam.projectionMatrix.elements[5] / Math.max(far, 0.1);
      laSurfThinDots = dots * renderer.domElement.height / 360;
      return T.at.reduce((n, [a, b]) => n + Math.max(0, Math.min(1, (a - dots) / (a - b))), 0);
    }
function laSurfThin(S, now) {
      const cam = camera, L = S.thinSeen, gone = !L || Math.abs(cam.position.x - L.x) + Math.abs(cam.position.y - L.y) + Math.abs(cam.position.z - L.z) > 12;
      const wants = laSurfThinWant(cam), want = laSurfMark.on ? 0 : wants, dt = Math.max(0, now - (S.thinAt || 0)), go = dt / 1000 * LA_SURF_THIN.ease;
      S.thinAt = now; (S.thinSeen = L || new THREE.Vector3()).copy(cam.position);
      const was = S.thin || 0; S.thin = gone ? want : was + Math.max(-go, Math.min(go, want - was));   // (a cut of the camera: at once)
      const T = S.plain.userData.thin, l = Math.min(2, Math.floor(S.thin)), k = laSurfSmooth(0, 1, S.thin - l), to = l < 2 ? T.rt[l] : null, R = S.rows, N = S.codesNow;
      for (let r = 0; r < R.length; r++) N[r] = S.codes[r];
      const own = S.own && S.own.length === R.length ? S.own : (S.own = new Float32Array(R.length)), P = (R.length - 1) / LA_SURF.crests; for (let r = 0; r < R.length; r++) own[r] = R[r];
      if (k > 0 && to) for (let r = 0; r < R.length; r++) if (T.rk[r] === l) { const i = to[r]; R[r] += (R[i] - R[r]) * k; if (T.same[l][r]) N[r] += (S.codes[i] - N[r]) * k; }
      // (as a wave dies on the sand the next takes its place, and more of its rows stay than out there: they part slowly from those they lay on, or its whole face changed in one picture)
      const W0 = laSurfNow.waves[laSurfNow.first].n; if (S.thinWave !== W0) { S.passed = gone || S.thinWave !== W0 - 1 ? 1 : 0; S.thinWave = W0; }
      S.passed = gone ? 1 : Math.min(1, S.passed + Math.min(100, dt) / LA_SURF_THIN.pass); const pass = laSurfSmooth(0, 1, S.passed);   // (a slow frame counts for a tenth of a second at most)
      if (pass < 1 && S.thin > 0) for (let r = 1; r <= 2 * P; r++) {
        const o = r + P, on = i => own[Math.max(0, i - P)], a = T.rk[o] < l ? on(T.rt[l - 1][o]) : k > 0 && T.rk[o] === l ? own[r] + (on(to[o]) - own[r]) * k : own[r];
        R[r] = a + (R[r] - a) * pass;
      }
      S.thinSet = l;
      if (S.spray) { const n = LA_SURF_LOOK[S.level].spray, [a, b] = LA_SURF_THIN.drops; S.spray.geometry.instanceCount = S.mist + Math.round((n - S.mist) * Math.max(0, Math.min(1, (laSurfThinDots - b) / (a - b)))); }
      const key = l + k; if (S.thinCols === key) return; S.thinCols = key;
      for (let c = 0; c < S.cols; c++) { let s = laSurfColAt(S, c); if (k > 0 && T.ck[c] === l) s += (laSurfColAt(S, T.ct[l][c]) - s) * k; S.U.surfCols.value[c >> 2].setComponent(c & 3, s); }
    }
// Where each column is along the coast, and each row (q, and what it is: its wave, which side of the lip and how far along it, in one
// number). Each frame, some hundred numbers
const laSurfCols = step => Math.ceil((LA_SURF.s1 - LA_SURF.s0) / step) + 1;
const laSurfColAt = (S, c) => LA_SURF.s0 + (LA_SURF.s1 - LA_SURF.s0) * c / (S.cols - 1);
const laSurfRowCode = p => (p.w + 1) * 8 + ((p.side || 0) + 1) * 2 + (p.q || 0);
function laSurfLines(S) {
      const row = S.U.surfRows.value, C = S.codesNow || S.codes;
      for (let i = 0; i < S.plan.length; i++) { const v = row[i >> 1]; if (i & 1) { v.z = S.rows[i]; v.w = C[i]; } else { v.x = S.rows[i]; v.y = C[i]; } }
    }
// The patch's grid (a corner is the number of its column and of its row, and -1), and after it a finer piece for the groove he makes
// (js/lasurfmark.js): with him on a board the squares round him are taken out of the grid and that piece is put in their place, a
// corner there being its own s, q and row code. Along its rim every corner lies on one of the grid's: no gap
const LA_SURF_PIECE = { s: [-3.3, 2.6], q: 1.5, rows: 32 };   // (from him, along the coast and out to sea; the grid's own rows in it, at the most)
// The grid lies in the list in bands along the coast, each from the sand out to sea: of each only the rows that can be in the picture are drawn (laSurfSeen).
// A corner of this water costs more than anything else on the beach, and most of them were behind the lens or past its edges
// [south of the waves' full height, where they are at it, north of it]: there the water mirrors nothing of the shore (laSurfDress), and those bands have a
// shader without that search in it
const LA_SURF_BANDS = { high: [1, 5, 2], balanced: [1, 4, 2], fast: [1, 3, 1] }, LA_SURF_FULL = [-6.7, 102];
function laSurfBandEnds(level, C) {
      const { s0, s1 } = LA_SURF, step = (s1 - s0) / (C - 1), on = [0, Math.ceil((LA_SURF_FULL[0] - s0) / step), Math.floor((LA_SURF_FULL[1] - s0) / step), C - 1], out = [];
      LA_SURF_BANDS[level].forEach((n, k) => { for (let b = 0; b < n; b++) out.push({ c0: Math.round(on[k] + (on[k + 1] - on[k]) * b / n), c1: Math.round(on[k] + (on[k + 1] - on[k]) * (b + 1) / n), full: k === 1, at: [0, 0, 0], group: { start: 0, count: 0, materialIndex: 0 } }); });
      return out;
    }
function laSurfGeometry(C, R, level) {
      const [more, wide] = LA_SURF_MARK.fine[level], K = LA_SURF_PIECE, step = (LA_SURF.s1 - LA_SURF.s0) / (C - 1), c2 = Math.ceil((K.s[1] - K.s[0]) / step) + 2 + wide, r2 = K.rows + more;
      const base = R * C, pos = new Float32Array((base + r2 * c2) * 3), at = (r2 - 1) * (c2 - 1) * 6, all = at + (R - 1) * (C - 1) * 6;
      const bands = laSurfBandEnds(level, C);
      const thin = laSurfThinPlan(laSurfRowPlan(), C, bands, LA_SURF_LOOK[level].step > 3), idx = new Uint32Array(all + [1, 2].reduce((v, l) => v + bands.reduce((u, B, b) => u + (thin.cols[b][l].length - 1) * (thin.rows[l].length - 1) * 6, 0), 0));
      let t = 0;
      const grid = (o, rows, cols, c0 = 0, c1 = cols - 1) => { for (let r = 0; r < rows - 1; r++) for (let c = c0; c < c1; c++) { const a = o + r * cols + c, b = a + 1, d = a + cols, e = d + 1; idx[t++] = a; idx[t++] = b; idx[t++] = d; idx[t++] = b; idx[t++] = e; idx[t++] = d; } };
      for (let r = 0, v = 0; r < R; r++) for (let c = 0; c < C; c++) { pos[v++] = c; pos[v++] = r; pos[v++] = -1; }
      // (the piece is drawn first: it is nearest, and the water behind it is not worked out twice)
      grid(base, r2, c2);
      // (its last corner cut the other way: there both the piece's rims are drawn in to the grid's corners, and one triangle lay over its neighbours, the water twice as thick, a pale wedge)
      { const e = base + r2 * c2 - 1, d = e - 1, b = e - c2, a = b - 1; [a, b, e, a, e, d].forEach((v, k) => { idx[t - 6 + k] = v; }); }
      for (const B of bands) { B.at[0] = t; grid(0, R, C, B.c0, B.c1); }
      // (and the two thinner ones)
      for (const l of [1, 2]) for (const full of [false, true]) bands.forEach((B, i) => { if (B.full !== full) return; const cs = thin.cols[i][l], rs = thin.rows[l]; B.at[l] = t; for (let r = 0; r < rs.length - 1; r++) for (let c = 0; c < cs.length - 1; c++) { const a = rs[r] * C + cs[c], b = rs[r] * C + cs[c + 1], d = rs[r + 1] * C + cs[c], e = rs[r + 1] * C + cs[c + 1]; idx[t++] = a; idx[t++] = b; idx[t++] = d; idx[t++] = b; idx[t++] = e; idx[t++] = d; } });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
      g.setIndex(new THREE.BufferAttribute(idx, 1).setUsage(THREE.DynamicDrawUsage));
      g.userData = { bands, thin, whole: [0, 1].map(materialIndex => ({ start: 0, count: 0, materialIndex })), use: 0, first: { start: 0, count: 0, materialIndex: 0 }, C, R, c2, r2, more, wide, base, at, all, out: null, sAt: new Float32Array(c2), sTo: new Float32Array(c2), qAt: new Float32Array(r2), qTo: new Float32Array(r2), code: new Float32Array(r2), codeTo: new Float32Array(r2) };
      const m = laSurfXZ((LA_SURF.s0 + LA_SURF.s1) / 2, (LA_SURF.q0 + LA_SURF.q1) / 2, {});
      for (const B of bands) { B.group.start = B.at[0]; B.group.count = (B.c1 - B.c0) * (R - 1) * 6; g.groups.push(B.group); }
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(m.x, LA_SEA_Y, m.z), Math.hypot(LA_SURF.s1 - LA_SURF.s0, LA_SURF.q1 - LA_SURF.q0) / 2 + 4);
      g.boundingBox = new THREE.Box3().setFromCenterAndSize(g.boundingSphere.center, new THREE.Vector3(1, 0.02, 1).multiplyScalar(g.boundingSphere.radius * 1.42));
      g.computeBoundingSphere = g.computeBoundingBox = () => {};   // (its numbers are not places: they would be measured wrong)
      return g;
    }
// The squares [c0, c1) x [r0, r1) out of the grid, or back in it
function laSurfCut(g, on, c0, c1, r0, r1) {
      const { C, bands } = g.userData, I = g.index, idx = I.array;
      for (const B of bands) {
        const from = Math.max(c0, B.c0), to = Math.min(c1, B.c1), wide = B.c1 - B.c0; if (from >= to) continue;
        for (let r = r0; r < r1; r++) {
          let t = B.at[0] + (r * wide + from - B.c0) * 6; I.addUpdateRange(t, (to - from) * 6);
          for (let c = from; c < to; c++) { const a = r * C + c, b = a + 1, d = a + C, e = d + 1; if (on) for (let k = 0; k < 6; k++) idx[t++] = a; else { idx[t++] = a; idx[t++] = b; idx[t++] = d; idx[t++] = b; idx[t++] = e; idx[t++] = d; } }
        }
      }
      I.needsUpdate = true;
    }
// What of the patch this camera can see, just before its picture is drawn (scene.onBeforeRender: every camera's, with its place known). Each side of the picture is
// a plane, and what a plane says along a band is a straight line in q: so from where to where in q the band is in sight. Reckoned with room for the
// waves' height, their bend and the thrown lip
const LA_SURF_ROOM = { low: 1.5, high: 5.5, q: 9.5 };
const _laSurfEye = new THREE.Matrix4(), _laSurfSides = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1]];
function laSurfSeen(S, cam) {
      const g = S.plain, G = g.userData, P = laSurfPlace(), R = LA_SURF_ROOM, all = S.drawn < 4 || !cam, e = _laSurfEye;
      if (!all) e.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      const m = e.elements, ox = LA_ORIGIN.x + P.x, oz = LA_ORIGIN.z + P.z;
      const l = S.thinSet || 0, rows = G.thin.rows[l];
      g.groups.length = 0;
      if (G.use) { G.first.start = G.at - G.use; G.first.count = G.use; g.groups.push(G.first); }
      // (a thinned one whole: so few corners that two pieces cost less than a look at each band)
      if (l) {
        for (const p of G.whole) p.count = 0;
        for (let b = 0; b < G.bands.length; b++) { const B = G.bands[b], p = G.whole[B.full ? 1 : 0]; if (!p.count) p.start = B.at[l]; p.count += (G.thin.cols[b][l].length - 1) * (rows.length - 1) * 6; }
        G.whole[1].materialIndex = laSurfNow.k === 1 ? 1 : 0; g.groups.push(...G.whole); return;
      }
      for (let b = 0; b < G.bands.length; b++) {
        const B = G.bands[b]; let q0 = -Infinity, q1 = Infinity;
        if (!all) for (const [row, sign] of _laSurfSides) {
          // (the plane w + sign * (x, y or z) >= 0 over the band)
          const nx = m[3] + sign * m[row], ny = m[7] + sign * m[4 + row], nz = m[11] + sign * m[8 + row], w = m[15] + sign * m[12 + row];
          const along = nx * P.tx + nz * P.tz, out = nx * P.nx + nz * P.nz, s0 = laSurfColAt(S, B.c0), s1 = laSurfColAt(S, B.c1);
          const k = w + nx * ox + nz * oz + ny * LA_SEA_Y + Math.max(along * s0, along * s1) + Math.max(-ny * R.low, ny * R.high) + Math.abs(out) * R.q;
          if (Math.abs(out) < 1e-9) { if (k < 0) q1 = -Infinity; } else if (out > 0) q0 = Math.max(q0, -k / out); else q1 = Math.min(q1, -k / out);
        }
        if (q0 > q1) continue;
        let r0 = 0, r1 = rows.length - 1; while (r0 < r1 && S.rows[rows[r0 + 1]] <= q0) r0++; while (r1 > r0 && S.rows[rows[r1 - 1]] >= q1) r1--;
        if (r0 >= r1) continue;
        const line = (G.thin.cols[b][0].length - 1) * 6; B.group.start = B.at[0] + r0 * line; B.group.count = (r1 - r0) * line; B.group.materialIndex = B.full && laSurfNow.k === 1 ? 1 : 0; g.groups.push(B.group);
      }
    }
function laSurfPiece(S, on) {
      const g = S.plain, G = g.userData, was = G.out;
      if (!on) { if (was) { laSurfCut(g, false, ...was); G.out = null; } G.use = 0; return; }
      const { q0, q1, s0, s1 } = LA_SURF, K = LA_SURF_PIECE, him = laSurfMark, R = S.plan.length, step = (s1 - s0) / (G.C - 1), n = G.c2 - G.wide - 1;
      const c0 = Math.max(0, Math.min(G.C - 1 - n, Math.floor((him.s + K.s[0] - s0) / step))), c1 = c0 + n;
      let r0 = 0, r1 = R - 1; while (r0 < R - 2 && S.rows[r0 + 1] <= him.q - K.q) r0++; while (r1 > r0 + 1 && S.rows[r1 - 1] >= him.q + K.q) r1--;
      if (r1 - r0 >= K.rows) r1 = r0 + K.rows - 1;
      if (!was || was[0] !== c0 || was[1] !== c1 || was[2] !== r0 || was[3] !== r1) { if (was) laSurfCut(g, false, ...was); laSurfCut(g, true, c0, c1, r0, r1); G.out = was || [0, 0, 0, 0]; G.out[0] = c0; G.out[1] = c1; G.out[2] = r0; G.out[3] = r1; }
      // its columns and rows: the grid's own and finer ones between them; ..To: the grid's one at or before each, for the rim
      const a0 = laSurfColAt(S, c0), a1 = laSurfColAt(S, c1), b0 = S.rows[r0], b1 = S.rows[r1];
      for (let i = 0, c = c0, e = 0, to = a0; i < G.c2; i++) {
        const a = c <= c1 ? laSurfColAt(S, c) : Infinity, b = e < G.wide ? Math.max(a0, Math.min(a1, him.s + K.s[0] + (K.s[1] - K.s[0]) * e / (G.wide - 1))) : Infinity;
        if (a <= b) { G.sAt[i] = to = a; c++; } else { G.sAt[i] = b; e++; } G.sTo[i] = to;
      }
      const rows = r1 - r0 + 1 + G.more;
      for (let i = 0, r = r0, e = 0, to = r0; i < rows; i++) {
        const a = r <= r1 ? S.rows[r] : Infinity, b = e < G.more ? Math.max(b0, Math.min(b1, him.q - K.q + 2 * K.q * e / (G.more - 1))) : Infinity;
        if (a <= b) { G.qAt[i] = a; G.code[i] = S.codes[r]; to = r++; } else { G.qAt[i] = b; G.code[i] = 2; e++; }   // (never between the lip's own rows: those are at one q)
        G.qTo[i] = S.rows[to]; G.codeTo[i] = S.codes[to];
      }
      // (a finer line beyond the grid's last one there is that line again)
      const P = g.attributes.position, p = P.array, from = (G.base + (G.r2 - rows) * G.c2) * 3; let v = from;   // (its last rows: they lie next to the grid in the list)
      for (let j = 0; j < rows; j++) for (let i = 0; i < G.c2; i++) {
        const side = i === 0 || i === G.c2 - 1, end = j === 0 || j === rows - 1;
        p[v++] = end ? G.sTo[i] : G.sAt[i]; p[v++] = side ? G.qTo[j] : G.qAt[j]; p[v++] = side ? G.codeTo[j] : G.code[j];
      }
      P.addUpdateRange(from, rows * G.c2 * 3); P.needsUpdate = true;
      G.use = (rows - 1) * (G.c2 - 1) * 6;
    }
// The sea's flat sheet with the patch left out of it
function laSurfHoleGeometry(sea) {
      // (the patch lies 1 cm over its rim: no gap between the two, whatever the lens. It was 0.4, and there, both at one height and both seen
      // through, the water was laid on twice: a pale straight strip in the shallows)
      const e = LA_SURF.rim, q = {};
      return laSeaGeometry(sea.userData.outline, [[LA_SURF.s0 + e, LA_SURF.q0], [LA_SURF.s0 + e, LA_SURF.q1 - e], [LA_SURF.s1 - e, LA_SURF.q1 - e], [LA_SURF.s1 - e, LA_SURF.q0]].map(([s, d]) => { laSurfXZ(s, d, q); return [q.x, q.z]; }));
    }

const LA_SURF_VERTEX = (rows, cols) => `
${LA_SURF_GLSL}${LA_SURF_GLSL_SUM}${LA_SURF_MARK_READ}
uniform vec4 surfRows[ ${Math.ceil(rows / 2)} ]; uniform vec4 surfCols[ ${Math.ceil(cols / 4)} ]; uniform vec3 markHim; uniform vec4 surfAt; uniform vec4 surfDir; uniform float surfFirst;
varying vec4 vSurf; varying vec3 vSurfN; varying vec3 vSurfM;
float kSurfRise( float s, float q ) { return q < 0.0 ? 0.03 - q * ( 0.0072 + 0.000018 * s ) : 0.03 * ( 1.0 - kSmooth( 0.0, 2.0, q ) ); }
vec3 kSurfPlace( float s, float q, float y ) { float d = q - kSurfBend( s, q ); return vec3( surfAt.x + s * surfDir.x + d * surfDir.z, surfAt.y + y, surfAt.z + s * surfDir.y + d * surfDir.w ); }
vec3 kSurfPos; 
void kSurfVertex() {
	float s = position.x; vec2 row = position.yz;            // (the finer piece round him; or a corner of the grid, by its numbers)
	if ( position.z < 0.0 ) { int c = int( position.x + 0.5 ), r = int( position.y + 0.5 ); s = surfCols[ c / 4 ][ c % 4 ]; row = r % 2 == 0 ? surfRows[ r / 2 ].xy : surfRows[ r / 2 ].zw; }
	float q = row.x;
	float wave = floor( row.y / 8.0 + 0.001 ), rest = row.y - wave * 8.0, side = floor( rest / 2.0 + 0.001 ); vec2 surfLip = vec2( rest - side * 2.0, side - 1.0 );
	float e = 0.14;
	kLight = 1.0; kSurfWater( s, q + e ); float hq = kH; kSurfWater( s + e, q ); float hs = kH; kLight = 0.0;
	kSurfWater( s, q );
	hs = ( hs - kH ) / e; hq = ( hq - kH ) / e;
	float y = kH + kSurfRise( s, q ) * surfK * kSmooth( -28.0, -20.0, s ) * ( 1.0 - kSmooth( 128.0, 140.0, s ) ), at = q;
	vec2 n = vec2( hs, hq );                              // (how the water rises along the coast and out to sea)
	vec3 N = vec3( - n.x, 1.0, - n.y );
	float sheet = 0.0;
	if ( surfLip.y != 0.0 ) {
		int i = int( wave - 1.0 + surfFirst + 0.5 );
		float H = surfW[ i ].y * kSurfA( s ) * surfK, D = surfW[ i ].x;
		float b = kSurfBreak( s, surfW[ i ].z, surfW[ i ].w, surfX[ i ].x, surfX[ i ].y ) - D;
		float c = sqrt( 16.0 + 0.344 * max( D, 0.0 ) ), age = b / c;
		// thrown forward off the crest from the moment it breaks: each part of the sheet falls from when it left
		float on = kSmooth( 1.2, 2.0, H ) * kSmooth( 0.0, 0.08, age ) * ( 1.0 - kSmooth( 0.75, 1.15, age ) );
		on *= 1.0 - markHim.z * exp( - 0.2 * ( ( s - markHim.x ) * ( s - markHim.x ) + ( q - 1.5 - markHim.y ) * ( q - 1.5 - markHim.y ) ) );   // (it opens round him: never through him)
		if ( on > 0.0 && D > 4.0 ) {
			float g = sqrt( H / 2.4 ), torn = 0.10 * sin( s * 3.1 + surfX[ i ].y * 40.0 ) + 0.07 * sin( s * 7.3 + surfTime * 2.0 );
			float f = age * surfLip.x * ( 1.0 + torn * surfLip.x ), vx = 5.4 * g, vy = 1.3 * g;
			float ox = - vx * f, oy = vy * f - 7.85 * f * f;
			vec2 along = normalize( vec2( - vx, vy - 15.7 * f ) ), up = vec2( along.y, - along.x );   // (along the sheet, and square to it on its upper side: q, height)
			float thick = 0.34 * ( 1.0 - 0.88 * surfLip.x ) * g * min( 1.0, age * 5.0 );
			if ( surfLip.y < 0.0 ) { ox -= up.x * thick; oy -= up.y * thick; }
			at = q + ox * on;
			float base = kH, white = kFoam, top = kTop; kSurfWater( s, at ); float under = kH;
			kH = base; kFoam = white; kTop = top;
			y = max( base + oy * on, under - 0.05 );
			// (its under side looks at the shore and a little up, as a wet sheet lit from below by the foam does)
			vec2 m = surfLip.y > 0.0 ? up : normalize( vec2( - 1.0, 0.45 ) );
			N = mix( N, vec3( - n.x * 0.4, m.y, m.x ), on * kSmooth( 0.0, 0.3, surfLip.x ) );
			sheet = on * min( 1.0, age * 5.0 );
			// (thin at its edge, torn into lace: white right to the end it was a line ruled across the face)
			kFoam = max( kFoam * ( 1.0 - 0.5 * sheet * kSmooth( 0.6, 1.0, surfLip.x ) ), sheet * ( surfLip.y > 0.0 ? 0.5 + 1.9 * surfLip.x - 1.95 * surfLip.x * surfLip.x : 0.22 + 0.23 * surfLip.x ) );
		}
	}
	y += kMarkRead( s, at ).z * ( 1.0 - sheet );
	kSurfPos = kSurfPlace( s, at, y );
	vSurfN = normalize( vec3( N.x * surfDir.x + N.z * surfDir.z, N.y, N.x * surfDir.y + N.z * surfDir.w ) );
	vSurf = vec4( s, at - 0.45 * kH + 0.8 * sheet * surfLip.x * surfLip.y, kFoam, at );
	vSurfM = vec3( max( kTop, sheet * 1.3 ), kH, kSurfA( s ) * surfK );
}
`;
const LA_SURF_FRAGMENT = () => `
float kSmooth( float a, float b, float x ) { float k = clamp( ( x - a ) / ( b - a ), 0.0, 1.0 ); return k * k * ( 3.0 - 2.0 * k ); }
${LA_SURF_MARK_READ}
uniform sampler2D surfFoam; uniform float surfTime; uniform float surfK; uniform vec4 surfRun; uniform vec3 surfGlow; uniform vec4 surfDir;
varying vec4 vSurf; varying vec3 vSurfN; varying vec3 vSurfM;
float kSurfFoamAt( float cover, out float body, out vec2 lean ) {
	body = 0.5; lean = vec2( 0.0 );
	if ( cover <= 0.004 ) return 0.0;
	vec2 u = vSurf.xy * 0.062;
	vec3 a = texture2D( surfFoam, u + vec2( 0.0, surfTime * 0.004 ) ).rgb;
	#ifdef KELO_SURF_PLAIN
	body = a.g; lean = vec2( 0.0, a.b - 0.5 );
	float lace = a.r;
	#else
	vec3 c = texture2D( surfFoam, vec2( u.y, - u.x ) * 2.7 + vec2( surfTime * 0.011, 0.3 ) ).rgb;
	body = a.g * 0.45 + c.g * 0.55; lean = vec2( 0.5 - c.b, a.b - 0.5 );   // (along the coast, out to sea)
	float lace = a.r * 0.68 + c.r * 0.32;
	#endif
	float hole = 1.0 - cover;
	return smoothstep( hole - 0.14, hole + 0.24, lace * 0.94 + 0.03 );
}
`;
function laSurfDress(shader, rows, cols) {
      const put = (text, from, to) => { const i = text.indexOf(from); if (i < 0) throw new Error('LA surf: the water shader has changed: ' + from); return text.slice(0, i) + to + text.slice(i + from.length); };
      let v = LA_SURF_VERTEX(rows, cols) + shader.vertexShader;
      v = put(v, '#include <beginnormal_vertex>', 'kSurfVertex();\n\tvec3 objectNormal = vSurfN;');
      shader.vertexShader = put(v, '#include <begin_vertex>', 'vec3 transformed = kSurfPos;');
      let f = LA_SURF_FRAGMENT() + shader.fragmentShader;
      f = put(f, 'float keloShallow = 1.0 -', `vec3 kSurfUp = normalize( vSurfN );
	// (his groove and track, dot by dot: as sharp on every level. From the picture painted of them, js/lasurfmark.js laSurfPaintDraw)
	vec4 kM = kMarkRead( vSurf.x, vSurf.w ); float kMarkF = kM.w;
	kSurfUp = normalize( kSurfUp - kSurfUp.y * vec3( kM.x * surfDir.x + kM.y * surfDir.z, 0.0, kM.x * surfDir.y + kM.y * surfDir.w ) );
	keloDepth = max( 0.0, keloDepth + vSurfM.y );
	float keloShallow = 1.0 -`);
      f = put(f, '#ifdef KELO_NO_WAKES', `float kSurfIn = vSurfM.z;
	keloFoam *= 1.0 - kSurfIn;
	// the last of a wave running up the sand and out again: a thin sheet with a line of foam along its edge
	float kEdge = 99.0;
	if ( vSurf.w < 14.0 ) {
	float kRunA = surfRun.x * ( 0.8 + 0.14 * sin( vSurf.x * 0.21 + surfRun.z * 40.0 ) + 0.1 * sin( vSurf.x * 0.57 + surfRun.z * 90.0 ) );
	float kRunB = surfRun.y * ( 0.8 + 0.14 * sin( vSurf.x * 0.21 + surfRun.w * 40.0 ) + 0.1 * sin( vSurf.x * 0.57 + surfRun.w * 90.0 ) );
	kEdge = vSurf.w + max( kRunA, kRunB ) * kSurfIn;
	}
	float kCover = 1.0 - ( 1.0 - vSurf.z ) * ( 1.0 - kMarkF );
	kCover = max( kCover, ( 1.0 - smoothstep( 0.0, 1.5, kEdge ) ) * 0.8 * smoothstep( 0.0, 0.15, kEdge ) * kSurfIn );
	kCover = max( kCover, ( 1.0 - smoothstep( 0.0, 14.0, kEdge ) ) * 0.42 * kSurfIn );
	float kBody; vec2 kLean; float kSurfW = kSurfFoamAt( kCover, kBody, kLean );
	#ifdef KELO_NO_WAKES`);
      f = put(f, '// Fresnel: clear looking down', `// the green of a wave that stands up, light coming through where it is thin
	float kThin = clamp( vSurfM.x * 0.5, 0.0, 1.0 );
	diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.030, 0.150, 0.138 ), 0.65 * kThin );
	// thick foam is white and rough, with the shade of its own heaps in it; thin foam lets the water through
	float kThick = smoothstep( 0.55, 1.0, kCover );
	diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.80, 0.845, 0.85 ) * mix( 0.80, 0.60 + 0.46 * kBody, kThick ), kSurfW * mix( 0.72, 0.97, kThick ) );
	// Fresnel: clear looking down`);
      f = put(f, 'normalize( cameraPosition - vKeloW ).y, 0.0, 1.0 ), 4.0 );', 'dot( normalize( cameraPosition - vKeloW ), kSurfUp ), 0.0, 1.0 ), 4.0 );');
      f = put(f, '+ keloFoam * 0.6, 0.0, 1.0 );', `+ keloFoam * 0.6, 0.0, 1.0 );
	diffuseColor.a = kEdge < 0.0 ? 0.0 : max( diffuseColor.a, max( kSurfW, smoothstep( 0.15, 0.8, vSurfM.y ) ) );   // (not thrown away: a shader that can do that is slower for every dot)
	keloFoam = max( keloFoam, kSurfW );`);
      f = put(f, 'vec3( 0.0, 1.0, 0.0 ), keloFar', 'kSurfUp, keloFar');
      f = f.replace(/vec3\( keloWave\.x \* ([\d.]+), 1\.0, keloWave\.y \* \1 \)/g, '( kSurfUp + vec3( keloWave.x * $1, 0.0, keloWave.y * $1 ) )');
      f = put(f, 'normal = normalize( ( viewMatrix * vec4( keloWorldN, 0.0 ) ).xyz );', `// (the small chop that runs over a wave too: a face as smooth as glass threw the sun back as one white ball)
	#ifdef KELO_SURF_PLAIN
	vec2 kChop = keloN3.xy * 1.4;
	#else
	vec2 kChop = texture2D( waterNormals, vSurf.yx * 0.31 - vec2( 0.0, waterTime * 0.05 ) ).xy - 0.5 + 0.5 * keloN2.xy;
	#endif
	keloWorldN = normalize( keloWorldN + vec3( kChop.x, 0.0, kChop.y ) * ( 0.13 * kSurfIn + 0.25 * smoothstep( 0.05, 0.6, vSurfM.y ) ) );
	keloWorldN = normalize( mix( keloWorldN, kSurfUp, 0.8 * kSurfW ) );
	// (the foam's own heaps, lit from their sides)
	kLean *= kSurfW * 1.05;
	keloWorldN = normalize( keloWorldN + vec3( kLean.x * surfDir.x + kLean.y * surfDir.z, 0.0, kLean.x * surfDir.y + kLean.y * surfDir.w ) );
	normal = normalize( ( viewMatrix * vec4( keloWorldN, 0.0 ) ).xyz );`);
      f = put(f, 'roughnessFactor = mix( roughnessFactor +', 'roughnessFactor = mix( roughnessFactor + 0.22 * smoothstep( 0.05, 0.6, vSurfM.y ) +');
      // (broken water mirrors the sky, not the things on the shore: the search for those, dot by dot, stops where the surf is)
      // (and where they are at their full height throughout, the bands in the middle, it is not in the shader at all: not every card leaves out what an if says)
      f = put(f, 'if ( lookSSR > 0.001 ) {', '#ifdef KELO_SURF_FULL\n\tif ( false ) {\n\t#else\n\tif ( lookSSR > 0.001 && kSurfIn < 0.85 ) {\n\t#endif');
      f = put(f, 'lookSSR * ( 1.0 - keloFoam )', 'lookSSR * ( 1.0 - keloFoam ) * ( 1.0 - smoothstep( 0.0, 0.85, kSurfIn ) )');
      const lit = f.includes('#include <emissivemap_fragment>') ? '#include <emissivemap_fragment>' : 'if ( lookGlitter > 0.001 ) {';
      f = put(f, lit, `{
		vec3 kSee = normalize( vKeloW - cameraPosition );
		float kBack = pow( max( dot( kSee, normalize( lookSunDir + vec3( 0.0, 0.25, 0.0 ) ) ), 0.0 ), 3.0 );
		totalEmissiveRadiance += surfGlow * kThin * kThin * ( 0.16 + 1.5 * kBack ) * ( 1.0 - 0.85 * kSurfW );
	}
	${lit}`);
      shader.fragmentShader = f;
    }

// The spray: small soft puffs, each thrown up from where a wave is breaking at the moment it is born, falling back in an arc
const LA_SURF_SPRAY = `
${LA_SURF_GLSL}
uniform vec4 surfW[ ${LA_SURF.most} ]; uniform vec4 surfX[ ${LA_SURF.most} ]; uniform float surfTime; uniform float surfK; uniform vec4 surfAt; uniform vec4 surfDir; uniform float surfFirst; uniform vec2 surfWind;
attribute vec4 surfSeed;
varying vec3 vSpray;
float kRnd( float a ) { return fract( sin( a * 91.345 ) * 47453.5453 ); }
vec3 kSprayPlace() {
	float life = 0.75 + 0.6 * surfSeed.x, u = surfTime / life + surfSeed.y, n = floor( u ), age = ( u - n ) * life, r = mod( n, 97.0 ) * 0.137 + surfSeed.z * 7.0;
	int i = int( surfFirst + 0.5 ) + int( surfSeed.w * 3.0 );
	float a1 = kRnd( r ), a2 = kRnd( r + 1.7 ), a3 = kRnd( r + 3.1 ), a4 = kRnd( r + 5.9 );
	vSpray = vec3( 0.0 );
	float D = surfW[ i ].x, c = sqrt( 16.0 + 0.344 * max( D, 0.0 ) ), D0 = D + c * age;
	// (most of them right behind the lip, the rest along the wall of white water)
	float s = ( surfW[ i ].z - D0 ) / max( surfW[ i ].w, 0.2 ) - ( a1 < 0.7 ? a1 * 9.0 : a1 * a1 * 45.0 ) + 1.0;
	float H = surfW[ i ].y * kSurfA( s ) * surfK, b = kSurfBreak( s, surfW[ i ].z, surfW[ i ].w, surfX[ i ].x, surfX[ i ].y ) - D0;
	if ( H < 1.0 || s < -14.0 || b < -1.0 || D0 < 12.0 || D0 > 190.0 ) return vec3( 0.0, -50.0, 0.0 );
	float big = H / 2.4, fresh = 1.0 - kSmooth( 6.0, 26.0, b ), up = ( 1.8 + 5.6 * a2 * a2 * ( 0.35 + 0.65 * fresh ) ) * big;
	float q = D0 - 1.6 * a3 * big - ( c * ( 0.75 + 0.35 * a4 ) ) * age, y = H * ( 0.72 + 0.35 * a3 ) * ( 0.6 + 0.4 * fresh ) + up * age - 6.5 * age * age;
	s += ( a4 - 0.5 ) * 3.0 * age;
	float d = q - kSurfBend( s, q );
	bool mist = surfSeed.x > 0.72;                         // (most are drops, some a mist that spreads)
	vSpray.x = mist ? ( 0.22 + 0.3 * a3 ) * big * ( 0.6 + 1.6 * age ) : 0.03 + 0.055 * a3 * a3;
	vSpray.y = ( mist ? 0.34 : 0.95 ) * kSmooth( 0.0, 0.06, age ) * ( 1.0 - kSmooth( 0.35 * life, life, age ) ) * kSmooth( 1.1, 2.0, H );
	vSpray.z = a2;
	return vec3( surfAt.x + s * surfDir.x + d * surfDir.z + surfWind.x * age * age, surfAt.y + max( y, 0.05 ), surfAt.z + s * surfDir.y + d * surfDir.w + surfWind.y * age * age );
}
`;
// The same drops as ever, the mist of them first: how many that is. Far off, where a drop is less than a dot of the picture wide, fewer and fewer of those come after it
function laSurfSprayOrder(g, count) {
      const a = g.attributes.surfSeed, all = g.userData.seed || (g.userData.seed = a.array.slice()), of = [...Array(count).keys()], mist = of.filter(i => all[i * 4] > 0.72);
      [...mist, ...of.filter(i => all[i * 4] <= 0.72)].forEach((i, n) => { for (let k = 0; k < 4; k++) a.array[n * 4 + k] = all[i * 4 + k]; });
      a.needsUpdate = true; g.instanceCount = count; return mist.length;
    }
function laSurfSpray(U, count) {
      const g = new THREE.InstancedBufferGeometry(), seed = new Float32Array(count * 4);
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), 3));   // (lit from above; without any it took the way it faces, and was dark as smoke)
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      for (let i = 0; i < seed.length; i++) seed[i] = laSurfRnd(i, 11);
      g.setAttribute('surfSeed', new THREE.InstancedBufferAttribute(seed, 4));
      g.instanceCount = count;
      const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, transparent: true, depthWrite: false });
      mat.onBeforeCompile = shader => {
        Object.assign(shader.uniforms, U);
        shader.vertexShader = LA_SURF_SPRAY + 'varying vec2 vPuff;\n' + shader.vertexShader
          .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3( 0.0, 1.0, 0.0 );')
          .replace('#include <begin_vertex>', 'vec3 transformed = kSprayPlace(); vPuff = position.xy;')
          // (drops right before the lens were white discs as big as his head)
          .replace('#include <project_vertex>', 'vec4 mvPosition = modelViewMatrix * vec4( transformed, 1.0 );\n\tmvPosition.xy += position.xy * vSpray.x; vSpray.y *= smoothstep( 1.5, 4.5, - mvPosition.z );\n\tgl_Position = projectionMatrix * mvPosition;');
        shader.fragmentShader = 'varying vec3 vSpray; varying vec2 vPuff; uniform sampler2D surfFoam;\n' + shader.fragmentShader
          .replace('#include <color_fragment>', `float kR = length( vPuff ), kP = texture2D( surfFoam, vPuff * 0.09 + vSpray.z * 7.0 ).g;
	diffuseColor.a = vSpray.y * ( 1.0 - smoothstep( 0.2, 1.0, kR ) ) * ( vSpray.x < 0.13 ? 1.0 : smoothstep( 0.18, 0.75, kP + 0.35 * ( 1.0 - kR ) ) );
	if ( diffuseColor.a < 0.01 ) discard;`);
      };
      const m = new THREE.Mesh(g, mat);
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4); g.boundingBox = new THREE.Box3(new THREE.Vector3(-1, -1, -1), new THREE.Vector3(1, 1, 1));
      g.computeBoundingSphere = g.computeBoundingBox = () => {};
      return m;
    }

// Built last of all (js/lamap.js laBuildWorldSteps), where the home water shader is there to dress
function laBuildSurf(W, sea) {
      if (typeof makeRealisticWaterMaterial !== 'function' || !sea.material.userData.uniforms) return null;
      const P = laSurfPlace(), V4 = n => Array.from({ length: n }, () => new THREE.Vector4());
      const foam = new THREE.TextureLoader().load('assets/textures/seafoam.webp');
      foam.wrapS = foam.wrapT = THREE.RepeatWrapping;
      foam.anisotropy = typeof graphics === 'function' ? graphics().anisotropy || 1 : 1;
      laLookInit(W).textures.push(foam);
      const plan = laSurfRowPlan();
      const U = {
        surfW: { value: V4(LA_SURF.most) }, surfX: { value: V4(LA_SURF.most) }, surfRows: { value: V4(Math.ceil(plan.length / 2)) }, surfCols: { value: V4(Math.ceil(laSurfCols(LA_SURF_LOOK.high.step) / 4)) }, markHim: { value: new THREE.Vector3() }, ...laSurfMarkUniforms(), surfRun: { value: new THREE.Vector4() },
        surfTime: { value: 0 }, surfK: { value: 0 }, surfFirst: { value: 0 }, surfFoam: { value: foam }, surfGlow: { value: new THREE.Color(0, 0, 0) }, surfWind: { value: new THREE.Vector2() },
        surfAt: { value: new THREE.Vector4(P.x, LA_SEA_Y, P.z, 0) }, surfDir: { value: new THREE.Vector4(P.tx, P.tz, P.nx, P.nz) }
      };
      // the sea's own water (its pictures, its depth map, its light), with the waves in it
      const su = sea.material.userData.uniforms;
      const make = () => {
        const mat = makeRealisticWaterMaterial({ depthTexture: su.depthMap.value, depthBox: su.depthBox.value });
        if (mat.userData.uniforms.waterNormals.value !== su.waterNormals.value) mat.userData.uniforms.waterNormals.value.dispose();
        Object.assign(mat.userData.uniforms, su);
        mat.color.copy(sea.material.color); mat.envMapIntensity = sea.material.envMapIntensity; mat.userData.laSea = true;
        mat.userData.laLook = mat.userData.finish = 'water';
        W.laLook.waters.push(mat);
        const dressed = mat.onBeforeCompile;
        mat.onBeforeCompile = shader => { dressed(shader); Object.assign(shader.uniforms, U); laSurfDress(shader, U.surfRows.value.length * 2, U.surfCols.value.length * 4); };
        return mat;
      };
      const mat = make(), full = make();   // (full: the bands in the middle, LA_SURF_BANDS)
      const S = { U, mat, full, plan, rows: new Float32Array(plan.length), codes: plan.map(laSurfRowCode), codesNow: new Float32Array(plan.length), cols: 0, plain: null, level: '', patch: new THREE.Mesh(new THREE.BufferGeometry(), [mat, full]), spray: null, drawn: 0, sea, flat: sea.geometry, hole: laSurfHoleGeometry(sea) };
      S.patch.name = 'la-ground-surf';   // (the ground's name: nobody bumps into it, js/lamap.js laSolidPieces)
      S.patch.receiveShadow = true;
      S.patch.raycast = () => {};        // (its shape is made on the graphics card)
      S.patch.userData = { fx: 'LA surf', laKeep: true, noShadow: true };
      W.group.add(S.patch);
      W.surf = S;
      if (typeof scene !== 'undefined' && scene && !scene.userData.laSurfSeen) {
        scene.userData.laSurfSeen = true;
        const before = scene.onBeforeRender;
        scene.onBeforeRender = function (rr, sc, cam, target) { const F = typeof laWorld !== 'undefined' && laWorld && laWorld.surf; if (F && F.patch.visible) laSurfSeen(F, cam); return before.call(this, rr, sc, cam, target); };
      }
      laSurfFit(W, S);
      const own = W.dispose;
      W.dispose = () => { S.flat.dispose(); S.hole.dispose(); S.plain.dispose(); laSurfPaintOff(); if (laSurfFan.mesh) { laSurfFan.mesh.geometry.dispose(); laSurfFan.mesh.material.dispose(); laSurfFan.mesh = null; } laSurfNow.k = 0; if (typeof own === 'function') own(); };
      W.ticks.push(t => laSurfFrame(W, t));
      return S;
    }
// As fine as the graphics level asks for (again when it is changed)
function laSurfFit(W, S) {
      const level = typeof graphicsLevel === 'string' && LA_SURF_LOOK[graphicsLevel] ? graphicsLevel : 'balanced';
      if (S.level === level) return;
      S.level = level;
      if (S.plain) S.plain.dispose(); else S.patch.geometry.dispose();
      S.cols = laSurfCols(LA_SURF_LOOK[level].step);
      S.thinCols = -1;   // (where the columns are: laSurfThin)
      S.patch.geometry = S.plain = laSurfGeometry(S.cols, S.plan.length, level);
      for (const m of [S.mat, S.full]) {
        m.defines = Object.assign({}, m.defines); delete m.defines.KELO_SURF_PLAIN; m.defines.KELO_NO_WAKES = '';
        if (level === 'fast') m.defines.KELO_SURF_PLAIN = '';
        if (m === S.full) m.defines.KELO_SURF_FULL = '';
        m.needsUpdate = true;
      }
      if (!S.spray) {
        S.spray = laSurfSpray(S.U, LA_SURF_LOOK.high.spray);
        S.spray.name = 'la-ground-spray'; S.spray.raycast = () => {}; S.spray.renderOrder = 2;
        S.spray.frustumCulled = false;   // (nobody files it under a square of the map by its shape, which is no place: js/chunks.js; it was never drawn)
        S.spray.userData = { fx: 'LA surf spray', laKeep: true, noShadow: true };
        S.spray.layers.mask = S.patch.layers.mask;
        S.patch.parent.add(S.spray);
      }
      S.mist = laSurfSprayOrder(S.spray.geometry, LA_SURF_LOOK[level].spray);
    }
const _laSurfSpot = { x: 0, z: 0 };
function laSurfFrame(W, t) {
      const S = W.surf;
      if (typeof camera === 'undefined' || !camera) return;
      laSurfXZ(56, 90, _laSurfSpot);
      const far = Math.hypot(camera.position.x - LA_ORIGIN.x - _laSurfSpot.x, camera.position.y, camera.position.z - LA_ORIGIN.z - _laSurfSpot.z);
      const k = 1 - laSurfSmooth(LA_SURF.near, LA_SURF.far, far), early = S.drawn < 4, on = k > 0 || early, N = laSurfNow;
      // (its first four frames, as he arrives, it is drawn wherever he looks, flat as the sea around it: the graphics card is
      // done with its shaders then, not in the frame the waves first come into sight)
      if (early) S.drawn++;
      if (S.patch.frustumCulled === early) S.patch.frustumCulled = !early;
      const sky = S.sea.material, puff = S.spray.material;   // (the spray in the same sky's light as the foam; before he is near, or its shader was made anew in the frame the waves came into sight)
      if (puff.envMap !== sky.envMap) { puff.envMap = sky.envMap; puff.needsUpdate = true; }
      puff.envMapIntensity = sky.envMapIntensity;
      if (S.patch.visible !== on) { S.patch.visible = S.spray.visible = on; S.sea.geometry = on ? S.hole : S.flat; }
      // (with him on a board: the moment he was placed by, js/lasurfer.js, near or far)
      const his = typeof laSurfer !== 'undefined' && laSurfer.on;
      if (his) t = laSurfer.t;
      if (!on) { N.k = 0; if (his) laSurfStep(t, 0); laSurfFanDraw(S, S.level); return; }
      laSurfFit(W, S);
      const wind = typeof windNow === 'function' ? windNow() : null;
      N.day = laSurfDay(typeof worldNow === 'function' ? worldNow() : null, wind, typeof rainShown !== 'undefined' ? rainShown : 0);
      laSurfStep(t, k);
      const U = S.U;
      for (let i = 0; i < N.waves.length; i++) { const w = N.waves[i]; U.surfW.value[i].set(w.D, w.H, w.B0, w.kB); U.surfX.value[i].set(w.B1, w.seed, w.T, 0); }
      laSurfRows(S.plan, S.rows); laSurfThin(S, performance.now());
      const fine = laSurfMark.on;   // (somebody on a board out there)
      laSurfLines(S); laSurfPiece(S, fine && laSurfMark.n > 0 && S.thin === 0); laSurfMarkDraw(U);
      if (fine || early) laSurfPaintDraw(U);   // (early: its shaders made ready with the rest)
      U.markHim.value.set(laSurfMark.s, laSurfMark.q, fine ? 1 : 0); laSurfFanDraw(S, S.level);
      U.surfRun.value.fromArray(N.run);
      U.surfTime.value = N.t; U.surfK.value = N.k; U.surfFirst.value = N.first;
      if (wind) U.surfWind.value.set(wind.dx * wind.strength * 2.5, wind.dz * wind.strength * 2.5);
      if (typeof SKY_STATE !== 'undefined' && typeof sunLight !== 'undefined' && sunLight) {
        const e = SKY_STATE.day * laSurfSmooth(0, 0.4, SKY_STATE.sinElev) * (1 - 0.8 * (SKY_STATE.overcast || 0));   // (a low sun lends it little)
        // (drops in the air are lit through and through: as bright as the sky behind them, not grey before it)
        S.spray.material.emissive.copy(sunLight.color).multiplyScalar(0.75 * SKY_STATE.day * (1 - 0.5 * (SKY_STATE.overcast || 0)));
        U.surfGlow.value.setRGB(0.035 * sunLight.color.r, 0.2 * sunLight.color.g, 0.17 * sunLight.color.b).multiplyScalar(e);
      }
    }
