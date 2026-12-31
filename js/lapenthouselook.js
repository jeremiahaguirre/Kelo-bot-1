// Kelo-bot-1 — js/lapenthouselook.js
// What the LA penthouse's pool, fires and surfaces look like (js/lapenthouserooms.js; Jeremiah, 2026-12-30: "the pool needs to
// have tiles and ladders or stairs, the fire should look real. Improve textures"). Worked out by the graphics card in the
// penthouse's own metres (the P-frame), the same at every level: glass mosaic of 2.5 cm under water that bends it, the sun's
// ripples on the floor, lamps under water, gas flames looked through step by step, and the light those flames throw on
// what stands round them. No real lamp is added: that would cost every surface in LA.

// The fires: middle of the burner x, y (over the stones), z; half its length and width; how tall. round: a bowl
const LA_PH_FIRES = [{ at: [-0.3, -0.02, 25.7], half: [0.5, 0.13], tall: 0.36, light: 1 }, { at: [-2.35, 0.03, 27.45], half: [0.24, 0.24], tall: 0.38, round: true, light: 0.7 }, { at: [4.55, 0.53, 0.53], half: [0.5, 0.09], tall: 0.42, light: 0.9 }];
// The lamps under water, in the deck's wall (tools/blender/penthouse/shell.py)
const LA_PH_LAMPS = [[-4.95, -0.75, 7.0], [-4.95, -0.75, 9.2], [-4.95, -0.75, 11.4], [-4.95, -0.75, 13.4], [-4.95, -0.3, 18.2]];
const LA_PH_WATER_Y = -0.07;
// (floorY: the main floor's height, told once by laPhShell: every height here counts from it)
function laPhUniforms(W, floorY) {
      if (W.phU && floorY !== undefined) W.phU.phPlace.value.y = floorY + (LA_ORIGIN.y || 0);
      if (W.phU) return W.phU;
      const o = laPhXZ(0, 0), V = a => new THREE.Vector3(...a), U = W.phU = {
        phPlace: { value: new THREE.Vector3(LA_ORIGIN.x + o.x, 0, LA_ORIGIN.z + o.z) }, phTime: { value: 0 }, phLines: { value: 1 }, phNight: { value: 0 },
        phLamps: { value: LA_PH_LAMPS.map(V) }, phFires: { value: LA_PH_FIRES.map(f => new THREE.Vector4(f.at[0], f.at[1] + 0.2, f.at[2], f.light)) }
      };
      if (floorY !== undefined) U.phPlace.value.y = floorY + (LA_ORIGIN.y || 0);
      const base = LA_PH_FIRES.map(f => f.light);
      W.ticks.push(t => { U.phTime.value = t % 3600; U.phFires.value.forEach((v, i) => { v.w = base[i] * (1 + 0.09 * Math.sin(t * 9.1 + i * 2) + 0.07 * Math.sin(t * 15.7 + i) + 0.05 * Math.sin(t * 23.3 + i * 5)); }); });
      (W.nightMats = W.nightMats || []).push({ mat: U.phNight, prop: 'value', on: 1, day: 0 });
      return U;
    }
const LA_PH_VERT = `#include <project_vertex>
	vPh = ( mat3( modelMatrix ) * transformed + ( modelMatrix[ 3 ].xyz - phPlace ) ) / 1.6; vPhN = mat3( modelMatrix ) * objectNormal; vPhEye = ( cameraPosition - phPlace ) / 1.6;`;
