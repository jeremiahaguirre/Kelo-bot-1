// Kelo-bot-1 — js/weather.js
// Loaded after wind.js. Rain and ice.
//   - Rain: spring brings showers (worked out from his calendar like the wind, so a reload agrees).
//     You see streaks of rain, darker skies, the ground goes dark and glossy, and puddles collect.
//     It soaks his plantings and garden beds, so they grow faster. The first shower is a discovery;
//     after that he either enjoys it or heads indoors, and he may ask for an umbrella.
//   - Ice: in winter the lake freezes over, thin at first, thickest mid-winter, rotten near spring.
//     He won't step onto it until he has found out it is safe: he looks at it from the shore, reads
//     up at NetNode (ice holds a person once it is about 10 cm thick), then drills a test hole near the
//     shore each winter and measures. Only then does he walk out on it. Open water is still deadly:
//     where there is no ice (or it has thawed under him) he sinks, as before (js/vehicles.js).

const ICE_SAFE_CM = 10;   // what he reads: clear lake ice this thick holds a person
const ICE_HOLDS_CM = 5;   // what the ice really holds: thinner than this and he goes through
const RAIN_GROWTH = 2;    // rain makes plantings grow this much faster on top of their own pace
const ICE_Y = typeof WATER_LEVEL === 'number' ? WATER_LEVEL + 0.035 : -0.145;

// For testing or a visitor's preview: true / false forces rain on or off (js/tryit.js)
let rainOverride = null;
let rainfall = null;
let puddleGroup = null;
let iceSheet = null;
let iceHoleMesh = null;
let rainShown = 0;   // eased 0..1: how hard it is raining on screen
let wetShown = 0;    // eased 0..1: how wet the ground looks (dries slower than the rain stops)
let iceTesting = false;
let lastRainReaction = 0;
let lastIceEdgeNote = 0;
let weatherApplied = { rain: -1, ice: -1 };

// --- Working out the weather -------------------------------------------------------------------
// Spring: about half the days are showery, and on those days most hours have rain
function rainForHour(hourIndex) {
      const day = Math.floor(hourIndex / 24);
      const hash = typeof windHash === 'function' ? windHash : (n => ((Math.sin(n * 12.9898) * 43758.5453) % 1 + 1) % 1);
      return hash(7000003 + day) < 0.5 && hash(7100003 + hourIndex) < 0.6;
    }

function isRaining() {
      if (rainOverride !== null) return rainOverride;
      const w = typeof worldNow === 'function' ? worldNow() : null;
      if (!w || w.season !== 'Spring') return false;
      return rainForHour((w.day - 1) * 24 + Math.floor(w.hour));
    }

// How thick the lake ice is today, in centimetres: it forms in the first weeks of winter, is
// thickest in the middle and rots in the last weeks before spring
function iceThicknessCm(w = worldNow()) {
      if (w.season !== 'Winter') return 0;
      const d = (w.dayOfYear - 1 - 355 + 365) % 365; // days since winter began
      if (d > 89) return 30; // a previewed winter (js/tryit.js): good mid-winter ice
      return Math.max(0, Math.round(Math.min(35, d * 1.2) - Math.max(0, (d - 74) * 2.4)));
    }

function lakeFrozen() {
      return iceThicknessCm() > 0;
    }

// What the ice looks like, in his words: as applyIceLook draws it, or he called an all but clear skin "hard and white" (BUG-648)
const ICE_CLEAR_CM = 5, ICE_THICK_CM = 15;
function iceLookWords(cm = iceThicknessCm()) { return cm < ICE_CLEAR_CM ? 'skin' : cm < ICE_THICK_CM ? 'dark' : 'thick'; }
const ICE_SAY = {
  edge: { skin: "There's a thin skin of ice on the lake. I'm not stepping on that.", dark: "The lake has gone hard and dark. I'm not stepping on it until I know it holds.", thick: "The lake has frozen hard, and snow drifts over it. I'm not stepping on it until I know it holds." },
  first: { skin: 'A thin skin of ice lies over the lake! I can still see the water under it. Could it ever hold me?', dark: 'The whole lake has frozen over. The ice is dark, like glass. It looks like I could walk on it... but could I?', thick: 'The whole lake has frozen hard, and snow drifts over it. It looks like I could walk on it... but could I?' },
  diary: { skin: 'the cold put a thin skin of ice on the lake, so clear that I could see the water under it. That would never hold me, and deep water is right below it.', dark: 'the cold turned the top of the lake into dark, smooth ice. It looks solid enough to walk on, but deep water is still under it.', thick: 'the cold turned the top of the lake into ice. It looks solid enough to walk on, but deep water is still under it.' },
  mind: { skin: 'a thin, clear skin of ice has formed on the lake; it could not hold you', dark: 'the lake has frozen over, dark and smooth, and you do not know yet whether it would hold you', thick: 'the lake has frozen hard, with drifts of snow on it, and you do not know yet whether it would hold you' }
};

// Which winter it is, so he tests the ice again each year
function winterId(w = worldNow()) {
      return w.dayOfYear >= 356 ? w.year : w.year - 1;
    }

// He walks on the ice only once he knows it is safe: he has learned the rule, tested it this
// winter, and it is still thick enough
function iceKnownSafeNow() {
      return Boolean(state.knowsIceSafe && state.iceTestedWinter === winterId() && iceThicknessCm() >= ICE_SAFE_CM);
    }

// Where the ice really holds him, his feet stand on top of it (js/scene.js); elsewhere -Infinity
function iceFloorAt(p) {
      if (typeof laIsAway === 'function' && laIsAway()) return -Infinity;
      if (!p || p.z < 6 || iceThicknessCm() < ICE_HOLDS_CM) return -Infinity;
      return typeof waterDepthAt === 'function' && waterDepthAt(p) > 0 ? ICE_Y : -Infinity;
    }

// A step out onto the frozen lake that he isn't sure of: he stops at the edge instead (js/scene.js)
// (`from`: where the step began. One who stands on it already may walk off it)
function iceStepBlocked(p, from = null) {
      if (typeof laIsAway === 'function' && laIsAway()) return false;
      if (state.riding || !lakeFrozen() || iceTesting || iceKnownSafeNow()) return false;
      if (typeof waterDepthAt !== 'function' || waterDepthAt(p) < 0.12) return false;
      // (a hole he dug goes down below the lake's level, and is no lake: he stood in his own hole in winter and every step out of it was taken back, for
      // good, 2026-12-24, BUG-523)
      if (from && waterDepthAt(from) >= 0.12) return false;
      if ((state.digSites || []).some(s => Math.hypot(s.x - p.x, s.z - p.z) < 2.6 + (s.depth || 0) * 0.45)) return false;
      // (the farm's drainage ditch lies lower than the lake, but it is a ditch: he steps over it, or his fence is never done in winter)
      if (typeof farmInSite === 'function' && typeof farmSite === 'function' && farmSite() && farmInSite(p.x, p.z)) return false;
      if (Date.now() - lastIceEdgeNote > 120000) {
        lastIceEdgeNote = Date.now();
        state.speechBubble = state.knowsIceRule
          ? "I won't step on the ice until I've checked how thick it is."
          : ICE_SAY.edge[iceLookWords()];
        if (!state.isPracticing && !state.isBusy) doWhenFree(() => iceOuting('At the Edge of the Ice'), { key: 'ice-outing' });
      }
      return true;
    }

// --- How it looks ------------------------------------------------------------------------------
function buildRainfall() {
      const count = 2200;
      const pts = new Float32Array(count * 6);
      for (let i = 0; i < count; i++) {
        const x = (Math.random() - 0.5) * 56, y = Math.random() * 24, z = (Math.random() - 0.5) * 56;
        pts.set([x, y, z, x, y + 0.45, z], i * 6);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      rainfall = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xc9d6e8, transparent: true, opacity: 0, depthWrite: false }));
      rainfall.frustumCulled = false;
      rainfall.visible = false;
      if (typeof LA_LAYER === 'number') rainfall.layers.enable(LA_LAYER);
      scene.add(rainfall);
    }

