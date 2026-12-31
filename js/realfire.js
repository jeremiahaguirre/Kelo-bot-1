// Kelo-bot-1 — js/realfire.js
// Loaded before pastimes.js and itemuse.js. A wood fire that burns (BUG-776): the campfire by his house and the little one he lays on the beach.
// (Both were three orange cones, one inside the other.) Flames: a small box of air looked through in 6 or 14 steps, tongues of noise running up in it, pale at
// their heart, orange, red at the tips, never twice the same. Over them a few sparks and thin smoke, all in one drawing. Two draws in all, no lamp of its own
// (one lamp more would have every shader made anew), nothing drawn while it is out. Everything in metres; the group is 1.6 units a metre.
const REAL_FIRE = { sparks: 12, smoke: 7, up: 1.9, unit: 1.6 };
const REAL_FIRE_VERT = 'varying vec3 vAt; varying vec3 vEye;\nvoid main() { vAt = position; vEye = ( inverse( modelMatrix ) * vec4( cameraPosition, 1.0 ) ).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }';
const REAL_FIRE_FRAG = `varying vec3 vAt; varying vec3 vEye;
uniform vec3 size; uniform vec2 fire; uniform float now; uniform float burn; uniform float steps; uniform sampler2D air;
vec2 heat( vec3 p ) { // how thick the flame is at a place, and how hot (metres; y from the coals)
	float h = fire.y * ( 0.35 + 0.65 * burn ), u = p.y / h; if ( u < 0.0 || u > 1.3 ) return vec2( 0.0 );
	vec4 slow = texture2D( air, vec2( p.x * 0.55 + p.z * 0.35, p.y * 0.40 - now * 0.23 ) ), fast = texture2D( air, vec2( p.z * 0.95 - p.x * 1.05 + 0.31, p.y * 0.70 - now * 0.52 ) );
	p.xz += ( ( slow.rg - 0.5 ) * 0.42 + ( fast.rg - 0.5 ) * 0.20 ) * u * fire.x * 2.6;             // (they sway, the more the higher)
	float tongue = texture2D( air, vec2( p.x * 0.95 + now * 0.05, p.z * 0.95 - now * 0.037 ) ).g, wide = fire.x * ( 1.0 - 0.62 * clamp( u, 0.0, 1.0 ) ) * ( 0.80 + 0.35 * fast.b );
	float edge = 1.0 - length( p.xz ) / wide, tall = 0.42 + 0.78 * smoothstep( 0.28, 0.70, tongue ), top = 1.0 - smoothstep( tall * 0.55, tall, u );
	float d = smoothstep( 0.0, 0.5, edge ) * top * smoothstep( 0.0, 0.07, u ) * ( 0.45 + 0.9 * smoothstep( 0.32, 0.62, fast.g ) );
	return vec2( d, clamp( edge * 1.25 + 0.42 - u / tall * 0.85, 0.0, 1.0 ) ); }
void main() {
	vec3 dir = normalize( vAt - vEye ), inv = 1.0 / ( dir + vec3( 1e-5 ) ), a = ( vec3( - size.x, 0.0, - size.x ) - vEye ) * inv, b = ( vec3( size.x, size.y, size.x ) - vEye ) * inv, lo = min( a, b ), hi = max( a, b );
	float t0 = max( 0.0, max( lo.x, max( lo.y, lo.z ) ) ), t1 = min( hi.x, min( hi.y, hi.z ) ), s = ( t1 - t0 ) / steps, dith = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ); vec3 sum = vec3( 0.0 ); float through = 1.0;
	for ( int i = 0; i < 14; i ++ ) { if ( float( i ) >= steps ) break; vec2 f = heat( vEye + dir * ( t0 + s * ( float( i ) + 0.4 + 0.2 * dith ) ) ); if ( f.x <= 0.0 ) continue;
		vec3 c = mix( vec3( 0.62, 0.07, 0.01 ), vec3( 1.0, 0.33, 0.04 ), smoothstep( 0.0, 0.45, f.y ) ); c = mix( c, vec3( 1.0, 0.74, 0.30 ), smoothstep( 0.5, 1.0, f.y ) );
		float k = 1.0 - exp( - f.x * s * 9.0 ); sum += through * c * k * 1.15; through *= 1.0 - k * 0.72; }
	if ( through > 0.995 ) discard;
	gl_FragColor = vec4( sum, 1.0 - through ) * min( 1.0, burn * 1.6 );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`;