const LA_PH_VARY = 'varying vec3 vPh; varying vec3 vPhN; varying vec3 vPhEye;\nuniform vec3 phPlace;\n';
// One look put on a material, after what it already does; put: [place in the shader, text]
function laPhPatch(W, mat, id, head, put) {
      const U = laPhUniforms(W), was = mat.onBeforeCompile, key = mat.customProgramCacheKey;
      mat.onBeforeCompile = function (sh, r) {
        if (was) was.call(this, sh, r);
        Object.assign(sh.uniforms, U);
        const vary = sh.vertexShader.includes('vPhEye') ? '' : LA_PH_VARY;   // (a second look on the same material: told once)
        if (vary) sh.vertexShader = vary + sh.vertexShader.replace('#include <project_vertex>', LA_PH_VERT);
        sh.fragmentShader = vary + sh.fragmentShader.replace('#include <common>', '#include <common>\n' + head);
        for (const [at, text] of put) sh.fragmentShader = sh.fragmentShader.replace(at, text);
      };
      const old = Object.prototype.hasOwnProperty.call(mat, 'customProgramCacheKey') ? key.call(mat) : ''; mat.customProgramCacheKey = () => old + '|ph-' + id;
      mat.userData.laNoShare = true;
      return mat;
    }

// --- The light of the flames on what stands round them ---
// (straight from the flames, out of the hearth only through its opening; and a little back from the floor and seats they light: no side of a thing by the fire is black)
// (and after dark the lines of light let into the terrace's paving, tools/blender/penthouse/terrace.py LINES: [x, z] to [x, z], low over the stone)
const LA_PH_LINES = [[-0.42, 0.5, -0.42, 21.2], [-4.42, 3.3, -4.42, 18.8], [0.8, 22.42, 9.0, 22.42], [3.3, 25.3, 3.3, 28.8]];
const LA_PH_WARM_HEAD = `uniform vec4 phFires[ 3 ]; uniform float phNight; uniform float phLines;
float phLine( vec3 n, vec2 a, vec2 b ) { vec2 q = clamp( vPh.xz, a, b ); vec3 l = vec3( q.x, 0.22, q.y ) - vPh; float d = dot( l, l ); return ( 0.35 + 0.65 * max( 0.0, dot( n, l ) * inversesqrt( d ) ) ) / ( 0.12 + d ) * max( 0.0, 1.0 - d * 0.14 ); }   // (each runs along x or z, so the nearest place on it is a clamp)
`;
const LA_PH_WARM = `#include <lights_fragment_end>
	{ vec3 phN = normalize( vPhN ); for ( int i = 0; i < 3; i ++ ) { vec3 l = phFires[ i ].xyz - vPh; float d = length( l ); if ( d < 6.0 ) { float seen = 1.0;
		if ( i == 2 && vPh.z > 0.72 ) { vec3 h = phFires[ i ].xyz - l * ( 0.72 - phFires[ i ].z ) / ( vPh.z - phFires[ i ].z ); seen = smoothstep( 0.62, 0.3, abs( h.x - 4.55 ) ) * smoothstep( 1.36, 1.2, h.y ); }
		totalEmissiveRadiance += diffuseColor.rgb * vec3( 1.0, 0.42, 0.12 ) * phFires[ i ].w * ( 0.9 * seen * max( 0.0, dot( phN, l / d ) * 0.8 + 0.2 ) / ( 0.35 + d * d ) + 0.11 / ( 0.8 + d * d ) ) * ( 1.0 - d / 6.0 ); } }
	// (daylight indoors: from the open sides' glass, west and south at the salon, north, east and south behind it, less with every metre from it; the sun itself comes with its own shadows)
	if ( phNight < 1.0 && vPh.x > 0.02 && vPh.x < 29.88 && vPh.z > 0.2 && vPh.z < 24.6 && vPh.y > -0.01 && vPh.y < 7.21 ) { float back_ = smoothstep( 9.0, 11.0, vPh.x );
		vec4 far_ = vec4( vPh.x, 21.9 - vPh.z, vPh.z, 29.9 - vPh.x ) / 5.5, side = max( vec4( - phN.x, phN.z, - phN.z, phN.x ), 0.0 ) * 0.7 + 0.3, day = side / ( 1.0 + far_ * far_ ) * vec4( 1.0, mix( 1.0, 0.8, back_ ), mix( 0.25, 0.8, back_ ), 0.8 );
		// (and what the lit floor, walls and rugs give back, warm from the oak: most of it up to the ceiling, which sees nothing else, and it comes round every corner)
		totalEmissiveRadiance += diffuseColor.rgb * ( 1.0 - phNight ) * ( vec3( 0.50, 0.53, 0.56 ) * ( day.x + day.y + day.z + day.w ) + vec3( 1.0, 0.92, 0.79 ) * ( 0.36 + 0.30 * max( 0.0, - phN.y ) + 0.05 * max( 0.0, phN.y ) ) ); }
	// (the core's stair and the drum under the helipad have no window: their lamps are always on)
	if ( ( vPh.y > 7.23 && vPh.y < 10.87 && length( vPh.xz - vec2( 21.3, 9.4 ) ) < 4.66 ) || ( vPh.y > 3.81 && vPh.y < 7.24 && vPh.x > 20.54 && vPh.x < 23.26 && vPh.z > 8.54 && vPh.z < 13.66 ) ) totalEmissiveRadiance += diffuseColor.rgb * vec3( 1.0, 0.90, 0.74 ) * ( 0.20 + 0.12 * max( 0.0, phN.y ) - 0.05 * max( 0.0, - phN.y ) );
	if ( phNight * phLines > 0.0 && vPh.y > -0.6 && vPh.y < 2.6 && ( vPh.x < 0.0 || vPh.z > 22.0 ) && vPh.x < 11.5 ) totalEmissiveRadiance += diffuseColor.rgb * phNight * vec3( 1.0, 0.78, 0.52 ) * 0.085 * ( ${LA_PH_LINES.map(l => `phLine( phN, vec2( ${l[0].toFixed(2)}, ${l[1].toFixed(2)} ), vec2( ${l[2].toFixed(2)}, ${l[3].toFixed(2)} ) )`).join(' + ')} );
	// (after dark the ceiling's downlights, evenly: most of it on what lies flat, a little back up to the ceiling from the floor)
	if ( phNight > 0.0 && vPh.x > 0.02 && vPh.x < 29.88 && vPh.z > 0.2 && vPh.z < 24.6 && vPh.y > -0.01 && vPh.y < 7.21 ) totalEmissiveRadiance += diffuseColor.rgb * phNight * vec3( 1.0, 0.80, 0.57 ) * ( 0.13 + 0.10 * max( 0.0, phN.y ) - 0.035 * max( 0.0, - phN.y ) ); }`;