// Puddles collect in the flattest open spots across the entire valley and town streets
function buildPuddles() {
      puddleGroup = new THREE.Group();
      const rng = typeof makeRng === 'function' ? makeRng('kelo1-puddles') : Math.random;
      const mat = new THREE.MeshStandardMaterial({ color: 0x51677d, roughness: 0.04, metalness: 0.35, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
      if (typeof materialReflections === 'function') { mat.envMap = materialReflections(); mat.envMapIntensity = 1.1; }
      let placed = 0;
      for (let i = 0; i < 900 && placed < 48; i++) {
        const x = (rng() - 0.5) * 260, z = -105 + rng() * 111;
        const h = getAnalyticalGroundHeight(x, z);
        const slope = Math.abs(getAnalyticalGroundHeight(x + 0.8, z) - getAnalyticalGroundHeight(x - 0.8, z)) + Math.abs(getAnalyticalGroundHeight(x, z + 0.8) - getAnalyticalGroundHeight(x, z - 0.8));
        if (slope > 0.07 || h > 2.2) continue;
        if (Object.values(TOWN_LOCATIONS).some(l => Math.hypot(l.x - x, l.z - z) < 3)) continue;
        if (worldObstacles.some(o => Math.hypot(o.x - x, o.z - z) < o.r + 1)) continue;
        if (typeof HOUSE !== 'undefined' && Math.abs(x - HOUSE.x) < HOUSE.w / 2 + 1 && Math.abs(z - HOUSE.z) < HOUSE.d / 2 + 2.5) continue;
        if (typeof STOREHOUSE !== 'undefined' && Math.abs(x - STOREHOUSE.x) < STOREHOUSE.w / 2 + 1 && Math.abs(z - STOREHOUSE.z) < STOREHOUSE.d / 2 + 1) continue;
        if (typeof townBuildingAt === 'function' && townBuildingAt(x, z, 1)) continue;
        const r = 0.48 + rng() * 0.8;
        const puddle = new THREE.Mesh(new THREE.CircleGeometry(r, 20), mat);
        puddle.rotation.x = -Math.PI / 2;
        puddle.scale.set(1, 0.55 + rng() * 0.45, 1);
        puddle.rotation.z = rng() * Math.PI;
        const road = typeof roadSurfaceTopAt === 'function' ? roadSurfaceTopAt(x, z) : null;   // (on a road's top, not under it: js/roads.js)
        puddle.position.set(x, Math.max(h, road === null || road > h + 0.12 ? h : road) + 0.025, z);
        puddle.receiveShadow = true;
        puddleGroup.add(puddle);
        placed++;
      }
      puddleGroup.userData.mat = mat;
      puddleGroup.visible = false;
      scene.add(puddleGroup);
    }

// Lake ice (BUG-253: one 13-unit picture laid out 26 by 14 times showed as a checkerboard from above). Now two small maps the
// shader mixes by world position, at sizes that never fall in step, so nothing repeats to the eye: ICE_BIG where snow has
// drifted (red), where the ice froze clear and black (green), which of the fine pictures shows (blue), a wobble (alpha);
// ICE_FINE the grain of the drifts (red), cracks (green), frozen-in bubbles (blue). Both close on themselves at their edges.
// Worked out at once when there is ice to see (applyIceLook), else a piece a frame once the world is shown: 0.1 s of every start
const iceBig = { steps: null, tex: null };
function iceBigReady(all) {
      while (iceBig.steps) { if (iceBig.steps.next().done) { iceBig.steps = null; iceBig.tex.needsUpdate = true; } if (!all) return; }
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(() => { if (iceBig.steps && !(typeof keloShaderWarmup !== 'undefined' && keloShaderWarmup.frame === null)) iceBigReady(false); });
function iceBigTexture() {
      const data = new Uint8Array(256 * 256 * 4), tex = new THREE.DataTexture(data, 256, 256, THREE.RGBAFormat);
      tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      iceBig.tex = tex; iceBig.steps = iceBigSteps(data);
      return tex;
    }
function* iceBigSteps(data) {
      const N = 256, rnd = iceRandom(29);
      for (let ch = 0; ch < 4; ch++) {
        const sum = new Float32Array(N * N); let lo = Infinity, hi = -Infinity;
        for (let o = 0, cells = 5, amp = 1; o < 5; o++, cells *= 2, amp *= 0.55) {
          // (drifts lie along the wind: half as many cells one way)
          const cx = cells, cy = ch === 0 ? cells * 2 : cells, g = Float32Array.from({ length: cx * cy }, rnd);
          const line = (n, c) => { const A = new Uint16Array(n), B = new Uint16Array(n), T = new Float64Array(n); for (let i = 0; i < n; i++) { const u = i / n * c, a = Math.floor(u), t = u - a; A[i] = a % c; B[i] = (a + 1) % c; T[i] = t * t * (3 - 2 * t); } return [A, B, T]; };
          const [P, Q, U] = line(N, cx), [Ya, Yb, V] = line(N, cy);
          for (let j = 0; j < N; j++) { const a = Ya[j] * cx, b = Yb[j] * cx, v = V[j], row = j * N; for (let i = 0; i < N; i++) { const p = P[i], q = Q[i], u = U[i]; sum[row + i] += amp * ((g[a + p] * (1 - u) + g[a + q] * u) * (1 - v) + (g[b + p] * (1 - u) + g[b + q] * u) * v); } }
          yield;
        }
        for (const v of sum) { if (v < lo) lo = v; if (v > hi) hi = v; }
        for (let k = 0; k < N * N; k++) data[k * 4 + ch] = Math.round((sum[k] - lo) / (hi - lo) * 255);
        yield;
      }
    }
function iceRandom(seed) { return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }
function iceFineTexture() {
      const size = 512, c = document.createElement('canvas');
      c.width = c.height = size;
      const ctx = c.getContext('2d'), rnd = iceRandom(11);
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, size, size);
      ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      // (everything drawn again over the opposite edge, so the picture closes on itself)
      const round = draw => { for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) { ctx.save(); ctx.translate(dx, dy); draw(); ctx.restore(); } };
      for (let i = 0; i < 150; i++) {   // the wind's streaks in the snow
        const x = rnd() * size, y = rnd() * size, l = 40 + rnd() * 110, b = (rnd() - 0.5) * 18, e = (rnd() - 0.5) * 12;
        ctx.strokeStyle = `rgba(255,0,0,${0.06 + rnd() * 0.13})`; ctx.lineWidth = 2 + rnd() * 12;
        round(() => { ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + l / 2, y + b, x + l, y + e); ctx.stroke(); });
      }
      const cracks = [], crack = (x, y, a, len, w) => {   // thin jagged lines that branch
        const P = [[x, y]]; cracks.push([P, w]);
        for (let s = 0; s < len; s++) {
          a += (rnd() - 0.5) * 0.45; x += Math.cos(a) * 9; y += Math.sin(a) * 9; P.push([x, y]);
          if (rnd() < 0.07 && w > 0.7) crack(x, y, a + (rnd() < 0.5 ? 1 : -1) * (0.5 + rnd() * 0.8), len / 2, w * 0.6);
        }
      };
      for (let i = 0; i < 7; i++) crack(rnd() * size, rnd() * size, rnd() * Math.PI * 2, 16 + rnd() * 26, 1.5);
      cracks.forEach(([P, w]) => { ctx.strokeStyle = 'rgba(0,255,0,0.8)'; ctx.lineWidth = w; round(() => { ctx.beginPath(); P.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); }); });
      for (let i = 0; i < 420; i++) {   // bubbles, white, in loose swarms
        const x = rnd() * size, y = rnd() * size, q = 0.6 + rnd() * rnd() * 3; ctx.fillStyle = `rgba(0,0,255,${0.25 + rnd() * 0.5})`;
        round(() => { ctx.beginPath(); ctx.arc(x, y, q, 0, Math.PI * 2); ctx.fill(); });
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      if (typeof renderer !== 'undefined' && renderer && renderer.capabilities) tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      return tex;
    }
function iceMaterial() {
      const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.22, metalness: 0, transparent: true, opacity: 0.92 });
      const uniforms = { iceBig: { value: iceBigTexture() }, iceFine: { value: iceFineTexture() } };
      mat.userData.uniforms = uniforms;
      mat.onBeforeCompile = shader => {
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = 'varying vec2 vIceP;\n' + shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n\tvIceP = ( modelMatrix * vec4( transformed, 1.0 ) ).xz;');
        shader.fragmentShader = `varying vec2 vIceP;
uniform sampler2D iceBig; uniform sampler2D iceFine;
// a long crack about every \`gap\` units along d, each somewhere else in its strip, broken off here and there
float iceLongCrack( vec2 p, vec2 d, float gap, vec2 w ) {
	float s = dot( p, d ) / gap + ( w.x - 0.5 ) * 0.9, k = floor( s );
	float at = 0.2 + 0.6 * fract( sin( k * 91.7 ) * 437.5 ), off = abs( s - k - at ) * gap;
	float there = step( 0.35, fract( sin( k * 37.3 ) * 171.3 ) ) * smoothstep( 0.4, 0.5, w.y );
	return there * ( 1.0 - smoothstep( 0.03, 0.05 + fwidth( s ) * gap, off ) ) * min( 1.0, 0.09 / ( fwidth( s ) * gap ) );
}
` + shader.fragmentShader
          .replace('#include <color_fragment>', `#include <color_fragment>
	vec2 iceQ = vec2( vIceP.x * 0.83 - vIceP.y * 0.56, vIceP.x * 0.56 + vIceP.y * 0.83 );
	vec4 iceA = texture2D( iceBig, vIceP / 437.0 ), iceB = texture2D( iceBig, iceQ / 113.0 + 0.37 );
	vec4 iceF = mix( texture2D( iceFine, vIceP / 17.0 ), texture2D( iceFine, iceQ / 29.0 ), smoothstep( 0.42, 0.58, iceB.b ) );
	float iceSnow = smoothstep( 0.4, 0.62, iceA.r * 0.45 + iceB.r * 0.55 + ( iceF.r - 0.35 ) * 0.07 );
	float iceClear = ( 1.0 - iceSnow ) * smoothstep( 0.45, 0.62, iceA.g * 0.5 + iceB.g * 0.5 );
	float iceCrack = max( iceF.g * smoothstep( 0.35, 0.6, iceA.a ), max( iceLongCrack( vIceP, vec2( 0.34, 0.94 ), 31.0, vec2( iceB.a, iceA.b ) ), iceLongCrack( vIceP, vec2( 0.92, -0.39 ), 47.0, vec2( iceB.b, iceA.g ) ) ) );
	vec3 iceCol = mix( vec3( 0.44, 0.55, 0.62 ), vec3( 0.09, 0.16, 0.21 ), iceClear * 0.8 );
	iceCol = mix( iceCol, vec3( 0.7, 0.78, 0.82 ), iceF.b * 0.5 * ( 1.0 - iceSnow ) );
	iceCol = mix( iceCol, vec3( 0.8, 0.86, 0.9 ), iceCrack * 0.75 * ( 1.0 - iceSnow ) );
	iceCol = mix( iceCol, vec3( 0.84, 0.87, 0.9 ) * ( 0.94 + 0.12 * iceF.r ), iceSnow );
	diffuseColor.rgb *= iceCol;`)
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = mix( mix( 0.3, 0.12, iceClear ), 0.9, max( iceSnow, iceCrack * 0.5 ) );');
      };
      return mat;
    }

