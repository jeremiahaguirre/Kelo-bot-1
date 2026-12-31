// Kelo-bot-1 — js/look.js
// Loaded right after realism.js. The "richer stylized" look in one place:
//   - LOOK: every tunable number of the look (light, shadows, mist, grading, bloom, light shafts, cloud
//     shadows, ground blending, contact shadows, grass, life). Retune here; nothing else hard-codes them.
//   - the Graphics levels shown as Low / Medium / High (saved keys stay fast / balanced / high, so old
//     settings keep working), what each level turns on, and a quick benchmark that picks one the first
//     time the game runs on a device (saved on that device)
//   - height fog: low valley mist that thickens in the morning and evening (patched into three.js's
//     fog chunk, so every material gets it with no extra pass)
//   - the final picture pass (Medium and High): colour grading by time of day, gentle vignette, light
//     shafts from a low sun (High), and the bloom settings
//   - the ground: grass, dirt, rock and sand blended by slope, height and noise; wet sand at the
//     waterline; drifting cloud shadows
//   - softer shadows (blur radius per level) and a warmer golden hour
// Everything is drawing only: no gameplay state is read or written except what the look needs.

// --- 1. The look config ------------------------------------------------------------------------------
const LOOK = {
  // Sun colour when it is low: multiplied into the sun colour realism.js works out (golden hour)
  dark: { hemi: 0.24, exposure: 0.35 },   // night with no moon yet, or a low one
  golden: { sun: [1.06, 0.9, 0.72], hemiWarm: [1.08, 0.96, 0.84], exposureLift: 0.14 },
  // Shadows: blur radius (PCF soft) per level, and how dark shade may get (the hemisphere light floor)
  // (three.js r128's PCF filter spreads its 9 taps by this radius; its 'PCF soft' filter ignores radius)
  shadow: { radius: { high: 2.6, balanced: 2.0, fast: 1 }, hemiFloor: 0.03 },
  // Valley mist: thicker low down. density is per unit of distance; falloff per unit of height above base
  mist: { base: -0.2, falloff: 0.42, day: 0.0004, dawn: 0.008, dusk: 0.0035, night: 0.004, rain: 0.006, max: 0.3 },   // (visual 2026: a crisp day; mornings and rain keep their mist)
  // The map's edge: whatever the haze, everything fades fully into the sky over the last stretch before the far plane
  edgeFade: { from: 1750, to: 2350 },
  // Colour grading (display space). Tints are multipliers; split toning adds to shadows/highlights.
  grade: {
    contrast: 1.11, toe: 0.2, saturation: 1.15, vignette: 0.22,
    day: { tint: [1.0, 1.0, 0.985], shadows: [-0.006, 0.0, 0.012], highlights: [0.012, 0.006, -0.008] },
    dusk: { tint: [1.1, 0.99, 0.84], shadows: [0.01, -0.004, 0.02], highlights: [0.03, 0.01, -0.02] },
    night: { tint: [0.95, 1.0, 1.12], shadows: [0.012, 0.018, 0.04], highlights: [0.0, 0.0, 0.0] }, nightContrast: 0.98
  },
  bloom: { strength: 0.28, radius: 0.52, threshold: 0.84, nightStrength: 0.44 },
  // Light shafts from the sun when it is low (High): screen-space rays from the bright sky
  shafts: { strength: 0.42, samples: 24, decay: 0.955, threshold: 0.8, length: 0.55 },
  // Shadows of the clouds drifting over the ground
  cloudShadow: { strength: 0.2, scale: 0.011, speed: 0.9 },
  // Ground blending
  ground: { noiseScale: 0.09, dirtPatches: 0.22, rockByHeight: [2.0, 4.5], shoreSand: 0.32, wetSand: 0.35, rockNScale: 0.11, rockNStrength: 1.05, groundNScale: 0.55, groundNStrength: 0.58 },
  // Contact shadows under buildings, trees, rocks and props
  contact: { strength: 0.5, treeR: 1.25, buildingPad: 0.7 },
  // Grass and flowers near the camera
  grass: { innerCell: 0.42, outerCell: 0.8, innerR: 9, flowerChance: 0.07 },
  // Particles in the air (dust, pollen, leaves, snowflakes are separate in weather.js)
  air: { radius: 22, height: 9 },
  // Town life
  // homeTown false: the owner wants no townspeople or town cars on the home map (the Kenney people are kept
  // for the LA expansion; nothing loads them here)
  life: { people: 5, carsParked: 3, homeTown: false }
};
// Ambient occlusion (N8AO, Medium and High): soft contact darkening in corners, under eaves, between
// boards, where the ground meets walls and trees. radius is in world units (1 unit = 0.625 m).
// Sunlight scattered by the air (Medium and High, from the depth buffer): a warm glow in the haze
// around the sun. day / low = strength with a high / low sun; density per unit of distance.
LOOK.scatter = { day: 0.35, low: 1.9, density: 0.00035 };   // (visual 2026: aerial perspective on the far hills only)
// Water reflections (Medium, High): steps and growth of the reflected ray's march, how much the ripples
// bend the reflection, and how strong it is looking straight down (fresnel adds more toward the horizon)
LOOK.water = { ssrSteps: 24, ssrGrow: 1.3, ssrRipple: 0.045, ssrBase: 0.22, strength: { high: 1, balanced: 0.85 } };
// Window glass glows warm after dusk (colour is sRGB, glow is the emissive intensity at night)
LOOK.windows = { colour: [1.0, 0.72, 0.38], glow: 1.05 };
// Kelo-1's rim of sky light (strength, and how tight it hugs his edges)
LOOK.kelo = { rim: 0.42, rimPower: 2.85 };
// Weathered walls: grime near the ground (strength, height in the building's own units) and rain streaks
LOOK.weather = { grime: 0.3, grimeH: 0.9, streaks: 0.07 };
// Items: fine wear on surfaces that have no texture of their own (relief strength of the scuffs)
LOOK.items = { wear: true, bump: 0.006 };
// Photo-scanned finishes (Poly Haven, CC0; Medium/High): set, repeats per UV unit, relief strength,
// metalness, the set's average sRGB colour (the material's own colour tints relative to it)
LOOK.cc0 = {
  brick: { set: 'red_brick_03', metres: 1, repeat: 0.6, normal: 1.0, mean: [0.416, 0.328, 0.294] },
  plaster: { set: 'plastered_wall', metres: 2, repeat: 0.5, normal: 0.8, mean: [0.689, 0.661, 0.613] },
  metalroof: { set: 'corrugated_iron', metres: 1.12, repeat: 0.7, normal: 1.0, metal: 0.55, mean: [0.666, 0.702, 0.684] },
  shingles: { set: 'roof_slates_03', metres: 3, repeat: 0.6, normal: 1.0, mean: [0.442, 0.433, 0.407] },
  concretefloor: { set: 'concrete_floor_worn_001', metres: 3, repeat: 0.4, normal: 0.7, mean: [0.336, 0.341, 0.329] }
};
// Clouds in the sky dome (three's Sky shader clouds; the game's own cloud puffs stay too)
LOOK.skyClouds = { coverage: 0.34, overcast: 0.5, density: 0.45, scale: 0.00022, elevation: 0.55 };
LOOK.ao = { radius: 1.3, falloff: 1.0, intensity: 2.0,
  high: { mode: 'Medium', halfRes: false }, balanced: { mode: 'Performance', halfRes: true } };

// What each level turns on (merged into realism.js's GRAPHICS_LEVELS). Labels are what Settings shows.
(function lookLevels() {
      Object.assign(GRAPHICS_LEVELS.high, { label: 'High', ao: true, skyClouds: true, waterSSR: true, grade: true, shafts: true, bloom: true, mist: true, cloudShadows: true, groundBlend: 2, contactShadows: true, grassRadius: 24, flowers: true, airParticles: 260, townLife: 2, smoke: true, flags: true, normalDetail: true });
      Object.assign(GRAPHICS_LEVELS.balanced, { label: 'Medium', ao: true, skyClouds: true, waterSSR: true, grade: true, shafts: false, bloom: true, mist: true, cloudShadows: true, groundBlend: 1, contactShadows: true, grassRadius: 15, flowers: true, airParticles: 140, townLife: 2, smoke: true, flags: true, normalDetail: true });
      Object.assign(GRAPHICS_LEVELS.fast, { label: 'Low', ao: false, grade: false, shafts: false, bloom: false, mist: true, cloudShadows: true, groundBlend: 0, contactShadows: true, grassRadius: 7, flowers: false, airParticles: 0, townLife: 1, smoke: true, flags: true, normalDetail: false });
    })();

// --- 2. The quick benchmark: pick a level the first time on a device ------------------------------
// Runs once (no saved choice and no earlier automatic pick): times 70 frames on Medium a few seconds
// after the world is ready, steps to High if there is room and back if High is slow, or to Low.
const LOOK_BENCH_KEY = 'kelo-graphics-bench';
const lookBench = { running: false };
function lookShouldBenchmark() {
      if (typeof graphicsChosen !== 'undefined' && graphicsChosen) return false;
      try {
        if (localStorage.getItem(GRAPHICS_KEY) || localStorage.getItem(GRAPHICS_KEY + '-auto') || localStorage.getItem(LOOK_BENCH_KEY)) return false;
      } catch (e) { return false; }
      return true;
    }