function laPhWarm(W, mat) { return laPhPatch(W, mat, 'warm', LA_PH_WARM_HEAD, [['#include <lights_fragment_end>', LA_PH_WARM]]); }

// --- The helipad's deck ---
// Concrete drawn over with a broom while it was wet: fine grooves across the deck, streaks a hand wide, no dents; 2: the paint on it, worn through to the concrete on the grooves' backs
const LA_PH_BROOM_HEAD = `float phH2( vec2 p ) { return fract( sin( dot( p, vec2( 41.3, 289.1 ) ) ) * 43758.5 ); }
float phV2( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( phH2( i ), phH2( i + vec2( 1.0, 0.0 ) ), f.x ), mix( phH2( i + vec2( 0.0, 1.0 ) ), phH2( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }
`;
const LA_PH_BROOM = `#include <color_fragment>
	{ vec2 q = vPh.xz; float fine = 1.0 - smoothstep( 0.002, 0.008, fwidth( q.x ) ), g = phV2( vec2( q.x * 160.0, q.y * 0.9 ) ), band = phV2( vec2( q.x * 9.0, q.y * 0.35 ) );
	#ifdef PH_PAINT
		float worn = step( 11.5, vPh.y ) * smoothstep( 0.60, 0.80, phV2( q * vec2( 11.0, 6.0 ) ) * 0.5 + phV2( q * vec2( 47.0, 23.0 ) ) * 0.35 + mix( 0.5, g, fine ) * 0.15 ); diffuseColor.rgb = mix( diffuseColor.rgb * ( 0.94 + 0.12 * band ), vec3( 0.50, 0.48, 0.44 ), worn * 0.42 );
	#else
		diffuseColor.rgb *= 0.965 + 0.07 * band + fine * 0.10 * ( g - 0.5 );
	#endif
	}`;