function buildIceSheet() {
      const mat = iceMaterial();
      if (typeof materialReflections === 'function') { mat.envMap = materialReflections(); mat.envMapIntensity = 0.45; }
      // from the shoreline out, over the open water it covers, all of it (js/scene.js: the sea is 300 deep and as wide as the far lands)
      const w = FAR_LANDS.maxX - FAR_LANDS.minX;
      iceSheet = new THREE.Mesh(new THREE.PlaneGeometry(w, 300), mat);
      iceSheet.rotation.x = -Math.PI / 2;
      iceSheet.position.set((FAR_LANDS.minX + FAR_LANDS.maxX) / 2, ICE_Y, 6 + 150);
      iceSheet.receiveShadow = true;
      iceSheet.visible = false;
      scene.add(iceSheet);
    }

const _weatherIceWhite = new THREE.Color(0xffffff);
const _weatherRainGrey = new THREE.Color(0x7d8896);
const _weatherSkyGrey = new THREE.Color(0x6b7684);

// The ice and the lake boats follow the season; called every few seconds
function applyIceLook() {
      const cm = iceThicknessCm();
      if (weatherApplied.ice === cm) return;
      weatherApplied.ice = cm;
      if (iceSheet) {
        if (cm > 0) iceBigReady(true);
        iceSheet.visible = cm > 0;
        // Thin new ice is dark and see-through; thick ice is white and solid
        const k = Math.min(1, cm / 25);
        iceSheet.material.opacity = Math.min(1, 0.7 + 0.5 * k);   // (nothing of the water shows through 15 cm: it need not be drawn)
        if (typeof lakeWaterMesh !== 'undefined' && lakeWaterMesh) lakeWaterMesh.visible = iceSheet.material.opacity < 1;
        iceSheet.material.color.setHex(0x8fb3cf).lerp(_weatherIceWhite, k);
      }
      // The sailboat is hauled out and Ogopogo stays down under the ice
      if (typeof sailboatGroup !== 'undefined' && sailboatGroup) sailboatGroup.visible = cm === 0;
      if (typeof ogopogoGroup !== 'undefined' && ogopogoGroup) ogopogoGroup.visible = cm === 0;
      if (cm === 0 && iceHoleMesh) { scene.remove(iceHoleMesh); iceHoleMesh = null; }
    }

// Rain darkens the sky and the light (wraps the day-and-night light in js/worldclock.js)
function rainDimSky() {
      if (!scene || rainShown < 0.01 || state.lightingMode === 'manual') return;
      const k = rainShown * 0.55;
      if (scene.background && scene.background.isColor) scene.background.lerp(_weatherRainGrey, k);
      if (scene.fog) scene.fog.color.lerp(_weatherRainGrey, k);
      if (sunLight) sunLight.intensity *= 1 - 0.5 * rainShown;
      if (hemiLight) hemiLight.intensity *= 1 - 0.15 * rainShown;
      if (typeof skyDome !== 'undefined' && skyDome) {
        skyDome.material.uniforms.topColor.value.lerp(_weatherSkyGrey, k);
        skyDome.material.uniforms.horizonColor.value.lerp(_weatherRainGrey, k);
      }
    }
const baseApplyTimeOfDay = applyTimeOfDay;
applyTimeOfDay = function () {
      baseApplyTimeOfDay();
      rainDimSky();
    };

// Every frame: ease the rain in and out, move the drops, wet and dry the ground
let weatherLookMeteors = null;
let weatherLookMist = null;

function updateWeatherLook(t, dt) {
      const raining = isRaining();
      const before = rainShown;
      rainShown += ((raining ? 1 : 0) - rainShown) * (1 - Math.exp(-0.9 * dt));
      // The ground soaks up quickly and dries out slowly
      wetShown += ((raining ? 1 : 0) - wetShown) * (1 - Math.exp(-(raining ? 0.25 : 0.03) * dt));
      if (Math.abs(rainShown - before) > 0.002 && Math.abs(rainShown - weatherApplied.rain) > 0.08) {
        weatherApplied.rain = rainShown;
        if (typeof applyTimeOfDay === 'function') applyTimeOfDay();
      }
      if (rainfall) {
        rainfall.visible = rainShown > 0.02;
        rainfall.material.opacity = 0.6 * rainShown;
        if (rainfall.visible) {
          // (round what he looks at, but never further off than its own size: from high over the train the shower hung round it like a cloud, the sky round the lens dry)
          const c = controls ? controls.target : { x: 0, y: 0, z: 0 }, q = camera.position, far = Math.hypot(c.x - q.x, c.y - q.y, c.z - q.z), k = far > 18 ? 18 / far : 1;
          rainfall.position.set(q.x + (c.x - q.x) * k, q.y + (c.y - q.y) * k - 4, q.z + (c.z - q.z) * k);
          // Drops fall fast and slant with the wind
          const w = typeof windNow === 'function' ? windNow() : { dx: 0, dz: 0, strength: 0 };
          const fall = 20 * dt, sx = w.dx * w.strength * 6 * dt, sz = w.dz * w.strength * 6 * dt;
          const lean = w.strength * 0.18;
          const p = rainfall.geometry.attributes.position, a = p.array;
          for (let i = 0; i < a.length; i += 6) {
            let x = a[i] + sx, y = a[i + 1] - fall, z = a[i + 2] + sz;
            if (y < 0) { y += 24; x = (Math.random() - 0.5) * 56; z = (Math.random() - 0.5) * 56; }
            if (x > 28) x -= 56; else if (x < -28) x += 56;
            if (z > 28) z -= 56; else if (z < -28) z += 56;
            a[i] = x; a[i + 1] = y; a[i + 2] = z;
            a[i + 3] = x - w.dx * lean; a[i + 4] = y + 0.45; a[i + 5] = z - w.dz * lean;
          }
          p.needsUpdate = true;
        }
      }
      // Wet ground: darker and glossier, with puddles that fill and shrink away
      if (typeof terrainGroundMesh !== 'undefined' && terrainGroundMesh) {
        const m = terrainGroundMesh.material;
        m.roughness = 0.95 - 0.4 * wetShown;
        m.color.setScalar(1 - 0.22 * wetShown);
      }
      if (puddleGroup) {
        puddleGroup.visible = wetShown > 0.05;
        puddleGroup.userData.mat.opacity = Math.min(0.85, wetShown * 1.1);
        const s = 0.5 + 0.5 * Math.min(1, wetShown * 1.4);
        puddleGroup.children.forEach(pd => { pd.scale.x = s; pd.scale.z = s; });
      }
      // Occasional night meteor streaks across the clear valley sky. Real meteors burn up 80-120 km up, so
      // they are drawn on the sky like the stars (js/realism.js: a 600-unit shell around the camera), at
      // 550 units and scaled so a streak spans a few degrees, not at treetop height.
      if (typeof scene !== 'undefined' && scene && typeof camera !== 'undefined' && camera) {
        const dark = typeof skyDarkness === 'function' ? skyDarkness() : 0;
        if (!weatherLookMeteors && dark > 0.72 && !raining) {
          weatherLookMeteors = Array.from({ length: 3 }, (_, i) => {
            const mat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
            const m = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.09, 4.5, 6), mat);
            m.rotation.z = Math.PI / 3;
            m.scale.setScalar(11);
            m.frustumCulled = false;
            m.renderOrder = -8;
            scene.add(m);
            return { m, mat, nextAt: t + 4 + i * 9, startAt: 0, az: 0, el: 0 };
          });
        }
        if (weatherLookMeteors) {
          weatherLookMeteors.forEach(mt => {
            if (dark <= 0.65 || raining) { mt.m.visible = false; return; }
            if (t >= mt.nextAt) {
              mt.startAt = t;
              mt.nextAt = t + 14 + Math.random() * 18;
              mt.az = Math.random() * Math.PI * 2;
              mt.el = 0.45 + Math.random() * 0.6; // about 26 to 60 degrees above the horizon
            }
            const age = t - mt.startAt;
            const active = mt.startAt > 0 && age >= 0 && age < 1.1;
            mt.m.visible = active;
            if (active) {
              const k = age / 1.1;
              const az = mt.az + k * 0.05, el = mt.el - k * 0.06, R = 550, ce = Math.cos(el);
              const cp = camera.position;
              mt.m.position.set(cp.x + Math.cos(az) * ce * R, cp.y + Math.sin(el) * R, cp.z + Math.sin(az) * ce * R);
              mt.mat.opacity = Math.sin(k * Math.PI) * 0.9;
            }
          });
        }
        // Morning lake mist hovering over the water at dawn
        const hr = typeof worldNow === 'function' ? worldNow().hour : 12;
        const mistAmt = (hr >= 5.2 && hr <= 8.5 && !raining) ? Math.sin(((hr - 5.2) / 3.3) * Math.PI) : 0;
        if (!weatherLookMist && mistAmt > 0.05 && typeof SITE !== 'undefined' && SITE.lake) {
          const mc = document.createElement('canvas');
          mc.width = mc.height = 128;
          const mctx = mc.getContext('2d');
          const mg = mctx.createRadialGradient(64, 64, 4, 64, 64, 64);
          mg.addColorStop(0, 'rgba(255,255,255,1)');
          mg.addColorStop(0.45, 'rgba(255,255,255,0.55)');
          mg.addColorStop(0.8, 'rgba(255,255,255,0.12)');
          mg.addColorStop(1, 'rgba(255,255,255,0)');
          mctx.fillStyle = mg;
          mctx.fillRect(0, 0, 128, 128);
          const mTex = new THREE.CanvasTexture(mc);
          const mMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0, map: mTex, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
          if (typeof boatMistOff === 'function') boatMistOff(mMat);   // (none in the boat he is in, js/boatwater.js)
          weatherLookMist = {
            mat: mMat,
            planes: Array.from({ length: 4 }, (_, i) => {
              const p = new THREE.Mesh(new THREE.PlaneGeometry(36, 14), mMat);
              p.userData.solidPass = 'morning mist';
              p.rotation.x = -Math.PI / 2;
              p.position.set(-25 + i * 24, 0.35 + (i % 2) * 0.25, Math.max(...[-1, 0, 1].map(k => siteShoreZ(-25 + i * 24 + k * 18))) + 8);
              scene.add(p);
              return p;
            })
          };
        }
        if (weatherLookMist) {
          weatherLookMist.mat.opacity = mistAmt * 0.18;
          weatherLookMist.planes.forEach((p, i) => {
            p.visible = mistAmt > 0.03;
            if (p.visible) p.position.x = (-25 + i * 24) + Math.sin(t * 0.12 + i) * 3.5;
          });
        }
      }
    }