function lookTimeFrames(n) {
      return new Promise(res => {
        const ts = [];
        let last = 0;
        const step = (t) => {
          if (document.hidden) { last = 0; requestAnimationFrame(step); return; }
          if (last) ts.push(t - last);
          last = t;
          if (ts.length >= n) { ts.sort((a, b) => a - b); res(ts[Math.floor(ts.length * 0.6)]); return; }
          requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    }
async function lookRunBenchmark() {
      if (lookBench.running || !lookShouldBenchmark()) return;
      lookBench.running = true;
      const phone = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
      let pick = graphicsLevel;
      try {
        if (graphicsLevel !== 'balanced' && !phone) setGraphicsLevel('balanced', false);
        await lookTimeFrames(20); // the switch settles (shaders, shadow map)
        const med = await lookTimeFrames(70);
        lookBench.medium = med;
        if (med > 30) pick = 'fast';
        else if (med < 19 && !phone) {
          setGraphicsLevel('high', false);
          await lookTimeFrames(25);
          const hi = await lookTimeFrames(70);
          lookBench.high = hi;
          pick = hi < 24 ? 'high' : 'balanced';
        } else pick = phone ? graphicsLevel : 'balanced';
      } catch (e) { pick = graphicsLevel; }
      lookBench.running = false;
      lookBench.pick = pick;
      if (typeof graphicsChosen !== 'undefined' && graphicsChosen) return; // the visitor picked meanwhile
      setGraphicsLevel(pick, false);
      try { localStorage.setItem(LOOK_BENCH_KEY, JSON.stringify({ at: Date.now(), medium: lookBench.medium, high: lookBench.high || null, pick })); } catch (e) {}
    }
// Starts from the world's first frames (finishRealisticWorld runs at the end of initDiorama3D)
(function lookHookFinish() {
      const orig = finishRealisticWorld;
      finishRealisticWorld = function () {
        orig.apply(this, arguments);
        lookAfterWorldReady();
        if (lookShouldBenchmark()) setTimeout(lookRunBenchmark, 5000);
      };
    })();

// --- 3. Height fog: valley mist -----------------------------------------------------------------------
// three.js r187 only has distance fog (using vFogDepth). The fog chunks are replaced with ones that also know the height
// of each pixel (from mvPosition, so points and sprites work too) and add low mist. The mist's density
// travels in fogFar: scene.fog is flagged isFog as well as isFogExp2, so three.js uploads fogNear and
// fogFar; fogNear carries the usual density (lookSyncFog copies it each frame).
const LOOK_FOG_OK = (function lookPatchFog() {
      const C = THREE.ShaderChunk;
      if (!/v?[fF]ogDepth = - mvPosition\.z/.test(C.fog_vertex || '') || !/fogDensity \* fogDensity \* v?[fF]ogDepth/.test(C.fog_fragment || '')) return false;
      C.fog_pars_vertex = '#ifdef USE_FOG\n\tvarying float vFogDepth;\n\tvarying float keloFogY;\n#endif';
      C.fog_vertex = '#ifdef USE_FOG\n\tvFogDepth = - mvPosition.z;\n\tkeloFogY = ( ( mvPosition.xyz - viewMatrix[ 3 ].xyz ) * mat3( viewMatrix ) ).y;\n#endif';
      C.fog_pars_fragment = '#ifdef USE_FOG\n\tuniform vec3 fogColor;\n\tvarying float vFogDepth;\n\tvarying float keloFogY;\n\tuniform float fogNear;\n\tuniform float fogFar;\n#endif';
      C.fog_fragment = `#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogNear * fogNear * vFogDepth * vFogDepth );
		// valley mist: thick near the lake and the valley floor, thinning with height
		float keloMistH = exp( - max( keloFogY - ${LOOK.mist.base.toFixed(3)}, 0.0 ) * ${LOOK.mist.falloff.toFixed(3)} );
		float keloMist = ( 1.0 - exp( - fogFar * vFogDepth ) ) * keloMistH * ${LOOK.mist.max.toFixed(3)};
		fogFactor = 1.0 - ( 1.0 - fogFactor ) * ( 1.0 - keloMist );
		fogFactor = max( fogFactor, smoothstep( ${LOOK.edgeFade.from.toFixed(1)}, ${LOOK.edgeFade.to.toFixed(1)}, vFogDepth ) );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`;
      return true;
    })();
// A bump-mapped face seen exactly edge-on (the 1 cm side of a painted road line) gives three.js's perturbNormalArb a
// zero vector to normalise: the pixel is NaN, and the bloom spread it into a white glare over half the picture. Such a
// pixel keeps its plain normal. (tests/bump-glare.test.js fails if a three.js update changes the line)
const LOOK_BUMP_OK = (function lookPatchBump() {
      const C = THREE.ShaderChunk, line = 'return normalize( abs( fDet ) * surf_norm - vGrad );';
      if (!(C.bumpmap_pars_fragment || '').includes(line)) return false;
      C.bumpmap_pars_fragment = C.bumpmap_pars_fragment.replace(line, 'vec3 keloN = abs( fDet ) * surf_norm - vGrad;\n\t\treturn dot( keloN, keloN ) > 0.0 ? normalize( keloN ) : surf_norm;');
      return true;
    })();
// A pale shadow (js/realism.js shadowSoftness: a low sun, the moon) is pale only where it is thrown from far off, 24 to 60 units: a palm's
// across the square, a hill's. A room's own roof and walls keep all of it out, wherever the lens stands (paled everywhere, the moon shone
// into every dark room looked into). The light's depth goes over 319 units (its camera's near 1, far 320). Asked only in such a shadow
const LOOK_SHADOW_FAR = `if ( shadowIntensity < 1.0 && shadow < 1.0 ) {
				float off = 3.0 - textureLod( shadowMap, vec3( shadowCoord.xy, shadowCoord.z - 0.075 ), 0.0 ) - textureLod( shadowMap, vec3( shadowCoord.xy, shadowCoord.z - 0.125 ), 0.0 ) - textureLod( shadowMap, vec3( shadowCoord.xy, shadowCoord.z - 0.19 ), 0.0 );
				shadowIntensity = mix( 1.0, shadowIntensity, off / 3.0 );
			}
			`;
// The sun's shadow edge: three.js turns its five samples by chance from pixel to pixel. Where the sun only grazes a side the edge is
// stretched over many pixels, and that showed as a grainy, ragged border (BUG-339). The same five for every pixel: each is already
// the mean of four texels, and they lie close enough together to run into one another.
const LOOK_SHADOW_OK = (function lookPatchShadowGrain() {
      const C = THREE.ShaderChunk, line = 'float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;', S = C.shadowmap_pars_fragment || '', i = S.indexOf('float getShadow('), j = S.indexOf(line, i);
      if (i < 0 || j < 0) return false;
      const end = 'return mix( 1.0, shadow, shadowIntensity );', k = S.indexOf(end, j);
      C.shadowmap_pars_fragment = S.slice(0, j) + 'const float phi = 0.45;' + (k < 0 ? S.slice(j + line.length) : S.slice(j + line.length, k) + LOOK_SHADOW_FAR + S.slice(k));
      return true;
    })();
let lookMistShown = 0;
function lookSyncFog(dt) {
      const f = scene && scene.fog;
      if (!f || !LOOK_FOG_OK || !f.isFogExp2) return;
      f.isFog = true; // so three.js uploads near/far (see above)
      const s = SKY_STATE, M = LOOK.mist, q = graphics();
      let want = 0;
      if (q.mist) {
        // morning mist is the thickest; evening a little; a thin haze by day
        const morning = s.hour < 12 ? 1 : 0;
        want = M.day * s.day * (1 - s.dusk) + (morning ? M.dawn : M.dusk) * s.dusk + M.night * s.night + M.rain * (s.overcast || 0);
      }
      lookMistShown += (want - lookMistShown) * Math.min(1, (dt || 0.016) * 1.5);
      f.near = f.density;
      f.far = lookMistShown;
    }

// --- 4. Light: warmer golden hour, softer shadows -------------------------------------------------
(function lookHookSky() {
      const orig = applySkyForHour;
      applySkyForHour = function (hour, dayOfYear) {
        orig.apply(this, arguments);
        if (!sunLight || !hemiLight) return;
        const s = SKY_STATE, G = LOOK.golden, d = s.dusk * (1 - s.night);
        if (d > 0.001 && s.sinElev > -0.03) {
          sunLight.color.setRGB(sunLight.color.r * (1 + (G.sun[0] - 1) * d), sunLight.color.g * (1 + (G.sun[1] - 1) * d), sunLight.color.b * (1 + (G.sun[2] - 1) * d));
          hemiLight.color.setRGB(hemiLight.color.r * (1 + (G.hemiWarm[0] - 1) * d), hemiLight.color.g * (1 + (G.hemiWarm[1] - 1) * d), hemiLight.color.b * (1 + (G.hemiWarm[2] - 1) * d));
          renderer.toneMappingExposure += G.exposureLift * d;
        }
        hemiLight.intensity = Math.max(hemiLight.intensity, LOOK.shadow.hemiFloor);
        // (between the last of the dusk and a moon well up nothing lit the valley: at 21:30 he was a black shape on black grass)
        const dark = !(typeof laTrip !== 'undefined' && laTrip && laTrip.inLA) && s.sinElev < -0.03 ? Math.min(1, (-0.03 - s.sinElev) / 0.05) * (1 - Math.min(1, Math.max(0, (MOON_DIR.y - 0.08) / 0.4)) * s.night) : 0;
        if (dark > 0) { hemiLight.intensity += LOOK.dark.hemi * dark; renderer.toneMappingExposure += LOOK.dark.exposure * dark; }
        if (typeof laShadeSet === 'function') laShadeSet(s);
      };
      const origApply = applyGraphicsLevel;
      applyGraphicsLevel = function () {
        origApply.apply(this, arguments);
        if (sunLight) sunLight.shadow.radius = LOOK.shadow.radius[graphicsLevel] || 1;
        // softer edges come from the widened PCF taps, so every level uses the PCF filter
        if (renderer.shadowMap.type !== THREE.PCFShadowMap) { renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.needsUpdate = true; }
        if (typeof lookApplyLevelExtras === 'function') lookApplyLevelExtras();
      };
    })();

// --- 5. The final picture: grading, vignette, light shafts, bloom ----------------------------------
// (one full-screen pass: keep only finite colours)
const LOOK_SANITIZE_SHADER = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  // (bad: NaN, infinite, negative or beyond half-float range. Under 4x MSAA a ground tile's edge strip seen
  // almost edge-on can give a garbage sample, a bright dot along the tile seams; such a pixel takes the
  // average of its good neighbours, or black if it has none)
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
// (NaN and infinity read from the bits: all eight exponent bits set. isnan()/isinf() can be compiled away
// (ANGLE on Direct3D, the Windows app), and every comparison with a NaN is false, so they were no guard there)
bool keloNotFinite( vec4 c ) { uvec4 e = floatBitsToUint( c ) & 0x7f800000u; return any( equal( e, uvec4( 0x7f800000u ) ) ); }
bool keloBad( vec4 c ) { return keloNotFinite( c ) || any( lessThan( c.rgb, vec3( -0.001 ) ) ) || any( greaterThan( c.rgb, vec3( 60000.0 ) ) ); }
void main() {
	vec4 c = texture2D( tDiffuse, vUv );
	if ( !keloBad( c ) ) { gl_FragColor = c; return; }
	vec2 px = 1.0 / vec2( textureSize( tDiffuse, 0 ) );
	vec4 sum = vec4( 0.0 ); float n = 0.0;
	for ( int k = 0; k < 4; k++ ) {
		vec2 o = k == 0 ? vec2( px.x, 0.0 ) : k == 1 ? vec2( -px.x, 0.0 ) : k == 2 ? vec2( 0.0, px.y ) : vec2( 0.0, -px.y );
		vec4 q = texture2D( tDiffuse, vUv + o );
		if ( !keloBad( q ) ) { sum += q; n += 1.0; }
	}
	// (a clump of bad pixels: look one ring further out, on the diagonals two pixels away)
	if ( n == 0.0 ) for ( int k = 0; k < 4; k++ ) {
		vec2 o = vec2( k < 2 ? 2.0 : -2.0, ( k == 0 || k == 2 ) ? 2.0 : -2.0 ) * px;
		vec4 q = texture2D( tDiffuse, vUv + o );
		if ( !keloBad( q ) ) { sum += q; n += 1.0; }
	}
	gl_FragColor = n > 0.0 ? sum / n : vec4( 0.0, 0.0, 0.0, 1.0 );
}`
};
const LOOK_FINAL_SHADER = {
  uniforms: {
    tDiffuse: { value: null },
    gradeTint: { value: new THREE.Vector3(1, 1, 1) },
    gradeShadows: { value: new THREE.Vector3() },
    gradeHighlights: { value: new THREE.Vector3() },
    gradeContrast: { value: 1 }, gradeSaturation: { value: 1 }, gradeVignette: { value: 0 },
    shaftSun: { value: new THREE.Vector2(0.5, 0.5) }, shaftAmount: { value: 0 }, shaftColor: { value: new THREE.Vector3(1, 0.8, 0.55) },
    aspect: { value: 1 },
    tDepth: { value: null }, camNear: { value: 0.1 }, camFar: { value: 1000 },
    projInv: { value: new THREE.Matrix4() }, camWorld: { value: new THREE.Matrix4() },
    sunDirW: { value: new THREE.Vector3(0, 1, 0) }, scatterCol: { value: new THREE.Vector3() }, scatterDensity: { value: 0 }
  },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
uniform vec3 gradeTint; uniform vec3 gradeShadows; uniform vec3 gradeHighlights;
uniform float gradeContrast; uniform float gradeSaturation; uniform float gradeVignette;
uniform vec2 shaftSun; uniform float shaftAmount; uniform vec3 shaftColor; uniform float aspect;
#ifdef KELO_DEPTH
uniform sampler2D tDepth; uniform float camNear; uniform float camFar; uniform mat4 projInv; uniform mat4 camWorld;
uniform vec3 sunDirW; uniform vec3 scatterCol; uniform float scatterDensity;
#endif
vec3 keloSRGB( vec3 c ) { c = max( c, vec3( 0.0 ) ); return mix( c * 12.92, 1.055 * pow( c, vec3( 1.0 / 2.4 ) ) - 0.055, step( 0.0031308, c ) ); }
void main() {
	vec3 c = texture2D( tDiffuse, vUv ).rgb;
	#ifdef KELO_DEPTH
	{
		// Light scattered toward the eye by the air between it and what it sees: the haze glows warm
		// around the sun (strongest when it is low) and the far hills soften into it.
		float d = texture2D( tDepth, vUv ).x;
		vec4 vp = projInv * vec4( vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0 );
		vec3 vpos = vp.xyz / vp.w;
		float dist = d >= 0.99999 ? 4000.0 : length( vpos );
		vec3 rayW = normalize( mat3( camWorld ) * vpos );
		float mu = dot( rayW, sunDirW );
		// Henyey-Greenstein forward lobe plus a broad term
		float g = 0.76, hg = ( 1.0 - g * g ) / pow( 1.0 + g * g - 2.0 * g * mu, 1.5 ) * 0.0796;
		float amount = 1.0 - exp( - dist * scatterDensity );
		c += scatterCol * amount * ( hg + 0.04 );
	}
	#endif
	#ifdef TONE_MAPPING
	c = toneMapping( c );
	#endif
	#ifdef KELO_SHAFTS
	if ( shaftAmount > 0.002 ) {
		// march toward the sun on screen, adding up bright sky (geometry in between blocks it)
		vec2 dir = ( shaftSun - vUv ) * ( ${LOOK.shafts.length.toFixed(3)} / float( ${LOOK.shafts.samples} ) );
		// a different start along the ray for each pixel, so small bright specks don't print dotted copies
		vec2 p = vUv + dir * fract( sin( dot( gl_FragCoord.xy, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );
		float w = 1.0, acc = 0.0;
		for ( int i = 0; i < ${LOOK.shafts.samples}; i++ ) {
			p += dir;
			vec3 s = texture2D( tDiffuse, clamp( p, 0.001, 0.999 ) ).rgb;
			#ifdef TONE_MAPPING
			s = toneMapping( s );
			#endif
			// only the bright, pale sky counts (not lit rock or roofs)
			float sl = max( s.r, max( s.g, s.b ) ), sn = min( s.r, min( s.g, s.b ) );
			acc += smoothstep( ${LOOK.shafts.threshold.toFixed(3)}, 1.0, sl ) * smoothstep( 0.25, 0.6, sn / max( sl, 0.001 ) ) * w;
			w *= ${LOOK.shafts.decay.toFixed(3)};
		}
		vec2 dd = ( vUv - shaftSun ) * vec2( aspect, 1.0 );
		float fall = 1.0 - smoothstep( 0.1, 1.1, length( dd ) );
		c += shaftColor * acc / float( ${LOOK.shafts.samples} ) * shaftAmount * fall;
	}
	#endif
	vec3 s = keloSRGB( c );
	#ifdef KELO_GRADE
	float l = dot( s, vec3( 0.2126, 0.7152, 0.0722 ) );
	s = mix( vec3( l ), s, gradeSaturation );
	// (the contrast is a straight line down to a toe, as film has one: straight on it cut everything under 5 % to nothing, and a dark wall in the shade
	// by day, NetNode's or the Storehouse's, was a black hole over half the picture, BUG-688. At night the contrast is under 1 and cuts nothing)
	vec3 kc = ( s - 0.5 ) * gradeContrast + 0.5;
	float kt = ${LOOK.grade.toe.toFixed(3)}, kf = ( kt - 0.5 ) * gradeContrast + 0.5;
	s = gradeContrast > 1.0 ? mix( max( s, 0.0 ) * kf / kt, kc, step( kt, s ) ) : kc;
	s *= gradeTint;
	s += gradeShadows * ( 1.0 - smoothstep( 0.0, 0.55, l ) ) + gradeHighlights * smoothstep( 0.45, 1.0, l );
	vec2 v = ( vUv - 0.5 ) * vec2( aspect, 1.0 );
	s *= 1.0 - gradeVignette * smoothstep( 0.35, 1.05, length( v ) );
	#endif
	gl_FragColor = vec4( clamp( s, 0.0, 1.0 ), 1.0 );
}`
};
let lookFinalPass = null, lookAOPass = null;
// Replaces realism.js's setupPostProcessing: the composer is used when any of bloom, grading or shafts is on
(function lookHookPost() {
      setupPostProcessing = function () {
        if (postComposer) {
          postComposer.dispose();
          if (bloomPass) bloomPass.dispose();
          postComposer = bloomPass = lookFinalPass = lookAOPass = null;
          SKY_STATE.envKey = '';
        }
        const q = graphics();
        if (!q.waterSSR && typeof disposeLookPrev === 'function') disposeLookPrev();
        if (!renderer || !(q.bloom || q.grade || q.shafts) || !THREE.EffectComposer || !THREE.ShaderPass) {
          if (typeof disposeLookPrev === 'function') disposeLookPrev();
          if (typeof applyTimeOfDay === 'function' && skyMesh) applyTimeOfDay(); // back to the screen path's haze
          return;
        }
        renderer.getDrawingBufferSize(postSize);
        // linear HDR, 4x MSAA (three r187: WebGL2 only, samples on the target)
        // With N8AO the world is drawn into its own 4x target below, and these two buffers only ever get full-screen
        // passes: no edges to smooth and no depth to test, so 4x samples and depth there cost fill for the same picture
        const worldInComposer = !(q.ao && THREE.N8AOPass);
        const target = new THREE.WebGLRenderTarget(postSize.x, postSize.y, { type: THREE.HalfFloatType, samples: worldInComposer ? 4 : 0, depthBuffer: worldInComposer });
        postComposer = new THREE.EffectComposer(renderer, target);
        lookAOPass = null;
        if (q.ao && THREE.N8AOPass) {
          // N8AO draws the scene itself (in place of RenderPass) into our 4x MSAA target with a depth texture
          const A = LOOK.ao, L = LOOK.ao[graphicsLevel] || LOOK.ao.balanced;
          const ao = new THREE.N8AOPass(scene, camera, postSize.x, postSize.y);
          if (ao.beautyRenderTarget) ao.beautyRenderTarget.dispose();
          const beauty = new THREE.WebGLRenderTarget(postSize.x, postSize.y, { type: THREE.HalfFloatType, samples: 4 });
          beauty.depthTexture = new THREE.DepthTexture(postSize.x, postSize.y, THREE.UnsignedIntType);
          beauty.depthTexture.format = THREE.DepthFormat;
          ao.beautyRenderTarget = beauty;
          const c = ao.configuration;
          c.transparencyAware = false; // no second draw of the see-through things (water, glass)
          c.gammaCorrection = false;   // linear HDR in, tone mapped later in the final pass
          ao.setQualityMode(L.mode);
          c.halfRes = !!L.halfRes;
          c.aoRadius = A.radius; c.distanceFalloff = A.falloff; c.intensity = A.intensity;
          c.color = new THREE.Color(0, 0, 0);
          lookAOPass = ao;
          postComposer.addPass(ao);
        } else postComposer.addPass(new THREE.RenderPass(scene, camera));
        // A guard: any pixel that comes out as NaN or infinity (a degenerate normal somewhere) is made black here,
        // before the bloom's blur could spread it over the whole frame
        postComposer.addPass(new THREE.ShaderPass(LOOK_SANITIZE_SHADER));
        if (q.bloom && THREE.UnrealBloomPass) {
          const B = LOOK.bloom;
          // bloom sees linear light before tone mapping, so its threshold is the HDR one from js/lighting.js
          const thr = (typeof KELO_LIGHTING !== 'undefined' && KELO_LIGHTING.bloom) ? KELO_LIGHTING.bloom.threshold : B.threshold;
          bloomPass = new THREE.UnrealBloomPass(new THREE.Vector2(postSize.x / 2, postSize.y / 2), B.strength, B.radius, thr);
          postComposer.addPass(bloomPass);
        }
        const final = new THREE.ShaderPass(LOOK_FINAL_SHADER);
        final.material.defines = {};
        if (q.grade) final.material.defines.KELO_GRADE = '';
        if (q.shafts) final.material.defines.KELO_SHAFTS = '';
        if (lookAOPass && lookAOPass.beautyRenderTarget.depthTexture) {
          final.material.defines.KELO_DEPTH = '';
          final.material.uniforms.tDepth.value = lookAOPass.beautyRenderTarget.depthTexture;
        }
        final.material.needsUpdate = true;
        lookFinalPass = final;
        postComposer.addPass(final);
        resizePostProcessing();
        if (typeof applyTimeOfDay === 'function') applyTimeOfDay(); // the haze density depends on the path
      };
    })();

const lookSunScreen = new THREE.Vector3(), lookCamDir = new THREE.Vector3();
const lookMix3 = (out, a, b, t) => out.set(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
function lookUpdateFinal() {
      if (!lookFinalPass) return;
      const u = lookFinalPass.material.uniforms, s = SKY_STATE, G = LOOK.grade;
      const dusk = Math.min(1, s.dusk * 1.2), night = s.night;
      // day → dusk → night
      lookMix3(u.gradeTint.value, G.day.tint, G.dusk.tint, dusk);
      lookMix3(u.gradeShadows.value, G.day.shadows, G.dusk.shadows, dusk);
      lookMix3(u.gradeHighlights.value, G.day.highlights, G.dusk.highlights, dusk);
      if (night > 0) {
        u.gradeTint.value.lerp(lookSunScreen.set(G.night.tint[0], G.night.tint[1], G.night.tint[2]), night);
        u.gradeShadows.value.lerp(lookSunScreen.set(G.night.shadows[0], G.night.shadows[1], G.night.shadows[2]), night);
        u.gradeHighlights.value.lerp(lookSunScreen.set(0, 0, 0), night);
      }
      // at night less contrast and a little lift in the shadows, so the dark town stays readable
      u.gradeContrast.value = G.contrast + (G.nightContrast - G.contrast) * night;
      u.gradeSaturation.value = G.saturation * (1 - 0.25 * (s.overcast || 0));
      u.gradeVignette.value = G.vignette;
      const el = renderer.domElement;
      u.aspect.value = (el.clientWidth || 1) / (el.clientHeight || 1);
      // Shafts: only with a low sun in front of the camera, fading out as it climbs
      let amt = 0;
      if (graphics().shafts && s.dusk > 0.02 && s.sinElev > -0.04) {
        camera.getWorldDirection(lookCamDir);
        const facing = lookCamDir.dot(s.sunDir);
        if (facing > 0.1) {
          lookSunScreen.copy(camera.position).addScaledVector(s.sunDir, 500).project(camera);
          u.shaftSun.value.set(lookSunScreen.x * 0.5 + 0.5, lookSunScreen.y * 0.5 + 0.5);
          // (and only while the sun is really low: by late morning they washed a milky streak over the valley)
          const lowSun = Math.min(1, Math.max(0, (0.42 - s.sinElev) / 0.22));
          amt = LOOK.shafts.strength * s.dusk * lowSun * Math.min(1, (facing - 0.1) * 2.5) * (1 - (s.overcast || 0));
        }
      }
      u.shaftAmount.value = amt;
      if (u.tDepth.value) {
        u.projInv.value.copy(camera.projectionMatrixInverse);
        u.camWorld.value.copy(camera.matrixWorld);
        u.sunDirW.value.copy(s.sunDir);
        const S = LOOK.scatter, low = Math.max(0, 1 - Math.max(0, s.sinElev) * 2.2), up = s.sinElev > -0.06 ? 1 : 0;
        const k = up * (S.day + (S.low - S.day) * low) * (1 - 0.7 * (s.overcast || 0)) * (1 - night);
        u.scatterCol.value.set(sunLight.color.r * k, sunLight.color.g * k, sunLight.color.b * k);
        u.scatterDensity.value = S.density;
      }
      u.shaftColor.value.set(sunLight.color.r, sunLight.color.g * 0.92, sunLight.color.b * 0.8);
      if (bloomPass) bloomPass.strength = LOOK.bloom.strength + (LOOK.bloom.nightStrength - LOOK.bloom.strength) * night;
    }

// --- 6. The ground: blended surfaces, wet sand, cloud shadows ------------------------------------
// Adds to realism.js's terrain shader (it already picks grass/dirt/rock/sand/snow from the ground's own
// colour and turns steep ground rocky). Here: noisy edges between surfaces, dirt patches in the meadow,
// scree and rock with height, sand along the lake by height, darker wet sand at the waterline, and
// soft shadows of the clouds drifting by.
const LOOK_GROUND_U = { keloTime: { value: 0 }, keloCloudAmt: { value: 0 }, keloWind: { value: new THREE.Vector2(1, 0.3) },
  keloRockN: { value: null }, keloGroundN: { value: null }, keloSandN: { value: null },
  keloHMap: { value: null }, keloHBox: { value: new THREE.Vector4(-160, -220, 350, 330) }, keloSunW: { value: new THREE.Vector3(0, 1, 0) }, keloHShadow: { value: 0 } };
// Long shadows of the land itself (Medium, High): the ground's heights round the valley are baked once
// into a small texture, and the terrain shader looks toward the sun through it, so at golden hour the
// mountains shade the valley far past the sun's shadow map.
const LOOK_HMAP_N = 256;
function lookBakeHeights() {
      if (LOOK_GROUND_U.keloHMap.value || typeof getAnalyticalGroundHeight !== 'function') return;
      const B = LOOK_GROUND_U.keloHBox.value, N = LOOK_HMAP_N, data = new Uint16Array(N * N);
      let j = 0;
      const step = () => {
        const until = performance.now() + 8;
        for (; j < N && performance.now() < until; j++) {
          const z = B.y + (j + 0.5) / N * B.w;
          for (let i = 0; i < N; i++) data[j * N + i] = THREE.DataUtils.toHalfFloat(getAnalyticalGroundHeight(B.x + (i + 0.5) / N * B.z, z));
        }
        if (j < N) { setTimeout(step, 30); return; }
        const t = new THREE.DataTexture(data, N, N, THREE.RedFormat, THREE.HalfFloatType);
        t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
        LOOK_GROUND_U.keloHMap.value = t;
      };
      step();
    }
// The cliffs' rock is a photo-scanned rock face (Poly Haven rock_face_03, CC0): colour for every level,
// its relief map on Medium/High (below)
if (typeof TERRAIN_TEXTURE_FILES !== 'undefined') { TERRAIN_TEXTURE_FILES.rock = 'assets/textures/cc0/rock_face_03_diff_1k.webp'; TERRAIN_TEXTURE_MEANS.rock = [0.513, 0.412, 0.315]; }
// Relief maps for rock (wrapped round cliffs from three sides) and for bare ground: original tileable
// normal maps made for the game (assets/textures/terrain/rock_n.webp, ground_n.webp; scratch script in
// the qa results). Medium and High.
function lookTerrainNormals() {
      if (LOOK_GROUND_U.keloRockN.value) return;
      const L = new THREE.TextureLoader();
      ['keloRockN', 'keloGroundN', 'keloSandN'].forEach((k, i) => {
        const t = L.load(['assets/textures/cc0/rock_face_03_nor_gl_1k.webp', 'assets/textures/terrain/ground_n.webp', 'assets/textures/terrain/sand_n.webp'][i]);
        t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4;
        LOOK_GROUND_U[k].value = t;
      });
    }
(function lookHookTerrain() {
      if (typeof makeRealisticTerrainMaterial !== 'function') return;
      const orig = makeRealisticTerrainMaterial;
      makeRealisticTerrainMaterial = function () {
        const mat = orig.apply(this, arguments);
        const prev = mat.onBeforeCompile;
        mat.defines.KELO_BLEND = graphics().groundBlend || 0;
        lookTerrainNormals();
        mat.onBeforeCompile = (shader) => {
          prev(shader);
          Object.assign(shader.uniforms, LOOK_GROUND_U);
          const L = LOOK.ground, f = (v) => v.toFixed(3);
          shader.fragmentShader = shader.fragmentShader
            .replace('vec3 keloTex( sampler2D m, vec2 uv )', `uniform float keloTime; uniform float keloCloudAmt; uniform vec2 keloWind; uniform sampler2D keloRockN; uniform sampler2D keloGroundN; uniform sampler2D keloSandN; uniform sampler2D keloHMap; uniform vec4 keloHBox; uniform vec3 keloSunW; uniform float keloHShadow;
float keloHash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float keloNoise( vec2 p ) {
	vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( keloHash( i ), keloHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( keloHash( i + vec2( 0.0, 1.0 ) ), keloHash( i + vec2( 1.0, 1.0 ) ), f.x ), f.y );
}
float keloFbm( vec2 p ) { return keloNoise( p ) * 0.55 + keloNoise( p * 2.07 + 3.1 ) * 0.3 + keloNoise( p * 4.3 + 7.7 ) * 0.15; }
vec3 keloTex( sampler2D m, vec2 uv )`)
            // after the surface weights are known (and before the textures are laid), move them about
            .replace('float kSum = wSnow + wGrass + wSand + wDirt + wRock;', `
	float kLake = smoothstep( -3.0, 0.2, vKeloW.z - ${typeof siteShoreGlsl === 'function' ? siteShoreGlsl('vKeloW.x', 'vKeloW.z') : '7.5'} ); // by the lake (low ground elsewhere, the runway, is no beach)
	#if KELO_BLEND > 0
	{
		float kN = keloFbm( vKeloW.xz * ${f(L.noiseScale)} );
		float kN2 = keloNoise( vKeloW.xz * ${f(L.noiseScale * 4.0)} + 11.0 );
		// worn dirt patches in the meadow, with ragged edges
		float kPatch = smoothstep( 0.62, 0.74, kN + kN2 * 0.12 ) * ${f(L.dirtPatches)} * ( 1.0 - kSlope * 2.0 );
		kPatch = max( kPatch, 0.0 ) * wGrass;
		wGrass -= kPatch; wDirt += kPatch;
		// scree and rock taking over as the ground climbs (ragged by the noise)
		float kHigh = smoothstep( ${f(L.rockByHeight[0])}, ${f(L.rockByHeight[1])}, vKeloW.y + ( kN - 0.5 ) * 1.6 ) * ( 0.35 + kSlope ) * wGrass;
		kHigh = clamp( kHigh, 0.0, wGrass );
		wGrass -= kHigh; wRock += kHigh * 0.6; wDirt += kHigh * 0.4;
		// sand along the lake by height, with a wavy edge
		float kShore = ( 1.0 - smoothstep( 0.05, ${f(L.shoreSand)}, vKeloW.y + ( kN - 0.5 ) * 0.2 ) ) * kLake * ( 1.0 - wSnow ) * ( 1.0 - kSlope );
		kShore = clamp( kShore, 0.0, wGrass + wDirt );
		float kFromG = min( kShore, wGrass );
		wGrass -= kFromG; wDirt -= ( kShore - kFromG ); wSand += kShore;
		// a softer change between neighbouring surfaces: grass breaks into the dirt at the edges
		float kEdge = wGrass * wDirt * 4.0 * smoothstep( 0.4, 0.6, kN2 );
		wGrass += kEdge * 0.3; wDirt -= kEdge * 0.3;
		wDirt = max( wDirt, 0.0 );
	}
	#endif
	float kSum = wSnow + wGrass + wSand + wDirt + wRock;`)
            .replace('kDetail = clamp( kDetail / max( kSum, 0.001 ), 0.25, 2.2 );', `kDetail = clamp( kDetail / max( kSum, 0.001 ), 0.25, 2.2 );
	// far away the photo grain turns to speckle: keep its colour, calm its contrast
	kDetail = mix( kDetail, vec3( dot( kDetail, vec3( 0.333 ) ) ) * 0.25 + 0.75, smoothstep( 22.0, 120.0, length( vViewPosition ) ) * 0.75 );`)
            .replace('float kRough = (', `
	#if KELO_BLEND > 0
	// wet, darker sand where the lake laps
	float kWet = ( 1.0 - smoothstep( -0.2, 0.06, vKeloW.y ) ) * kLake * ( 1.0 - wSnow );
	diffuseColor.rgb *= 1.0 - ${f(L.wetSand)} * kWet;
	// rock: warm layered strata, and moss on the ledges facing the sky
	float kRockW = wRock / max( kSum, 0.001 );
	if ( kRockW > 0.01 ) {
		float kStrata = keloNoise( vec2( vKeloW.y * 1.1 + keloNoise( vKeloW.xz * 0.05 ) * 3.0, 0.5 ) );
		vec3 kRockTint = mix( vec3( 0.84, 0.78, 0.7 ), vec3( 1.1, 1.03, 0.94 ), kStrata );
		float kMoss = smoothstep( 0.5, 0.82, normalize( vKeloN ).y ) * smoothstep( 0.35, 0.7, keloFbm( vKeloW.xz * 0.2 ) ) * ( 1.0 - wSnow ) * ( 1.0 - kFlat ); // (none on broken stone)
		// big lighter and darker patches across a cliff face, so a mountain is not one even grey
		kRockTint *= mix( 0.78, 1.18, keloFbm( vKeloW.xz * 0.018 + vKeloW.y * 0.01 ) );
		diffuseColor.rgb *= mix( vec3( 1.0 ), kRockTint, kRockW );
		diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.72, 1.02, 0.5 ), kMoss * kRockW * 0.65 );
	}
	#endif
	// the shadows of the clouds drifting over
	if ( keloCloudAmt > 0.001 ) {
		vec2 kc = vKeloW.xz * ${f(LOOK.cloudShadow.scale)} - keloWind * keloTime * ${f(LOOK.cloudShadow.speed * 0.01)};
		float kCl = smoothstep( 0.5, 0.78, keloFbm( kc ) );
		diffuseColor.rgb *= 1.0 - keloCloudAmt * kCl;
	}
	float kRough = (`)
            // relief: rock normal map wrapped round the cliffs from three sides, ground map on bare earth
            .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
	#if KELO_BLEND > 0
	{
		vec3 kWN = normalize( vKeloN );
		vec3 kBw = pow( abs( kWN ), vec3( 4.0 ) ); kBw /= ( kBw.x + kBw.y + kBw.z );
		float kRk = wRock / max( kSum, 0.001 ), kSd = ( wSand + wSnow * 0.3 * ( 1.0 - kUnder ) ) / max( kSum, 0.001 ), kGd = ( wDirt + wGrass * 0.25 ) / max( kSum, 0.001 );
		vec3 kP = vec3( 0.0 );
		if ( kRk > 0.01 ) {
			vec2 nx = texture2D( keloRockN, vKeloW.zy * ${f(L.rockNScale)} ).xy * 2.0 - 1.0;
			vec2 ny = texture2D( keloRockN, vKeloW.xz * ${f(L.rockNScale)} ).xy * 2.0 - 1.0;
			vec2 nz = texture2D( keloRockN, vKeloW.xy * ${f(L.rockNScale)} ).xy * 2.0 - 1.0;
			kP += ( vec3( 0.0, nx.y, nx.x ) * kBw.x + vec3( ny.x, 0.0, ny.y ) * kBw.y + vec3( nz.x, nz.y, 0.0 ) * kBw.z ) * kRk * ${f(L.rockNStrength)};
		}
		if ( kGd > 0.01 ) {
			vec2 ng = texture2D( keloGroundN, vKeloW.xz * ${f(L.groundNScale)} ).xy * 2.0 - 1.0;
			kP += vec3( ng.x, 0.0, ng.y ) * kGd * ${f(L.groundNStrength)} * ( 1.0 - smoothstep( 20.0, 60.0, length( vViewPosition ) ) );
		}
		if ( kSd > 0.01 ) { // the soft dents of loose, walked sand (3.2 m a picture); snow has them shallower
			vec2 ns = texture2D( keloSandN, vKeloW.xz * 0.195 ).xy * 2.0 - 1.0;
			kP += vec3( ns.x, 0.0, ns.y ) * kSd * ( 1.0 - kWet * 0.85 ) * 0.62 * ( 1.0 - smoothstep( 30.0, 110.0, length( vViewPosition ) ) );
		}
		normal = normalize( normal + mat3( viewMatrix ) * kP );
	}
	#endif`)
            .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
	#if KELO_BLEND > 0
	if ( keloHShadow > 0.001 && keloSunW.y > 0.0 ) {
		// march toward the sun over the baked heights; soft where the ray only just clears a ridge
		float kSh = 1.0, kT = 1.5;
		for ( int i = 0; i < 14; i ++ ) {
			vec3 kQ = vKeloW + keloSunW * kT;
			vec2 kH = ( kQ.xz - keloHBox.xy ) / keloHBox.zw;
			if ( kH.x < 0.0 || kH.y < 0.0 || kH.x > 1.0 || kH.y > 1.0 ) break;
			float kGap = kQ.y - texture2D( keloHMap, kH ).r;
			kSh = min( kSh, smoothstep( -0.6, 1.2 + kT * 0.04, kGap ) );
			kT *= 1.42;
		}
		// near the camera the sun's own shadow map does this (with trees and buildings)
		// (and out toward the edge of the baked square, where it ended in a straight line across the snow)
		vec2 kHe = ( vKeloW.xz - keloHBox.xy ) / keloHBox.zw; kHe = min( kHe, 1.0 - kHe );
		kSh = mix( 1.0, kSh, keloHShadow * smoothstep( 18.0, 40.0, length( vViewPosition ) ) * smoothstep( 0.0, 0.18, min( kHe.x, kHe.y ) ) );
		reflectedLight.directDiffuse *= kSh; reflectedLight.directSpecular *= kSh;
	}
	#endif`)
            .replace('roughnessFactor = kRough;', `roughnessFactor = kRough;
	#if KELO_BLEND > 0
	roughnessFactor = mix( roughnessFactor, 0.78, kWet * 0.8 );   // (earth and grass soak it up; the puddles mirror)
	#endif`);
        };
        return mat;
      };
    })();

// --- 6b. The lake: sun glitter and a brighter shore line ------------------------------------------
// Adds to realism.js's water shader: sparkles where the moving ripples tilt toward the sun (strong at
// golden hour), and a wider, whiter band of foam where the water meets the beach.
const LOOK_WATER_U = { lookSunDir: { value: new THREE.Vector3(0, 1, 0) }, lookSunCol: { value: new THREE.Color(1, 1, 1) }, lookGlitter: { value: 0 },
  lookPrev: { value: null }, lookPrevView: { value: new THREE.Matrix4() }, lookPrevProj: { value: new THREE.Matrix4() }, lookSSR: { value: 0 } };
(function lookHookWater() {
      if (typeof makeRealisticWaterMaterial !== 'function') return;
      const orig = makeRealisticWaterMaterial;
      makeRealisticWaterMaterial = function () {
        const mat = orig.apply(this, arguments);
        const prev = mat.onBeforeCompile;
        mat.onBeforeCompile = (shader) => {
          prev(shader);
          Object.assign(shader.uniforms, LOOK_WATER_U);
          shader.fragmentShader = 'uniform vec3 lookSunDir; uniform vec3 lookSunCol; uniform float lookGlitter;\nuniform sampler2D lookPrev; uniform mat4 lookPrevView; uniform mat4 lookPrevProj; uniform float lookSSR;\n' + shader.fragmentShader
            // Reflections of the hills, trees and buildings (Medium, High): march the reflected ray through
            // last frame's picture and its distances (lookCopyPrev); where nothing is hit the sky reflection stays
            .replace('#include <opaque_fragment>', `if ( lookSSR > 0.001 ) {
		vec3 kV = normalize( vKeloW - cameraPosition );
		vec3 kRN = normalize( vec3( keloWave.x * ${LOOK.water.ssrRipple.toFixed(3)}, 1.0, keloWave.y * ${LOOK.water.ssrRipple.toFixed(3)} ) );
		vec3 kR = reflect( kV, kRN );
		if ( kR.y > 0.0 ) {
			float kT = 0.5, kHit = 0.0; vec3 kCol = vec3( 0.0 );
			for ( int i = 0; i < ${LOOK.water.ssrSteps}; i ++ ) {
				vec3 kP = vKeloW + kR * kT;
				vec4 kVp = lookPrevView * vec4( kP, 1.0 );
				vec4 kCp = lookPrevProj * kVp;
				if ( kCp.w <= 0.0 ) break;
				vec2 kUv = kCp.xy / kCp.w * 0.5 + 0.5;
				if ( kUv.x < 0.0 || kUv.y < 0.0 || kUv.x > 1.0 || kUv.y > 1.0 ) break;
				// (the distance of the one pixel there, not a mean of it and its neighbours: at the edge of something near, the
				// mean with the far sea behind it is a distance where nothing stands, and the edge drew a dotted line on the water, BUG-676)
				float kAt = texelFetch( lookPrev, ivec2( kUv * vec2( textureSize( lookPrev, 0 ) ) ), 0 ).a;
				float kRay = - kVp.z;
				if ( kRay > kAt + 0.05 && kRay - kAt < kT * 0.4 + 0.8 ) {
					vec2 kE = smoothstep( 0.0, 0.1, kUv ) * smoothstep( 0.0, 0.1, 1.0 - kUv );
					kHit = kE.x * kE.y * ( 1.0 - smoothstep( 0.6, 1.0, kR.y ) );
					kCol = texture2D( lookPrev, kUv ).rgb;
					break;
				}
				kT *= ${LOOK.water.ssrGrow.toFixed(3)};
			}
			float kF = 0.02 + 0.98 * pow( 1.0 - clamp( dot( - kV, kRN ), 0.0, 1.0 ), 5.0 );
			// thin, fast-changing hits close to the camera speckle: fade them in over the first few units
			float kK = kHit * clamp( kF * 1.3 + ${LOOK.water.ssrBase.toFixed(3)}, 0.0, 0.9 ) * lookSSR * ( 1.0 - keloFoam ) * smoothstep( 2.5, 9.0, length( vKeloW - cameraPosition ) ) * smoothstep( 0.6, 3.0, kT );
			outgoingLight = mix( outgoingLight, kCol, kK );
			diffuseColor.a = max( diffuseColor.a, kK );
		}
	}
	#include <opaque_fragment>`)
            .replace('keloFoam = max( keloFoam, keloLap * 0.55 );', `keloFoam = max( keloFoam, keloLap * 0.55 );
	// a soft white band right at the beach
	keloFoam = max( keloFoam, ( 1.0 - smoothstep( 0.0, 0.05, keloDepth ) ) * 0.55 * smoothstep( 0.3, 0.6, keloRipple ) );`)
            .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
	if ( lookGlitter > 0.001 ) {
		vec3 kV = normalize( cameraPosition - vKeloW );
		vec3 kGN = normalize( vec3( keloWave.x * 0.5, 1.0, keloWave.y * 0.5 ) );
		float kG = pow( max( dot( reflect( - kV, kGN ), lookSunDir ), 0.0 ), 900.0 );
		float kSp = step( 0.82, texture2D( waterNormals, vKeloW.xz * 0.6 + vec2( waterTime * 0.05, waterTime * 0.03 ) ).b );
		totalEmissiveRadiance += keloToLinear( lookSunCol ) * kG * kSp * lookGlitter * ( 1.0 - keloShallow ) * ( 1.0 - keloFoam );
	}`);
        };
        return mat;
      };
    })();

// --- 6c. Last frame's picture and distances, for the water's reflections --------------------------
// After each frame on Medium/High: the AO pass's picture (linear light) and its depth go into one
// half-size target (rgb = colour, a = distance along the view), with the camera matrices of that frame.
// --- Smoke and dust without a hard line (LOOK-2) ---
// A puff is a flat picture that faces the camera: where it goes through the ground or a wall its picture ended in a straight line. It thins out
// over the last LOOK_SOFT units before what is behind it, by last frame's distances (the ones the water uses, so nothing more is drawn). On Low
// there are none and a puff is as it was.
const LOOK_SOFT = 0.7;
function lookSoftPuff(m) {
      m.onBeforeCompile = shader => {
        ['lookPrev', 'lookPrevView', 'lookPrevProj', 'lookSSR'].forEach(k => { shader.uniforms[k] = LOOK_WATER_U[k]; });
        shader.vertexShader = 'varying vec3 vSoftAt;\n' + shader.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n\tvSoftAt = ( inverse( viewMatrix ) * mvPosition ).xyz;');
        shader.fragmentShader = 'varying vec3 vSoftAt; uniform sampler2D lookPrev; uniform mat4 lookPrevView; uniform mat4 lookPrevProj; uniform float lookSSR;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', `
	if ( lookSSR > 0.0 ) {
		vec4 sV = lookPrevView * vec4( vSoftAt, 1.0 ), sC = lookPrevProj * sV; vec2 sUv = sC.xy / sC.w * 0.5 + 0.5;
		if ( sC.w > 0.0 && all( greaterThan( sUv, vec2( 0.0 ) ) ) && all( lessThan( sUv, vec2( 1.0 ) ) ) ) {
			float sGap = texture2D( lookPrev, sUv ).a + sV.z;   // (far in front of the puff last frame: something that has moved on since)
			diffuseColor.a *= sGap < - 1.0 ? 1.0 : smoothstep( 0.0, ${LOOK_SOFT.toFixed(2)}, sGap );
		}
	}
	#include <opaque_fragment>`);
      };
      m.customProgramCacheKey = () => 'lookSoftPuff';
      return m;
    }
// (the vehicles' dust, js/vehicles.js, once its puffs are made and before the first of them is drawn)
let lookDustSoft = false;
function lookSoftDust() {
      if (lookDustSoft || typeof _vehDustPool === 'undefined' || !_vehDustPool.length) return;
      lookDustSoft = true; _vehDustPool.forEach(p => { lookSoftPuff(p.mesh.material).needsUpdate = true; });
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(lookSoftDust);
let lookPrevRT = null, lookPrevQuad = null;
const lookPrevMat = new THREE.ShaderMaterial({
  uniforms: { tColor: { value: null }, tDepth: { value: null }, cNear: { value: 0.1 }, cFar: { value: 1000 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
  fragmentShader: `#include <packing>
uniform sampler2D tColor; uniform sampler2D tDepth; uniform float cNear; uniform float cFar; varying vec2 vUv;
void main() {
	float d = texture2D( tDepth, vUv ).x;
	vec4 o = vec4( texture2D( tColor, vUv ).rgb, - perspectiveDepthToViewZ( d, cNear, cFar ) );
	// (this copy is taken before the post chain's guard: a NaN or infinite pixel kept here would be reflected by
	// the water next frame, drawn again and copied again, growing frame by frame. Such a pixel is left out:
	// black at the far plane, which the water's ray never counts as a hit)
	uvec4 e = floatBitsToUint( o ) & 0x7f800000u;
	if ( any( equal( e, uvec4( 0x7f800000u ) ) ) ) o = vec4( 0.0, 0.0, 0.0, cFar );
	gl_FragColor = o;
}`,
  depthTest: false, depthWrite: false
});
function disposeLookPrev() {
      if (lookPrevRT) { lookPrevRT.dispose(); lookPrevRT = null; }
      if (lookPrevQuad) { lookPrevQuad.dispose(); lookPrevQuad = null; }
      LOOK_WATER_U.lookPrev.value = null;
      LOOK_WATER_U.lookSSR.value = 0;
    }
window.addEventListener('beforeunload', disposeLookPrev);
function lookCopyPrev() {
      const q = graphics();
      if (!lookAOPass || !q.waterSSR || !THREE.FullScreenQuad) { disposeLookPrev(); return; }
      const b = lookAOPass.beautyRenderTarget, w = Math.max(1, b.width >> 1), h = Math.max(1, b.height >> 1);
      if (!lookPrevRT) lookPrevRT = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false });
      else if (lookPrevRT.width !== w || lookPrevRT.height !== h) lookPrevRT.setSize(w, h);
      if (!lookPrevQuad) lookPrevQuad = new THREE.FullScreenQuad(lookPrevMat);
      const u = lookPrevMat.uniforms;
      u.tColor.value = b.texture; u.tDepth.value = b.depthTexture; u.cNear.value = camera.near; u.cFar.value = camera.far;
      const was = renderer.getRenderTarget();
      renderer.setRenderTarget(lookPrevRT);
      lookPrevQuad.render(renderer);
      renderer.setRenderTarget(was);
      LOOK_WATER_U.lookPrev.value = lookPrevRT.texture;
      LOOK_WATER_U.lookPrevView.value.copy(camera.matrixWorldInverse);
      LOOK_WATER_U.lookPrevProj.value.copy(camera.projectionMatrix);
      LOOK_WATER_U.lookSSR.value = LOOK.water.strength[graphicsLevel] || 0;
    }
// Map 2026: the haze thins as the camera climbs (a high view over the valley looks through less of
// it). The time of day sets the base density (js/realism.js); this scales what it last set.
const lookFog = { base: 0, applied: -1 };
function lookFogForHeight() {
      if (!scene || !scene.fog || !camera) return;
      if (scene.fog.density !== lookFog.applied) lookFog.base = scene.fog.density;
      const k = 1 / (1 + Math.max(0, camera.position.y - 30) / 90);
      lookFog.applied = scene.fog.density = lookFog.base * k;
    }
(function lookHookRender() {
      const orig = renderWorld;
      renderWorld = function () {
        try { lookRoofApply(); } catch (e) {}
        lookFogForHeight();
        orig.apply(this, arguments);
        const ssrStrength = LOOK.water.strength[graphicsLevel] || 0;
        if (postComposer && lookAOPass && ssrStrength > 0) lookCopyPrev();
        else LOOK_WATER_U.lookSSR.value = 0;
      };
    })();

// --- 6d. Lit windows after dusk --------------------------------------------------------------------
// The town's window glass (static, see-through, glossy, no glow of its own) takes a warm glow from dusk
// on, as if the rooms behind were lit. Glass that already has its own lamp logic (his house) is left
// alone; vehicles are never touched (only meshes the chunk system holds as static scenery count).
const lookWindows = { mats: [], at: 0 };
function lookFindWindows() {
      const out = new Set();
      if (typeof KeloChunkLayers === 'undefined' || typeof inTown !== 'function') return [];
      const p = new THREE.Vector3();
      scene.traverse(o => {
        const m = o.material;
        if (!o.isMesh || !m || Array.isArray(m) || !(o.layers instanceof KeloChunkLayers)) return;
        if (!m.transparent || m.opacity > 0.75 || m.roughness > 0.25 || !m.emissive || (m.emissive.getHex() !== 0 && !m.userData.lookWin) || m === seaMaterial) return;
        o.getWorldPosition(p);
        if (!inTown(p.x, p.z)) return;
        out.add(m);
      });
      return [...out];
    }
function lookUpdateWindows(now) {
      const s = SKY_STATE, W = LOOK.windows;
      if (now - lookWindows.at > 12000) { lookWindows.at = now; lookWindows.mats = lookFindWindows(); }
      const lit = Math.min(1, Math.max(s.night, s.dusk * (s.hour > 12 ? 0.7 : 0.2))) * W.glow;
      lookWindows.mats.forEach(m => {
        if (!m.userData.lookWin) { m.userData.lookWin = true; m.emissive.setRGB(W.colour[0], W.colour[1], W.colour[2]); }
        m.emissiveIntensity = lit;
      });
    }

// --- 6e. Kelo-1: a soft rim of sky light round his edges ------------------------------------------
// Every material of every skin (keloMaterials makes them) gets a thin fresnel rim lit by the sky, so he
// reads clearly against the ground and the haze. Skins keep their own colours and finishes.
const LOOK_KELO_U = { lookRimCol: { value: new THREE.Color(0, 0, 0) } };
(function lookHookKelo() {
      if (typeof keloMaterials !== 'function') return;
      const orig = keloMaterials;
      keloMaterials = function () {
        const M = orig.apply(this, arguments);
        Object.values(M).forEach(m => {
          if (!m || m.isMeshBasicMaterial || m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) return;
          m.onBeforeCompile = (shader) => {
            Object.assign(shader.uniforms, LOOK_KELO_U);
            shader.fragmentShader = 'uniform vec3 lookRimCol;\n' + shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
	totalEmissiveRadiance += lookRimCol * pow( 1.0 - clamp( dot( normal, normalize( vViewPosition ) ), 0.0, 1.0 ), ${LOOK.kelo.rimPower.toFixed(2)} );`);
          };
          m.customProgramCacheKey = () => 'lookKeloRim';
        });
        return M;
      };
    })();

// --- 6f. Weathered walls ------------------------------------------------------------------------------
// Building finishes (js/materials.js finishMaterial: siding, brick, plaster, cladding, painted wood,
// stone, concrete...) get the wear real walls have: darker and rougher splash and grime near the ground,
// faint rain streaks running down, a little colour variation board to board. Shader only, all levels.
// What is laid in boards or sheets varies by the board, with an edge between two; render, stone, brick and concrete have none:
// there the shade drifts softly and the rain's marks have no straight sides (square patches stood on every shaded wall of LA).
const LOOK_WEATHER_BOARDS = new Set(['siding', 'cladding', 'paintedwood', 'shingles', 'metalroof']);
const LOOK_WEATHER_NOISE = 'float lookWHash( vec2 p ) { vec3 q = fract( p.xyx * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }\nfloat lookWNoise( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( lookWHash( i ), lookWHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( lookWHash( i + vec2( 0.0, 1.0 ) ), lookWHash( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }\n';
const LOOK_WEATHER_KEYS = new Set(['siding', 'brick', 'plaster', 'cladding', 'paintedwood', 'stone', 'riverstone', 'concrete', 'shingles', 'metalroof']);
function lookWeatherMaterial(m, key) {
      if (!m || !m.isMeshStandardMaterial || m.userData.lookWeather || !LOOK_WEATHER_KEYS.has(key)) return;
      m.userData.lookWeather = true;
      const prev = m.onBeforeCompile, W = LOOK.weather, roof = key === 'metalroof' || key === 'shingles', soft = !LOOK_WEATHER_BOARDS.has(key);
      m.onBeforeCompile = function (shader, r) {
        if (prev && prev !== THREE.Material.prototype.onBeforeCompile) prev.call(this, shader, r);
        shader.vertexShader = 'varying vec3 vLookObj;\nvarying vec3 vLookW;\nvarying float vLookUp;\n' + shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n\tvLookObj = transformed;\n\t\n#ifdef USE_BATCHING\n\tvLookW = ( modelMatrix * batchingMatrix * vec4( transformed, 1.0 ) ).xyz;\n#else\n\tvLookW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;\n#endif\n\tvLookUp = abs( normalize( objectNormal ).y );');
        shader.fragmentShader = 'varying vec3 vLookObj;\nvarying vec3 vLookW;\nvarying float vLookUp;\n' + (soft ? LOOK_WEATHER_NOISE : '') + shader.fragmentShader
          .replace('#include <color_fragment>', `#include <color_fragment>
	{
		${soft ? `vec2 lw = vec2( mod( vLookW.x + vLookW.z, 4096.0 ), vLookW.y );
		float lh = lookWNoise( lw * vec2( 0.55, 0.4 ) ), streak = lookWNoise( vec2( lw.x * 2.6, lw.y * 0.16 ) );` : `float lh = fract( sin( dot( floor( vLookW.xz * 3.1 ) + floor( vLookW.y * 0.7 ), vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );
		float streak = fract( sin( floor( ( vLookW.x + vLookW.z ) * 9.0 ) * 91.7 ) * 4375.85 );`}
		${roof ? `diffuseColor.rgb *= 0.94 + 0.08 * lh;` : `
		float grime = ( 1.0 - smoothstep( 0.0, ${W.grimeH.toFixed(2)}, vLookObj.y ) ) * ( 1.0 - smoothstep( 0.5, 0.8, vLookUp ) ); // walls, not floors
		diffuseColor.rgb *= 1.0 - ${W.grime.toFixed(2)} * grime * ( 0.75 + 0.25 * lh );
		diffuseColor.rgb *= 1.0 - ${W.streaks.toFixed(3)} * smoothstep( 0.6, 1.0, streak ) * ( 0.5 + 0.5 * sin( vLookW.y * 1.3 + streak * 6.0 ) );
		diffuseColor.rgb *= 0.96 + 0.06 * lh;`}
	}`)
          .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
	${roof ? '' : `roughnessFactor = min( 1.0, roughnessFactor + 0.12 * ( 1.0 - smoothstep( 0.0, ${W.grimeH.toFixed(2)}, vLookObj.y ) ) * ( 1.0 - smoothstep( 0.5, 0.8, vLookUp ) ) );`}`);
      };
      // (measured on the thing itself, or it knows a batch: js/twins.js)
      if (prev === THREE.Material.prototype.onBeforeCompile) m.userData.batchOwn = m.onBeforeCompile;
      const key0 = m.customProgramCacheKey;
      m.customProgramCacheKey = function () { return (key0 ? key0.call(this) : '') + '|lookWeather' + (roof ? 'R' : soft ? 'S' : 'W'); };
      m.needsUpdate = true;
    }
// --- 6f2. Real photo-scanned surfaces (Poly Haven, CC0) for the building finishes (Medium, High) ----
// assets/textures/cc0/<set>_diff|nor_gl|rough_1k.webp. A finish listed in LOOK.cc0 takes its set's colour,
// relief and roughness in place of the drawn texture; the material keeps its own colour as a tint
// (relative to the set's average colour, so a red barn stays red), its weathering and its UVs (world
// scaled, js/materials.js worldScaleUVs). Low keeps the light drawn textures.
const lookCC0Tex = {};
function lookCC0Set(name) {
      if (lookCC0Tex[name]) return lookCC0Tex[name];
      const L = new THREE.TextureLoader(), base = 'assets/textures/cc0/' + name;
      const load = (suffix, picture) => { const t = L.load(base + suffix); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (picture) keloPictureTexture(t); else t.colorSpace = THREE.NoColorSpace; return t; };
      lookCC0Tex[name] = { map: load('_diff_1k.webp', true), normal: load('_nor_gl_1k.webp'), rough: load('_rough_1k.webp') };
      return lookCC0Tex[name];
    }
function lookCC0Material(m, key) {
      const C = LOOK.cc0[key];
      if (!C || !m || !m.isMeshStandardMaterial || m.userData.lookCC0 || m.userData.floor || typeof graphics !== 'function' || !graphics().normalDetail) return;
      const T = lookCC0Set(C.set);
      m.userData.lookCC0 = C.set;
      ['map', 'normal', 'rough'].forEach(k => { T[k].repeat.set(C.repeat, C.repeat); });
      m.map = T.map; m.normalMap = T.normal; m.roughnessMap = T.rough; m.bumpMap = null;
      m.normalScale.set(C.normal, C.normal);
      m.roughness = 1; m.metalness = C.metal || 0;
      // the material's own colour tints the photo: divided by the photo's average so the hue stays the game's
      if (C.mean && !m.userData.lookCC0Tint) { m.userData.lookCC0Tint = true; m.color.setRGB(Math.min(2, m.color.r / C.mean[0]), Math.min(2, m.color.g / C.mean[1]), Math.min(2, m.color.b / C.mean[2])); }
      m.needsUpdate = true;
    }
window.addEventListener('DOMContentLoaded', () => {
  if (typeof finishMaterial !== 'function') return;
  const orig = finishMaterial;
  finishMaterial = function (mat, key) {
    const m = orig.apply(this, arguments);
    try { lookCC0Material(m, key); } catch (e) {}
    try { lookWeatherMaterial(m, key); } catch (e) {}
    return m;
  };
});

// --- 6g. Items: worn real surfaces, and a locked explosives box --------------------------------------
// Every item model (js/items3d.js buildItemModel3D: tools, belongings, toys, kit, machines, wreck
// pieces...) keeps its shape and its material look (js/materials.js) and gains surface wear: a fine
// roughness and relief variation (finger marks, scuffs, dust) where the material has none of its own.
// Item ids, names and saved state are untouched. Dynamite (and other explosives) are stored in a red
// steel magazine box with hazard labels and a padlock.
let lookWearTex = null;
function lookWearTexture() {
      if (lookWearTex) return lookWearTex;
      const N = 128, cv = document.createElement('canvas'); cv.width = cv.height = N;
      const g = cv.getContext('2d'), img = g.createImageData(N, N);
      let seed = 5; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      const v = new Float32Array(N * N);
      // smudges and scuffs: blurred blobs plus a few fine scratches, wrapped at the edges
      for (let k = 0; k < 70; k++) {
        const cx = r() * N, cy = r() * N, rad = 3 + r() * 12, a = (r() - 0.5) * 0.5;
        for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) {
          const d = Math.hypot(x, y) / rad; if (d > 1) continue;
          const i = ((Math.floor(cy + y) + N) % N) * N + ((Math.floor(cx + x) + N) % N); v[i] += a * (1 - d * d);
        }
      }
      for (let k = 0; k < 24; k++) {
        let x = r() * N, y = r() * N; const dx = r() - 0.5, dy = r() - 0.5, len = 10 + r() * 30;
        for (let t = 0; t < len; t++) { v[((Math.floor(y) + N) % N) * N + ((Math.floor(x) + N) % N)] += 0.25; x += dx * 2; y += dy * 2; }
      }
      for (let i = 0; i < N * N; i++) { const q = Math.max(0, Math.min(255, 150 + v[i] * 150 + (r() - 0.5) * 18)); img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = q; img.data[i * 4 + 3] = 255; }
      g.putImageData(img, 0, 0);
      lookWearTex = new THREE.CanvasTexture(cv);
      lookWearTex.colorSpace = THREE.NoColorSpace;
      lookWearTex.wrapS = lookWearTex.wrapT = THREE.RepeatWrapping;
      lookWearTex.repeat.set(2, 2);
      return lookWearTex;
    }
function lookWearItem(model) {
      if (!model || !LOOK.items.wear) return model;
      const tex = lookWearTexture();
      model.traverse(o => {
        const m = o.isMesh && o.material;
        if (!m || Array.isArray(m) || !m.isMeshStandardMaterial || m.userData.lookWear || m.transparent || !o.geometry.attributes.uv) return;
        m.userData.lookWear = true;
        if (!m.roughnessMap) { m.roughnessMap = tex; m.roughness = Math.min(1, m.roughness * 1.15 + 0.03); }
        if (!m.bumpMap && !m.normalMap) { m.bumpMap = tex; m.bumpScale = LOOK.items.bump; }
        m.needsUpdate = true;
      });
      return model;
    }
function lookExplosivesBox() {
      const K = imKit();
      const lab = document.createElement('canvas'); lab.width = 128; lab.height = 128;
      const g = lab.getContext('2d');
      g.fillStyle = '#f2a20c'; g.translate(64, 64); g.rotate(Math.PI / 4); g.fillRect(-40, -40, 80, 80); g.setTransform(1, 0, 0, 1, 0, 0);
      g.strokeStyle = '#111'; g.lineWidth = 4; g.translate(64, 64); g.rotate(Math.PI / 4); g.strokeRect(-36, -36, 72, 72); g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = '#111'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.fillText('1.1D', 64, 58); g.font = 'bold 15px sans-serif'; g.fillText('EXPLOSIVE', 64, 84);
      const labelMat = new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(lab), transparent: true, alphaTest: 0.1, roughness: 0.6 });
      const red = 0xb3261e, steel = { metalness: 0.75, roughness: 0.35 };
      const parts = [
        K.rr(0.5, 0.32, 0.26, 0.02, red, 0, 0, 0, { roughness: 0.5, metalness: 0.3 }),
        K.box(0.52, 0.03, 0.34, 0x8f1d17, 0, 0.27, 0, { roughness: 0.5, metalness: 0.3 }),   // lid
        K.box(0.06, 0.05, 0.02, 0x9aa3ab, 0, 0.24, 0.17, steel),                           // hasp
        K.box(0.05, 0.05, 0.02, 0xc9a227, 0, 0.19, 0.185, steel),                          // padlock body
        K.torus(0.016, 0.004, 0x9aa3ab, 0, 0.225, 0.185, steel, Math.PI),                  // shackle
        K.box(0.02, 0.03, 0.1, 0x30353b, -0.26, 0.15, 0, steel), K.box(0.02, 0.03, 0.1, 0x30353b, 0.26, 0.15, 0, steel)
      ];
      [[0, 0.13, 0.161, 0], [0.251, 0.13, 0, Math.PI / 2]].forEach(([x, y, z, ry]) => {
        const l = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), labelMat); l.position.set(x, y, z); l.rotation.y = ry; parts.push(l);
      });
      return K.done(...parts);
    }
// A folded pair of glasses (reading glasses, eyeglasses, spectacles had no model and came out as panes)
function lookSpectacles() {
      const K = imKit(), frame = 0x2b2420, f = { roughness: 0.35, metalness: 0.1 };
      const lens = { roughness: 0.03, metalness: 0, transparent: true, opacity: 0.25 };
      const parts = [];
      [-1, 1].forEach(sx => {
        const rim = K.torus(0.026, 0.0035, frame, sx * 0.033, 0.03, 0, f); rim.scale.set(1.15, 0.85, 1); parts.push(rim);
        const glass = K.cyl(0.025, 0.025, 0.002, 0xdfe9ee, sx * 0.033, 0.03, 0, lens, 24); glass.rotation.x = Math.PI / 2; glass.scale.set(1.15, 1, 0.85); parts.push(glass);
        // the arms folded back behind the lenses
        parts.push(K.rod([sx * 0.062, 0.035, -0.004], [-sx * 0.02, 0.03, -0.014], 0.0025, frame, f));
      });
      parts.push(K.rod([-0.008, 0.036, 0], [0.008, 0.036, 0], 0.003, frame, f)); // bridge
      return K.done(...parts);
    }
window.addEventListener('DOMContentLoaded', () => {
  if (typeof singleItemModel === 'function') {
    const origSingle = singleItemModel;
    singleItemModel = function (lower) {
      if (/\b(dynamite|explosives?|blasting (caps?|powder))\b/.test(String(lower || '')) && typeof imKit === 'function') return lookExplosivesBox();
      if (/\b(reading glasses|eyeglasses|spectacles|glasses case)\b/.test(String(lower || '')) && !/safety|sun|opera|field|drinking|wine/.test(String(lower || '')) && typeof imKit === 'function') return lookSpectacles();
      return origSingle.apply(this, arguments);
    };
  }
  if (typeof buildItemModel3D === 'function') {
    const origBuild = buildItemModel3D;
    buildItemModel3D = function () { return lookWearItem(origBuild.apply(this, arguments)); };
  }
});

// --- 6h. Roofs: On / Off / Auto (per viewer, not saved in the game) --------------------------------
// localStorage 'kelo-roofs'. Off: every roof (cutawayRoofMeshes, the town interiors' roof groups) is
// hidden, and so are upper floors and their roof-top things; in the building Kelo-1 is in, only what is
// above his floor. Auto (the default): only the building he is inside, or the one the camera is in; while
// the view follows him over his shoulder from under the roof, nothing (lookRoofKeep).
// On: nothing is hidden. Hidden = not drawn (a clean cutaway); collision and gameplay never change.
// The T key and the Roofs button in Places cycle Auto -> Off -> On; the menu's World tab has a button for each. The old see-through roof setting is retired.
const LOOK_ROOF_KEY = 'kelo-roofs', LOOK_ROOF_MODES = ['auto', 'off', 'on'];
const lookRoof = { mode: 'auto', hidden: new Set(), boxes: new Map(), at: 0 };
try { const m = localStorage.getItem(LOOK_ROOF_KEY); if (LOOK_ROOF_MODES.includes(m)) lookRoof.mode = m; } catch (e) {}
function lookRoofLabel() { return 'Roofs: ' + { auto: 'Auto', off: 'Off', on: 'On' }[lookRoof.mode]; }
function lookRoofSet(mode) {
      if (!LOOK_ROOF_MODES.includes(mode)) return;
      lookRoof.mode = mode;
      try { localStorage.setItem(LOOK_ROOF_KEY, mode); } catch (e) {}
      lookRoofShowMode();
      lookRoof.at = 0;
    }
function lookRoofCycle() { lookRoofSet(LOOK_ROOF_MODES[(LOOK_ROOF_MODES.indexOf(lookRoof.mode) + 1) % LOOK_ROOF_MODES.length]); }
// The button in Places and the Auto / On / Off buttons in the menu's World tab show the same choice
function lookRoofShowMode() {
      const b = document.querySelector('#btnToggleRoof span'); if (b) b.textContent = lookRoofLabel();
      document.querySelectorAll('#roofModeGroup [data-roof-mode]').forEach(c => c.setAttribute('aria-pressed', String(c.dataset.roofMode === lookRoof.mode)));
    }
// the building a roof belongs to: its ancestor hanging straight off the scene
function lookRoofRoot(o) { let r = o; while (r.parent && r.parent !== scene) r = r.parent; return r; }
// The building's box: as wide and deep as its roofs and decks together (parts), as high as all of it. Not the whole
// group's: a thing in it lying outside stretched the north building's over the Workshop, and its roof went off when he
// was only near there (BUG-95)
function lookRoofBox(root, parts) {
      let c = lookRoof.boxes.get(root);
      if (!c || c.n !== parts.length) {   // (a Blender model that comes later brings its own roof)
        const all = new THREE.Box3().setFromObject(root), box = new THREE.Box3();
        parts.forEach(o => box.union(new THREE.Box3().setFromObject(o)));
        if (box.isEmpty()) box.copy(all);
        box.min.y = all.min.y; box.max.y = all.max.y;
        lookRoof.boxes.set(root, c = { n: parts.length, box });
      }
      return c.box;
    }
function lookRoofParts() {
      const list = (typeof cutawayRoofMeshes !== 'undefined' ? cutawayRoofMeshes : []).slice();
      if (typeof interiorRooms !== 'undefined') Object.values(interiorRooms).forEach(r => { if (r && r.roof) list.push(r.roof); });
      return list.filter(o => o && o.parent);
    }
const lookRoofV = new THREE.Vector3(), lookRoofB = new THREE.Box3();
// Following him over his shoulder (js/followcam.js) the lens is in the room with him: in Auto what is over it
// stays on, a ceiling and not open sky. His visits take the roof off or thin it out themselves (js/interiors.js,
// js/basements.js, js/workshopbuilding.js), so it is put back here, and left as they had it once the view is
// from above again while he is still inside. (LOOK_ROOF_SOLID marks a material still as set here)
const LOOK_ROOF_SOLID = 0.951;
const lookRoofKept = new Map();   // roof part -> { off: his visit had hidden it, mats: material -> its opacity in the visit }
function lookRoofKeep(o) {
      let r = lookRoofKept.get(o);
      if (!r) lookRoofKept.set(o, r = { off: false, mats: new Map() });
      if (!o.visible) { r.off = !lookRoof.hidden.has(o) || r.off; o.visible = true; }
      o.traverse(m => { if (m.material) [].concat(m.material).forEach(mm => {
        if (!mm.transparent || mm.opacity >= 0.9 || mm.userData.fcamFade) return;
        r.mats.set(mm, mm.opacity); mm.opacity = LOOK_ROOF_SOLID;
      }); });
    }
function lookRoofUnkeep(o, inside) {
      const r = lookRoofKept.get(o);
      lookRoofKept.delete(o);
      if (!r || !inside) return;   // (he is out: the visit has closed the building up again itself)
      let mine = true;
      r.mats.forEach((op, mm) => { if (mm.opacity === LOOK_ROOF_SOLID) mm.opacity = op; else mine = false; });
      if (r.off && mine) o.visible = false;
    }
// The lens under this part (up to its top, so a gable's slope counts), with a little slack both ways
function lookRoofOverLens(o) {
      if (!(typeof fcamViewOn === 'function' && fcamViewOn()) && !(typeof fcamEyesOn === 'function' && fcamEyesOn())) return false;
      return camera.position.y < lookRoofB.setFromObject(o).max.y + (lookRoofKept.has(o) ? 0.3 : -0.3);
    }
// The Workshop's decks are in the roofs' list, but they are floors too. With the lens in there and him somewhere else
// (or on another floor), the floor under the lens stays and what is over it goes: for a visitor by the floor he is on
// (js/shopvisit.js), in Explore by the height of the lens. null: not a floor, or the lens is not in that building (BUG-226)
function lookRoofFloorShown(o, camIn, kIn) {
      const n = typeof wsDeckMeshes !== 'undefined' && wsDeckMeshes.includes(o) ? 2 : typeof wsDeck3Meshes !== 'undefined' && wsDeck3Meshes.includes(o) ? 3 : 0;
      if (!n || !camIn) return null;
      if (typeof shopVisit !== 'undefined' && shopVisit.on) return shopVisit.floor >= n;
      if (kIn) return null;   // (his own floor decides)
      return camera.position.y > lookRoofB.setFromObject(o).max.y;
    }
function lookRoofApply() {
      const now = performance.now();
      if (now - lookRoof.at < 250 && lookRoof.mode !== 'on') {
        lookRoof.hidden.forEach(o => { o.visible = false; });
        if (lookRoofKept.size && (fcamViewOn() || (typeof fcamEyesOn === 'function' && fcamEyesOn()))) lookRoofKept.forEach((r, o) => lookRoofKeep(o));
        return;
      }
      lookRoof.at = now;
      const mode = lookRoof.mode, want = new Set(), keep = new Set(), inside = new Set();
      if (mode !== 'on' && typeof scene !== 'undefined') {
        const k = typeof keloGroup !== 'undefined' && keloGroup ? keloGroup.position : null;
        // which building he is in: an indoor trip's or a town interior's, else the one whose box holds him
        let hisRoot = null;
        if (typeof indoorTrip !== 'undefined' && indoorTrip.active && indoorTrip.site && indoorTrip.site.group) hisRoot = lookRoofRoot(indoorTrip.site.group);
        else if (typeof interiorVisitNow !== 'undefined' && interiorVisitNow && typeof interiorRooms !== 'undefined' && interiorRooms[interiorVisitNow.key]) hisRoot = lookRoofRoot(interiorRooms[interiorVisitNow.key].root);
        const byRoot = new Map(), parts = lookRoofParts();
        parts.forEach(o => { const r = lookRoofRoot(o); if (byRoot.has(r)) byRoot.get(r).push(o); else byRoot.set(r, [o]); });
        parts.forEach(o => {
          const root = lookRoofRoot(o), box = lookRoofBox(root, byRoot.get(root));
          const kIn = k && (root === hisRoot || (box.containsPoint(lookRoofV.set(k.x, Math.max(box.min.y, Math.min(box.max.y, k.y + 0.5)), k.z))));
          const camIn = box.containsPoint(camera.position);
          if (mode === 'auto' && !kIn && !camIn) return;
          const floor = lookRoofFloorShown(o, camIn, kIn);
          if (floor !== null) { if (!floor) want.add(o); return; }
          // in his building, only what is above his floor; elsewhere (Off) everything in the list
          if (kIn) { lookRoofB.setFromObject(o); if (!lookRoofB.isEmpty() && lookRoofB.min.y < k.y + 0.9) return; }
          if (kIn) inside.add(o);
          if (mode === 'auto' && kIn && lookRoofOverLens(o)) { keep.add(o); return; }
          want.add(o);
        });
      }
      [...lookRoofKept.keys()].forEach(o => { if (!keep.has(o)) lookRoofUnkeep(o, inside.has(o)); });
      keep.forEach(lookRoofKeep);
      // On: roofs stay solid even while he is inside (visits drop their opacity; this wins, just before drawing)
      if (mode === 'on') lookRoofParts().forEach(o => o.traverse(m => { const mm = m.material; if (mm && !Array.isArray(mm) && mm.transparent && mm.opacity < 0.9) mm.opacity = 0.95; }));
      lookRoof.hidden.forEach(o => { if (!want.has(o)) o.visible = true; });
      want.forEach(o => { o.visible = false; });
      lookRoof.hidden = want;
      // roof-top things on hidden buildings: chimney smoke and the pennants
      const anyHidden = want.size > 0;
      if (typeof ambFlags !== 'undefined' && ambFlags) ambFlags.visible = !(mode === 'off' || (anyHidden && mode === 'auto'));
      if (typeof ambSmoke !== 'undefined' && ambSmoke && graphics().smoke) ambSmoke.visible = !(mode === 'off');
    }
window.addEventListener('keydown', e => {
  if (e.code !== 'KeyT' || e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.defaultPrevented) return;
  // (a key pressed in the open menu or a dialog is not meant for the world: no other world key works there either)
  if (document.body.classList.contains('menu-open') || document.querySelector('.ui-dialog:not(.hidden)')) return;
  const t = e.target; if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
  lookRoofCycle();
});

// --- 7. Each frame -----------------------------------------------------------------------------------
let lookTime = 0;
function lookFrame(now) {
      const dt = Math.min(0.1, lookFrame.last ? (now - lookFrame.last) / 1000 : 0.016);
      lookFrame.last = now;
      lookTime += dt;
      lookSyncFog(dt);
      lookUpdateFinal();
      const s = SKY_STATE, q = graphics();
      LOOK_GROUND_U.keloTime.value = lookTime;
      lookUpdateWindows(now);
      if (hemiLight) LOOK_KELO_U.lookRimCol.value.copy(typeof LA_SHADE !== 'undefined' && LA_SHADE.on ? LA_SHADE.base : hemiLight.color).multiplyScalar(LOOK.kelo.rim * (0.25 + 0.75 * s.day) * (q.grade ? 1 : 0.6));
      LOOK_GROUND_U.keloSunW.value.copy(s.sunDir);
      LOOK_GROUND_U.keloHShadow.value = LOOK_GROUND_U.keloHMap.value && q.groundBlend > 0 ? 1 : 0;
      // Clouds painted into the sky dome (three's Sky, lit by its own sun): Medium and High
      if (typeof skyMesh !== 'undefined' && skyMesh && skyMesh.material.uniforms.cloudCoverage) {
        const su = skyMesh.material.uniforms, C = LOOK.skyClouds;
        su.cloudCoverage.value = q.skyClouds ? Math.min(0.95, C.coverage + C.overcast * (s.overcast || 0)) : 0;
        su.cloudDensity.value = C.density; su.cloudScale.value = C.scale; su.cloudElevation.value = C.elevation;
        su.time.value = lookTime;
      }
      LOOK_WATER_U.lookSunDir.value.copy(s.sunDir);
      if (sunLight) LOOK_WATER_U.lookSunCol.value.copy(sunLight.color);
      LOOK_WATER_U.lookGlitter.value = s.sinElev > 0 ? (6 + 30 * s.dusk) * s.day * (1 - (s.overcast || 0)) * (q.groundBlend > 0 ? 1 : 0) : 0;
      LOOK_GROUND_U.keloCloudAmt.value = q.cloudShadows ? LOOK.cloudShadow.strength * s.day * (1 - 0.6 * s.dusk) * (1 - 0.7 * (s.overcast || 0)) : 0;
      if (typeof windShown !== 'undefined' && windShown) {
        const a = windShown.angle || 0, sp = 0.6 + (windShown.s || 0.3);
        LOOK_GROUND_U.keloWind.value.set(Math.cos(a) * sp, Math.sin(a) * sp);
      }
    }

function lookAfterWorldReady() {
      if (typeof keloEveryFrame === 'function') keloEveryFrame(lookFrame);
      // roofs are solid now (hidden cleanly by the roof setting instead of see-through)
      if (state.roofCutaway) { state.roofCutaway = false; (typeof cutawayRoofMeshes !== 'undefined' ? cutawayRoofMeshes : []).forEach(r => { if (r.material && r.material.opacity < 0.9) r.material.opacity = 0.95; }); }
      lookRoofShowMode();
      setTimeout(lookBakeHeights, 3000);
      lookApplyLevelExtras();
    }

// Things that follow the level but live outside realism.js
function lookApplyLevelExtras() {
      const q = graphics();
      if (!q.waterSSR) disposeLookPrev();
      if (typeof terrainGroundMesh !== 'undefined' && terrainGroundMesh && terrainGroundMesh.material.userData.keloTerrain) {
        const m = terrainGroundMesh.material;
        if (m.defines.KELO_BLEND !== (q.groundBlend || 0)) { m.defines.KELO_BLEND = q.groundBlend || 0; m.needsUpdate = true; }
      }
      if (typeof ambApplyLevel === 'function') ambApplyLevel();
      if (typeof scatCardEdges === 'function') scatCardEdges();
    }

// Settings: the picker's options read Low / Medium / High (values stay the same)
window.addEventListener('DOMContentLoaded', () => {
  document.getElementById('roofModeGroup')?.addEventListener('click', e => {
    const c = e.target.closest('[data-roof-mode]');
    if (c) lookRoofSet(c.dataset.roofMode);
  });
  lookRoofShowMode();
  const sel = document.getElementById('graphicsLevelSelect');
  if (!sel) return;
  Array.from(sel.options).forEach(o => { if (GRAPHICS_LEVELS[o.value]) o.textContent = GRAPHICS_LEVELS[o.value].label; });
});