function laPhBroom(W, mat, kind) { return laPhPatch(W, mat, 'broom' + kind, (kind === 2 ? '#define PH_PAINT\n' : '') + LA_PH_BROOM_HEAD, [['#include <color_fragment>', LA_PH_BROOM]]); }

// --- The pool ---
// phWave: how the surface leans at a place (metres), five ripples of 0.3 to 1.6 m crossing each other
const LA_PH_WATER_HEAD = `uniform float phTime; uniform float phNight; uniform vec3 phLamps[ 5 ];
vec2 phWave( vec2 p ) { float t = phTime; vec2 g = vec2( 0.0 );
	g += vec2( 0.8, 0.6 ) * 0.030 * cos( dot( p, vec2( 0.8, 0.6 ) ) * 4.1 + t * 1.5 ); g += vec2( -0.5, 0.87 ) * 0.032 * cos( dot( p, vec2( -0.5, 0.87 ) ) * 6.3 + t * 1.9 + 1.0 );
	g += vec2( 0.28, -0.96 ) * 0.030 * cos( dot( p, vec2( 0.28, -0.96 ) ) * 9.7 + t * 2.4 + 2.0 ); g += vec2( -0.93, -0.37 ) * 0.026 * cos( dot( p, vec2( -0.93, -0.37 ) ) * 14.0 + t * 2.9 ); g += vec2( 0.62, 0.78 ) * 0.022 * cos( dot( p, vec2( 0.62, 0.78 ) ) * 20.0 - t * 3.5 );
	return g; }
`;
const LA_PH_TILE_HEAD = LA_PH_WATER_HEAD + `vec3 phQ; float phDeep;
float phHash( vec2 p ) { p = fract( p * vec2( 0.1031, 0.1130 ) + 0.07 ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x * 7.31 ); }
float phNet( vec2 p ) { // the net of light under small waves
	p = mod( p * 6.4, 6.2831853 ) - 250.0; vec2 i = p; float c = 1.0;
	for ( int n = 0; n < 4; n ++ ) { float t = phTime * 0.55 * ( 1.0 - 3.5 / float( n + 1 ) ); i = p + vec2( cos( t - i.x ) + sin( t + i.y ), sin( t - i.y ) + cos( t + i.x ) ); c += 1.0 / length( vec2( p.x / ( sin( i.x + t ) / 0.005 ), p.y / ( cos( i.y + t ) / 0.005 ) ) ); }
	c = 1.17 - pow( c / 4.0, 1.4 ); return min( 2.0, 3.6 * pow( abs( c ), 8.0 ) ); } // (0.4 on the average, 1.5 in the bright lines)
`;
const LA_PH_TILE_MAP = `{
	vec3 q = vPh, an = abs( normalize( vPhN ) ), v = normalize( vPhEye - vPh ); phDeep = max( 0.0, ${LA_PH_WATER_Y.toFixed(2)} - vPh.y );
	if ( v.y > 0.03 && phDeep > 0.0 ) { vec2 g = phWave( vPh.xz + v.xz * min( phDeep / v.y, 6.0 ) ); q += vec3( g.x, ( g.x + g.y ) * 0.5, g.y ) * min( phDeep / max( v.y, 0.35 ), 2.5 ) * 0.2; }
	phQ = q; bool flat_ = an.y > 0.5;
	vec2 p = ( flat_ ? q.xz : an.x > an.z ? q.zy : q.xy ) / 0.025, w = max( fwidth( p ), vec2( 1e-4 ) ), c = floor( p ), e = 0.5 - abs( fract( p ) - 0.5 );
	float far_ = smoothstep( 0.35, 1.1, max( w.x, w.y ) ), h = phHash( c ), h2 = phHash( c.yx + 19.0 );
	vec3 tile = mix( vec3( 0.085, 0.33, 0.41 ), vec3( 0.27, 0.62, 0.66 ), h ); if ( h2 > 0.84 ) tile = vec3( 0.030, 0.17, 0.30 ); else if ( h2 < 0.11 ) tile = vec3( 0.56, 0.78, 0.78 );
	tile = mix( tile, vec3( 0.196, 0.460, 0.523 ), far_ ); // (tiles smaller than a pixel: their average)
	float dark = 0.0; if ( ! flat_ && vPh.y > -0.32 ) dark = 1.0; // the band at the waterline, and the edge of every step
	if ( flat_ && vPh.x < -4.9 && vPh.z < 5.85 && vPh.y > -1.5 ) { float s = ( q.z - 4.5 ) / 0.32; s = q.z < 4.5 ? ( 4.5 - q.z ) : fract( 1.0 - s ) * 0.32; if ( s < 0.055 ) dark = 1.0; }
	tile = mix( tile, mix( vec3( 0.012, 0.060, 0.145 ), vec3( 0.03, 0.13, 0.26 ), mix( h, 0.5, far_ ) ), dark );
	vec2 j = clamp( ( 0.05 + w * 0.5 - e ) / w, vec2( 0.0 ), min( vec2( 1.0 ), 0.1 / w ) ); float grout = mix( max( j.x, j.y ), 0.19, far_ );
	tile *= 1.0 + 0.10 * ( phHash( floor( p / 12.0 ) ) - 0.5 );
	diffuseColor.rgb = mix( tile, vec3( 0.60, 0.65, 0.64 ), grout );
	if ( phDeep > 0.0 ) { float way = phDeep / max( v.y, 0.62 ) + phDeep; diffuseColor.rgb = mix( vec3( 0.03, 0.33, 0.44 ), diffuseColor.rgb, exp( -0.045 * way ) ) * exp( - way * vec3( 0.19, 0.03, 0.015 ) ); }
}`;
const LA_PH_TILE_LIGHT = `#include <lights_fragment_end>
	{ vec3 n = normalize( vPhN ); float deep = smoothstep( 0.0, 0.5, phDeep ), net = phDeep > 0.0 ? phNet( phQ.xz + phQ.y * 0.35 ) : 0.0;
	reflectedLight.indirectDiffuse *= 1.0 + 0.8 * deep; reflectedLight.directDiffuse *= mix( 1.0, 0.87 + 0.32 * net, deep );
	float glow = 0.0; for ( int i = 0; i < 5; i ++ ) { vec3 l = phLamps[ i ] - vPh; float d = length( l ); if ( d < 6.0 && ( i < 4 ) == ( vPh.z < 15.8 ) ) glow += ( 0.35 + 0.65 * max( 0.0, dot( n, l / d ) ) ) * ( 0.35 + 0.65 * max( 0.0, l.x / d ) ) / ( 0.9 + d * d ) * ( 1.0 - d / 6.0 ); }
	totalEmissiveRadiance += phNight * ( diffuseColor.rgb * vec3( 0.80, 0.97, 1.0 ) * min( glow, 1.1 ) * ( 1.8 + 0.35 * net * deep ) + diffuseColor.rgb * 0.08 ); }`;