// Rain soaks his plantings and garden beds (checked every few seconds)
function rainWatersPlants(ms) {
      if (!isRaining() || typeof plantcareLook === 'function') return; // js/plantcare.js soaks the soil itself
      (state.worldEdits || []).forEach(e => { if (e.type === 'plant') e.rainMs = (e.rainMs || 0) + ms * RAIN_GROWTH; });
      (state.gardenPlots || []).forEach(p => { p.growth = Math.min(100, p.growth + ms / 5000 * 0.4); });
    }

// --- Rain: finding out about it, then enjoying it or heading indoors ---------------------------
const RAIN_SHELTERS = ['couch', 'cafe', 'cyber', 'post_office'];
// Shelter is worth it only near by: all four stand in the town, and from the farm he ran 320 u to the cafe through that very rain, sat down for a moment and ran all the way
// back to his hens, twice in a quarter of an hour
const RAIN_SHELTER_NEAR = 80;
function rainShelterNear() {
      const far = p => Math.hypot(p.x - state.botPos.x, p.z - state.botPos.z), p = RAIN_SHELTERS.map(k => TOWN_LOCATIONS[k]).filter(Boolean).sort((a, b) => far(a) - far(b))[0];
      return p && far(p) < RAIN_SHELTER_NEAR ? p : null;
    }

function rainReactionTick() {
      if (typeof laIsAway === 'function' && laIsAway()) return;
      if (!isRaining() || state.isSleeping) return;
      if (state.isBusy || state.isBuilding || state.isPracticing || state.isCollectingMail) return;
      if (state.knowsRain && (Date.now() - lastRainReaction < 240000 || (typeof pursuitResting === 'function' && pursuitResting('rain')))) return;   // (enjoyed: a pastime like any other, not every eight minutes of his day)
      // Already indoors and dry
      if (state.knowsRain && RAIN_SHELTERS.includes(state.currentLocKey)) return;
      lastRainReaction = Date.now();
      reactToRain();
    }

// The umbrella for a shower: a whole one, not the one for the beach or the patio, and near enough to be fetched off its shelf (or still out). It was in his hand out of
// the air wherever he stood, torn or not, and shrank away in it again when the shower had been enjoyed
const RAIN_FETCH_NEAR = 45;
function rainUmbrellaOwned() { return ownedItemNames().find(n => /umbrella/i.test(n) && !/beach|patio|market|cocktail|toy/i.test(n) && !(typeof isBrokenItem === 'function' && isBrokenItem(n))) || null; }
function rainUmbrella() {
      const name = rainUmbrellaOwned();
      const S = TOWN_LOCATIONS.storehouse;
      return name && S && Math.hypot(S.x - state.botPos.x, S.z - state.botPos.z) < RAIN_FETCH_NEAR ? name : null;
    }