// Sparks and smoke: small squares turned to the eye, each on its own way up (seed: where in its round, its turn, spark or smoke, its size)
const REAL_FIRE_UP_VERT = `attribute vec4 seed; uniform float now; uniform float burn; uniform float up; uniform vec2 fire; varying vec2 vUv; varying vec4 vC; varying float vSoft;
void main() { vUv = uv * 2.0 - 1.0; float smoke = seed.z, u = fract( now * mix( 0.42, 0.15, smoke ) * ( 0.75 + 0.5 * seed.w ) + seed.x ), w = seed.y + u * mix( 5.0, 1.3, smoke ) + seed.x * 6.0, out_ = fire.x * mix( 0.35 + 0.9 * u, 0.15 + 0.75 * u, smoke );
	vec3 p = vec3( cos( w ) * out_ + 0.16 * u * u * smoke, fire.y * mix( 0.35, 0.95, smoke ) + u * up * mix( 0.55 + 0.35 * seed.w, 1.0, smoke ), sin( w ) * out_ );
	float r = mix( 0.0028 + 0.0022 * seed.w, 0.07 + 0.26 * u, smoke ), fade = smoothstep( 0.0, 0.18, u ) * ( 1.0 - smoothstep( mix( 0.55, 0.35, smoke ), 1.0, u ) );
	vC = mix( vec4( mix( vec3( 1.0, 0.40, 0.07 ), vec3( 0.8, 0.12, 0.01 ), u ), 0.35 ), vec4( mix( vec3( 0.24, 0.13, 0.07 ), vec3( 0.05, 0.05, 0.055 ), smoothstep( 0.0, 0.35, u ) ), 1.0 ) * 0.09, smoke ) * fade * burn; vSoft = smoke;
	vec4 at = modelViewMatrix * vec4( p, 1.0 ); at.xy += position.xy * vec2( 1.0, mix( 2.4, 1.0, smoke ) ) * r * length( modelMatrix[ 0 ].xyz ) * 2.0; gl_Position = projectionMatrix * at; }`;
const REAL_FIRE_UP_FRAG = `varying vec2 vUv; varying vec4 vC; varying float vSoft;
void main() { float d = 1.0 - length( vUv ); if ( d <= 0.0 ) discard; gl_FragColor = vC * mix( smoothstep( 0.0, 0.5, d ), d * d * d * ( 2.0 - d ), vSoft );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`;
// wide: the flames' half width over the coals, tall: how high they reach (metres). Gives its group; .userData.burn( k, t ): how much of it burns (0 out, 1 all), t in seconds
function realFire(wide = 0.2, tall = 0.62) {
      const g = new THREE.Group(), now = { value: 0 }, burn = { value: 0 }, fire = { value: new THREE.Vector2(wide, tall) }, n = REAL_FIRE.sparks + REAL_FIRE.smoke, S = new THREE.Vector3(wide * 1.45, tall * 1.2, wide * 1.45);
      const premul = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
      const flame = new THREE.Mesh(new THREE.BoxGeometry(S.x * 2, S.y, S.z * 2).translate(0, S.y / 2, 0), new THREE.ShaderMaterial({ ...premul, vertexShader: REAL_FIRE_VERT, fragmentShader: REAL_FIRE_FRAG, uniforms: { size: { value: S }, fire, now, burn, steps: { value: 14 }, air: { value: typeof floorSpots === 'function' ? floorSpots() : null } } }));
      const sq = new THREE.PlaneGeometry(1, 1), geo = new THREE.InstancedBufferGeometry(), seed = new Float32Array(n * 4); let s = 77; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      geo.index = sq.index; geo.setAttribute('position', sq.attributes.position); geo.setAttribute('uv', sq.attributes.uv); geo.instanceCount = n;
      for (let i = 0; i < n; i++) { const smoke = i < REAL_FIRE.smoke; seed.set([smoke ? i / REAL_FIRE.smoke : rnd(), rnd() * 6.28, smoke ? 1 : 0, rnd()], i * 4); }   // (the smoke first: the sparks show before it)
      geo.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4)); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, (tall + REAL_FIRE.up) / 2, 0), (tall + REAL_FIRE.up) / 2 + 0.3);
      const rise = new THREE.Mesh(geo, new THREE.ShaderMaterial({ ...premul, vertexShader: REAL_FIRE_UP_VERT, fragmentShader: REAL_FIRE_UP_FRAG, uniforms: { fire, now, burn, up: { value: REAL_FIRE.up } } }));
      flame.name = 'fire: flames'; rise.name = 'fire: sparks and smoke'; flame.renderOrder = 1; rise.renderOrder = 2; g.name = 'fire'; g.scale.setScalar(REAL_FIRE.unit); g.visible = false;
      for (const o of [flame, rise]) { o.castShadow = o.receiveShadow = false; Object.assign(o.userData, { noShadow: true, solidPass: 'fire', fcamKeep: true, realModel: true }); g.add(o); }
      g.userData.burn = (k, t) => { g.visible = k > 0.01; if (!g.visible) return; now.value = t % 3600; burn.value = k; flame.material.uniforms.steps.value = typeof graphics !== 'function' || graphics().normalDetail ? 14 : 6; rise.visible = !(typeof window !== 'undefined' && window.keloReducedMotion); };
      return g;
    }
// How bright a wood fire's light is just now, round 1: slow breathing, quick flicker, now and then a dip
function realFireFlicker(t) { return 1 + 0.10 * Math.sin(t * 5.3) * Math.sin(t * 1.7 + 1) + 0.07 * Math.sin(t * 13.1 + 2) + 0.05 * Math.sin(t * 23.7) * Math.sin(t * 3.1) - 0.12 * Math.max(0, Math.sin(t * 2.3) * Math.sin(t * 7.9 + 1)) ; }