function laPhMosaic(W) {
      const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.16, metalness: 0 });
      Object.assign(m.userData, { finish: 'mosaic', keepLook: true, lookWear: true, lookWeather: 'none (under water)' });
      return laPhPatch(W, m, 'mosaic', LA_PH_TILE_HEAD, [['#include <map_fragment>', LA_PH_TILE_MAP], ['#include <lights_fragment_end>', LA_PH_TILE_LIGHT]]);
    }
// The water: from above as clear as it is, and only as much of it as it mirrors; from the side, through the clear walls, a pale blue body
const LA_PH_WATER_NORMAL = `#include <normal_fragment_maps>
	bool phTop = vPhN.y > 0.5; if ( phTop ) { vec2 g = phWave( vPh.xz ) * ( 1.0 - smoothstep( 0.05, 0.3, max( fwidth( vPh.x ), fwidth( vPh.z ) ) ) * 0.8 ); normal = normalize( ( viewMatrix * vec4( - g.x, 1.0, - g.y, 0.0 ) ).xyz ); }`;
const LA_PH_WATER_OUT = `{ float body = phTop ? 0.07 : 0.26; vec3 mirror = reflectedLight.directSpecular + reflectedLight.indirectSpecular, own = outgoingLight - mirror + ( phTop ? 0.25 : 1.0 ) * phNight * vec3( 0.02, 0.16, 0.20 );
	mirror = min( mirror, vec3( 3.0 ) ); float a = clamp( body + max( mirror.r, max( mirror.g, mirror.b ) ), 0.0, 1.0 ); outgoingLight = ( own * body + mirror ) / a; diffuseColor.a = a; }
	#include <opaque_fragment>`;