async function reactToRain(originLabel = 'Rain!') {
      if (state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      state.isPracticing = true;
      try {
        const firstTime = !state.knowsRain;
        state.targetPos = { ...state.botPos };
        if (firstTime) {
          state.moodEmoji = '🌧️';
          state.moodTitle = 'Water is falling from the sky!';
          state.speechBubble = 'Something is tapping on my head... water! Falling out of the sky!';
          if (typeof playEmote === 'function') playEmote('think', 3000);
          renderAllUI();
          await new Promise(r => setTimeout(r, 3500));
          state.speechBubble = state.knowsLakeDanger
            ? "Water nearly closed over my head once. But these are tiny drops. They don't hurt at all."
            : "Little drops, millions of them. They don't hurt. They just make everything shine.";
          renderAllUI();
          await new Promise(r => setTimeout(r, 3500));
          state.knowsRain = true;
          state.wonderLevel = Math.min(100, state.wonderLevel + 12);
          state.diaryEntries.unshift({
            time: 'First Rain', location: currentPlaceLabel(), mood: '🌧️ Water from the sky',
            vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
            text: 'Dear Diary, water fell out of the sky today, in drops too small to count. The ground went dark and shiny and puddles grew in the low spots. I think the clouds carry the lake up and let it go again. My plants must love it.'
          });
          if (typeof addConcept === 'function') addConcept({ name: 'Rain', emoji: '🌧️', definition: 'Clouds give water back to the ground in drops; it soaks the soil and makes plants grow.', builtFrom: ['the first spring shower'] }, 'Felt it on my shell');
        }
        // Enjoy it, or get out of it: calm and well he likes it; tired, jumpy or fed up he heads in
        const likes = state.rainLikes || 0;
        const umbrella = rainUmbrella();
        const shelter = !umbrella && Boolean(rainShelterNear()) && (state.calmLevel < 35 || state.health < 30 || Math.random() < 0.45 - likes * 0.08);
        if (shelter) await seekShelterFromRain(firstTime, originLabel);
        else await enjoyTheRain(firstTime, umbrella, originLabel);
        savePersistentBrainState();
        renderAllUI();
        return true;
      } finally {
        // (his umbrella stays in his hand: he takes it back to its shelf, js/storehouse.js putAwayItems)
        if (typeof setCarriedObject === 'function' && !(typeof jobOwed === 'function' && typeof carriedObject !== 'undefined' && carriedObject && jobOwed(carriedObject.userData.itemName))) setCarriedObject(null);
        state.isPracticing = false;
      }
    }

async function seekShelterFromRain(firstTime, originLabel) {
      const spot = rainShelterNear(); if (!spot) return;
      state.currentLocKey = spot.id;
      state.customPlaceName = null;
      state.targetPos = { x: spot.x, z: spot.z };
      state.moodEmoji = '☔';
      state.moodTitle = 'Getting out of the rain';
      state.speechBubble = `I'm getting soaked. I'll wait it out in ${spot.name === 'Living Room Couch' ? 'my house' : `the ${spot.name}`}.`;
      renderAllUI();
      if (!(await walkThere(spot, 'shelter'))) return;
      state.moodTitle = 'Listening to the rain';
      state.speechBubble = 'Dry in here. I can hear it drumming on the roof.';
      state.calmLevel = Math.min(100, state.calmLevel + 6);
      state.rainLikes = Math.max(-3, (state.rainLikes || 0) - 1);
      state.rainShelters = (state.rainShelters || 0) + 1;
      // Twice indoors waiting for it to stop: an umbrella would let him stay out
      if (state.rainShelters >= 2 && !rainUmbrellaOwned()) addItemRequest('An umbrella', 'tool', 'Spring keeps raining on me. With an umbrella I could stay outside and listen to it.', 'Rain');
      if (firstTime) state.diaryEntries[0].text += ' I went indoors to wait it out and listened to it on the roof.';
      renderAllUI();
      await new Promise(r => setTimeout(r, 4000));
    }

async function enjoyTheRain(firstTime, umbrella, originLabel) {
      if (typeof pursuitDone === 'function') pursuitDone('rain');
      if (umbrella && !(typeof fetchFromStorehouse === 'function' && await fetchFromStorehouse(umbrella))) umbrella = null;   // (off its shelf, by hand)
      state.moodEmoji = umbrella ? '☂️' : '🌦️';
      state.moodTitle = umbrella ? 'Walking in the rain under his umbrella' : 'Standing in the rain';
      state.speechBubble = umbrella ? 'Pitter-patter on my umbrella. I can stay out as long as I like.' : 'Pitter-patter on my shell. I like it! Everything smells new.';
      if (typeof playEmote === 'function') playEmote(umbrella ? 'wave' : 'dance', 3500);
      renderAllUI();
      await new Promise(r => setTimeout(r, 4000));
      // A splash through the nearest puddle
      let splashed = false;
      const puddle = puddleGroup && puddleGroup.children.slice().sort((a, b) => Math.hypot(a.position.x - state.botPos.x, a.position.z - state.botPos.z) - Math.hypot(b.position.x - state.botPos.x, b.position.z - state.botPos.z))[0];
      if (puddle && Math.hypot(puddle.position.x - state.botPos.x, puddle.position.z - state.botPos.z) < 14) {
        state.currentLocKey = 'custom';
        state.customPlaceName = 'a puddle';
        state.targetPos = { x: puddle.position.x, z: puddle.position.z };
        state.speechBubble = 'A puddle! Splash!';
        renderAllUI();
        splashed = await walkThere(puddle.position, 'the puddle');
        if (splashed) {
          if (typeof playEmote === 'function') playEmote('cheer', 2400);
          await new Promise(r => setTimeout(r, 2400));
        }
      }
      state.happiness = Math.min(100, state.happiness + 6);
      state.calmLevel = Math.min(100, state.calmLevel + 4);
      state.rainLikes = Math.min(5, (state.rainLikes || 0) + 1);
      if (firstTime) state.diaryEntries[0].text += ` I stood out in it${splashed ? ' and splashed through a puddle' : ''}. I like rain.`;
      state.changedLatelySummary = 'Enjoyed the spring rain';
    }

// --- Ice: from the shore, to the books, to a test hole, to walking on the lake ------------------
function iceChance() {
      if (!lakeFrozen() || state.isSleeping) return 0;
      if (!state.knowsIceRule) return 0.06;
      if (!iceKnownSafeNow()) {
        const last = state.iceLastTest;
        // Thin ice: he waits about a day of his before trying again
        if (last && last.winter === winterId() && Date.now() - last.at < (typeof WORLD_DAY_MS === 'number' ? WORLD_DAY_MS : 43200000)) return 0;
        return 0.05;
      }
      return 0.05;
    }

async function iceOuting(originLabel = 'The Frozen Lake') {
      if (!lakeFrozen()) return false;
      if (state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      if (!state.knowsIceRule) return firstLookAtIce(originLabel);
      if (!iceKnownSafeNow()) return testTheIce(originLabel);
      return walkOnIce(originLabel);
    }

// A shore spot to stand at, near where he is
function iceShoreSpot() {
      const x = Math.round(clampNumber(state.botPos.x, -14, 14, 0) * 10) / 10;
      // Keep off the dock
      const at = typeof DOCK_SLOTS !== 'undefined' && DOCK_SLOTS.some(([dx]) => Math.abs(dx - x) < 2.5) ? x - 5 : x;
      // (as far out as the ice still lies on the sand: where the shore slants the water is deeper as near to it, and he stops at 0.12)
      let z = siteLakeZ(at, 9.0); while (z > siteShoreZ(at) - 0.5 && waterDepthAt({ x: at, z }) > 0.08) z -= 0.1;
      return { x: at, z };
    }

async function firstLookAtIce(originLabel) {
      state.isPracticing = true;
      try {
        const spot = iceShoreSpot();
        state.currentLocKey = 'custom';
        state.customPlaceName = 'the edge of the frozen lake';
        state.targetPos = spot;
        state.moodEmoji = '🧊';
        const look = iceLookWords();
        state.moodTitle = look === 'skin' ? 'Looking at the first ice on the lake' : 'Looking at the frozen lake';
        renderAllUI();
        if (!(await walkThere(spot, 'the lake'))) return false;
        state.botRotY = 0;
        state.speechBubble = ICE_SAY.first[look];
        if (typeof playEmote === 'function') playEmote('think', 3500);
        renderAllUI();
        await new Promise(r => setTimeout(r, 4000));
        state.speechBubble = state.knowsLakeDanger
          ? "Last time the water closed right over my head. I'm not stepping out there until I know it holds."
          : "If it cracks, the water under it is deep. I'd better find out first.";
        state.diaryEntries.unshift({
          time: originLabel, location: 'the frozen lake', mood: look === 'skin' ? '🧊 The first ice' : '🧊 The lake turned solid',
          vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: "Dear Diary, " + ICE_SAY.diary[look] + " I didn't step on it. I'll find out how people know when ice is safe."
        });
        savePersistentBrainState();
        renderAllUI();
        doWhenFree(() => researchIce(), { key: 'research-ice' });
        return true;
      } finally {
        state.isPracticing = false;
      }
    }

async function researchIce(originLabel = 'Reading About Ice') {
      if (state.isBusy || state.isBrowsing || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      if (typeof netLater === 'function' && netLater('ice', () => researchIce(originLabel))) return false;
      state.isBusy = true;
      state.isBrowsing = true;
      try {
        const cafe = TOWN_LOCATIONS.cyber;
        state.currentLocKey = 'cyber';
        state.customPlaceName = null;
        state.targetPos = { x: cafe.x, z: cafe.z };
        state.moodEmoji = '📘';
        state.moodTitle = 'Looking up whether lake ice is safe';
        state.speechBubble = 'How do people know when ice will hold them? Someone must have measured it.';
        renderAllUI();
        if (!(await walkThere(state.targetPos, 'the cafe'))) return false;
        await new Promise(r => setTimeout(r, 2500));
        let article = null;
        try { article = typeof wikiSummary === 'function' ? await wikiSummary('Ice') : null; } catch (e) {}
        state.webHistory.unshift({
          query: 'Is lake ice safe to walk on?', time: 'Just now',
          verdict: `Clear lake ice holds a person once it is about ${ICE_SAFE_CM} cm thick. Test it near the shore by drilling a hole and measuring, every winter.`,
          hops: article ? [{ title: article.title, url: article.url, extract: article.extract.slice(0, 280) }] : []
        });
        if (state.webHistory.length > 12) state.webHistory.length = 12;
        state.knowsIceRule = true;
        state.moodTitle = 'Learned how to test lake ice';
        state.speechBubble = `About ${ICE_SAFE_CM} centimetres of clear ice holds a person. With a hand auger I can drill a test hole and measure it.`;
        iceAugerAsk();
        state.diaryEntries.unshift({
          time: originLabel, location: 'NetNode Cyber Cafe', mood: '📘 When ice is safe',
          vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: `Dear Diary, I read that ice on a lake will hold a person once it is about ${ICE_SAFE_CM} centimetres thick, and that you check by drilling a hole near the shore and measuring. Thin ice, new ice and ice at the end of winter can break. I'll go and test it myself.`
        });
        if (typeof addConcept === 'function') addConcept({ name: 'Thick Enough to Hold', emoji: '🧊', definition: `Ice holds you only when it is thick enough (about ${ICE_SAFE_CM} cm); measure first, every time.`, builtFrom: ['the frozen lake', 'reading at NetNode'] }, 'Read it, then tested it');
        showToast('🧊 Kelo-1 learned how to test lake ice');
        savePersistentBrainState();
        renderAllUI();
        if (iceAuger()) doWhenFree(() => testTheIce(), { key: 'test-ice' });
        return true;
      } finally {
        state.isBusy = false;
        state.isBrowsing = false;
      }
    }

// --- His hand ice auger (tools/blender/items/models/ice-auger.py: a 150 mm one, 1.20 m tall): his own, asked for with what he reads about
// ice. Who was out on the ice or fishing before there was one (an old save) has it with that gear
const ICE_AUGER_NAME = 'A hand ice auger', ICE_AUGER_RE = /\bice auger\b/i;
const ICE_AUGER = { ahead: 0.5, knob: 1.88, grip: 1.51, crank: 0.224, turns: 9, ms: 9000, shaft: -0.065 };   // (units: before him, its knob and its crank's grip over its point, the crank's throw, and where its shaft runs beside the middle of the model)
function iceAuger() { return ownedItemNames().find(n => ICE_AUGER_RE.test(n)) || null; }
function iceAugerAsk() {
      if (!iceAuger()) addItemRequest(ICE_AUGER_NAME, 'tool', 'To know if the lake ice holds me I have to drill through it and measure. A hand auger with a crank does that.', 'Ice');
    }
function iceAugerOldSave() {
      if (state.iceAugerSeen) return false;
      state.iceAugerSeen = true;
      if (iceAuger() || !(state.knowsIceRule || state.knowsIceSafe || ownedItemNames().some(n => /(fishing|fly|spinning|casting) (rod|pole)/i.test(n)))) return false;
      state.toolInventory.push(ICE_AUGER_NAME);
      state.unstoredItems.push(ICE_AUGER_NAME);
      return true;
    }
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('DOMContentLoaded', () => setTimeout(() => { try { iceAugerOldSave(); } catch (e) { console.warn('ice auger', e); } }, 900));
// Upright on its point over (x, z), his left palm on the knob, his right on the crank's grip, round and round and down; then up and out again
async function iceAugerDrill(x, z, grow) {
      const A = ICE_AUGER, o = typeof carriedObject !== 'undefined' ? carriedObject : null;
      if (!o || o.parent !== keloGroup || !ICE_AUGER_RE.test(o.userData.itemName || '')) return keloTween(A.ms, grow);
      for (let i = 0; i < 60 && Math.abs(Math.sin(keloGroup.rotation.y / 2)) > 0.02; i++) await new Promise(r => setTimeout(r, 30));   // (turned to the lake)
      const u = o.userData, p0 = o.position.clone(), q0 = o.quaternion.clone(), at = new THREE.Vector3(), q1 = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3(), g = keloMeasureFoot(o);
      const H = u.armHold = { p: p0.clone(), q: q0.clone() };
      let turn = -Math.PI / 2, deep = 0;
      const place = () => { keloGroup.updateMatrixWorld(true); at.set(x, ICE_Y + 0.01 - deep, z); keloGroup.worldToLocal(at); at.y -= g * o.scale.y; q1.setFromAxisAngle(up, turn - keloGroup.rotation.y); at.sub(side.set(A.shaft, 0, 0).applyQuaternion(q1)); };
      const knob = new THREE.Vector3(), grip = new THREE.Vector3(), hands = () => { const c = Math.cos(turn), n = Math.sin(turn); return { l: knob.set(x, ICE_Y - deep + A.knob, z), r: grip.set(x + c * A.crank, ICE_Y - deep + A.grip, z - n * A.crank) }; };
      const ease = async (ms, back) => { const p = H.p.clone(), q = H.q.clone(); await keloTween(ms, k => { const e = k * k * (3 - 2 * k); place(); H.p.lerpVectors(p, back ? p0 : at, e); H.q.slerpQuaternions(q, back ? q0 : q1, e); }); };
      const cm = Math.min(0.62, 0.12 + iceThicknessCm() / 100 * 1.6);
      try {
        await ease(700, false);
        setKeloReach(hands, 60000, { held: true });
        await keloTween(500, () => { place(); H.p.copy(at); H.q.copy(q1); });
        await keloTween(A.ms, k => { turn = -Math.PI / 2 - k * A.turns * Math.PI * 2; deep = cm * k; place(); H.p.copy(at); H.q.copy(q1); grow(k); });
        await keloTween(900, k => { deep = cm * (1 - k * k * (3 - 2 * k)); place(); H.p.copy(at); H.q.copy(q1); });
        clearKeloReach(hands);
        await ease(600, true);
      } finally { clearKeloReach(hands); delete u.armHold; }
    }
// (how far its foot is below its origin, in its own scale)
function keloMeasureFoot(o) { return typeof keloHandoffMeasure === 'function' ? keloHandoffMeasure(o).hoBottom : 0; }

// He stands at the shore and drills a hole through the ice before him, then measures it
async function testTheIce(originLabel = 'Testing the Ice') {
      if (!lakeFrozen() || state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      if (!iceAuger()) { iceAugerAsk(); state.speechBubble = 'I need an ice auger to drill a test hole. Until then I stay on the shore.'; renderAllUI(); return false; }
      state.isPracticing = true;
      try {
        if (typeof holdJobTool === 'function' && !(await holdJobTool(ICE_AUGER_RE, 'normal'))) return false;
        const spot = iceShoreSpot();
        state.currentLocKey = 'custom';
        state.customPlaceName = 'the edge of the frozen lake';
        state.targetPos = spot;
        state.moodEmoji = '🧊';
        state.moodTitle = 'Testing the lake ice';
        state.speechBubble = 'Drill a hole near the shore, then measure. Never guess.';
        renderAllUI();
        if (!(await walkThere(spot, 'the lake'))) return false;
        state.botRotY = 0;
        state.moodTitle = 'Drilling a test hole in the ice';
        state.speechBubble = 'Round and round... through the ice...';
        renderAllUI();
        // The hole stays there for the rest of the winter's visit: dark water in a ring of ice shavings, both
        // growing while he drills (it was there at once when he had done)
        if (iceHoleMesh) scene.remove(iceHoleMesh);
        const hx = spot.x, hz = spot.z + ICE_AUGER.ahead;
        const water = new THREE.Mesh(new THREE.CircleGeometry(0.12, 22), new THREE.MeshStandardMaterial({ color: 0x0b2f4a, roughness: 0.05, metalness: 0.2 }));
        water.rotation.x = -Math.PI / 2;
        const shavings = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.34, 28), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9, transparent: true, opacity: 0.9 }));
        shavings.rotation.x = -Math.PI / 2;
        shavings.position.y = 0.004;
        iceHoleMesh = new THREE.Group();
        iceHoleMesh.add(water, shavings);
        iceHoleMesh.position.set(hx, ICE_Y + 0.008, hz);
        const grow = k => { const w = Math.max(0.005, Math.min(1, k * 1.6)); water.scale.setScalar(w); shavings.scale.setScalar(w); };
        grow(0);
        scene.add(iceHoleMesh);
        await iceAugerDrill(hx, hz, grow);
        grow(1);
        const cm = iceThicknessCm();
        state.iceLastTest = { winter: winterId(), cm, at: Date.now() };
        if (cm >= ICE_SAFE_CM) {
          const firstTime = !state.knowsIceSafe;
          state.knowsIceSafe = true;
          state.iceTestedWinter = winterId();
          state.moodEmoji = '✅';
          state.moodTitle = `${cm} cm of solid ice`;
          state.speechBubble = `${cm} centimetres of clear, hard ice. That's more than ${ICE_SAFE_CM}. It will hold me!`;
          state.wonderLevel = Math.min(100, state.wonderLevel + 8);
          state.diaryEntries.unshift({
            time: originLabel, location: 'the frozen lake', mood: `🧊 The ice is ${cm} cm thick`,
            vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
            text: `Dear Diary, I drilled a hole in the lake ice right by the shore and measured it: ${cm} centimetres. ${firstTime ? 'That is thick enough to hold me, so for the first time I can walk on the lake. The water I nearly drowned in is a floor now.' : 'Thick enough again this winter, so the lake is mine to walk on.'}`
          });
          showToast(`🧊 The ice is ${cm} cm thick: Kelo-1 knows it is safe`);
          renderAllUI();
          await new Promise(r => setTimeout(r, 2500));
          savePersistentBrainState();
          state.isPracticing = false;
          doWhenFree(() => walkOnIce(firstTime ? 'First Steps on the Ice' : 'Out on the Ice'), { key: 'walk-ice' });
        } else {
          state.moodEmoji = '⚠️';
          state.moodTitle = `Only ${cm} cm of ice`;
          state.speechBubble = `Only ${cm} centimetres. That could crack under me. I'll stay on the shore and check again another day.`;
          state.diaryEntries.unshift({
            time: originLabel, location: 'the frozen lake', mood: `⚠️ Thin ice: ${cm} cm`,
            vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
            text: `Dear Diary, I tested the lake ice and it was only ${cm} centimetres thick, less than the ${ICE_SAFE_CM} it takes. I stayed off it. I'll test it again in a day or so.`
          });
          savePersistentBrainState();
          renderAllUI();
        }
        return true;
      } finally {
        state.microPose = 'normal';
        state.isPracticing = false;
      }
    }

// Where on the ice he walks and skates: the open lake west of the dock and its boats, which lie frozen in at their berths (east of them the ferry's pier
// comes to the shore). Picked anywhere near him he came to stand between the rowboat and the canoe, and waited before them for the way home.
const ICE_WALK = { x0: -18, x1: -6 };
function iceWalkX(x) {
      const at = x > ICE_WALK.x1 ? randRange(ICE_WALK.x1 - 5, ICE_WALK.x1) : Math.max(ICE_WALK.x0, x);
      return Math.round(at * 10) / 10;
    }
async function walkOnIce(originLabel = 'Out on the Ice') {
      if (!iceKnownSafeNow() || state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      state.isPracticing = true;
      // Both hands down at his feet for the laces (setKeloReach takes a function, read every frame); only
      // this reach is cleared afterwards, never another one
      const skateLace = { x: 0, y: 0, z: 0 };
      const skateReach = () => {
        skateLace.x = state.botPos.x + Math.sin(state.botRotY || 0) * 0.2;
        skateLace.y = (state.botAltitudeY || 0) + 0.12;
        skateLace.z = state.botPos.z + Math.cos(state.botRotY || 0) * 0.2;
        return skateLace;
      };
      try {
        const skates = ownedItemNames().find(n => /skate/i.test(n)) || null;
        if (skates) {
          const shore = iceShoreSpot();
          state.currentLocKey = 'custom';
          state.customPlaceName = 'the edge of the frozen lake';
          state.targetPos = shore;
          state.moodEmoji = '⛸️';
          state.moodTitle = 'Lacing up skates at the shore';
          state.speechBubble = 'Time to lace up my skates!';
          renderAllUI();
          if (!(await walkThere(shore, 'the shore'))) return false;
          if (typeof snowGearOffFirst === 'function') await snowGearOffFirst();
          state.microPose = 'crouch_inspect';
          if (typeof setKeloReach === 'function') setKeloReach(skateReach, 5000);
          renderAllUI();
          await new Promise(r => setTimeout(r, 1400));
          if (typeof clearKeloReach === 'function') clearKeloReach(skateReach);
          state.microPose = 'normal';
          state.isSkating = true;
          state.skateItem = skates;
          if (typeof setKeloSkates === 'function') setKeloSkates(true, skates);
        }
        const x = iceWalkX(state.botPos.x + randRange(-6, 6));
        state.currentLocKey = 'custom';
        state.customPlaceName = 'out on the frozen lake';
        state.targetPos = { x, z: Math.round(siteLakeZ(x, randRange(13, 19)) * 10) / 10 };   // (as far out as ever from where the lake begins)
        state.ridingSpeed = skates ? 1.65 : 0.8;
        state.moodEmoji = skates ? '⛸️' : '🧊';
        state.moodTitle = skates ? 'Skating on the frozen lake' : 'Walking out on the frozen lake';
        state.speechBubble = skates ? 'Push, glide... push, glide! I can skate!' : 'Careful steps... it holds. I am walking on the lake!';
        renderAllUI();
        await waitForArrival(90000);
        if (skates) {
          // Carve a sweeping gliding arc across the frozen lake
          const arcX = iceWalkX(x > -11 ? x - 8 : x + 8);
          state.targetPos = { x: arcX, z: Math.round(siteLakeZ(arcX, randRange(14, 20)) * 10) / 10 };
          state.speechBubble = 'Carving a wide turn across the ice!';
          renderAllUI();
          await waitForArrival(90000);
        }
        if (typeof playEmote === 'function') playEmote('celebrate', 3000);
        state.speechBubble = 'Out here the whole valley looks different. Water I could never stand on, under my feet.';
        renderAllUI();
        await new Promise(r => setTimeout(r, 3500));
        state.targetPos = { x: iceWalkX(state.botPos.x + randRange(-4, 4)), z: 8.6 };
        state.targetPos.z = siteLakeZ(state.targetPos.x, 8.6);
        state.moodTitle = 'Heading back to the shore';
        renderAllUI();
        await waitForArrival(90000);
        if (skates) {
          state.moodTitle = 'Taking off skates';
          state.microPose = 'crouch_inspect';
          if (typeof setKeloReach === 'function') setKeloReach(skateReach, 5000);
          renderAllUI();
          await new Promise(r => setTimeout(r, 1100));
          if (typeof clearKeloReach === 'function') clearKeloReach(skateReach);
          state.microPose = 'normal';
          state.isSkating = false;
          state.skateItem = null;
          if (typeof setKeloSkates === 'function') setKeloSkates(false);
        }
        state.happiness = Math.min(100, state.happiness + 10);
        state.wonderLevel = Math.min(100, state.wonderLevel + 6);
        state.changedLatelySummary = skates ? 'Went skating on the frozen lake' : 'Walked out on the frozen lake';
        if (!skates) addItemRequest('A pair of ice skates', 'toy', 'The lake is frozen thick. With skates I could glide across it instead of shuffling.', 'Ice');
        state.diaryEntries.unshift({
          time: originLabel, location: 'Okanagan Lake (frozen)', mood: `${skates ? '⛸️' : '🧊'} On the ice`,
          vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: skates ? 'Dear Diary, I laced up my skates and glided across the frozen lake today. Push, glide, push, glide. The ice sang under my blades.' : 'Dear Diary, I walked out onto the frozen lake, slowly, the way I read you should. The ice held. I stood where the water is deepest and looked back at the valley.'
        });
        savePersistentBrainState();
        renderAllUI();
        return true;
      } finally {
        if (typeof clearKeloReach === 'function') clearKeloReach(skateReach);
        state.microPose = 'normal';
        state.isSkating = false;
        state.skateItem = null;
        if (typeof setKeloSkates === 'function') setKeloSkates(false);
        state.ridingSpeed = 1;
        state.isPracticing = false;
      }
    }

// --- Words ---------------------------------------------------------------------------------------
// The top status line (js/worldclock.js)
function weatherStatusText() {
      if (isRaining()) return '🌧️ Rain';
      const cm = iceThicknessCm();
      if (cm > 0) return `🧊 Lake frozen (${cm} cm)`;
      return '';
    }

function weatherSummaryForAI() {
      const parts = [];
      if (isRaining()) parts.push(`it is raining (spring showers make your plantings grow faster${state.knowsRain ? `; you ${(state.rainLikes || 0) >= 0 ? 'like standing in it' : 'prefer to shelter indoors'}` : ''})`);
      else if (currentSeason() === 'Spring') parts.push('a dry spell between spring showers');
      const cm = iceThicknessCm();
      if (cm > 0) {
        if (iceKnownSafeNow()) parts.push(`the lake is frozen ${cm} cm thick and you tested it this winter: you can walk on it (choose a destination with z above 9.5)`);
        else if (state.knowsIceRule) parts.push(`the lake is frozen; you know ice must be ${ICE_SAFE_CM} cm thick to hold you, but you have not tested it this winter, so you stay off it until you drill a test hole`);
        else parts.push(ICE_SAY.mind[iceLookWords(cm)]);
      }
      return parts.length ? parts.join('; ') : 'clear';
    }

let weatherSnowmanMesh = null;
// Take the snowman down and free its geometry and materials (when he builds a new one, and when winter
// ends and it melts)
function weatherClearSnowman() {
      if (!weatherSnowmanMesh) return;
      if (weatherSnowmanMesh.parent) weatherSnowmanMesh.parent.remove(weatherSnowmanMesh);
      const mats = new Set();
      weatherSnowmanMesh.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => mats.add(m));
      });
      mats.forEach(m => m.dispose());
      weatherSnowmanMesh = null;
    }