function laPhWater(W) {
      const m = new THREE.MeshPhysicalMaterial({ color: 0x3f9fb8, roughness: 0.05, metalness: 0, ior: 1.333, envMapIntensity: 1.1, transparent: true, depthWrite: false });
      Object.assign(m.userData, { finish: 'water', keepLook: true, lookWear: true, lookWeather: 'none (water)' });
      return laPhPatch(W, m, 'water', LA_PH_WATER_HEAD, [['#include <normal_fragment_maps>', LA_PH_WATER_NORMAL], ['#include <opaque_fragment>', LA_PH_WATER_OUT]]);
    }

// --- The gas flames: a box of air over each burner, looked through in 20 steps ---
const LA_PH_FLAME_VERT = 'varying vec3 vAt; varying vec3 vEye; uniform vec3 size;\nvoid main() { vAt = position; vEye = ( inverse( modelMatrix ) * vec4( cameraPosition, 1.0 ) ).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }';
const LA_PH_FLAME_FRAG = `varying vec3 vAt; varying vec3 vEye; uniform vec3 size; uniform vec4 burner; uniform float phTime; uniform sampler2D air;
vec4 flame( vec3 p ) { // light and how thick, at a place in the air (metres; y from the stones)
	float t = phTime, u = p.y / burner.z; if ( u < 0.0 || u > 1.25 ) return vec4( 0.0 );
	vec4 n1 = texture2D( air, vec2( p.x * 0.62 + p.z * 0.41 + burner.w, p.y * 0.36 - t * 0.21 ) ), n2 = texture2D( air, vec2( p.z * 0.9 - p.x * 1.15 + 0.3, p.y * 0.75 - t * 0.47 + burner.w ) );
	p.x += ( ( n1.r - 0.5 ) * 0.34 + ( n2.r - 0.5 ) * 0.13 ) * u; p.z += ( ( n1.g - 0.5 ) * 0.24 + ( n2.g - 0.5 ) * 0.10 ) * u;
	float tongue = texture2D( air, vec2( p.x * 0.75 + burner.w, p.z * 0.75 + t * 0.045 ) ).g * 0.65 + texture2D( air, vec2( p.x * 1.9 - t * 0.03, p.z * 1.9 + burner.w ) ).b * 0.35;
	float edge = burner.x == burner.y ? 1.0 - length( p.xz ) / burner.x : min( ( burner.x - abs( p.x ) ) / 0.14, 1.0 - abs( p.z ) / burner.y );
	float tall = smoothstep( 0.30, 0.68, tongue ) * ( 0.45 + 0.55 * clamp( edge * 1.6, 0.0, 1.0 ) ) + 0.12, r = u / tall;
	float d = smoothstep( 0.0, 0.35, edge + 0.12 - r * 0.22 ) * ( 1.0 - smoothstep( 0.55, 1.0, r ) );
	vec3 c = mix( vec3( 1.0, 0.52, 0.12 ), vec3( 1.0, 0.24, 0.03 ), smoothstep( 0.35, 0.95, r ) ) * ( 0.35 + 0.65 * smoothstep( 0.04, 0.3, u ) );
	float foot = 1.0 - smoothstep( 0.02, 0.15, u + ( n2.b - 0.5 ) * 0.12 ); c = mix( c, vec3( 0.05, 0.15, 0.62 ) * 0.4, foot );
	return vec4( c, d * mix( 1.0, 0.28, foot ) ); }
void main() {
	vec3 dir = normalize( vAt - vEye ), inv = 1.0 / ( dir + vec3( 1e-5 ) ), a = ( vec3( - size.x, 0.0, - size.z ) - vEye ) * inv, b = ( size - vEye ) * inv; vec3 lo = min( a, b ), hi = max( a, b );
	float t0 = max( 0.0, max( lo.x, max( lo.y, lo.z ) ) ), t1 = min( hi.x, min( hi.y, hi.z ) ), s = ( t1 - t0 ) / 20.0; vec3 sum = vec3( 0.0 ); float clear_ = 1.0;
	for ( int i = 0; i < 20; i ++ ) { vec4 f = flame( vEye + dir * ( t0 + s * ( float( i ) + 0.5 ) ) ); float k = 1.0 - exp( - f.a * s * 11.0 ); sum += clear_ * f.rgb * k * 1.05; clear_ *= 1.0 - k * 0.8; }
	if ( clear_ > 0.996 ) discard;
	gl_FragColor = vec4( sum, 1.0 - clear_ );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`;