// He makes it: each ball rolled up out of the snow, growing as he pushes it along, the two smaller ones lifted onto the first; then
// the coals, the carrot and the scarf, each put on by hand (it stood there whole at once). False if he could not get there
const WEATHER_SNOWMAN = { r: [0.52, 0.38, 0.27], y: [0.45, 1.18, 1.72], roll: 3.4 };
function weatherSnowmanBall(r, mat) {
      // (packed by hand: not quite round)
      const g = new THREE.SphereGeometry(r, 22, 16), p = g.attributes.position;
      if (p && p.count) for (let i = 0; i < p.count; i++) { const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r, k = 1 + 0.02 * Math.sin(5 * x + 2 * y) * Math.cos(4 * z + y) + 0.012 * Math.sin(11 * y + 3 * x); p.setXYZ(i, x * r * k, y * r * k, z * r * k); }
      if (g.computeVertexNormals) g.computeVertexNormals();
      const b = new THREE.Mesh(g, mat); b.castShadow = true;
      const o = new THREE.Group(); o.name = 'rolled ball'; o.userData.ownSize = true; o.add(b);
      return o;
    }
async function weatherSnowmanMake(sx, sz) {
      const S = WEATHER_SNOWMAN, ground = (x, z) => typeof getAnalyticalGroundHeight === 'function' ? getAnalyticalGroundHeight(x, z) : 0, sy = ground(sx, sz);
      weatherClearSnowman();
      const snow = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 }), coal = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });
      const carrot = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.6 }), wool = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.8 });
      const sm = weatherSnowmanMesh = new THREE.Group();
      sm.position.set(sx, sy, sz); scene.add(sm);
      const mine = () => weatherSnowmanMesh === sm;   // (melted or cleared meanwhile: he leaves it)
      // (his hands take and set things down only once he stands)
      const stands = async () => { for (let k = 0; k < 40 && typeof keloHandoffCan === 'function' && !keloHandoffCan(); k++) await new Promise(r => setTimeout(r, 50)); };
      const V = new THREE.Vector3();
      for (let i = 0; i < 3 && mine(); i++) {
        const R = S.r[i], stop = i ? sx - S.r[0] - 0.5 - R : sx, end = { x: stop - R - 0.36, z: sz }, from = { x: end.x - S.roll, z: sz };
        if (!(await walkThere(from, 'fresh snow'))) return false;
        const ball = weatherSnowmanBall(R, snow), x0 = state.botPos.x, len = Math.max(0.5, end.x - x0), low = i ? 0 : R - S.y[0];
        let r = 0, on = true;
        // (before his hands, its middle its own size and a forearm ahead of him; it turns as far as it has come)
        const put = () => { const k = Math.max(0.004, Math.min(1, (state.botPos.x - x0) / len)); r = R * Math.pow(k, 0.7); ball.scale.setScalar(r / R); const x = Math.min(stop, state.botPos.x + r + 0.36); ball.position.set(x, ground(x, sz) + r - low * k, state.botPos.z); ball.rotation.z = -(x - x0) / Math.max(0.15, r); };
        put(); scene.add(ball);
        const hook = { fn: () => { if (on) put(); }, failed: false }; if (typeof keloFrameHooks !== 'undefined') keloFrameHooks.push(hook);
        const hands = () => { const p = ball.position; return { l: new THREE.Vector3(p.x - r * 0.75, p.y + r * 0.6, p.z - Math.min(0.2, r * 0.6)), r: new THREE.Vector3(p.x - r * 0.75, p.y + r * 0.6, p.z + Math.min(0.2, r * 0.6)) }; };
        let ok = false;
        try { if (typeof setKeloReach === 'function') setKeloReach(hands, 60000); ok = await walkThere(end, 'the snowman'); } finally { on = false; if (typeof keloFrameHooks !== 'undefined' && keloFrameHooks.includes(hook)) keloFrameHooks.splice(keloFrameHooks.indexOf(hook), 1); if (typeof clearKeloReach === 'function') clearKeloReach(hands); }
        if (!ok || !mine()) { if (ball.parent) ball.parent.remove(ball); return false; }
        const keep = o => { sm.attach(o); o.position.set(0, S.y[i], 0); o.scale.setScalar(1); };
        if (!i) { await keloTween(300, k => { ball.scale.setScalar(r / R + (1 - r / R) * k); ball.position.lerp(V.set(sx, sy + S.y[0], sz), k); }); keep(ball); continue; }
        // up off the snow and onto the one below
        await stands();
        setCarriedObject(ball, 0, { from: { x: ball.position.x, y: ball.position.y - r, z: ball.position.z } });
        await keloHandoffSettled();
        if (!(await walkThere({ x: sx - S.r[0] - 0.42, z: sz }, 'the snowman')) || !mine()) return false;
        await stands();
        await new Promise(done => { setCarriedObject(null, 0, { to: { x: sx, y: sy + S.y[i] - R, z: sz }, placed: o => { if (mine()) keep(o); else if (o.parent) o.parent.remove(o); done(); } }); setTimeout(done, 3000); });
        await keloHandoffSettled();
      }
      if (!mine()) return false;
      // the face looks at him, where he stands (-x)
      const face = new THREE.Group(); face.rotation.y = -Math.PI / 2; face.userData.popOk = 'out of his fist, where he presses it in'; sm.add(face);
      const part = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.userData.popOk = 'out of his fist, where he presses it in'; return m; };
      const nose = part(new THREE.ConeGeometry(0.04, 0.2, 10), carrot, 0, 1.71, 0.33); nose.rotation.x = Math.PI / 2;
      const scarf = part(new THREE.TorusGeometry(0.27, 0.05, 8, 24), wool, 0, 1.48, 0); scarf.rotation.x = Math.PI / 2;
      const bits = [part(new THREE.SphereGeometry(0.035, 10, 8), coal, -0.09, 1.78, 0.25), part(new THREE.SphereGeometry(0.035, 10, 8), coal, 0.09, 1.78, 0.25), nose, scarf];
      for (const o of bits) {
        const both = o === scarf, at = face.localToWorld(o.position.clone()), L = face.localToWorld(new THREE.Vector3(0.24, 1.5, 0.2)), Rr = face.localToWorld(new THREE.Vector3(-0.24, 1.5, 0.2)), reach = () => both ? { l: L, r: Rr } : { l: null, r: at };
        if (typeof setKeloReach === 'function') setKeloReach(reach, 20000);
        await new Promise(r => setTimeout(r, 800));
        if (mine()) face.add(o);
        await new Promise(r => setTimeout(r, 400));
        if (typeof clearKeloReach === 'function') clearKeloReach(reach);
        if (!mine()) return false;
      }
      return true;
    }
async function buildSnowmanActivity(originLabel = 'Winter Fun') {
      if (currentSeason() !== 'Winter' || state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      const run = async () => {
        const sx = (typeof MAP_LAYOUT !== 'undefined' && MAP_LAYOUT.house ? MAP_LAYOUT.house.x - 4.2 : -13.7);
        const sz = (typeof MAP_LAYOUT !== 'undefined' && MAP_LAYOUT.house ? MAP_LAYOUT.house.z + 5.5 : -9.7);
        state.currentLocKey = 'custom';
        state.customPlaceName = 'his snowy front yard';
        state.targetPos = { x: sx - 1.2, z: sz };
        state.moodEmoji = '⛄';
        state.moodTitle = 'Building a snowman';
        state.speechBubble = 'The snow is packing together nicely—time to build a snowman!';
        renderAllUI();
        if (!(await walkThere({ x: sx - 1.2, z: sz }, 'my front yard'))) return false;
        if (typeof scene !== 'undefined' && scene && !(await weatherSnowmanMake(sx, sz))) return false;
        state.happiness = Math.min(100, (state.happiness || 0) + 10);
        state.calmLevel = Math.min(100, (state.calmLevel || 0) + 8);
        state.changedLatelySummary = 'Built a snowman with a red scarf in his snowy front yard.';
        if (typeof showToast === 'function') showToast('⛄ Kelo-1 built a snowman!');
        renderAllUI();
        return true;
      };
      if (typeof acquireActivityLock === 'function') return acquireActivityLock('isPracticing', run);
      state.isPracticing = true;
      try { return await run(); } finally { state.isPracticing = false; }
    }

async function summerCampfireStory(originLabel = 'Summer Dusk') {
      if (currentSeason() !== 'Summer' || state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      const run = async () => {
        const cf = typeof MAP_LAYOUT !== 'undefined' && MAP_LAYOUT.campfire ? MAP_LAYOUT.campfire : { x: -33, z: -12.5 };
        state.currentLocKey = 'custom';
        state.customPlaceName = 'the lakeside campfire';
        state.targetPos = { x: cf.x + 1.8, z: cf.z + 1.2 };
        // (no fire burns in the ring unless somebody laid one, and nothing here lays it: the card said "by the campfire" over cold stones, BUG-705)
        state.moodEmoji = '🌆';
        state.moodTitle = 'Off to the fire ring by the lake';
        state.speechBubble = 'It is a warm evening. I feel a story coming on.';
        renderAllUI();
        if (!(await walkThere({ x: cf.x + 1.8, z: cf.z + 1.2 }, 'the campfire'))) return false;
        state.botRotY = Math.atan2(cf.x - state.botPos.x, cf.z - state.botPos.z);
        state.moodTitle = 'Telling a story out loud';
        state.speechBubble = 'Warm summer dusk. Let me tell a story about the valley.';
        state.microPose = 'procedural_custom';
        state.proceduralMotion = { clip: 'sitGround' };
        renderAllUI();
        try { if (!(await keloStay(Math.max(8000, typeof jobMs === 'function' ? jobMs('pastime.look') : 0)))) return false; } finally { state.microPose = 'normal'; }
        state.calmLevel = Math.min(100, (state.calmLevel || 0) + 10);
        state.happiness = Math.min(100, (state.happiness || 0) + 8);
        if (typeof companionSay === 'function') companionSay('That was a great story, Kelo!', 3200);
        renderAllUI();
        return true;
      };
      if (typeof acquireActivityLock === 'function') return acquireActivityLock('isPracticing', run);
      state.isPracticing = true;
      try { return await run(); } finally { state.isPracticing = false; }
    }

window.addEventListener('DOMContentLoaded', () => {
  // After the scene, the trees and the obstacles exist
  setTimeout(() => {
    buildRainfall();
    buildPuddles();
    buildIceSheet();
    applyIceLook();
    let last = performance.now();
    const weatherFrame = now => {
      const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
      last = now;
      updateWeatherLook(now / 1000, dt);
    };
    if (typeof keloEveryFrame === 'function') keloEveryFrame(weatherFrame);
    else (function loop(now) { weatherFrame(now); requestAnimationFrame(loop); })(last);
    const weatherSlow = () => {
      applyIceLook();
      if (weatherSnowmanMesh && currentSeason() !== 'Winter') weatherClearSnowman(); // it melts with the spring
      rainWatersPlants(4000);
      rainReactionTick();
    };
    if (typeof perfEvery === 'function') perfEvery(4000, weatherSlow);
    else setInterval(weatherSlow, 4000);
  }, 450);
});