function laPhFlames(W, G) {
      const U = laPhUniforms(W);
      LA_PH_FIRES.forEach((f, i) => {
        const S = new THREE.Vector3(f.half[0] + 0.12, f.tall * 1.25, f.half[1] + 0.12), geo = new THREE.BoxGeometry(S.x * 2, S.y, S.z * 2); geo.translate(0, S.y / 2, 0);
        const mat = new THREE.ShaderMaterial({ vertexShader: LA_PH_FLAME_VERT, fragmentShader: LA_PH_FLAME_FRAG, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
          uniforms: { size: { value: S }, burner: { value: new THREE.Vector4(f.half[0], f.half[1], f.tall, i * 0.37) }, phTime: U.phTime, air: { value: floorSpots() } } });
        const o = new THREE.Mesh(geo, mat), q = laPhXZ(f.at[0], f.at[2]); o.name = 'la-ph-flame'; o.position.set(q.x, laM(f.at[1]), q.z); o.scale.setScalar(LA_U); o.castShadow = o.receiveShadow = false;
        Object.assign(o.userData, { laKeep: true, noShadow: true, solidPass: 'gas flames' }); G.add(o);
      });
    }

// Glass out on the roof: no lamp of the rooms under it shines through the slab onto it (it stood there lit at night)
function laPhRoofGlass(W, glass) {
      const m = glass.clone(); m.userData = { ...glass.userData, keepLook: true };
      return laPhPatch(W, m, 'roofglass', 'uniform float phNight;\n', [['#include <lights_fragment_end>', '#include <lights_fragment_end>\n\treflectedLight.directDiffuse *= 1.0 - phNight; reflectedLight.directSpecular *= 1.0 - phNight;']]);
    }
// --- Concrete cast against forms of 2.4 x 1.2 m: four tie holes to a form, their cones 5 cm across, plugged a finger deep ---
function laPhTies(W, mat) {
      return laPhPatch(W, mat, 'ties', '', [['#include <color_fragment>', `#include <color_fragment>
	if ( abs( normalize( vPhN ).y ) < 0.5 ) { vec2 q = ( fract( vFloor / vec2( 1.2, 0.6 ) ) - 0.5 ) * vec2( 1.2, 0.6 ); float d = length( q ), w = max( length( fwidth( vFloor ) ) * 0.7, 1e-4 ), far_ = min( 1.0, 0.03 / w );
		diffuseColor.rgb *= 1.0 - far_ * ( 0.42 * ( 1.0 - smoothstep( 0.024 - w, 0.024 + w, d ) ) * ( 0.75 + 0.25 * smoothstep( -0.024, 0.024, q.y ) ) + 0.2 * ( 1.0 - smoothstep( 0.013 - w, 0.013 + w, d ) ) ); }`]]);
    }
// --- Book spines: each block of the shelves (tools/blender/penthouse/salon.py bookcase) told apart into books of 2 to 5 cm, round backs, bands and titles in gold ---
function laPhBooks(W) {
      const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.62, metalness: 0 });
      Object.assign(m.userData, { finish: 'books', keepLook: true, lookWear: true, lookWeather: 'none (indoors)' });
      return laPhPatch(W, m, 'books', 'float phBook( float a ) { return fract( sin( a * 12.9898 ) * 43758.5453 ); }\n', [['#include <color_fragment>', `#include <color_fragment>
	if ( abs( normalize( vPhN ).x ) > 0.5 ) { float z = vPh.z / 0.068, c = floor( z ), f = fract( z ), cut = 0.36 + 0.3 * phBook( c + floor( vPh.y / 0.4033 ) * 31.0 ), up = mod( vPh.y - ( vPh.y > 3.8 ? 4.62 : 0.82 ), 0.4033 );
		bool right = f > cut; float id = c * 2.0 + ( right ? 1.0 : 0.0 ) + floor( ( vPh.y - 0.82 ) / 0.4033 ) * 57.0, u = right ? ( f - cut ) / ( 1.0 - cut ) : f / cut, a = phBook( id ), b = phBook( id + 0.37 ), wz = fwidth( vPh.z ) / 0.03, fine = 1.0 - smoothstep( 0.15, 0.6, wz );
		vec3 own = diffuseColor.rgb * ( 1.1 + 1.3 * a ); own = mix( own, own.brg * vec3( 1.0, 0.8, 0.75 ), step( 0.72, b ) * 0.5 );
		float back_ = 1.0 - 0.75 * pow( abs( u * 2.0 - 1.0 ), 5.0 ), tall = 0.235 + 0.085 * phBook( id + 0.71 );
		float gold = step( abs( up - 0.030 ), 0.0022 ) + step( abs( up - 0.038 ), 0.0012 ) + step( abs( up - tall + 0.028 ), 0.0022 ) + ( a > 0.45 ? step( abs( up - tall * 0.66 ), 0.024 ) * step( 0.22, u ) * step( u, 0.78 ) * step( 0.45, fract( up / 0.0085 ) ) * step( 0.25, phBook( floor( up / 0.0085 ) + id + floor( u * 7.0 ) * 0.13 ) ) : 0.0 );
		own = mix( own, vec3( 0.55, 0.36, 0.12 ), min( 1.0, gold ) * 0.75 * fine ) * mix( 0.86, back_, fine ); if ( up > tall ) own = mix( own, vec3( 0.012, 0.008, 0.006 ), 0.92 );
		diffuseColor.rgb = own; }`]]);
    }
// A picture of ours at its real size, the same at every level; look: colour, roughness and so on
function laPhPhoto(name, wide, look, finish) {
      const t = new THREE.TextureLoader().load(`assets/textures/blender/${name}_diff_1k.webp`); t.anisotropy = 8; if (typeof keloPictureTexture === 'function') keloPictureTexture(t);
      t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
      const m = new THREE.MeshStandardMaterial({ color: 0xffffff, map: t, metalness: 0, ...look }); Object.assign(m.userData, { finish, keepLook: true, lookWear: true, lookWeather: 'none (indoors)', laTile: wide * LA_U }); return m;
    }
