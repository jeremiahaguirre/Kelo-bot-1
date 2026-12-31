// Kelo-bot-1 — js/realism.js
// Loaded after scene.js. Makes Kelo-1's valley look like real life:
//   - real colour handling: every colour in the code is an ordinary (sRGB) colour, lighting is done in
//     linear light, and filmic (ACES) tone mapping turns it into a picture (set up in js/lighting.js)
//   - a physically based sky (three.js's Sky add-on) lit by the sun from his own clock, with haze that matches
//     it, soft clouds, stars and a moon
//   - image-based lighting from real outdoor HDR photos (assets/hdri), blended for day, sunset and night
//   - a lake with moving waves, sky reflections, a clear shallow edge and a line of foam
//   - textured ground: grass, dirt, rock, sand and snow, chosen from the ground's own colours, so dug
//     holes, the gravel yard, landfill sand and seasonal snow all keep working
//   - a Graphics setting (High / Balanced / Fast) saved on this device, which steps down by itself on
//     slow computers and phones

// --- 1. Colours ---------------------------------------------------------------------------------
// Every colour in the code is an ordinary (sRGB) colour; js/lighting.js (loaded first) sets up the colour
// handling and holds every lighting number (KELO_LIGHTING) this file uses.

// --- 2. Graphics quality ------------------------------------------------------------------------
const GRAPHICS_LEVELS = {
  high:     { label: 'High',     pixelRatio: 2,   shadowSize: 4096, shadowRange: 46, softShadows: true,  bloom: true,  terrainDetail: 2, castMin: 0.08, anisotropy: 8, clouds: 22, grassRadius: 17, rainRipples: 1, drawDist: 900 },
  balanced: { label: 'Balanced', pixelRatio: 1.5, shadowSize: 2048, shadowRange: 40, softShadows: true,  bloom: false, terrainDetail: 1, castMin: 0.15, anisotropy: 4, clouds: 16, grassRadius: 11, rainRipples: 1, drawDist: 600 },
  fast:     { label: 'Fast',     pixelRatio: 1,   shadowSize: 1024, shadowRange: 32, softShadows: false, bloom: false, terrainDetail: 0, castMin: 0.4,  anisotropy: 1, clouds: 9, grassRadius: 0, rainRipples: 0, drawDist: 440 }
};
const GRAPHICS_KEY = 'kelo-graphics';
let graphicsLevel = 'balanced';
let graphicsChosen = false; // true once the visitor picked a level (then it never changes by itself)

function readGraphicsChoice() {
      try {
        const saved = localStorage.getItem(GRAPHICS_KEY);
        if (saved && GRAPHICS_LEVELS[saved]) { graphicsChosen = true; return saved; }
        const auto = localStorage.getItem(GRAPHICS_KEY + '-auto');
        if (auto && GRAPHICS_LEVELS[auto]) return auto;
      } catch (e) {}
      // Phones and tablets start on Fast; computers on Balanced
      const phone = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (window.matchMedia && matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820);
      return phone ? 'fast' : 'balanced';
    }

function graphics() {
      return GRAPHICS_LEVELS[graphicsLevel];
    }

// Switch level now. `byVisitor` saves it as their choice; otherwise it's remembered as an automatic pick.
function setGraphicsLevel(level, byVisitor) {
      if (!GRAPHICS_LEVELS[level]) return;
      graphicsLevel = level;
      if (byVisitor) graphicsChosen = true;
      try { localStorage.setItem(byVisitor ? GRAPHICS_KEY : GRAPHICS_KEY + '-auto', level); } catch (e) {}
      applyGraphicsLevel();
      const sel = document.getElementById('graphicsLevelSelect');
      if (sel) sel.value = level;
    }

function applyGraphicsLevel() {
      if (!renderer) return;
      const q = graphics();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.pixelRatio));
      renderer.shadowMap.type = THREE.PCFShadowMap; // r186+: PCF is the soft one (shadow.radius below)
      if (sunLight) {
        sunLight.shadow.mapSize.set(q.shadowSize, q.shadowSize);
        if (sunLight.shadow.map) { sunLight.shadow.map.dispose(); sunLight.shadow.map = null; }
        const cam = sunLight.shadow.camera;
        cam.left = cam.bottom = -q.shadowRange;
        cam.right = cam.top = q.shadowRange;
        cam.updateProjectionMatrix();
        sunLight.shadow.bias = KELO_LIGHTING.shadow.bias * q.shadowRange / 40;
        sunLight.shadow.normalBias = KELO_LIGHTING.shadow.normalBias * q.shadowRange / 40;
        sunLight.shadow.radius = q.softShadows ? 2 : 1;
      }
      if (terrainGroundMesh && terrainGroundMesh.material.userData.keloTerrain) {
        terrainGroundMesh.material.defines.KELO_DETAIL = q.terrainDetail;
        terrainGroundMesh.material.needsUpdate = true;
      }
      // A texture still loading gets its upload (with this anisotropy) when its image arrives
      Object.values(TERRAIN_TEXTURES).forEach(t => { if (t) { t.anisotropy = Math.min(q.anisotropy, renderer.capabilities.getMaxAnisotropy()); if (t.image) t.needsUpdate = true; } });
      if (cloudGroup) cloudGroup.children.forEach((c, i) => { c.visible = i < q.clouds; });
      shadowCastersChecked = new WeakSet();
      if (typeof setupPostProcessing === 'function') setupPostProcessing();
      // The renderer's own canvas size stays the same; only its pixel density changed
      const container = renderer.domElement.parentElement;
      if (container) renderer.setSize(container.clientWidth || 800, container.clientHeight || 520);
      if (typeof resizePostProcessing === 'function') resizePostProcessing();
    }

// --- 3. The renderer --------------------------------------------------------------------------------
let realisticEnvironmentOn = false;
let skyMesh = null, envSkyMesh = null, starField = null, moonSprite = null;
let pmremGenerator = null, envTarget = null, skyEnvTarget = null;
let envScene = null, envSphere = null, skyEnvScene = null;
let shadowCastersChecked = new WeakSet();
const SKY_STATE = {
  sunDir: new THREE.Vector3(0, 1, 0),    // towards the sun
  lightDir: new THREE.Vector3(0, 1, 0),  // towards whatever lights the world (the sun, or the moon at night)
  sinElev: 1,
  day: 1,          // 0 at night, 1 in full daylight
  dusk: 0,         // 1 in the golden hour around sunrise and sunset
  night: 0,        // 1 in full darkness
  envKey: '',
  skyKey: '',
  hour: 12
};

// Called by initDiorama3D right after the renderer is made
function setupRealisticRenderer() {
      graphicsLevel = readGraphicsChoice();
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = keloToneMapping();
      renderer.toneMappingExposure = KELO_LIGHTING.exposure.start;
      renderer.shadowMap.enabled = true;
      scene.background = null;
      realisticEnvironmentOn = true;
      pmremGenerator = new THREE.PMREMGenerator(renderer);
      pmremGenerator.compileCubemapShader();
      pmremGenerator.compileEquirectangularShader();
    }

// Called once the world is built (end of initDiorama3D)
function finishRealisticWorld() {
      scene.add(sunLight.target);
      sunLight.shadow.camera.near = 1;
      sunLight.shadow.camera.far = 320;
      sunLight.shadow.bias = KELO_LIGHTING.shadow.bias;
      sunLight.shadow.normalBias = KELO_LIGHTING.shadow.normalBias;
      applyGraphicsLevel();
      // Sparks and flying grit are round, soft and glowing, not flat squares
      const dot = roundPointTexture();
      [weldingSparks, miningDebrisParticles].forEach(p => {
        if (!p) return;
        p.material.map = dot;
        p.material.transparent = true;
        p.material.depthWrite = false;
        p.material.needsUpdate = true;
      });
      if (miningDebrisParticles) { miningDebrisParticles.material.size = 0.09; miningDebrisParticles.material.color.setHex(0xa89474); }
      loadEnvironmentPhotos();
      watchFrameRate();
      // Things added later (items, vehicles, his builds) get shadows too
      if (typeof perfEvery === 'function') {
        perfEvery(3000, updateShadowCasters);
        perfEvery(400, updateSmallCasters);
      } else {
        setInterval(updateShadowCasters, 3000);
        setInterval(updateSmallCasters, 400);
      }
      setTimeout(updateShadowCasters, 500);
    }

// A soft round dot for particles
function roundPointTexture() {
      const c = document.createElement('canvas');
      c.width = c.height = 32;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.35, 'rgba(255,255,255,0.85)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 32, 32);
      return new THREE.CanvasTexture(c);
    }

// Solid things cast shadows; tiny ones (and glass, labels, effects) don't bother
// (`only`: the parts about to be joined; a whole look round the world for each of 38 joins cost 47 ms at the start)
function updateShadowCasters(only = null) {
      if (!scene) return;
      const min = graphics().castMin;
      (only && only.isObject3D ? only : scene).traverse(o => {
        if (!o.isMesh || shadowCastersChecked.has(o)) return;
        shadowCastersChecked.add(o);
        // (castLocked: the builder already chose its shadows, e.g. ground and far trees that cast on High only)
        if (o.userData.castLocked) return;
        const m = Array.isArray(o.material) ? o.material[0] : o.material;
        // (a pane throws no shadow, but stands in one: the moon shone through the roof and as a star in the windows' inside)
        if (m && m.isMeshStandardMaterial && m.transparent && m.roughness < 0.2 && m.opacity > 0.1 && m.opacity < 0.9 && !o.userData.noShadow) o.receiveShadow = true;
        if (!m || m.isMeshBasicMaterial || m.isShaderMaterial || (m.transparent && m.opacity < 0.9) || o.userData.noShadow) return;
        if (o === terrainGroundMesh || (o.geometry && o.geometry.parameters && o.geometry.parameters.width >= 300)) return;
        o.receiveShadow = true;
        const ball = perfBallOf(o);
        const s = ball ? ball.radius * Math.max(o.scale.x, o.scale.y, o.scale.z) : 0;
        if (s >= min) o.castShadow = true;
        // Small casters (cups, tools, fingers, flowers...) only matter where the camera is looking
        if (o.castShadow && ball && ball.radius * o.matrixWorld.getMaxScaleOnAxis() < SMALL_CASTER_SIZE) smallCasters.add(o);
      });
    }

// Half the frame's draw calls are the shadow pass, and a fifth of the casters are small things whose
// shadows are a few texels anywhere but close up. They cast only near where the camera looks.
const SMALL_CASTER_SIZE = 0.3, SMALL_CASTER_NEAR = 14;
const smallCasters = new Set();
function updateSmallCasters() {
      if (!scene || typeof controls === 'undefined' || !controls) return;
      const t = controls.target, near2 = SMALL_CASTER_NEAR * SMALL_CASTER_NEAR;
      smallCasters.forEach(o => {
        let root = o;
        while (root.parent) root = root.parent;
        if (root !== scene) { smallCasters.delete(o); return; } // gone from the world
        const e = o.matrixWorld.elements, dx = e[12] - t.x, dz = e[14] - t.z;
        o.castShadow = dx * dx + dz * dz < near2;
      });
    }

// --- 4. Sky, sun and moon -------------------------------------------------------------------------
// Kelowna is at 49.9° north. The sun's height and direction come from the real formulas for that
// latitude, using his own hour and day of the year: high summer noons, low winter days.
const KELOWNA_LAT = 49.9 * Math.PI / 180;
// Los Angeles is at 34.05 degrees north: at noon in December the sun stands 33 degrees up there, not Kelowna's 17 (BUG-161: LA's
// days were a northern winter's). skyLat: the latitude of the world the camera draws, set where the worlds change over, behind
// the tunnel's black or the flash (js/latrip.js laShowLayers).
const LA_LAT = 34.05 * Math.PI / 180;
let skyLat = KELOWNA_LAT;
function skyOver(inLA) {
      const lat = inLA ? LA_LAT : KELOWNA_LAT;
      if (lat === skyLat) return;
      skyLat = lat;
      if (skyMesh && typeof applyTimeOfDay === 'function') applyTimeOfDay();
    }
const MOON_DIR = new THREE.Vector3(0.42, 0.62, 0.66).normalize();

function moonDirection(hour, dayOfYear, out) {
      const decl = -16 * Math.PI / 180 * Math.sin(2 * Math.PI * (dayOfYear - 81) / 365);
      const dh = ((hour - 1 + 12) % 24) - 12; // lunar culmination around 1 am (opposite solar noon)
      const h = dh * 15 * Math.PI / 180;
      const sinElev = Math.sin(skyLat) * Math.sin(decl) + Math.cos(skyLat) * Math.cos(decl) * Math.cos(h);
      const elev = Math.asin(Math.max(-1, Math.min(1, sinElev)));
      const cosAz = (Math.sin(decl) - sinElev * Math.sin(skyLat)) / (Math.max(1e-4, Math.cos(elev)) * Math.cos(skyLat));
      let az = Math.acos(Math.max(-1, Math.min(1, cosAz)));
      if (dh > 0) az = 2 * Math.PI - az;
      return out.set(Math.cos(elev) * Math.sin(az), sinElev, -Math.cos(elev) * Math.cos(az));
    }

function sunDirection(hour, dayOfYear, out) {
      const decl = 23.44 * Math.PI / 180 * Math.sin(2 * Math.PI * (dayOfYear - 81) / 365);
      // solar noon around 1 pm all year: BC keeps UTC-7 the year round from 1 November 2026 (tzdata 2026e:
      // America/Vancouver goes PDT to MST, UTC-7, and stays), so Kelowna's noon is about 12:50 in winter too
      const h = (hour - 13) * 15 * Math.PI / 180;
      const sinElev = Math.sin(skyLat) * Math.sin(decl) + Math.cos(skyLat) * Math.cos(decl) * Math.cos(h);
      const elev = Math.asin(Math.max(-1, Math.min(1, sinElev)));
      let cosAz = (Math.sin(decl) - sinElev * Math.sin(skyLat)) / (Math.max(1e-4, Math.cos(elev)) * Math.cos(skyLat));
      let az = Math.acos(Math.max(-1, Math.min(1, cosAz)));
      if (h > 0) az = 2 * Math.PI - az; // afternoon: the west side
      // North is -z (the mountains), east is +x, south is +z (the lake)
      return out.set(Math.cos(elev) * Math.sin(az), sinElev, -Math.cos(elev) * Math.cos(az));
    }

function buildRealisticSky() {
      skyMesh = new THREE.Sky();
      // (each side in 6 by 6 squares: its shader puts every corner at the far plane, so a side that reaches behind the lens is cut off where w is 0, and there its direction breaks
      // down: in some headings a whole side had one flat colour and a hard upright edge beside the next. Small squares are only cut far outside the picture)
      skyMesh.geometry = new THREE.BoxGeometry(1, 1, 1, 6, 6, 6);
      skyMesh.scale.setScalar(800);
      const u = skyMesh.material.uniforms;
      u.cloudCoverage.value = 0; // the game draws its own clouds (section 6)
      u.skyGain = { value: 1 };
      u.skyTint = { value: new THREE.Color(0, 0, 0) };
      u.skyGrey = { value: 0 };
      // A gain to balance the sky against the lit ground, and a faint blue for starlit nights
      // three r187's sky dropped r128's gamma lift (retColor); it is put back so the sky keeps its look and
      // skyColourToward (section 5) stays exact
      const skyFrag = skyMesh.material.fragmentShader;
      if (!skyFrag.includes('uniform float time;') || !skyFrag.includes('gl_FragColor = vec4( texColor, 1.0 );')) console.error('realism.js: the Sky shader changed; sky patch not applied');
      skyMesh.material.fragmentShader = skyFrag
        .replace('uniform float time;', 'uniform float time;\n\t\tvarying float vSunfade;\n\t\tuniform float skyGain;\n\t\tuniform vec3 skyTint;\n\t\tuniform float skyGrey;')
        // Overcast (rain, falling snow): the blue drains to a soft grey of about the same brightness
        .replace('gl_FragColor = vec4( texColor, 1.0 );', 'vec3 retColor = pow( texColor, vec3( 1.0 / ( 1.2 + ( 1.2 * vSunfade ) ) ) );\n\t\tvec3 keloSky = retColor * skyGain;\n\t\tkeloSky = mix( keloSky, vec3( dot( keloSky, vec3( 0.3, 0.59, 0.11 ) ) * 0.92 ), skyGrey );\n\t\tgl_FragColor = vec4( keloSky + skyTint * ( 1.0 - 0.7 * max( direction.y, 0.0 ) ), 1.0 );');
      skyMesh.material.fog = false;
      // Last of all solid things, at the far plane (its shader puts it there, and it writes no depth): only the dots that stay sky are
      // worked out, not the ones a house or a hill covers. What is see-through (stars, moon, clouds, glass, water) is drawn after every solid thing anyway
      skyMesh.renderOrder = 1e6;   // (above every solid thing's)
      skyMesh.frustumCulled = false;
      scene.add(skyMesh);
      // The same sky in its own little scene: the lake reflects it
      envSkyMesh = new THREE.Sky();
      envSkyMesh.material.uniforms = u;
      envSkyMesh.material.fragmentShader = skyMesh.material.fragmentShader;
      envSkyMesh.scale.setScalar(100);
      skyEnvScene = new THREE.Scene();
      skyEnvScene.add(envSkyMesh);

      // Stars: fixed points far away, only seen in the dark
      const starCount = 1800, pts = new Float32Array(starCount * 3), cols = new Float32Array(starCount * 3);
      const rng = makeRng('kelo1-stars');
      for (let i = 0; i < starCount; i++) {
        const y = 0.04 + rng() * 0.96, a = rng() * Math.PI * 2, r = Math.sqrt(1 - y * y);
        pts.set([Math.cos(a) * r * 600, y * 600, Math.sin(a) * r * 600], i * 3);
        const b = 0.35 + Math.pow(rng(), 3) * 0.65, warm = rng();
        cols.set([b * (warm > 0.7 ? 1 : 0.85), b * 0.9, b * (warm < 0.3 ? 1 : 0.85)], i * 3);
      }
      const sg = new THREE.BufferGeometry();
      sg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      sg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      starField = new THREE.Points(sg, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false }));
      starField.frustumCulled = false;
      starField.renderOrder = -9;
      scene.add(starField);

      // The moon: a soft halo, a disc darkening toward its rim, grey seas and a few small craters
      const c = document.createElement('canvas');
      c.width = c.height = 256;
      const ctx = c.getContext('2d');
      const glow = ctx.createRadialGradient(128, 128, 40, 128, 128, 128);
      glow.addColorStop(0, 'rgba(210,222,255,0.32)');
      glow.addColorStop(0.45, 'rgba(210,222,255,0.08)');
      glow.addColorStop(1, 'rgba(210,222,255,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 256, 256);
      const disc = ctx.createRadialGradient(120, 120, 6, 128, 128, 48);
      disc.addColorStop(0, '#f4f5f2');
      disc.addColorStop(0.75, '#e2e4e2');
      disc.addColorStop(1, '#b9bcc0');
      ctx.fillStyle = disc;
      ctx.beginPath();
      ctx.arc(128, 128, 48, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.beginPath();
      ctx.arc(128, 128, 47, 0, Math.PI * 2);
      ctx.clip();
      const mrng = makeRng('kelo1-moon');
      [[112, 110, 15], [140, 118, 11], [124, 146, 13], [150, 146, 7], [104, 134, 8], [134, 98, 6]].forEach(([x, y, r]) => {
        const g2 = ctx.createRadialGradient(x, y, 0, x, y, r);
        g2.addColorStop(0, 'rgba(128,134,148,0.6)');
        g2.addColorStop(1, 'rgba(128,134,148,0)');
        ctx.fillStyle = g2;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      });
      for (let i = 0; i < 14; i++) {
        const x = 90 + mrng() * 76, y = 90 + mrng() * 76, r = 1 + mrng() * 2.6;
        ctx.fillStyle = 'rgba(120,124,134,0.5)';
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      const moonTex = new THREE.CanvasTexture(c);
      moonSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false }));
      moonSprite.scale.setScalar(60);
      moonSprite.renderOrder = -8;
      scene.add(moonSprite);
    }

// Equirectangular HDR photos mixed together, rendered into an environment for lighting and reflections
const ENV_PHOTOS = { day: 'assets/hdri/quarry_01_1k.hdr', dusk: 'assets/hdri/venice_sunset_1k.hdr', night: 'assets/hdri/moonless_golf_1k.hdr' };
const envPhotoTextures = { day: null, dusk: null, night: null };

// (loading: the photo the hour needs comes first; the other two follow a few seconds after it, so a first
// visit downloads about 0.3 MB of sky before playing instead of 0.95 MB)
// (a photo that comes while he plays is unpacked a few rows at a time by three.js's own reader: each piece is given to it as a small photo of its own. The whole
// was 33 to 38 ms in one frame. A file made otherwise is read whole, as before)
function* envPhotoSteps(loader, buffer) {
      const b = new Uint8Array(buffer), text = String.fromCharCode(...b.subarray(0, 512)), size = text.match(/-Y (\d+) \+X (\d+)\n/); if (!size) return loader.parse(buffer);
      const h = +size[1], w = +size[2], ROWS = 16, bad = () => loader.parse(buffer); let pos = size.index + size[0].length, out = null, first = null;
      for (let y = 0; y < h; y += ROWS) {
        const n = Math.min(ROWS, h - y), from = pos;
        for (let k = 0; k < n; k++) { if (b[pos] !== 2 || b[pos + 1] !== 2 || (b[pos + 2] << 8 | b[pos + 3]) !== w) return bad(); pos += 4; for (let at = 0; at < 4 * w;) { const c = b[pos++]; if (!c || pos > b.length) return bad(); if (c > 128) { at += c - 128; pos++; } else { at += c; pos += c; } } }
        const head = text.slice(0, size.index) + `-Y ${n} +X ${w}\n`, piece = new Uint8Array(head.length + pos - from); for (let i = 0; i < head.length; i++) piece[i] = head.charCodeAt(i); piece.set(b.subarray(from, pos), head.length);
        const part = loader.parse(piece.buffer); if (!out) { first = part; out = new part.data.constructor(w * h * 4); } out.set(part.data, y * w * 4);
        yield;
      }
      return { ...first, width: w, height: h, data: out };
    }
function envPhotoLoad(url, then, failed) {
      const loader = new THREE.HDRLoader().setDataType(THREE.HalfFloatType), files = new THREE.FileLoader(); files.setResponseType('arraybuffer');
      files.load(url, async buffer => {
        try {
          const steps = envPhotoSteps(loader, buffer); let r = null, t0 = performance.now();
          while (!(r = steps.next()).done) if (performance.now() - t0 > 2 && typeof shaderWarmPlaying === 'function' && shaderWarmPlaying()) { await shaderWarmPause(); t0 = performance.now(); }
          const made = r.value; loader.parse = () => made; then(loader.createDataTexture(buffer));
        } catch (e) { failed(e); }
      }, undefined, failed);
    }
function loadEnvironmentPhotos() {
      if (!THREE.HDRLoader) return;
      const load = key => envPhotoLoad(ENV_PHOTOS[key], tex => {
        envPhotoTextures[key] = tex;
        // rebuild the lighting as soon as the photos the hour needs are in
        updateEnvironment();
      }, () => { /* the sky alone still lights the world */ });
      const s = SKY_STATE, first = s.night > 0.5 ? 'night' : s.dusk > 0.3 ? 'dusk' : 'day';
      load(first);
      setTimeout(() => Object.keys(ENV_PHOTOS).filter(k => k !== first).forEach(load), 5000);
    }
// The photos the light needs right now (weight above nothing), and whether they are all loaded
function envPhotosReady(s) {
      const w = { day: s.day * (1 - s.dusk), dusk: s.dusk, night: s.night };
      return Object.keys(w).every(k => w[k] < 0.002 || envPhotoTextures[k]) && Object.values(envPhotoTextures).some(Boolean);
    }
const envBlankPhoto = (() => { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; return t; })();

function buildEnvScene() {
      envScene = new THREE.Scene();
      const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
      blank.needsUpdate = true;
      envSphere = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          dayMap: { value: blank }, duskMap: { value: blank }, nightMap: { value: blank },
          weights: { value: new THREE.Vector3(1, 0, 0) },
          gains: { value: new THREE.Vector3(1, 1, 1) },
          spin: { value: 0 }
        },
        vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `
          #include <common>
          uniform sampler2D dayMap; uniform sampler2D duskMap; uniform sampler2D nightMap;
          uniform vec3 weights; uniform vec3 gains; uniform float spin;
          varying vec3 vDir;
          // The night photo was taken by a golf course: the street lamps on its horizon (up to 10880 over a sky of 0.02 to 0.4) stood in every
          // smooth pane as a round yellow or white spot, with no lamp there. They are cut down to the sky's own glow and lose their
          // colour; the last line gives the light they shed back to the whole sky, so a wall by night is as bright as before.
          vec3 nightSky( vec3 c ) {
            float k = min( 1.0, 0.5 / max( max( c.r, c.g ), max( c.b, 1e-6 ) ) ); c *= k;
            c = mix( vec3( dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ) ), c, k );
            return c * vec3( 1.515, 1.413, 1.205 );
          }
          void main() {
            vec3 d = normalize( vDir );
            vec2 uv = vec2( atan( d.z, d.x ) * RECIPROCAL_PI2 + 0.5 + spin, asin( clamp( d.y, -1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5 );
            vec3 c = texture2D( dayMap, uv ).rgb * weights.x * gains.x
                   + texture2D( duskMap, uv ).rgb * weights.y * gains.y
                   + nightSky( texture2D( nightMap, uv ).rgb ) * weights.z * gains.z;
            gl_FragColor = linearToOutputTexel( vec4( min( c, vec3( 60.0 ) ), 1.0 ) );
          }`
      }));
      envScene.add(envSphere);
    }

// The two lighting environments (the lake's sky, and the light for everything else) each keep one
// texture for the whole game, and every refresh is drawn into it. three.js tells environments apart by
// the texture object, so a new texture made every material on screen rebuild its shader: 1-3 s of
// stall each time the sun moved a little or the sky photos arrived (measured, scripts/perf-paths.mjs).
const envRefresh = { cube: null, cam: null, clear: new THREE.Color() };
function envDrawInto(kept, from) {
      if (!kept) return pmremGenerator.fromScene(from, 0, 0.1, 200);
      const R = envRefresh;
      if (!R.cube) {
        R.cube = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: false });
        R.cam = new THREE.CubeCamera(0.1, 200, R.cube);
      }
      const autoClear = renderer.autoClear, bg = from.background;
      renderer.autoClear = true;
      if (bg === null) from.background = renderer.getClearColor(R.clear);
      R.cam.update(renderer, from);
      from.background = bg;
      renderer.autoClear = autoClear;
      pmremGenerator.fromCubemap(R.cube.texture, kept);
      return kept;
    }

// The way every later refresh of the light goes, gone once at the start (js/shaderwarm.js shaderWarmPasses): the sky drawn again
// into the textures it already has, the same picture, and the photos' blend prepared before the photos are here. The first use
// of a shader waits for every one the driver was given before it: when the photo came after the world's, 2 to 3.6 s in one frame
function envShaderAhead() {
      if (!pmremGenerator || !skyEnvScene || !envTarget) return;
      envDrawInto(envTarget, skyEnvScene);   // (one of the two: both hold the sky alone still)
      if (!envRefresh.cube || !THREE.HDRLoader) return;
      if (!envScene) buildEnvScene();
      renderer.setRenderTarget(envRefresh.cube);
      renderer.compile(envScene, envRefresh.cam.children[0]);
      const made = renderer.properties.get(envSphere.material).currentProgram;
      if (made) made.getUniforms();
    }

// Before the first picture (js/shaderwarm.js) nobody sees the light: it was made anew seven times there, for every photo that came
// and for the snow, a second of the driver's time each with software drawing, and every shader had to wait behind them. There it is
// made once, as the picture will have it, when envSettle asks.
const envHidden = { settling: false };
const envWaits = () => Boolean(!envHidden.settling && envTarget && skyEnvTarget && typeof shaderWarmFirst !== 'undefined' && shaderWarmFirst.hold);
function envSettle() {
      envHidden.settling = true;
      try { if (skyMesh && typeof applyTimeOfDay === 'function') applyTimeOfDay(); updateEnvironment(); } finally { envHidden.settling = false; }
    }

// Re-render the lighting environment when the light has changed enough to notice
function updateEnvironment() {
      if (!pmremGenerator || !skyEnvScene || envWaits()) return;
      const s = SKY_STATE, weight = { day: s.day * (1 - s.dusk), dusk: s.dusk, night: s.night };   // (a photo without any weight at this hour changes nothing)
      const key = [s.day, s.dusk, s.night, s.sinElev].map(v => Math.round(v * 30)).join(',') + ',' + Math.round((s.overcast || 0) * 4) + '|' + Object.keys(envPhotoTextures).filter(k => envPhotoTextures[k] && weight[k] > 0).join('+') + envPhotosReady(s);
      if (key === s.envKey) return;
      s.envKey = key;
      // The sky alone, for the lake's reflections (only when the light itself has changed)
      const skyKey = key.split('|')[0];
      if (skyKey !== s.skyKey || !skyEnvTarget) {
        s.skyKey = skyKey;
        skyEnvTarget = envDrawInto(skyEnvTarget, skyEnvScene);
        if (seaMaterial && seaMaterial.envMap !== skyEnvTarget.texture) seaMaterial.envMap = skyEnvTarget.texture;
      }
      // The photos (blended) for everything else; until they load, the sky does the job
      const havePhotos = envPhotosReady(s);
      if (havePhotos) {
        if (!envScene) buildEnvScene();
        const u = envSphere.material.uniforms;
        // (a photo not loaded yet has no weight at this hour: a black stand-in)
        u.dayMap.value = envPhotoTextures.day || envBlankPhoto;
        u.duskMap.value = envPhotoTextures.dusk || envBlankPhoto;
        u.nightMap.value = envPhotoTextures.night || envBlankPhoto;
        u.weights.value.set(s.day * (1 - s.dusk), s.dusk, s.night);
        // Measured: the photos' skies average about 1.16 (day), 0.82 (sunset) and 0.28 (night). These
        // gains make the sky light about a fifth of direct sun by day, and starlight dim at night.
        u.gains.value.fromArray(KELO_LIGHTING.envGains);
      }
      // (the same texture either way: the sky is drawn into it until the photos are in)
      envTarget = envDrawInto(envTarget, havePhotos ? envScene : skyEnvScene);
      if (scene.environment !== envTarget.texture) scene.environment = envTarget.texture;
    }

// How overcast it looks, 0..1: rain clouds over (js/weather.js), or the soft grey of falling snow in
// winter (js/seasons.js). The sky, haze, clouds, stars and the lake all follow it.
function skyOvercast() {
      const rain = typeof rainShown !== 'undefined' ? rainShown : 0;
      // (in LA no snow falls, so its grey stays out of LA's sky: LA's seasons wait for Jeremiah's decision)
      const inLA = typeof laTrip !== 'undefined' && laTrip && laTrip.inLA;
      const snow = !inLA && typeof snowfall !== 'undefined' && snowfall && snowfall.visible ? 0.4 : 0;
      return Math.max(rain, snow);
    }

// Light and sky for an hour of the day (used by the world clock, and by the fixed lighting presets)
function applySkyForHour(hour, dayOfYear) {
      if (!scene || !sunLight) return;
      if (!skyMesh) buildRealisticSky();
      const s = SKY_STATE;
      s.hour = hour;
      sunDirection(hour, dayOfYear, s.sunDir);
      moonDirection(hour, dayOfYear, MOON_DIR);
      s.sinElev = s.sunDir.y;
      const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
      s.day = sm(-0.06, 0.2, s.sinElev);
      s.dusk = sm(-0.12, 0.0, s.sinElev) * (1 - sm(0.08, 0.3, s.sinElev));
      s.night = 1 - sm(-0.2, -0.02, s.sinElev);

      // Sky shader: clearer air at noon, more haze and colour when the sun is low
      const u = skyMesh.material.uniforms;
      u.sunPosition.value.copy(s.sunDir);
      const L = KELO_LIGHTING, sky = L.sky;
      u.turbidity.value = sky.turbidity[0] + sky.turbidity[1] * s.dusk;
      u.rayleigh.value = sky.rayleigh[0] + sky.rayleigh[1] * s.dusk;
      u.mieCoefficient.value = sky.mie[0] + sky.mie[1] * s.dusk;
      u.mieDirectionalG.value = sky.mieDirectionalG;
      u.skyGain.value = sky.gain; // keeps the sky blue overhead instead of washing out to white
      u.skyTint.value.fromArray(sky.nightTint).multiplyScalar(s.night);
      s.overcast = skyOvercast();
      u.skyGrey.value = sky.overcastGrey * s.overcast;

      // The sun by day; the moon (cool and dim) at night. One light does both, so shadows always work.
      const sunUp = sm(-0.03, 0.05, s.sinElev);
      if (sunUp > 0.01) {
        s.lightDir.copy(s.sunDir);
        s.lightDir.y = Math.max(0.05, s.lightDir.y);
        s.lightDir.normalize();
        // Low sun shines through more air: warmer and weaker
        const high = sm(0.0, 0.5, s.sinElev);
        const lo = L.sun.lowColour, hi = L.sun.highColour;
        sunLight.color.setRGB(lo[0] + (hi[0] - lo[0]) * high, lo[1] + (hi[1] - lo[1]) * high, lo[2] + (hi[2] - lo[2]) * high);
        sunLight.intensity = L.sun.intensity * sunUp * (0.3 + 0.7 * high);
      } else {
        s.lightDir.copy(MOON_DIR);
        s.lightDir.y = Math.max(0.08, s.lightDir.y);
        s.lightDir.normalize();
        sunLight.color.fromArray(L.moon.colour);
        sunLight.intensity = L.moon.intensity * s.night; // moonlight: enough to read the shapes of the valley
      }
      // Sky light from above and bounce from the grass below (the HDR environment does most of this)
      hemiLight.color.fromArray(L.hemi.sky);
      hemiLight.groundColor.fromArray(L.hemi.ground);
      hemiLight.intensity = L.hemi.base + L.hemi.day * s.day + L.hemi.night * s.night;
      // Exposure: the eye adapts a little to the dark
      renderer.toneMappingExposure = L.exposure.base + L.exposure.night * s.night + L.exposure.dusk * s.dusk;

      // Haze: denser in the evening and at night
      scene.fog.density = (L.fog.base + L.fog.dusk * s.dusk + L.fog.night * s.night + L.fog.overcast * s.overcast) * (postComposer ? L.fog.postFactor : 1);

      // Stars and the moon hide behind rain clouds and snow
      if (starField) starField.material.opacity = s.night * (1 - s.overcast);
      if (moonSprite) moonSprite.material.opacity = (0.15 + 0.85 * s.night) * (1 - 0.85 * s.overcast);
      updateCloudLight();
      updateEnvironment();
    }

// LA's shade by day. A wall or a porch out of the sun is lit by the blue sky and by what the sunlit paving, sand and house fronts throw back, a fifth
// to a quarter of the sun's own light; here the shade had a tenth of it, and awnings, arcades and fronts that look north stood nearly black at noon
// (BUG-732). Both go into the one light from all round that every shader reads already: the sky's share from above, the ground's from below, so
// there is nothing more to draw. (sky: the picture of the sky the shade is lit by already is far too blue for it, this evens it out: measured with a grey card,
// scripts/la-shade.cjs, 9/16/23 % of the full sun before, 20/25/30 now) None by night, less in rain, and none while he or the lens is in a room, which has its own lamps.
const LA_SHADE = { give: 0.16, sky: [0.78, 0.74, 0.66], light: 0.2, on: false, base: new THREE.Color(), ground: new THREE.Color(), addSky: new THREE.Color(), addGround: new THREE.Color(), room: 0, was: -1 };
function laShadeSet(s) {
      const S = LA_SHADE; S.on = Boolean(typeof laTrip !== 'undefined' && laTrip && laTrip.inLA && s.day > 0.01); S.was = -1;
      S.base.copy(hemiLight.color); S.ground.copy(hemiLight.groundColor);
      if (!S.on) return;
      const E = sunLight.intensity * Math.max(0, s.lightDir.y) * (1 - s.night) * (1 - 0.6 * s.overcast) / hemiLight.intensity;   // (what falls on level ground; the light's own strength is taken out again, rain dims that afterwards)
      S.addGround.copy(sunLight.color).multiplyScalar(E * S.give); S.addSky.fromArray(S.sky).multiplyScalar(E * S.light);
      laShadeMix();
    }
function laShadeMix(dt = 0) {   // (every frame: it goes and comes with the room he is in, slowly, as the eye gets used to a room: the street outside is seen through the door)
      const S = LA_SHADE, to = shadowIndoors() ? 1 : 0; S.room += Math.max(-dt * 0.6, Math.min(dt * 0.6, to - S.room)); if (!S.on || S.was === S.room) return;
      S.was = S.room; const k = 1 - S.room;
      hemiLight.color.copy(S.base).add(_laShade.copy(S.addSky).multiplyScalar(k)); hemiLight.groundColor.copy(S.ground).add(_laShade.copy(S.addGround).multiplyScalar(k));
    }
const _laShade = new THREE.Color();

// How dark it is outside (0 day, 1 night): used for lamps
function skyDarkness() {
      return Math.max(SKY_STATE.night, 1 - SKY_STATE.day);
    }

// --- 5. Haze that matches the sky ------------------------------------------------------------------
// The same sky model as the shader, worked out here for the horizon in the direction the camera looks,
// then tone mapped the same way, so distant hills fade into exactly the sky behind them.
const skyScratch = { r: 0, g: 0, b: 0, lr: 0, lg: 0, lb: 0 };
function skyColourToward(dx, dy, dz, out) {
      const u = skyMesh.material.uniforms, sun = SKY_STATE.sunDir;
      const EE = 1000, cutoff = 1.6110731556870734, steep = 1.5;
      const sunE = EE * Math.max(0, 1 - Math.exp(-((cutoff - Math.acos(Math.max(-1, Math.min(1, sun.y)))) / steep)));
      const rl = u.rayleigh.value;
      const bR = [5.804542996261093E-6 * rl, 1.3562911419845635E-5 * rl, 3.0265902468824876E-5 * rl];
      const cM = 0.2 * u.turbidity.value * 10E-18, mie = u.mieCoefficient.value;
      const bM = [0.434 * cM * 1.8399918514433978E14 * mie, 0.434 * cM * 2.7798023919660528E14 * mie, 0.434 * cM * 4.0790479543861094E14 * mie];
      const zen = Math.acos(Math.max(0, dy));
      const inv = 1 / (Math.cos(zen) + 0.15 * Math.pow(93.885 - zen * 180 / Math.PI, -1.253));
      const sR = 8.4E3 * inv, sM = 1.25E3 * inv;
      const cosT = dx * sun.x + dy * sun.y + dz * sun.z;
      const rPhase = 0.05968310365946075 * (1 + Math.pow(cosT * 0.5 + 0.5, 2));
      const g = u.mieDirectionalG.value, g2 = g * g;
      const mPhase = 0.07957747154594767 * (1 - g2) / Math.pow(1 - 2 * g * cosT + g2, 1.5);
      const low = Math.max(0, Math.min(1, Math.pow(1 - sun.y, 5)));
      const res = [0, 0, 0], add = [0, 0.0003, 0.00075], tint = u.skyTint.value, tints = [tint.r, tint.g, tint.b];
      for (let i = 0; i < 3; i++) {
        const fex = Math.exp(-(bR[i] * sR + bM[i] * sM));
        const ratio = (bR[i] * rPhase + bM[i] * mPhase) / (bR[i] + bM[i]);
        let lin = Math.pow(sunE * ratio * (1 - fex), 1.5);
        lin *= 1 + (Math.pow(sunE * ratio * fex, 0.5) - 1) * low;
        const tex = (lin + 0.1 * fex) * 0.04 + add[i];
        res[i] = Math.pow(tex, 1 / 2.4) * u.skyGain.value;
      }
      // the same overcast grey as the sky shader
      const grey = u.skyGrey ? u.skyGrey.value : 0, lum = (res[0] * 0.3 + res[1] * 0.59 + res[2] * 0.11) * 0.92;
      for (let i = 0; i < 3; i++) res[i] = res[i] + (lum - res[i]) * grey + tints[i] * (1 - 0.7 * Math.max(dy, 0));
      // Linear, before tone mapping (the haze colour when post-processing tone maps at the end)
      out.lr = res[0]; out.lg = res[1]; out.lb = res[2];
      // ACES filmic, as three.js does it (the same formula in r128 and r187), then sRGB
      const e = renderer.toneMappingExposure / 0.6;
      const r = res[0] * e, gg = res[1] * e, b = res[2] * e;
      const ir = 0.59719 * r + 0.35458 * gg + 0.04823 * b, ig = 0.07600 * r + 0.90834 * gg + 0.01566 * b, ib = 0.02840 * r + 0.13383 * gg + 0.83777 * b;
      const fit = v => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081);
      const fr = fit(ir), fg = fit(ig), fb = fit(ib);
      const or = 1.60475 * fr - 0.53108 * fg - 0.07367 * fb, og = -0.10208 * fr + 1.10813 * fg - 0.00605 * fb, ob = -0.00327 * fr - 0.07276 * fg + 1.07602 * fb;
      const enc = v => { v = Math.max(0, Math.min(1, v)); return v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055; };
      out.r = enc(or); out.g = enc(og); out.b = enc(ob);
      return out;
    }

// --- 6. Soft clouds ---------------------------------------------------------------------------------
// Each cloud is a cluster of soft, noisy puffs (sprites) with lit tops and shaded bottoms
let cloudTopMat = null, cloudBaseMat = null;
const CLOUD_WHITE = new THREE.Color(1, 1, 1), CLOUD_SHADE = new THREE.Color(0.62, 0.68, 0.78);

function cloudPuffTexture() {
      const size = 128, c = document.createElement('canvas');
      c.width = c.height = size;
      const ctx = c.getContext('2d');
      const rng = makeRng('kelo1-cloud-puff');
      // Many overlapping soft blobs make a billowy edge instead of a perfect circle
      for (let i = 0; i < 70; i++) {
        const a = rng() * Math.PI * 2, d = Math.pow(rng(), 0.7) * 34;
        const x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d * 0.8, r = 10 + rng() * 22;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, 'rgba(255,255,255,0.22)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      const tex = new THREE.CanvasTexture(c);
      return tex;
    }

function buildRealisticClouds() {
      cloudGroup = new THREE.Group();
      const tex = cloudPuffTexture();
      cloudTopMat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.95 });
      cloudBaseMat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.9 });
      const rng = makeRng('kelo1-clouds');
      for (let i = 0; i < 22; i++) {
        const cloud = new THREE.Group();
        const w = 14 + rng() * 22, puffs = 9 + Math.floor(rng() * 8);
        for (let k = 0; k < puffs; k++) {
          const t = k / puffs;
          const x = (rng() - 0.5) * w, z = (rng() - 0.5) * w * 0.5;
          // Taller in the middle, flat along the bottom
          const middle = 1 - Math.abs(x) / (w * 0.6);
          const y = rng() * 4 * Math.max(0.2, middle);
          const top = y > 1.4 || t > 0.6;
          const puff = new THREE.Sprite(top ? cloudTopMat : cloudBaseMat);
          const s = (7 + rng() * 9) * (0.6 + 0.5 * middle);
          puff.scale.set(s * 1.25, s, 1);
          puff.position.set(x, y, z);
          puff.userData.noShadow = true;
          cloud.add(puff);
        }
        // (map 2026: high over the whole valley, three times the size, so the views over it stay clear)
        const V = SITE.valley;
        cloud.position.set(V.minX - 60 + rng() * (V.maxX - V.minX + 120), 150 + rng() * 50, V.minZ + rng() * (V.maxZ - V.minZ + 60));
        cloud.scale.setScalar(3);
        cloud.userData.speed = 0.4 + rng() * 0.6;
        cloudGroup.add(cloud);
      }
      scene.add(cloudGroup);
    }

// Clouds take the colour of the light: white at noon, peach at sunset, dark grey-blue at night (eased
// through dusk, never switched), and heavier and greyer when it is overcast
const CLOUD_NIGHT_TOP = new THREE.Color(0.16, 0.18, 0.24), CLOUD_NIGHT_BASE = new THREE.Color(0.1, 0.11, 0.15);
const CLOUD_RAIN = new THREE.Color(0.52, 0.56, 0.62);
function updateCloudLight() {
      if (!cloudTopMat || !sunLight) return;
      const s = SKY_STATE, oc = s.overcast || 0;
      const sun = sunLight.color;
      const lit = 0.35 + 0.75 * s.day;
      cloudTopMat.color.setRGB(Math.min(1, sun.r * lit + 0.08), Math.min(1, sun.g * lit + 0.1), Math.min(1, sun.b * lit + 0.14));
      cloudTopMat.color.lerp(CLOUD_WHITE, 0.35 * s.day * (1 - s.dusk));
      cloudTopMat.color.lerp(CLOUD_RAIN, 0.7 * oc * s.day);
      // Undersides take the blue-grey of the sky around them
      cloudBaseMat.color.copy(cloudTopMat.color).multiplyScalar(0.78 - 0.12 * oc).lerp(CLOUD_SHADE, 0.45 * s.day * (1 - oc));
      const n = Math.max(0, Math.min(1, (s.night - 0.3) / 0.5));
      cloudTopMat.color.lerp(CLOUD_NIGHT_TOP, n);
      cloudBaseMat.color.lerp(CLOUD_NIGHT_BASE, n);
      cloudTopMat.opacity = Math.min(1, 0.95 - 0.35 * s.night + 0.05 * oc);
      cloudBaseMat.opacity = Math.min(1, 0.9 - 0.35 * s.night + 0.1 * oc);
    }

// --- 7. Every frame ---------------------------------------------------------------------------------
const fogScratch = new THREE.Color();
const NIGHT_FOG = new THREE.Color(KELO_LIGHTING.fog.nightColour);
const NIGHT_FOG_LINEAR = NIGHT_FOG.clone().convertSRGBToLinear();
const RAIN_FOG = new THREE.Color(0x7d8896);
const RAIN_FOG_LINEAR = RAIN_FOG.clone().convertSRGBToLinear();
const camForward = new THREE.Vector3();
const shadowSnapL = new THREE.Vector3(), shadowSnapX = new THREE.Vector3(), shadowSnapY = new THREE.Vector3(), shadowSnapC = new THREE.Vector3();
let frameCounter = 0;

function updateRealism(t, dt) {
      if (!skyMesh) return;
      frameCounter++;
      const cp = camera.position;
      skyMesh.position.copy(cp);
      if (starField) starField.position.copy(cp);
      if (moonSprite) moonSprite.position.copy(cp).addScaledVector(MOON_DIR, 580);
      // Haze colour from the sky straight ahead (every few frames is plenty)
      if (frameCounter % 4 === 1) {
        camera.getWorldDirection(camForward);
        camForward.y = 0;
        if (camForward.lengthSq() < 1e-6) camForward.set(0, 0, -1);
        camForward.normalize();
        // (visual 2026: the sky a little above the horizon, a clearer blue than the white band right at it)
        skyColourToward(camForward.x * 0.98, 0.2, camForward.z * 0.98, skyScratch);
        // Drawn straight out, fog is mixed into the finished (tone mapped, sRGB) picture, so it is the
        // sky's finished colour. With post-processing (High) it is mixed before OutputPass tone maps,
        // so it is the sky's colour before tone mapping.
        if (postComposer) fogScratch.setRGB(skyScratch.lr, skyScratch.lg, skyScratch.lb);
        else fogScratch.setRGB(skyScratch.r, skyScratch.g, skyScratch.b);
        // After dark the haze is a deep night blue, not the sky model's leftover glow
        if (SKY_STATE.night > 0) fogScratch.lerp(postComposer ? NIGHT_FOG_LINEAR : NIGHT_FOG, SKY_STATE.night);
        const rainK = typeof rainShown !== 'undefined' && rainShown >= 0.01 && (typeof state === 'undefined' || state.lightingMode !== 'manual') ? rainShown * 0.55 : 0;
        if (rainK > 0) fogScratch.lerp(postComposer ? RAIN_FOG_LINEAR : RAIN_FOG, rainK);
        scene.fog.color.copy(fogScratch);
      }
      // Shadows follow what the camera looks at, snapped to whole shadow-map texels so they don't crawl.
      // The shadow box fits the view: close up it shrinks (crisp shadows), zoomed out it covers the
      // level's full range. It changes in steps, so the texels don't swim while the camera eases.
      const q = graphics();
      const room = typeof laShadowRoom === 'function' ? laShadowRoom() : null;   // (a big shop in LA: all of it, or the sun lies on what is beyond the box, under a closed roof)
      const range = room ? room.r : shadowRangeFor(q, camera.position.distanceTo(controls.target));
      const scam = sunLight.shadow.camera;
      if (scam.right !== range) {
        scam.left = scam.bottom = -range;
        scam.right = scam.top = range;
        scam.updateProjectionMatrix();
        // Bias in texels: the same acne protection at every size
        sunLight.shadow.bias = KELO_LIGHTING.shadow.bias * range / 40;
        sunLight.shadow.normalBias = KELO_LIGHTING.shadow.normalBias * range / 40;
      }
      const snap = (range * 2) / q.shadowSize;
      // Centred a little beyond the target, where more of the visible ground is (camForward is the
      // flat view direction worked out above every few frames)
      const ahead = !room && range < q.shadowRange ? range * 0.3 : 0;
      // The texels are square in the light's own view, not on the ground, so the centre is snapped
      // along the shadow camera's right and up axes (snapping world x/z leaves the shadow edges, the
      // building corners' among them, shimmering by part of a texel as the camera moves)
      const L = shadowSnapL.copy(SKY_STATE.lightDir).normalize();
      shadowSnapX.set(0, 1, 0).cross(L);
      if (shadowSnapX.lengthSq() < 1e-6) shadowSnapX.set(1, 0, 0); else shadowSnapX.normalize();
      shadowSnapY.crossVectors(L, shadowSnapX);
      const high = typeof laShadowHeight === 'function' ? laShadowHeight(controls.target.y) : 0;
      if (room) shadowSnapC.set(room.x, high, room.z); else shadowSnapC.set(controls.target.x + camForward.x * ahead, high, controls.target.z + camForward.z * ahead);
      const su = Math.round(shadowSnapC.dot(shadowSnapX) / snap) * snap, sv = Math.round(shadowSnapC.dot(shadowSnapY) / snap) * snap, sw = shadowSnapC.dot(L);
      shadowSnapC.copy(shadowSnapX).multiplyScalar(su).addScaledVector(shadowSnapY, sv).addScaledVector(L, sw);
      sunLight.target.position.copy(shadowSnapC);
      sunLight.position.copy(shadowSnapC).addScaledVector(L, 150);
      // (in a room the walls keep all of it out, as ever: a paler shadow would let the evening in through them)
      shadowRoom += Math.max(-dt * 2, Math.min(dt * 2, (shadowIndoors() ? 1 : 0) - shadowRoom));
      laShadeMix(dt);
      const soft = shadowSoftness(L.y, SKY_STATE.night, shadowRoom, typeof rainShown === 'number' ? rainShown : 0);
      if (sunLight.shadow.kindness === undefined || sunLight.shadow.radius !== sunLight.shadow.kindness) sunLight.shadow.sharp = sunLight.shadow.radius;   // (the graphics level's own number, js/look.js, set anew with every change of level)
      sunLight.shadow.intensity = soft.k; sunLight.shadow.radius = sunLight.shadow.kindness = sunLight.shadow.sharp * soft.wide;
      updateGrassTufts();
      if (typeof updateRealisticWater === 'function') updateRealisticWater(t);
      if (typeof updateWeldingStudio === 'function') updateWeldingStudio(t);
      trackFrameRate(dt);
    }

// How dark and how sharp the world's one great shadow is. With the sun low its light comes through far more air and most of what
// throws a shadow is far away: paler and wider at the edge (palm crowns 100 units off lay as hard blue patches on the station's
// steel, BUG-735). The moon's shadows are faint. Two numbers the shaders read anyway: no cost. up: the light's height, 0 to 1
const _shadowSoft = { k: 1, wide: 1 };
let shadowRoom = 0;
// (in the rain the light comes from the whole cloud: a palm throws no black palm on the ground, only a dim one with no edge)
function shadowSoftness(up, night, room = 0, rain = 0) {
      const t = Math.min(1, Math.max(0, (up - 0.06) / 0.26)), s = t * t * (3 - 2 * t), n = Math.min(1, Math.max(0, night || 0));
      _shadowSoft.k = (0.6 + 0.4 * s) * (1 - n) + 0.38 * n; _shadowSoft.k *= 1 - 0.78 * rain; _shadowSoft.k += (1 - _shadowSoft.k) * room;
      _shadowSoft.wide = (2.4 - 1.4 * s) * (1 - n) + 2.6 * n; _shadowSoft.wide += (3 - _shadowSoft.wide) * rain;
      return _shadowSoft;
    }
const shadowLens = { at: 0, in: false };
function shadowIndoors() {   // he, or the lens without him, in a room (looked at five times a second)
      const now = performance.now(); if (now - shadowLens.at < 200) return shadowLens.in; shadowLens.at = now;
      return shadowLens.in = Boolean(typeof skinIndoors === 'function' && skinIndoors() || typeof fcamRoomAt === 'function' && fcamRoomAt(camera.position));
    }
// Half-width of the sun's shadow box for a camera this far from what it looks at (steps of 6 units)
function shadowRangeFor(q, dist) {
      const want = Math.max(24, Math.min(q.shadowRange, dist * 0.95 + 10));
      return want >= q.shadowRange ? q.shadowRange : Math.ceil(want / 6) * 6;
    }

// --- 8. Watching the frame rate: step down on slow computers -------------------------------------
const fpsWatch = { frames: 0, time: 0, startAt: 0, checks: 0 };
function watchFrameRate() {
      fpsWatch.startAt = performance.now() + 6000; // let everything settle first
    }

// One order for every slow-frame step, used by both watchers (the start-up one below and the steady one in
// js/perf.js): Graphics steps down first (unless the visitor chose a level), then Performance (Auto) goes
// to Low.
function keloFrameRateCanStep() {
      return (!graphicsChosen && graphicsLevel !== 'fast') || (typeof perfCanAutoStep === 'function' && perfCanAutoStep());
    }
function keloStepDownForFrameRate() {
      if (!graphicsChosen && graphicsLevel !== 'fast') {
        setGraphicsLevel(graphicsLevel === 'high' ? 'balanced' : 'fast', false);
        if (typeof showToast === 'function') showToast(`🖥️ Graphics set to ${graphics().label} to keep things smooth`);
        return true;
      }
      if (typeof perfCanAutoStep === 'function' && perfCanAutoStep() && perfAutoStepDown()) {
        if (typeof showToast === 'function') showToast('🖥️ Drawing less of the far valley to keep things smooth');
        return true;
      }
      return false;
    }

function trackFrameRate(dt) {
      // The start-up watcher (js/perf.js keeps watching after it, in the same order)
      const perfCan = typeof perfCanAutoStep === 'function' && perfCanAutoStep();
      if ((graphicsChosen && !perfCan) || !fpsWatch.startAt || performance.now() < fpsWatch.startAt || document.hidden) return;
      fpsWatch.frames++;
      fpsWatch.time += dt;
      if (fpsWatch.time < 8) return;
      const fps = fpsWatch.frames / fpsWatch.time;
      fpsWatch.frames = 0;
      fpsWatch.time = 0;
      fpsWatch.checks++;
      if (fps < 32 && keloStepDownForFrameRate()) {
        fpsWatch.startAt = performance.now() + 4000;
      } else if (fpsWatch.checks >= 3 || fps < 32) {
        fpsWatch.startAt = 0; // it runs fine: stop watching
      }
    }

// --- 9. Settings: the Graphics picker --------------------------------------------------------------
window.addEventListener('DOMContentLoaded', () => {
  const sel = document.getElementById('graphicsLevelSelect');
  if (!sel) return;
  sel.value = graphicsLevel = readGraphicsChoice();
  sel.addEventListener('change', () => {
    setGraphicsLevel(sel.value, true);
    if (typeof showToast === 'function') showToast(`🖥️ Graphics: ${graphics().label}`);
  });
});

// --- 10. The lake ------------------------------------------------------------------------------------
// One flat sheet at the water line (WATER_LEVEL, -0.18), as before, so boats, wading and landfill are
// unchanged. Its look: three layers of moving ripples (assets/textures/waternormals.jpg), reflections of
// the real sky, see-through shallows over the sand, deep blue-green further out, and foam at the edge.
// How deep the water is comes from a small depth map baked from the lake bed.
let seaMaterial = null, seaDepthTexture = null, seaDepthSig = '';
const SEA_DEPTH_BOX = { x: -100, z: 6, w: 240, d: 36, cols: 384, rows: 96 };

// opts (another world's water, js/lalook.js): { depthTexture, depthBox: Vector4 } — its own depth map; the
// lake's material, depth map and re-bake are left alone. Without opts: the lake, as always.
function makeRealisticWaterMaterial(opts = null) {
      const own = Boolean(opts && opts.depthTexture);
      const loader = new THREE.TextureLoader();
      const normals = loader.load('assets/textures/waternormals.jpg');
      normals.wrapS = normals.wrapT = THREE.RepeatWrapping;
      if (!own) {
        seaDepthTexture = new THREE.DataTexture(new Uint8Array(SEA_DEPTH_BOX.cols * SEA_DEPTH_BOX.rows * 4), SEA_DEPTH_BOX.cols, SEA_DEPTH_BOX.rows, THREE.RGBAFormat);
        seaDepthTexture.magFilter = seaDepthTexture.minFilter = THREE.LinearFilter;
        bakeSeaDepth();
      }
      const mat = new THREE.MeshStandardMaterial({ color: 0x0e3b48, roughness: 0.05, metalness: 0, transparent: true, envMapIntensity: 1.0 });
      const uniforms = {
        waterNormals: { value: normals },
        depthMap: { value: own ? opts.depthTexture : seaDepthTexture },
        depthBox: { value: own ? opts.depthBox.clone() : new THREE.Vector4(SEA_DEPTH_BOX.x, SEA_DEPTH_BOX.z, SEA_DEPTH_BOX.w, SEA_DEPTH_BOX.d) },
        shallowColor: { value: new THREE.Color(0x5f9c94) },
        deepColor: { value: new THREE.Color(0x06222c) },
        waterDeepA: { value: own ? 0.93 : 1 },   // (the lake's own bed ends out there: nothing shows through deep water)
        waterDeepAt: { value: new THREE.Vector2(3, 5.8) },   // (from which depth to which)
        waterTime: { value: 0 },
        waterRain: { value: 0 },
        waterRipples: { value: 0 },
        waterStill: { value: 0 },   // (1 under new ice: no wind reaches it, js/weather.js)
        waterWakes: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, 0)) }
      };
      mat.userData.uniforms = uniforms;
      mat.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = 'varying vec3 vKeloW;\n' + shader.vertexShader.replace('#include <project_vertex>',
          '#include <project_vertex>\n\tvKeloW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;');
        shader.fragmentShader = `varying vec3 vKeloW;
uniform sampler2D waterNormals; uniform sampler2D depthMap; uniform vec4 depthBox;
uniform vec3 shallowColor; uniform vec3 deepColor; uniform float waterDeepA; uniform vec2 waterDeepAt; uniform float waterTime; uniform float waterRain; uniform float waterRipples; uniform float waterStill;
uniform vec4 waterWakes[4];
// Raindrop rings: one drop per cell at a time, somewhere new each time, a ring that spreads and fades.
// Returns the slope of the water there (added to the ripple normals).
vec2 keloRainRings( vec2 p, float t, float seed ) {
	vec2 cell = floor( p ), f = fract( p ) - 0.5;
	float h = fract( sin( dot( cell, vec2( 127.1, 311.7 ) ) + seed ) * 43758.5453 );
	float cyc = t * 0.75 + h, life = fract( cyc );
	float hh = fract( sin( floor( cyc ) * 12.9898 + h * 78.233 ) * 43758.5453 );
	if ( fract( hh * 7.31 ) > 0.25 + 0.75 * waterRipples ) return vec2( 0.0 );
	vec2 d = f - ( vec2( hh, fract( hh * 37.1 ) ) - 0.5 ) * 0.3;
	float r = max( length( d ), 1e-3 ), x = ( r - life * 0.25 ) * 36.0;
	float fade = ( 1.0 - life ) * ( 1.0 - life ) * smoothstep( 0.0, 0.08, life );
	return d / r * ( -2.0 * x * exp( - x * x ) ) * fade;
}
// Dynamic wakes and concentric ripples around moving boats, Sea Dragon, and swimming Kelo-1
vec3 keloWakeSample( vec2 p, float t ) {
	vec2 slope = vec2( 0.0 );
	float foam = 0.0;
	for ( int i = 0; i < 4; i ++ ) {
		vec4 w = waterWakes[ i ];
		if ( w.w <= 0.001 ) continue;
		vec2 d = p - w.xy;
		float dist = length( d );
		if ( dist > 14.0 ) continue;
		vec2 dir = dist > 1e-3 ? d / dist : vec2( 0.0, 1.0 );
		float env = exp( -dist * 0.28 ) * w.w;
		float ring = cos( dist * 6.5 - t * 5.2 ) * env;
		slope += dir * ring * 0.65;
		vec2 fwd = vec2( sin( w.z ), cos( w.z ) );
		vec2 side = vec2( fwd.y, -fwd.x );
		float back = -dot( d, fwd );
		float lat = dot( d, side );
		if ( back > -0.6 && back < 12.0 ) {
			float arm = abs( lat ) - ( max( 0.0, back ) * 0.42 + 0.35 );
			float vBand = exp( -arm * arm * 2.2 ) * exp( -max( 0.0, back ) * 0.22 ) * smoothstep( -0.6, 0.4, back ) * w.w;
			float vWave = cos( arm * 9.0 - t * 4.0 ) * vBand;
			vec2 armDir = normalize( side * ( lat >= 0.0 ? 1.0 : -1.0 ) - fwd * 0.42 + vec2( 1e-4 ) );
			slope += armDir * vWave * 0.85;
			foam = max( foam, smoothstep( 0.25, 0.95, vBand ) * 0.45 );
		}
		foam = max( foam, exp( -dist * 1.1 ) * 0.35 * w.w );
	}
	return vec3( slope, foam );
}
` + shader.fragmentShader
          .replace('#include <color_fragment>', `#include <color_fragment>
	vec2 keloDuv = ( vKeloW.xz - depthBox.xy ) / depthBox.zw;
	float keloInside = step( 0.0, keloDuv.x ) * step( keloDuv.x, 1.0 ) * step( 0.0, keloDuv.y ) * step( keloDuv.y, 1.0 );
	float keloDepth = mix( 8.0, texture2D( depthMap, clamp( keloDuv, 0.0, 1.0 ) ).r * 8.0, keloInside );
	float keloShallow = 1.0 - smoothstep( 0.0, 1.6, keloDepth );
	diffuseColor.rgb = mix( diffuseColor.rgb, keloToLinear( shallowColor ), keloShallow );
	// darker with depth, out past the shelf
	diffuseColor.rgb = mix( diffuseColor.rgb, keloToLinear( deepColor ), 0.7 * smoothstep( 2.0, 7.5, keloDepth ) );
	float keloRipple = keloDepth < 0.5 ? texture2D( waterNormals, vKeloW.xz * 0.21 + vec2( waterTime * 0.021, - waterTime * 0.017 ) ).g : 0.5;   // (the foam at the edge alone asks for it)
	float keloFoam = ( 1.0 - smoothstep( 0.0, 0.08 + 0.06 * keloRipple, keloDepth ) ) * smoothstep( 0.5, 0.7, keloRipple + 0.2 * sin( waterTime * 0.9 + vKeloW.x * 0.35 ) );
	// a second, fainter line of foam that laps in and out a little way off the beach
	float keloLap = ( 1.0 - smoothstep( 0.06, 0.4, keloDepth ) ) * smoothstep( 0.82, 1.0, sin( keloDepth * 16.0 - waterTime * 1.4 + keloRipple * 2.0 ) ) * smoothstep( 0.35, 0.6, keloRipple );
	keloFoam = max( keloFoam, keloLap * 0.55 );
	#ifdef KELO_NO_WAKES
	vec3 keloWake = vec3( 0.0 );
	#else
	vec3 keloWake = keloWakeSample( vKeloW.xz, waterTime );
	#endif
	keloFoam = max( keloFoam, keloWake.z ) * ( 1.0 - waterStill );
	diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.8, 0.84, 0.84 ), keloFoam * 0.6 );
	// Fresnel: clear looking down into the shallows, a solid mirror toward the horizon
	float keloGraze = pow( 1.0 - clamp( normalize( cameraPosition - vKeloW ).y, 0.0, 1.0 ), 4.0 );
	diffuseColor.a = clamp( mix( mix( mix( 0.93, waterDeepA, smoothstep( waterDeepAt.x, waterDeepAt.y, keloDepth ) ), 0.32, keloShallow ), 1.0, keloGraze * 0.75 ) + keloFoam * 0.6, 0.0, 1.0 );`)
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = mix( roughnessFactor + 0.16 * waterRain, 0.8, keloFoam );')
          .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
	vec2 keloW2 = vKeloW.xz;
	vec3 keloN1 = texture2D( waterNormals, keloW2 * 0.035 + vec2( waterTime * 0.010, waterTime * 0.006 ) ).xyz * 2.0 - 1.0;
	vec3 keloN2 = texture2D( waterNormals, keloW2 * 0.09 - vec2( waterTime * 0.014, - waterTime * 0.009 ) ).xyz * 2.0 - 1.0;
	vec3 keloN3 = texture2D( waterNormals, keloW2 * 0.27 + vec2( - waterTime * 0.026, waterTime * 0.022 ) ).xyz * 2.0 - 1.0;
	vec2 keloWave = keloN1.xy + keloN2.xy * 0.6 + keloN3.xy * ( 0.3 + 0.9 * waterRain );
	keloWave += keloWake.xy * 1.35;
	// rain: small rings spreading where the drops land (near the camera only; off with no rain)
	if ( waterRipples > 0.001 ) {
		float keloRk = waterRipples * ( 1.0 - smoothstep( 16.0, 40.0, length( vKeloW - cameraPosition ) ) );
		if ( keloRk > 0.001 ) keloWave += ( keloRainRings( keloW2 * 1.7, waterTime, 0.0 ) + keloRainRings( keloW2 * 2.3 + vec2( 0.37, 0.71 ), waterTime * 1.13, 19.0 ) ) * keloRk * 3.0;
	}
	keloWave *= 1.0 - waterStill;
	float keloFar = smoothstep( 30.0, 170.0, length( vKeloW - cameraPosition ) );
	vec3 keloWorldN = normalize( vec3( keloWave.x * 0.16, 1.0, keloWave.y * 0.16 ) );
	keloWorldN = normalize( mix( keloWorldN, vec3( 0.0, 1.0, 0.0 ), keloFar * 0.6 + keloShallow * 0.3 ) );
	normal = normalize( ( viewMatrix * vec4( keloWorldN, 0.0 ) ).xyz );`);
      };
      if (own) return mat;
      seaMaterial = mat;
      // The lake bed changes when he tips dirt in (js/landfill.js): re-bake now and then
      const seaDepthTick = () => {
        const sig = (state.landFills || []).map(f => `${f.x},${f.z},${Math.round(f.volume || 0)}`).join(';');
        if (sig !== seaDepthSig) bakeSeaDepth();
      };
      if (typeof perfEvery === 'function') perfEvery(4000, seaDepthTick);
      else setInterval(seaDepthTick, 4000);
      return mat;
    }

function bakeSeaDepth() {
      if (!seaDepthTexture) return;
      const b = SEA_DEPTH_BOX, data = seaDepthTexture.image.data;
      seaDepthSig = (state.landFills || []).map(f => `${f.x},${f.z},${Math.round(f.volume || 0)}`).join(';');
      for (let j = 0; j < b.rows; j++) {
        const z = b.z + (j + 0.5) / b.rows * b.d;
        for (let i = 0; i < b.cols; i++) {
          const x = b.x + (i + 0.5) / b.cols * b.w;
          const inside = islandContains(x, z);
          const bed = inside ? getAnalyticalGroundHeight(x, z) : outerTerrainHeight(x, z);
          // (outside the map the lake counts as 8 deep: the last 9 units go over into that, or its edge was a line on the water)
          const depth = Math.max(0, Math.min(8, -0.18 - bed)), out = siteSmooth((z - (b.z + b.d - 9)) / 8.5);
          data[(j * b.cols + i) * 4] = Math.round((depth + (8 - depth) * out) / 8 * 255);
        }
      }
      seaDepthTexture.needsUpdate = true;
    }

const waterWakePrev = { t: 0, ogoX: null, ogoZ: null, boats: new Map() };
function updateRealisticWater(t) {
      if (!seaMaterial) return;
      const u = seaMaterial.userData.uniforms;
      u.waterTime.value = t;
      u.waterStill.value = typeof iceSheet !== 'undefined' && iceSheet && iceSheet.visible ? 1 : 0;
      // Rain roughens the surface: choppier small ripples and a duller reflection
      u.waterRain.value = typeof rainShown !== 'undefined' ? rainShown : 0;
      // Rings where the drops land: with the rain, never on ice, off on the Fast preset
      const iced = typeof iceSheet !== 'undefined' && iceSheet && iceSheet.visible;
      u.waterRipples.value = iced ? 0 : u.waterRain.value * (graphics().rainRipples || 0);
      const wakes = u.waterWakes && u.waterWakes.value;
      if (!wakes) return;
      const dt = waterWakePrev.t > 0 ? Math.max(1 / 120, Math.min(0.2, t - waterWakePrev.t)) : 1 / 60;
      waterWakePrev.t = t;
      let wi = 0;
      if (!iced) {
        // 1. Moving boats
        if (typeof state !== 'undefined' && Array.isArray(state.vehicles)) {
          for (let i = 0; i < state.vehicles.length && wi < 4; i++) {
            const v = state.vehicles[i];
            if (!v || v.kind !== 'boat' || v.z <= 6) continue;
            const prev = waterWakePrev.boats.get(v.id);
            const spd = prev ? Math.hypot(v.x - prev.x, v.z - prev.z) / dt : 0;
            waterWakePrev.boats.set(v.id, { x: v.x, z: v.z });
            const str = Math.min(1, (v.moving ? 0.35 : 0.08) + spd * 0.45);
            if (str > 0.05) wakes[wi++].set(v.x, v.z, v.rotY || 0, str);
          }
        }
        // 2. Swimming Kelo-1
        if (wi < 4 && typeof keloSwimState === 'function' && keloSwimState().active && typeof state !== 'undefined' && state.botPos) {
          const spd = typeof keloAnim !== 'undefined' ? (keloAnim.speed || 0) : 0;
          const yaw = typeof keloGroup !== 'undefined' && keloGroup ? keloGroup.rotation.y : 0;
          wakes[wi++].set(state.botPos.x, state.botPos.z, yaw, Math.min(1, 0.28 + spd * 0.4));
        }
        // 3. Sea Dragon (Ogopogo)
        if (wi < 4 && typeof ogopogoGroup !== 'undefined' && ogopogoGroup && ogopogoGroup.visible) {
          const ox = ogopogoGroup.position.x, oz = ogopogoGroup.position.z;
          const dx = waterWakePrev.ogoX !== null ? ox - waterWakePrev.ogoX : 0;
          const dz = waterWakePrev.ogoZ !== null ? oz - waterWakePrev.ogoZ : 0;
          waterWakePrev.ogoX = ox; waterWakePrev.ogoZ = oz;
          const spd = Math.hypot(dx, dz) / dt;
          const heading = spd > 0.02 ? Math.atan2(dx, dz) : (ogopogoGroup.rotation.y + Math.PI / 2);
          wakes[wi++].set(ox, oz, heading, Math.min(1, 0.25 + spd * 0.55));
        }
        // 4. Moored sailboat gentle ripples
        if (wi < 4 && typeof sailboatGroup !== 'undefined' && sailboatGroup && sailboatGroup.visible) {
          wakes[wi++].set(sailboatGroup.position.x, sailboatGroup.position.z, sailboatGroup.rotation.y || 0, 0.16);
        }
      }
      while (wi < 4) wakes[wi++].set(0, 0, 0, 0);
    }

// --- 11. The ground ----------------------------------------------------------------------------------
// The terrain keeps its vertex colours (they say what each spot is: meadow, dug dirt, gravel, sand,
// snow). The shader reads that colour, works out which real surface it is, and lays that surface's
// photo texture over it, tinted to the colour. Steep slopes turn rocky. The relief comes from relief maps (js/look.js).
const TERRAIN_TEXTURE_FILES = {
  grass: 'assets/textures/terrain/grass.jpg',
  dirt: 'assets/textures/terrain/dirt.jpg',
  rock: 'assets/textures/terrain/rock.jpg',
  sand: 'assets/textures/terrain/sand.jpg',
  snow: 'assets/textures/terrain/snow.jpg',
  crushed: 'assets/textures/terrain/crushed.jpg', // broken stone: rock ground that lies flat (the quarry, scree)
  litter: 'assets/textures/terrain/litter.jpg'    // needles and twigs: soil inside the forests
};
// Average colour of each texture (sRGB), so a texture only adds detail and keeps the ground's own colour
const TERRAIN_TEXTURE_MEANS = { grass: [0.275, 0.344, 0.146], dirt: [0.428, 0.336, 0.248], rock: [0.45, 0.431, 0.396], sand: [0.804, 0.73, 0.601], snow: [0.915, 0.927, 0.954], crushed: [0.508, 0.508, 0.492], litter: [0.333, 0.251, 0.171] }; // (scripts/ground-textures.py prints them)
const TERRAIN_TEXTURES = { grass: null, dirt: null, rock: null, sand: null, snow: null, crushed: null, litter: null };

const SEASON_SNOW = { value: 0 };   // how much winter snow lies past the town, 0..1 (eased by js/seasons.js seasonSnowStep)
// (this far inside the town's edge already: the tile beside it shows through there by a few millimetres, and without snow it drew a
// dashed dark line across the white meadow, BUG-296)
const TOWN_SNOW_HEM = 0.4;
function makeRealisticTerrainMaterial() {
      const loader = new THREE.TextureLoader();
      const uniforms = {};
      Object.entries(TERRAIN_TEXTURE_FILES).forEach(([k, url]) => {
        const tex = keloPictureTexture(loader.load(url)); // sRGB pictures (js/lighting.js: who decodes them)
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        TERRAIN_TEXTURES[k] = tex;
        uniforms[k + 'Map'] = { value: tex };
        const m = TERRAIN_TEXTURE_MEANS[k];
        uniforms[k + 'Mean'] = { value: new THREE.Color(m[0], m[1], m[2]).convertSRGBToLinear() };
      });
      const forests = typeof SITE !== 'undefined' && SITE.forests ? SITE.forests : [];
      uniforms.keloSnow = SEASON_SNOW; uniforms.keloTown = { value: new THREE.Vector4((ISLAND_MIN_X + ISLAND_MAX_X) / 2, 0, (ISLAND_MAX_X - ISLAND_MIN_X) / 2 - TOWN_SNOW_HEM, ISLAND_HALF_Z - TOWN_SNOW_HEM) };
      uniforms.keloForests = { value: [0, 1, 2, 3].map(i => forests[i] ? new THREE.Vector4(forests[i].minX, forests[i].minZ, forests[i].maxX, forests[i].maxZ) : new THREE.Vector4(1e6, 1e6, 1e6, 1e6)) };
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 });
      mat.defines = { KELO_DETAIL: graphics().terrainDetail };
      if (KELO_GPU_DECODES_PICTURES) mat.defines.KELO_GPU_DECODES = '';
      mat.userData.keloTerrain = true;
      mat.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = 'varying vec3 vKeloW;\nvarying vec3 vKeloN;\nvarying vec3 vKeloRaw;\n' + shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
	vKeloW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;
	vKeloN = normalize( mat3( modelMatrix ) * objectNormal );
	vKeloRaw = color.rgb;`);
        shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vKeloW;
varying vec3 vKeloN;
varying vec3 vKeloRaw;
uniform sampler2D grassMap; uniform sampler2D dirtMap; uniform sampler2D rockMap; uniform sampler2D sandMap; uniform sampler2D snowMap; uniform sampler2D crushedMap; uniform sampler2D litterMap;
uniform vec3 grassMean; uniform vec3 dirtMean; uniform vec3 rockMean; uniform vec3 sandMean; uniform vec3 snowMean; uniform vec3 crushedMean; uniform vec3 litterMean; uniform vec4 keloForests[ 4 ]; uniform float keloSnow; uniform vec4 keloTown;
vec3 keloTex( sampler2D m, vec2 uv ) {
	#ifdef KELO_GPU_DECODES
	return texture2D( m, uv ).rgb;
	#else
	return keloTexToLinear( texture2D( m, uv ).rgb );
	#endif
}
// A texture at two scales, k apart (turned against each other), so the repeat doesn't show
vec3 keloTex2( sampler2D m, vec2 uv, float k ) {
	vec3 a = keloTex( m, uv );
	#if KELO_DETAIL > 0
	a = mix( a, keloTex( m, mat2( 0.8, 0.6, -0.6, 0.8 ) * k * uv + 0.37 ), 0.45 );
	#endif
	return a;
}
`)
          .replace('#include <color_fragment>', `#include <color_fragment>
	vec3 kRaw = vKeloRaw;
	float kMax = max( kRaw.r, max( kRaw.g, kRaw.b ) ), kMin = min( kRaw.r, min( kRaw.g, kRaw.b ) );
	float kSat = ( kMax - kMin ) / max( kMax, 0.001 );
	float kLum = dot( kRaw, vec3( 0.3, 0.59, 0.11 ) );
	float kSlope = 1.0 - clamp( normalize( vKeloN ).y, 0.0, 1.0 );
	// Which surface this colour means
	float wSnow = smoothstep( 0.74, 0.88, kLum ) * ( 1.0 - smoothstep( 0.12, 0.3, kSat ) );
	float wGrass = smoothstep( 0.0, 0.08, kRaw.g - max( kRaw.r, kRaw.b ) * 0.95 ) * ( 1.0 - wSnow );
	float wSand = smoothstep( 0.5, 0.64, kLum ) * smoothstep( 0.1, 0.22, kRaw.r - kRaw.b ) * ( 1.0 - wGrass ) * ( 1.0 - wSnow );
	float wDirt = smoothstep( 0.05, 0.14, kRaw.r - kRaw.b ) * ( 1.0 - wSand ) * ( 1.0 - wGrass ) * ( 1.0 - wSnow );
	float wRock = max( 0.0, 1.0 - wSnow - wGrass - wSand - wDirt );
	// Winter snow past the town's own ground (there the colours carry it, js/seasons.js). All of it on open meadow, thinner the
	// steeper it lies, patchy under the forests' trees and on driven ground, none on the beach
	// (no picture of its own to look up: the patches come from the wide one below, used again there)
	float kMacro = keloTex( grassMap, vKeloW.xz * 0.013 ).g / grassMean.g, kWood = -1e3, kUnder = 0.0;
	bool kSnowy = keloSnow > 0.0 && vKeloW.x < 3000.0 && any( greaterThan( abs( vKeloW.xz - keloTown.xy ), keloTown.zw ) );
	if ( kSnowy || wDirt > 0.0 ) for ( int i = 0; i < 4; i ++ ) { vec4 kB = keloForests[ i ]; vec2 kI = min( vKeloW.xz - kB.xy, kB.zw - vKeloW.xz ); kWood = max( kWood, min( kI.x, kI.y ) ); } // (how far into a forest)
	if ( kSnowy ) {
		kUnder = smoothstep( -3.0, 4.0, kWood );
		float kUp = 1.0 - kSlope, kThin = max( kUnder * 0.62, wDirt * ( 1.0 - kUnder ) * 0.6 );
		float kBits = kMacro;
		if ( kThin > 0.0 ) kBits += 0.3 * sin( vKeloW.x * 0.83 + 2.1 * sin( vKeloW.z * 0.57 ) ) * sin( vKeloW.z * 1.13 + 1.7 * sin( vKeloW.x * 0.71 ) );
		float kOn = keloSnow * ( 0.18 + 0.82 * smoothstep( 0.68, 0.82, kUp ) ) * mix( 0.6, 1.0, smoothstep( 0.8, 0.97, kUp ) );
		kOn *= 1.0 - kThin * smoothstep( 0.75, 1.15, kBits + kThin * 0.25 );
		kOn *= 1.0 - smoothstep( -3.0, 0.3, vKeloW.z - ${typeof siteShoreGlsl === 'function' ? siteShoreGlsl('vKeloW.x', 'vKeloW.z') : '7.5'} ); // (the shore)
		wGrass *= 1.0 - kOn; wSand *= 1.0 - kOn; wDirt *= 1.0 - kOn; wRock *= 1.0 - kOn; wSnow = mix( wSnow, 1.0, kOn );
		diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.855, 0.88, 0.913 ), kOn );
	}
	// Steep grassy ground shows bare rock
	float kCliff = smoothstep( 0.42, 0.7, kSlope ) * wGrass;
	wGrass -= kCliff; wRock += kCliff;
	// Snow doesn't stay on cliff faces: they show bare rock
	float kBare = smoothstep( 0.34, 0.52, kSlope ) * wSnow;
	wSnow -= kBare; wRock += kBare;
	float kSum = wSnow + wGrass + wSand + wDirt + wRock;
	vec2 kUv = vKeloW.xz;
	vec3 kDetail = vec3( 0.0 ), kNn = normalize( vKeloN );
	float kLit = 0.0, kFlat = 0.0;
	// (a layer is looked up only where its ground is. Its weight is nothing at that edge, so no seam shows there)
	if ( wGrass > 0.0 ) kDetail += keloTex2( grassMap, kUv * 0.21, 0.27 ) / grassMean * wGrass;
	if ( wDirt > 0.0 ) {
		// in the forests the soil lies under needles and twigs
		kLit = max( 0.0, kWood + 2.0 );
		if ( kLit > 0.0 ) kLit = smoothstep( 0.0, 7.0, kLit - 2.0 + 2.0 * sin( kUv.x * 0.31 ) * sin( kUv.y * 0.37 ) );
		if ( kLit < 1.0 ) {
			vec3 kSoil = keloTex2( dirtMap, kUv * 0.368, 0.63 );
			if ( kSlope > 0.2 ) { // (a wall of it, a cut or a pit's side: from three sides, as the rock. Laid from above only, it ran down the wall in stripes, BUG-598)
				vec3 kSw = pow( abs( kNn ), vec3( 4.0 ) ), kSp = vKeloW * 0.368; kSw /= ( kSw.x + kSw.y + kSw.z );
				kSoil = mix( kSoil, keloTex( dirtMap, kSp.zy ) * kSw.x + kSoil * kSw.y + keloTex( dirtMap, kSp.xy ) * kSw.z, smoothstep( 0.2, 0.32, kSlope ) );
			}
			kDetail += kSoil / dirtMean * wDirt * ( 1.0 - kLit );
		}
		if ( kLit > 0.0 ) kDetail += ( kSnowy ? keloTex( litterMap, kUv * 0.417 ) : keloTex2( litterMap, kUv * 0.417, 0.71 ) ) / litterMean * wDirt * kLit; // (between the snow patches one look is enough)
	}
	if ( wSand > 0.0 ) kDetail += keloTex( sandMap, kUv * 0.5 ) / sandMean * wSand;
	#if KELO_DETAIL > 0
	const float kPlain = 0.0;
	#else
	float kPlain = kUnder; // (Low: the patches between the forest's trees are plain snow, one look less)
	#endif
	if ( wSnow > 0.0 ) kDetail += ( kPlain < 1.0 ? mix( keloTex( snowMap, kUv * 0.3125 ) / snowMean, vec3( 1.0 ), kPlain ) : vec3( 1.0 ) ) * wSnow;
	if ( wRock > 0.0 ) {
		kFlat = smoothstep( 0.93, 0.985, kNn.y );
		if ( kFlat > 0.0 ) kDetail += keloTex2( crushedMap, kUv * 0.39, 0.67 ) / crushedMean * wRock * kFlat; // lying flat: broken stone
		if ( kFlat < 1.0 ) { // Rock wraps cliffs from three sides so it never smears down a slope
			vec3 bw = pow( abs( kNn ), vec3( 4.0 ) ), kRp = vKeloW * 0.12; bw /= ( bw.x + bw.y + bw.z );
			kDetail += ( keloTex( rockMap, kRp.zy ) * bw.x + keloTex2( rockMap, kRp.xz, 0.27 ) * bw.y + keloTex( rockMap, kRp.xy ) * bw.z ) / rockMean * wRock * ( 1.0 - kFlat );
		}
	}
	kDetail = clamp( kDetail / max( kSum, 0.001 ), 0.25, 2.2 );
	// Cliffs take on the colour of rock
	diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.16, 0.15, 0.135 ), min( 1.0, kCliff * 0.85 + kBare * 0.9 ) );
	diffuseColor.rgb *= kDetail;
	// Wide patches of lighter and darker ground, as real meadows have
	// (sand and snow lie even: hardly any; under the trees moss takes the lighter ones)
	diffuseColor.rgb *= mix( 1.0, clamp( kMacro, 0.75, 1.25 ), 0.6 - 0.48 * ( wSand + wSnow ) / max( kSum, 0.001 ) );
	diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( 0.66, 1.0, 0.5 ), 0.8 * kLit * wDirt / max( kSum, 0.001 ) * smoothstep( 1.0, 1.35, kMacro ) );
	float kRough = ( wGrass * 0.92 + wDirt * 0.96 + wSand * 0.88 + wSnow * 0.55 + wRock * 0.8 ) / max( kSum, 0.001 );`)
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = kRough;')
          // (on High the woods' own shadow covers their floor, and dark needles in it gave next to nothing back: black at 13 h, BUG-578. The light
          // that goes round between the crowns and the floor, as the crowns have it, foliageSwayShader; not under snow)
          .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
	reflectedLight.indirectDiffuse *= 1.0 + ( ${(FOLIAGE_BOUGH_LIGHT - 1).toFixed(2)} + ${FOLIAGE_DEEP_LIGHT.toFixed(2)} * smoothstep( 12.0, 40.0, kWood ) ) * kLit * ( 1.0 - smoothstep( 0.04, 0.3, dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ) ) );`);
      };
      return mat;
    }

// The fixed looks from the World tab's lighting button: noon, the golden hour, and night
function applySkyPreset(idx) {
      const doy = typeof worldNow === 'function' ? worldNow().dayOfYear : 200;
      let hour = 12.5;
      if (idx === 2) hour = 1;
      else if (idx === 1) {
        // The evening moment the sun is about four degrees up
        const v = new THREE.Vector3();
        for (hour = 13; hour < 23; hour += 0.05) if (sunDirection(hour, doy, v).y < 0.07) break;
      }
      applySkyForHour(hour, doy);
    }

// --- 12. Post-processing (High only): a soft glow around bright lights -----------------------------
// The scene is drawn into an off-screen picture in linear light (not yet tone mapped), bloom is added,
// and OutputPass tone maps it and turns it into sRGB for the screen. On Balanced and Fast it's drawn
// straight out.
let postComposer = null, bloomPass = null;
const postSize = new THREE.Vector2();

function setupPostProcessing() {
      if (postComposer) {
        postComposer.dispose();
        if (bloomPass) bloomPass.dispose();
        postComposer = bloomPass = null;
        SKY_STATE.envKey = '';
      }
      if (!renderer || !graphics().bloom || !THREE.EffectComposer || !THREE.UnrealBloomPass) {
        if (typeof applyTimeOfDay === 'function' && skyMesh) applyTimeOfDay(); // back to the screen path's haze
        return;
      }
      renderer.getDrawingBufferSize(postSize);
      const target = new THREE.WebGLRenderTarget(postSize.x, postSize.y, { type: THREE.HalfFloatType, samples: 4 });
      postComposer = new THREE.EffectComposer(renderer, target);
      postComposer.addPass(new THREE.RenderPass(scene, camera));
      const B = KELO_LIGHTING.bloom;
      bloomPass = new THREE.UnrealBloomPass(new THREE.Vector2(postSize.x / 2, postSize.y / 2), B.strength, B.radius, B.threshold);
      postComposer.addPass(bloomPass);
      postComposer.addPass(new THREE.OutputPass());
      resizePostProcessing();
      if (typeof applyTimeOfDay === 'function') applyTimeOfDay(); // the haze density depends on the path
    }

function resizePostProcessing() {
      if (!postComposer) return;
      const container = renderer.domElement.parentElement;
      postComposer.setPixelRatio(renderer.getPixelRatio());
      postComposer.setSize(container ? container.clientWidth : 800, container ? container.clientHeight : 520);
    }

function renderWorld() {
      if (typeof laTownJoinFrame === 'function') laTownJoinFrame();   // (LA's houses drawn together, js/latrain.js)
      if (postComposer) postComposer.render();
      else renderer.render(scene, camera);
    }

// --- 13. Trees that look like trees ------------------------------------------------------------------
// Douglas firs: a straight trunk and ragged, drooping tiers of needles. Broadleaf trees: a trunk that
// forks into branches and a crown of lumpy leaf clumps. Shared materials, so the seasons can turn them.
let treeMats = null;

function naturalTreeMaterials() {
      if (treeMats) return treeMats;
      const tex = (k) => (typeof finishTexture === 'function' ? finishTexture(k) : null);
      const bark = new THREE.MeshStandardMaterial({ color: 0x5b4a3a, roughness: 0.95 });
      const firBark = new THREE.MeshStandardMaterial({ color: 0x4a3426, roughness: 0.95 });
      [bark, firBark].forEach(m => { const t = tex('bark'); if (t) { m.map = t; m.bumpMap = t; m.bumpScale = 0.05; } });
      const leafTex = tex('leaf');
      const leaves = [0x4a6b2a, 0x56782f, 0x3f5f27, 0x67792f, 0x4d6e35, 0x5c7a2c].map((c, i) => {
        const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.82 });
        if (leafTex) { m.map = leafTex; m.bumpMap = leafTex; m.bumpScale = 0.04; }
        m.userData.seasonal = 'leaf'; // js/seasons.js turns it with the seasons
        m.userData.autumn = [0xd9a33a, 0xc8642a, 0xa8432a, 0xe0b84a, 0xcf8a2e, 0xb85a28][i];
        return m;
      });
      const needles = [0x2b4426, 0x304a2a, 0x263d22, 0x37502e].map(c => {
        const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.88 });
        if (leafTex) { m.map = leafTex; m.bumpMap = leafTex; m.bumpScale = 0.05; }
        m.userData.seasonal = 'needle'; // frosted in winter
        m.onBeforeCompile = foliageSwayShader; // the boughs sway in the wind, on the GPU
        m.defines = { ...m.defines, KELO_BOUGHS: '' };   // (and pass light on into the shade, foliageSwayShader)
        return m;
      });
      treeMats = { bark, firBark, leaves, needles };
      return treeMats;
    }

// Wind in the firs, done in the vertex shader so it costs no JavaScript per tree. Each fir's needle
// geometry carries `keloSway` (0 at the foot, 1 at the tip, squared); js/wind.js sets the uniforms
// from the wind it shows. Geometry without the attribute reads 0 and stays still.
const FOLIAGE_WIND = { keloWindTime: { value: 0 }, keloWindDir: { value: new THREE.Vector2(1, 0) }, keloWindLean: { value: 0 }, keloWindRock: { value: 0.03 }, keloWindSpeed: { value: 1.2 } };
const FOLIAGE_DEEP_LIGHT = 6;    // more of it on the floor deep in a wood, 8 to 25 m in, where no sun comes through the crowns on High (BUG-592)
const FOLIAGE_BOUGH_LIGHT = 2.8;   // times the sky's light, in a dark fir's shade
function foliageSwayShader(shader) {
      Object.assign(shader.uniforms, FOLIAGE_WIND);
      const woods = typeof SITE !== 'undefined' && SITE.forests ? SITE.forests : [];
      shader.vertexShader = `attribute float keloSway;
#ifdef KELO_BOUGHS
varying float vKeloDeep;
#endif
uniform float keloWindTime; uniform vec2 keloWindDir; uniform float keloWindLean; uniform float keloWindRock; uniform float keloWindSpeed;
` + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
	{
		mat4 kM = modelMatrix;
		#ifdef USE_INSTANCING
		kM = modelMatrix * instanceMatrix;
		#endif
		vec3 kRoot = kM[3].xyz;
		float kPh = keloWindTime * keloWindSpeed + kRoot.x * 0.37 + kRoot.z * 0.29;
		float kAmt = ( keloWindLean + sin( kPh ) * keloWindRock + sin( kPh * 2.3 + 1.7 ) * keloWindRock * 0.35 ) * keloSway;
		vec3 kW = vec3( keloWindDir.x, 0.0, keloWindDir.y ) * kAmt;
		// world push into the mesh's own frame (rotation and uniform scale only)
		vec3 kL = vec3( dot( kM[0].xyz, kW ), dot( kM[1].xyz, kW ), dot( kM[2].xyz, kW ) ) / max( dot( kM[0].xyz, kM[0].xyz ), 1e-4 );
		transformed += kL;
		#ifdef KELO_BOUGHS // (how deep in a wood, and low under its crowns: 0 to 1, BUG-592)
		float kIn = -1e3; ${woods.map(f => `kIn = max( kIn, min( min( kRoot.x - ${f.minX.toFixed(1)}, ${f.maxX.toFixed(1)} - kRoot.x ), min( kRoot.z - ${f.minZ.toFixed(1)}, ${f.maxZ.toFixed(1)} - kRoot.z ) ) );`).join(' ')}
		vKeloDeep = smoothstep( 12.0, 40.0, kIn ) * ( 1.0 - smoothstep( 4.0, 11.0, ( kM * vec4( transformed, 1.0 ) ).y - kRoot.y ) );
		#endif
	}`);
      // A fir's crown is loose: light goes in between the boughs and from one to the next. Drawn as a closed cone its shade side got the sky's light
      // once, on needles that give 2 % of it back, and was black (0, 0, 0) by the gold vein in the morning, on every level (BUG-578). Dark needles only:
      // white with snow they give enough back. The sun's own light on them stays as it was
      if (shader.fragmentShader) shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
	#ifdef KELO_BOUGHS
		reflectedLight.indirectDiffuse *= mix( float( KELO_BOUGH_LIGHT ) + KELO_DEEP_LIGHT * vKeloDeep, 1.0, smoothstep( 0.04, 0.3, dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ) ) );
	#endif`).replace(/KELO_BOUGH_LIGHT/g, FOLIAGE_BOUGH_LIGHT.toFixed(2)).replace(/KELO_DEEP_LIGHT/g, FOLIAGE_DEEP_LIGHT.toFixed(2)).replace(/^/, '#ifdef KELO_BOUGHS\nvarying float vKeloDeep;\n#endif\n');
    }

// Mark how far up a tree each vertex is (for foliageSwayShader): `base` is the geometry's own height
// above the tree's foot, `height` the whole tree's
function markSway(geo, base, height, scale = 1) {
      const p = geo.attributes.position, a = new Float32Array(p.count);
      for (let i = 0; i < p.count; i++) { const u = Math.max(0, Math.min(1, (base + p.getY(i)) / height)); a[i] = u * u * scale; }
      geo.setAttribute('keloSway', new THREE.BufferAttribute(a, 1));
      return geo;
    }

function roughen(geo, amount, seed) {
      return typeof roughenGeometry === 'function' ? roughenGeometry(geo, amount, seed) : geo;
    }

// A Douglas fir about `height` tall
function buildNaturalFir(rng, height = 4) {
      const M = naturalTreeMaterials();
      const tree = new THREE.Group();
      const trunkH = height * 0.32;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(height * 0.025, height * 0.05, trunkH + height * 0.5, 7), M.firBark);
      trunk.position.y = (trunkH + height * 0.5) / 2;
      trunk.castShadow = true;
      tree.add(trunk);
      const mat = M.needles[Math.floor(rng() * M.needles.length)];
      const tiers = 6;
      for (let i = 0; i < tiers; i++) {
        const t = i / (tiers - 1);
        const r = height * (0.3 - 0.22 * t) * (0.9 + rng() * 0.2);
        const h = height * (0.3 - 0.1 * t);
        const coneY = trunkH + t * (height - trunkH - h * 0.5) + h * 0.2;
        const cone = new THREE.Mesh(markSway(roughen(new THREE.ConeGeometry(r, h, 9, 2), 0.16, rng() * 100), coneY, height), mat);
        cone.position.y = coneY;
        cone.rotation.y = rng() * Math.PI;
        cone.rotation.z = (rng() - 0.5) * 0.08;
        cone.castShadow = true;
        tree.add(cone);
      }
      return tree;
    }

// A broadleaf tree (about 3.2 tall): trunk, forked branches and a crown of leaf clumps. The clumps
// are spheres made lumpy, so js/wind.js still finds and sways them.
function buildNaturalLeafyTree(rng, variant = 0) {
      const M = naturalTreeMaterials();
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.2, 1.7, 8), M.bark);
      trunk.position.y = 0.85;
      trunk.castShadow = true;
      tree.add(trunk);
      // Branches reaching up and out from the top of the trunk (seen bare in winter)
      const branches = 3 + Math.floor(rng() * 2);
      for (let b = 0; b < branches; b++) {
        const a = (b / branches) * Math.PI * 2 + rng() * 0.6;
        const len = 0.9 + rng() * 0.5, tilt = 0.5 + rng() * 0.35;
        const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.08, len, 6), M.bark);
        branch.position.set(Math.cos(a) * Math.sin(tilt) * len / 2, 1.6 + Math.cos(tilt) * len / 2, Math.sin(a) * Math.sin(tilt) * len / 2);
        branch.rotation.set(Math.sin(a) * tilt, 0, -Math.cos(a) * tilt);
        branch.castShadow = true;
        tree.add(branch);
      }
      const leaf = M.leaves[(variant + Math.floor(rng() * 2)) % M.leaves.length];
      const clumps = 6 + Math.floor(rng() * 3);
      for (let k = 0; k < clumps; k++) {
        const a = rng() * Math.PI * 2, d = k === 0 ? 0 : 0.45 + rng() * 0.45;
        const r = k === 0 ? 0.95 : 0.5 + rng() * 0.35;
        const blob = new THREE.Mesh(roughen(new THREE.SphereGeometry(r, 12, 9), 0.2, rng() * 100), leaf);
        blob.position.set(Math.cos(a) * d, (k === 0 ? 2.35 : 1.85 + rng() * 0.9), Math.sin(a) * d);
        blob.scale.y = 0.82;
        blob.castShadow = true;
        tree.add(blob);
      }
      return tree;
    }

// Join simple geometries into one (for instanced forests)
function joinGeometries(geos) {
      const parts = geos.map(g => (g.index ? g.toNonIndexed() : g));
      let n = 0;
      parts.forEach(g => { n += g.attributes.position.count; });
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
      let o = 0;
      parts.forEach(g => {
        pos.set(g.attributes.position.array, o * 3);
        nor.set(g.attributes.normal.array, o * 3);
        o += g.attributes.position.count;
      });
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      return out;
    }

// Forests on the far hills: hundreds of firs, drawn as one instanced mesh
function buildDistantForest(spots) {
      const M = naturalTreeMaterials();
      const tiers = [];
      // (map 2026: the forests fill the foothills, so below High each fir is lighter: 3 tiers of 5-sided cones)
      const rich = graphicsLevel === 'high', nT = rich ? 4 : 3, segs = rich ? 8 : 5;
      for (let i = 0; i < nT; i++) {
        const t = i / (nT - 1);
        const g = roughen(new THREE.ConeGeometry(1.25 - 0.85 * t, (1.9 - 0.4 * t) * (rich ? 1 : 1.3), segs, 1), 0.12, i * 7 + 1);
        g.translate(0, 1.1 + t * 2.4, 0);
        tiers.push(g);
      }
      const trunk = new THREE.CylinderGeometry(0.1, 0.18, 1.4, rich ? 5 : 4);
      trunk.translate(0, 0.7, 0);
      const crown = markSway(joinGeometries(tiers), 0, 4.6, 0.7);
      const foliage = new THREE.InstancedMesh(crown, M.needles[0], spots.length);
      const trunks = new THREE.InstancedMesh(trunk, M.firBark, spots.length);
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
      const c = new THREE.Color();
      spots.forEach(([x, y, z, k, turn, shade], i) => {
        q.setFromAxisAngle(up, turn);
        m.compose(p.set(x, y, z), q, s.set(k, k * (0.9 + shade * 0.3), k));
        foliage.setMatrixAt(i, m);
        trunks.setMatrixAt(i, m);
        c.setRGB(0.85 + shade * 0.3, 0.9 + shade * 0.2, 0.85 + shade * 0.25);
        foliage.setColorAt(i, c);
      });
      // (on High only: below it the forests' shadow pass cost more than the whole town's)
      foliage.castShadow = trunks.castShadow = rich;
      foliage.receiveShadow = true;
      foliage.userData.castLocked = trunks.userData.castLocked = true;
      scene.add(foliage, trunks);
      (window.KELO_ROWS = window.KELO_ROWS || []).push([foliage, trunks]);   // (one of them can fade before the lens, js/followcam.js)
      return foliage;
    }

// --- 14. Grass near the camera ------------------------------------------------------------------------
// Short tufts of blades on the meadow around where the camera looks (High and Balanced), one instanced
// mesh, coloured from the ground under each tuft so they match it in every season (snow and dug or
// paved ground get none). They are laid out on a fixed jittered grid, so moving the camera never
// makes them swim, and rebuilt only after the view has moved a little. They sway with the firs.
const GRASS_CELL = 0.5;
let grassTufts = null;
const grassState = { x: 1e9, z: 1e9, key: '', near: [], at: 0 };

function grassTuftGeometry() {
      const pos = [], col = [], sway = [], nor = [];
      const blades = 6;
      for (let b = 0; b < blades; b++) {
        const a = (b / blades) * Math.PI * 2 + b * 0.7, lean = 0.12 + (b % 3) * 0.06;
        const ox = Math.cos(a) * 0.05, oz = Math.sin(a) * 0.05, w = 0.028;
        const px = -Math.sin(a) * w, pz = Math.cos(a) * w, h = 0.75 + (b % 2) * 0.25;
        pos.push(ox - px, 0, oz - pz, ox + px, 0, oz + pz, ox + Math.cos(a) * lean, h, oz + Math.sin(a) * lean);
        col.push(0.62, 0.62, 0.62, 0.62, 0.62, 0.62, 1.08, 1.08, 1.0);
        sway.push(0, 0, 0.9);
        nor.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setAttribute('keloSway', new THREE.Float32BufferAttribute(sway, 1));
      return g;
    }

function grassHash(i, j, k) {
      const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453;
      return s - Math.floor(s);
    }

// The terrain's own colour at a spot (nearest grid vertex), or null off the island
function grassGroundColour(x, z, out) {
      const mesh = terrainGroundMesh;
      if (!mesh || typeof terrainGrid === 'undefined' || !terrainGrid || terrainGrid.geo !== mesh.geometry) return null;
      const g = terrainGrid, col = mesh.geometry.attributes.color, nrm = mesh.geometry.attributes.normal;
      const ix = Math.round((x - mesh.position.x - g.x0) / g.dx), iz = Math.round((z - mesh.position.z - g.z0) / g.dz);
      if (ix < 0 || iz < 0 || ix >= g.cols || iz >= g.rows) {
        // (map 2026: past the island mesh, the valley's own colour where the ground is gentle enough)
        if (typeof siteLandColour !== 'function' || typeof SITE === 'undefined' || !siteInBox(SITE.valley, x, z)) return null;
        const h = getAnalyticalGroundHeight(x, z);
        if (Math.abs(getAnalyticalGroundHeight(x + 1, z) - h) > 0.7 || Math.abs(getAnalyticalGroundHeight(x, z + 1) - h) > 0.7) return null;
        if (SEASON_SNOW.value > 0.5 && z < siteShoreZ(x) - 0.5) return out.setHex(0xeef1f5);   // (under the snow)
        return siteLandColour(out, x, h, z);
      }
      const i = ix + g.cols * iz;
      if (nrm && nrm.getY(i) < 0.8) return null;
      return out.setRGB(col.getX(i), col.getY(i), col.getZ(i));
    }

// Floors and paving the grass must stay under: the buildings' footprints (the same list the map
// draws, so a building added there is covered), the Workshop's pad, lane and hangar with its apron,
// the plant's yard. Obstacles, the vehicle yard, the pads and his roads are checked as well.
function grassFloorRects() {
      const out = [];
      if (typeof minimapBuildings === 'function') minimapBuildings().forEach(b => out.push({ minX: b.x - b.w / 2, maxX: b.x + b.w / 2, minZ: b.z - b.d / 2, maxZ: b.z + b.d / 2 }));
      if (typeof WORKSHOP_LAND !== 'undefined') [WORKSHOP_LAND.pad, WORKSHOP_LAND.lane, WORKSHOP_LAND.hangar, WORKSHOP_LAND.apron, WORKSHOP_LAND.road].forEach(r => r && out.push(r));
      if (typeof NORTH_BUILDING !== 'undefined' && NORTH_BUILDING.bay) { const B = NORTH_BUILDING, Y = B.bay; out.push({ minX: B.x + Y.x0, maxX: B.x + Y.x1, minZ: B.z + Y.z0, maxZ: B.z + Y.z1 }); }
      if (typeof NORTH_BUILDING !== 'undefined') out.push({ minX: NORTH_BUILDING.x - NORTH_BUILDING.w / 2, maxX: NORTH_BUILDING.x + NORTH_BUILDING.w / 2, minZ: NORTH_BUILDING.z - NORTH_BUILDING.d / 2, maxZ: NORTH_BUILDING.z + NORTH_BUILDING.d / 2 }, NORTH_BUILDING.dockApron);
      if (typeof keloRoadRects === 'function') out.push(...keloRoadRects());
      if (typeof aggregatePlantSite === 'function') {
        const S = aggregatePlantSite();
        out.push({ minX: S.x - S.w / 2, maxX: S.x + S.w / 2, minZ: S.z - S.d / 2, maxZ: S.z + S.d / 2 });
      }
      return out;
    }

// --- Bare soil: worked crop fields and vegetable beds grow no grass ------------------------------------------
// A field that has been ploughed, harrowed or seeded (on either farm site: the grain fields and the mixed
// farm's vegetable plots) is bare brown soil between the crop rows, strip by strip while an operation runs.
// So is a field of stubble after the harvest (wild flowers stood in it, BUG-285). Sod keeps its grass; the orchard (its soil stays sod) and trees keep the grass under them.
// The kitchen garden's raised beds and any raised bed he has built are soil too.
const BARE_SOIL_LOOKS = { ploughed: 1, harrowed: 2, seeded: 3, stubble: 4 };
function bareSoilFields(i) {
      const F = typeof state !== 'undefined' && state.farm;
      if (!F) return null;
      const n = F.fields ? F.fields.length : 0;
      if (i < n) return F.fields[i];
      const P = F.mixed && F.mixed.plots;
      return P && i - n < P.length ? P[i - n] : null;
    }
// Changes whenever a field's soil or an operation's progress changes (a number: nothing allocated per frame)
function bareSoilSignature() {
      let sig = 0;
      for (let i = 0, f; (f = bareSoilFields(i)); i++) {
        sig += (i + 1) * 13.7 * ((BARE_SOIL_LOOKS[f.soil] || 0) + 1);
        if (f.op) {
          let done = 0;
          if (f.op.done) for (let k = 0; k < f.op.done.length; k++) if (f.op.done[k]) done += k + 1;
          sig += (i + 1) * 3.1 * (1 + (f.op.prog || 0) + (f.op.cur || 0) + done) + (f.op.key || '').length;
        }
      }
      // (the farm lane's gravel as it is laid, and the farm's site: the grass keeps off it)
      const land = typeof state !== 'undefined' && state.farm && state.farm.land;
      if (land && land.lane > 0) sig += land.lane * 7.7 + (state.farm.site && state.farm.site.id === 'west' ? 5.3 : 2.9);
      if (typeof state !== 'undefined' && Array.isArray(state.projects)) for (const q of state.projects) if (q.key === 'raisedbed' && q.status === 'built' && Number.isFinite(q.x)) sig += q.x * 0.37 + q.z * 0.53;
      return Math.round(sig * 1000) / 1000;
    }
function bareSoilAt(x, z) {
      for (let i = 0, f; (f = bareSoilFields(i)); i++) {
        if (x < Math.min(f.x0, f.x1) || x > Math.max(f.x0, f.x1) || z < Math.min(f.z0, f.z1) || z > Math.max(f.z0, f.z1)) continue;
        const look = typeof farmStripLook === 'function' ? farmStripLook(f, x, z) : f.soil;
        if (BARE_SOIL_LOOKS[look]) return true;
      }
      // the kitchen garden's four raised beds (1.8 m x 1.2 m, js/scene.js) and the raised beds he has built
      if (typeof PC_BEDS !== 'undefined') for (const b of PC_BEDS) if (Math.abs(x - b.x) < 1.05 && Math.abs(z - b.z) < 0.75) return true;
      if (typeof state !== 'undefined' && Array.isArray(state.projects)) for (const q of state.projects) if (q.key === 'raisedbed' && q.status === 'built' && Number.isFinite(q.x) && (x - q.x) * (x - q.x) + (z - q.z) * (z - q.z) < 0.85 * 0.85) return true;
      return false;
    }

// The LA-only roads' segments within R of (cx, cz) as grass blockers, with their verges, while LA is on
function grassLaRoadsNear(cx, cz, R) {
      const out = [];
      if (!(typeof laExpansionOn === 'function' && laExpansionOn()) || typeof KELO_ROADS === 'undefined') return out;
      KELO_ROADS.forEach(r => {
        if (!r.laOnly) return;
        const hw = r.w / 2 + (r.elevated ? 0.8 : 0) + KELO_LA_VERGE;
        for (let i = 1; i < r.pts.length; i++) {
          const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i];
          if (Math.max(ax, bx) + hw > cx - R && Math.min(ax, bx) - hw < cx + R && Math.max(az, bz) + hw > cz - R && Math.min(az, bz) - hw < cz + R) out.push({ road: true, x: ax, z: az, toX: bx, toZ: bz, rw: hw });
        }
      });
      return out;
    }

// What stands or lies near the patch of grass (grassState.near), by squares of 4 u: every tuft asked all of it, a hundred things and more by the
// farm, half of the time a patch took (up to 0.25 s in one frame)
const GRASS_NEAR_CELL = 4, grassNearGrid = { of: null, n: -1, cells: new Map() };
function grassNearAt() {
      const G = grassNearGrid, near = grassState.near || []; if (G.of === near && G.n === near.length) return G;
      G.of = near; G.n = near.length; G.cells = new Map();
      for (const o of near) {
        let q, x0, x1, z0, z1;
        if (o.hw !== undefined) { const cs = Math.cos(o.rot || 0), sn = Math.sin(o.rot || 0), hw = o.hw + 0.3, hd = o.hd + 0.3, ex = Math.abs(cs) * hw + Math.abs(sn) * hd, ez = Math.abs(sn) * hw + Math.abs(cs) * hd; q = { box: true, x: o.x, z: o.z, cs, sn, hw, hd }; x0 = o.x - ex; x1 = o.x + ex; z0 = o.z - ez; z1 = o.z + ez; }
        else if (o.road) { const bx = o.toX - o.x, bz = o.toZ - o.z, rw = o.rw || 1.3; q = { road: true, x: o.x, z: o.z, bx, bz, L: bx * bx + bz * bz || 1, rw }; x0 = Math.min(o.x, o.toX) - rw; x1 = Math.max(o.x, o.toX) + rw; z0 = Math.min(o.z, o.toZ) - rw; z1 = Math.max(o.z, o.toZ) + rw; }
        else { const r = Math.abs(o.r) * Math.SQRT1_2; q = { x: o.x, z: o.z, r2: o.r * o.r * 0.5 }; x0 = o.x - r; x1 = o.x + r; z0 = o.z - r; z1 = o.z + r; }
        if (!(x1 >= x0 && z1 >= z0) || !Number.isFinite(x1 - x0 + z1 - z0)) continue;   // (no size: it never held a tuft back)
        // (a road of his own runs far past the patch: only what is within reach of any patch here)
        const f = v => Math.floor(v / GRASS_NEAR_CELL), lim = (v, m) => Math.max(m - 300, Math.min(m + 300, v)), mx = Number.isFinite(grassState.x) && Math.abs(grassState.x) < 1e6 ? grassState.x : o.x, mz = Number.isFinite(grassState.z) && Math.abs(grassState.z) < 1e6 ? grassState.z : o.z;
        for (let i = f(lim(x0, mx)); i <= f(lim(x1, mx)); i++) for (let j = f(lim(z0, mz)); j <= f(lim(z1, mz)); j++) { const k = i * 65536 + j, l = G.cells.get(k); if (l) l.push(q); else G.cells.set(k, [q]); }
      }
      return G;
    }
function grassBlockedAt(x, z) {
      if (typeof inParkingArea === 'function' && inParkingArea(x, z, 0.3)) return true;
      if (bareSoilAt(x, z) || (typeof farmTornAt === 'function' && farmTornAt(x, z))) return true;
      // the farm lane and tracks are gravel (js/farmland.js)
      if (typeof farmGravelAt === 'function' && farmGravelAt(x, z, 0.3)) return true;
      if (typeof henGrassOff === 'function' && henGrassOff(x, z)) return true;   // (the hens' run is scratched bare, js/hens.js)
      const floors = grassState.floors || [];
      for (let i = 0; i < floors.length; i++) {
        const r = floors[i];
        if (x > r.minX - 0.3 && x < r.maxX + 0.3 && z > r.minZ - 0.3 && z < r.maxZ + 0.3) return true;
      }
      const G = grassNearAt(), cell = G.cells.get(Math.floor(x / GRASS_NEAR_CELL) * 65536 + Math.floor(z / GRASS_NEAR_CELL));
      if (cell) for (let i = 0; i < cell.length; i++) {
        const o = cell[i];
        if (o.box) {
          const lx = x - o.x, lz = z - o.z;
          if (Math.abs(lx * o.cs - lz * o.sn) < o.hw && Math.abs(lx * o.sn + lz * o.cs) < o.hd) return true;
        } else if (o.road) {
          const u = Math.max(0, Math.min(1, ((x - o.x) * o.bx + (z - o.z) * o.bz) / o.L));
          if (Math.hypot(x - o.x - o.bx * u, z - o.z - o.bz * u) < o.rw) return true;
        } else if ((x - o.x) * (x - o.x) + (z - o.z) * (z - o.z) < o.r2) return true;
      }
      return false;
    }

function updateGrassTufts() {
      const R = graphics().grassRadius || 0;
      if (!R || !terrainGroundMesh || typeof controls === 'undefined' || !controls) { if (grassTufts) grassTufts.visible = false; return; }
      const cell = GRASS_CELL, n = Math.ceil(R / cell);
      if (!grassTufts || grassTufts.userData.cap < (2 * n + 1) * (2 * n + 1)) {
        if (grassTufts) { scene.remove(grassTufts); grassTufts.dispose && grassTufts.dispose(); }
        const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
        mat.onBeforeCompile = foliageSwayShader;
        const cap = (2 * n + 1) * (2 * n + 1);
        grassTufts = new THREE.InstancedMesh(grassTuftGeometry(), mat, cap);
        grassTufts.userData = { cap, noShadow: true };
        grassTufts.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        // Colours from the start, so the shader is built with them even if the first pass finds no grass
        grassTufts.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
        grassTufts.frustumCulled = false;
        grassTufts.castShadow = false;
        grassTufts.receiveShadow = true;
        grassTufts.count = 0;
        scene.add(grassTufts);
        grassState.x = 1e9;
      }
      grassTufts.visible = true;
      // Below the camera's own height the view hardly changes; well above the meadow tufts are too small to see
      const tg = controls.target, cam = camera.position;
      const far = cam.y - getAnalyticalGroundHeight(cam.x, cam.z) > 45;
      grassTufts.visible = !far;
      const col = terrainGroundMesh.geometry.attributes.color;
      const key = `${R}|${col.version}|${typeof farmTorn !== 'undefined' ? farmTorn.set.size >> 3 : 0}|${typeof seasonApplied !== 'undefined' ? seasonApplied : ''}|${typeof obstacleVersion !== 'undefined' ? obstacleVersion : 0}|${(state.worldEdits || []).length}|${(state.concretePours || []).length}|${bareSoilSignature()}|${typeof laExpansionOn === 'function' && laExpansionOn() ? 'la' : ''}`;
      const moved = Math.hypot(tg.x - grassState.x, tg.z - grassState.z) >= R * 0.14;
      // Ground that keeps changing (a fill or a dig being animated) re-lays the grass at most every 1.5 s
      const now = performance.now();
      if (far || (!moved && (key === grassState.key || now - grassState.at < 1500))) return;
      grassState.x = tg.x; grassState.z = tg.z; grassState.key = key; grassState.at = now;
      const cx = Math.round(tg.x / cell), cz = Math.round(tg.z / cell);
      grassState.near = [];
      grassState.floors = grassFloorRects().filter(r => r.maxX > tg.x - R - 1 && r.minX < tg.x + R + 1 && r.maxZ > tg.z - R - 1 && r.minZ < tg.z + R + 1);
      (typeof worldObstacles !== 'undefined' ? worldObstacles : []).forEach(o => { if (Math.hypot(o.x - tg.x, o.z - tg.z) < R + (o.r || 1) + 1) grassState.near.push(o); });
      (state.worldEdits || []).forEach(e => { if (e.type === 'road' && Number.isFinite(e.toX)) grassState.near.push({ road: true, x: e.x, z: e.z, toX: e.toX, toZ: e.toZ, ...(e.pro ? { rw: (e.width || 5.6) / 2 + (e.ditches ? 1.5 : 0.3) } : {}) }); });   // (a road of his own as wide as it is, its ditches too: grass stood in it, BUG-572)
      // The LA-only roads, the bridge's ramps and their verges while LA is on (js/roads.js laOnlyGroundAt)
      grassState.near.push(...grassLaRoadsNear(tg.x, tg.z, R));
      // His concrete paths and pads (js/plants.js)
      (state.concretePours || []).forEach(p => { if (Number.isFinite(p.toX)) grassState.near.push({ road: true, x: p.x, z: p.z, toX: p.toX, toZ: p.toZ, rw: (p.w || 1.2) / 2 + 0.3 }); });
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
      let k = 0;
      for (let j = -n; j <= n; j++) {
        for (let i = -n; i <= n; i++) {
          const gi = cx + i, gj = cz + j;
          const h0 = grassHash(gi, gj, 1);
          if (h0 > 0.9) continue;
          const x = gi * cell + (grassHash(gi, gj, 2) - 0.5) * cell * 0.9, z = gj * cell + (grassHash(gi, gj, 3) - 0.5) * cell * 0.9;
          const d = Math.hypot(x - tg.x, z - tg.z);
          if (d > R) continue;
          if (!grassGroundColour(x, z, c)) continue;
          // Only on meadow green (not dirt, sand, rock, gravel, snow or dug ground)
          if (!(c.g > c.r * 0.97 && c.g > c.b * 1.25)) continue;
          const ym = typeof terrainMeshHeightAt === 'function' ? terrainMeshHeightAt(x, z) : null;
          const y = ym === null ? getAnalyticalGroundHeight(x, z) : ym;
          if (y < 0.02 || y > 3.2) continue;
          if (grassBlockedAt(x, z)) continue;
          // Smaller toward the edge, so there is no ring where the grass ends
          const fade = Math.min(1, (R - d) / (R * 0.3));
          const s = (0.24 + grassHash(gi, gj, 4) * 0.24) * (0.35 + 0.65 * fade);
          q.setFromAxisAngle(up, grassHash(gi, gj, 5) * Math.PI * 2);
          m.compose(p.set(x, y - 0.01, z), q, sc.set(s * 1.4, s, s * 1.4));
          grassTufts.setMatrixAt(k, m);
          c.multiplyScalar(0.85 + grassHash(gi, gj, 6) * 0.35);
          grassTufts.setColorAt(k, c);
          k++;
        }
      }
      grassTufts.count = k;
      grassTufts.instanceMatrix.needsUpdate = true;
      if (grassTufts.instanceColor) grassTufts.instanceColor.needsUpdate = true;
    }

// --- The dust of the concrete and asphalt plant -----------------------------------------------------
const PLANT_DUST_PUFFS = 18;
// Where it comes from: the middle of the plant's feed bins, a little over them (before its model is there: over the plant's middle)
function plantDustPlace(kind, out) {
  const M = typeof plantModels !== 'undefined' && plantModels[kind], bins = M && M.parts && M.parts.binFill || [];
  if (bins.length) { const p = new THREE.Vector3(); out.set(0, 0, 0); bins.forEach(b => out.add(b.mesh.getWorldPosition(p))); return out.divideScalar(bins.length); }
  const o = plantOrigin(kind); return out.set(o.x, getAnalyticalGroundHeight(o.x, o.z) + 4, o.z);
}
// Comes up when a plant starts and thins out when it stops; nothing is drawn or worked on in between
function plantDustFrame(group, t, kind) {
  const U = group.userData;
  // (its model came after it started: over the bins from then on, not over the plant's middle)
  const model = kind && typeof plantModels !== 'undefined' && plantModels[kind] || null;
  if (kind && (U.kind !== kind || U.model !== model)) { if (U.kind !== kind) U.k = 0; U.kind = kind; U.model = model; plantDustPlace(kind, group.position); group.updateMatrixWorld(true); }
  U.k += ((kind ? 1 : 0) - U.k) * 0.05;
  if (!kind && U.k < 0.01) U.kind = null;
  group.visible = Boolean(U.kind) && U.k >= 0.01 && camera.position.distanceToSquared(group.position) < 67600;   // (260 units: too far off to be seen)
  if (!group.visible || !U.cloud.held(0, 2, 0, 16)) return;
  const [wx, wz] = softDustWind(1.2), rnd = i => { const s = Math.sin(i * 91.7) * 43758.5; return s - Math.floor(s); };
  for (let i = 0; i < PLANT_DUST_PUFFS; i++) {
    const P = U.own[i] || (U.own[i] = { life: 5 + rnd(i) * 3, from: rnd(i + 40), n: -1, x: 0, z: 0, turn: 0 }), q = t / P.life + P.from, n = Math.floor(q), k = q - n, a = k * P.life;
    if (P.n !== n) { P.n = n; P.x = rnd(i + n * 7 + 1) - 0.5; P.z = rnd(i + n * 13 + 2) - 0.5; P.turn = rnd(i + n) * 6.28; }
    U.cloud.put(i, P.x * 5 + (P.x * 0.4 + wx) * a, 0.5 * a, P.z * 2.5 + (P.z * 0.4 + wz) * a, 1.1 + a * 0.7, P.turn + P.x * a * 0.4, 0.1 + 0.35 * k, 0.96 + P.x * 0.1, 0.42 * U.k * Math.min(1, k * 5) * (1 - k));
  }
  U.cloud.sent();
}

// --- 15. Homeworld Shoreline Foam, Mist, Reeds, Fireflies, Rain Puddles & Dust Haze -----------------
// Where the fireflies are at dusk: in the garden between the cafe and the NetNode, over the grass before his house, and along the
// lake; each stays within 0.8 of its place. (Half of them flew in the NetNode and the shops, through the walls)
function fireflyPlace(i) {
  const u = 0.5 + 0.5 * Math.sin(i * 7.3), w = 0.5 + 0.5 * Math.cos(i * 5.1);
  return i % 3 === 0 ? [-12 + u * 3.4, -2 + w * 7] : i % 3 === 1 ? [-4 + u * 6, -10 + w * 5] : [-16 + u * 34, 9 + w * 2.5];
}
(function initHomeRealismExtras() {
  if (typeof window === 'undefined' || typeof keloEveryFrame !== 'function') return;
  let built = false, foamA = null, foamB = null, mistGroup = null, reedMesh = null;
  // A point of light, soft all round (they were bare squares)
  function fireflyPicture() {
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 32, 32);
    return new THREE.CanvasTexture(c);
  }
  let fireflies = null, fireflyData = [], puddleGroup = null, hazeGroup = null;
  let seasonPts = null, seasonData = [];
  const roadMats = [];

  function ensureBuilt() {
    if (built || typeof scene === 'undefined' || !scene) return;
    if (typeof graphicsLevel === 'string' && graphicsLevel === 'fast') { built = true; return; }
    built = true;

    // 1. Okanagan Lake shoreline foam & wet sand sheen along the beach
    const wl = typeof WATER_LEVEL === 'number' ? WATER_LEVEL : -0.18;
    const fMatA = new THREE.MeshBasicMaterial({ color: 0xf0f9ff, transparent: true, opacity: 0.36, depthWrite: false });
    const fMatB = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.22, depthWrite: false });
    foamA = new THREE.Mesh(new THREE.PlaneGeometry(58, 0.9).rotateX(-Math.PI / 2), fMatA);
    foamB = new THREE.Mesh(new THREE.PlaneGeometry(58, 0.6).rotateX(-Math.PI / 2), fMatB);
    foamA.position.set(0, wl + 0.025, 8.6);
    foamB.position.set(0, wl + 0.02, 9.4);
    foamA.userData.solidPass = foamB.userData.solidPass = 'foam on the water';   // (only on Medium and High: two sheets 58 u long at the water's edge, a wall at his chest as he waded in)
    scene.add(foamA, foamB);

    // 2. Morning lake mist ribbons
    mistGroup = new THREE.Group();
    const mistMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
    // (thin to nothing at its edges, which showed as straight cuts on the water, and none round the boat he is in: it lay inside the hull, BUG-463)
    const mistBoat = mistMat.userData.boat = { value: new THREE.Vector4(0, 0, 0, 0) };
    mistMat.onBeforeCompile = shader => {
      shader.uniforms.mistBoat = mistBoat;
      shader.vertexShader = 'varying vec2 vMistUv; varying vec2 vMistAt;\n' + shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n\tvMistUv = uv; vMistAt = ( modelMatrix * vec4( transformed, 1.0 ) ).xz;');
      shader.fragmentShader = 'uniform vec4 mistBoat; varying vec2 vMistUv; varying vec2 vMistAt;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', `
	vec2 mistE = smoothstep( vec2( 0.0 ), vec2( 0.3, 0.5 ), min( vMistUv, 1.0 - vMistUv ) );
	diffuseColor.a *= mistE.x * mistE.y * mix( 1.0, smoothstep( 4.0, 8.0, distance( vMistAt, mistBoat.xy ) ), mistBoat.z );
	#include <opaque_fragment>`);
    };
    mistMat.customProgramCacheKey = () => 'lakeMist';
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(24 + i * 4, 5.5).rotateX(-Math.PI / 2), mistMat);
      m.userData.solidPass = 'morning mist';   // (it lay across the lake as solid as a wall: the rowboat stood behind it for good)
      m.position.set(-18 + i * 12, wl + 0.45 + i * 0.12, Math.max(...[-1, 0, 1].map(k => siteShoreZ(-18 + i * 12 + k * (12 + i * 2)))) + 6.5 + (i % 2) * 5);
      mistGroup.add(m);
    }
    mistGroup.userData.mat = mistMat;
    scene.add(mistGroup);

    // 3. Instanced lakeside reeds (avoiding the boat dock around x = -3..7)
    const reedGeo = new THREE.ConeGeometry(0.035, 1.05, 4).translate(0, 0.52, 0);
    const reedMat = new THREE.MeshStandardMaterial({ color: 0x4d7c3a, roughness: 0.88 });
    reedMat.userData.solidPass = 'reeds bend aside';   // (js/solid.js)
    if (typeof markSway === 'function') markSway(reedGeo, 0, 1.05, 0.9);
    const reedSpots = [];
    for (let x = -26; x <= 26; x += 0.85) {
      if (x > -3.5 && x < 7.5) continue;
      // (where the lake begins now, js/sitedata.js siteShoreZ, and none on the shore's gravel: they stood on it along the old line)
      const rx = x + Math.sin(x * 3.7) * 0.25, rz = offShorePaving(rx, siteShoreZ(rx) + 0.1 + Math.cos(x * 2.3) * 0.45, 0.25 + Math.abs(Math.cos(x * 2.3)) * 0.4);
      if (shoreGroundEdge(rx, rz) < 0.8 || Math.abs(rx - 24) < 3.6) continue;
      if (Math.sin(x * 1.9) > -0.15) reedSpots.push([rx, rz, 0.75 + (Math.sin(x * 4.1) * 0.5 + 0.5) * 0.6]);
    }
    reedMesh = new THREE.InstancedMesh(reedGeo, reedMat, reedSpots.length);
    const rm4 = new THREE.Matrix4(), rq = new THREE.Quaternion(), rs = new THREE.Vector3(), rp = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    reedSpots.forEach(([rx, rz, sc], i) => {
      const ry = typeof getAnalyticalGroundHeight === 'function' ? getAnalyticalGroundHeight(rx, rz) : 0;
      rq.setFromAxisAngle(up, i * 0.8);
      rm4.compose(rp.set(rx, ry - 0.03, rz), rq, rs.set(1, sc, 1));
      reedMesh.setMatrixAt(i, rm4);
    });
    scene.add(reedMesh);

    // 4. Dusk fireflies over garden & lakeside
    const ffCount = 28;
    const ffPos = new Float32Array(ffCount * 3);
    for (let i = 0; i < ffCount; i++) {
      const [gx, gz] = fireflyPlace(i);
      fireflyData.push({ bx: gx, bz: gz, phase: i * 0.9 });
      ffPos[i * 3] = gx; ffPos[i * 3 + 1] = 0.8; ffPos[i * 3 + 2] = gz;
    }
    const ffGeo = new THREE.BufferGeometry();
    ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
    const ffMat = new THREE.PointsMaterial({ color: 0xfef08a, map: fireflyPicture(), size: 0.2, transparent: true, opacity: 0, depthWrite: false });
    fireflies = perfDriftBall(new THREE.Points(ffGeo, ffMat), 1.4);
    scene.add(fireflies);

    // 5. Rain puddles along Main Street (open street, clear of every building; js/weather.js scatters the rest)
    puddleGroup = new THREE.Group();
    const pudMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.06, metalness: 0.35, envMapIntensity: 1.4, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    if (typeof puddleOutline === 'function') puddleOutline(pudMat);
    if (typeof materialReflections === 'function') pudMat.envMap = materialReflections();
    const pudGeo = new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2);
    [[0, -10, 1.3], [-10, -6.5, 1.6], [10, -7, 1.2], [-18, -7, 1.4], [-14, -8.5, 1.2]].forEach(([px, pz, r]) => {
      const pm = new THREE.Mesh(pudGeo, pudMat);
      // (on the drawn street, which lies up to 5 cm over the ground)
      const py = typeof keloFloorAt === 'function' ? keloFloorAt(px, pz) : typeof getAnalyticalGroundHeight === 'function' ? getAnalyticalGroundHeight(px, pz) : 0;
      pm.position.set(px, py + 0.02, pz);
      pm.scale.set(r * 1.3, 1, r * 0.9);
      puddleGroup.add(pm);
    });
    puddleGroup.userData.mat = pudMat;
    scene.add(puddleGroup);

    // 6. Dust over the feed bins of the plant that runs: soft puffs, as over the quarry's crusher (js/softdust.js; the crusher has its
    // own: js/quarry.js quarryDustFrame). It was one plain glowing ball in the air over the plant
    if (typeof softDustCloud === 'function') {
      hazeGroup = new THREE.Group();
      hazeGroup.userData = { cloud: softDustCloud(PLANT_DUST_PUFFS, 'Dust of the plant'), kind: null, k: 0, own: [], solidPass: 'dust in the air' };   // (it hangs down to his height over a running plant)
      hazeGroup.add(hazeGroup.userData.cloud.mesh);
      hazeGroup.visible = false;
      scene.add(hazeGroup);
    }

    // 7. Seasonal particles (autumn falling leaves & winter snow flurries)
    const sCount = 36;
    const sPos = new Float32Array(sCount * 3);
    for (let i = 0; i < sCount; i++) {
      const sx = Math.sin(i * 11.7) * 26, sz = Math.cos(i * 8.3) * 18;
      seasonData.push({ bx: sx, bz: sz, phase: (i / sCount), spd: 0.14 + (i % 5) * 0.03 });
      sPos[i * 3] = sx; sPos[i * 3 + 1] = 6; sPos[i * 3 + 2] = sz;
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    const sMat = new THREE.PointsMaterial({ color: 0xf59e0b, size: 0.2, map: roundPointTexture(), transparent: true, opacity: 0.72, depthWrite: false });   // (soft and round: bare points are squares)
    seasonPts = perfDriftBall(new THREE.Points(sGeo, sMat), 6.3);
    seasonPts.visible = false;
    if (typeof matterFallStops === 'function') matterFallStops(seasonPts);   // (none under a roof: white squares hung in the room at NetNode)
    scene.add(seasonPts);

    // Collect road/concrete materials for rain sheen
    scene.traverse(o => {
      if (o.isMesh && o.material && !o.material.transparent && o.material.isMeshStandardMaterial) {
        const nm = (o.name || '').toLowerCase();
        if (nm.includes('road') || nm.includes('asphalt') || nm.includes('yard')) {
          roadMats.push({ m: o.material, baseR: o.material.roughness, baseEnv: o.material.envMapIntensity || 1 });
        }
      }
    });
  }

  keloEveryFrame(now => {
    if (typeof laTrip !== 'undefined' && laTrip.inLA) return;
    ensureBuilt();
    if (!foamA) return;
    const t = now * 0.001;
    const w1 = Math.sin(t * 1.25), w2 = Math.sin(t * 1.25 + 1.9);
    foamA.position.z = 8.6 + w1 * 0.35;
    foamA.material.opacity = 0.24 + (w1 * 0.5 + 0.5) * 0.2;
    foamB.position.z = 9.3 + w2 * 0.3;
    foamB.material.opacity = 0.14 + (w2 * 0.5 + 0.5) * 0.16;

    // Morning mist
    const hr = typeof worldNow === 'function' ? worldNow().hour : 12;
    const season = typeof worldNow === 'function' ? String(worldNow().season || '').toLowerCase() : '';
    const raining = typeof isRaining === 'function' && isRaining();
    const mistWant = (hr >= 5 && hr <= 9.5) ? 0.18 : (raining ? 0.14 : 0);
    if (mistGroup) {
      mistGroup.userData.mat.opacity += (mistWant - mistGroup.userData.mat.opacity) * 0.04;
      mistGroup.visible = mistGroup.userData.mat.opacity > 0.01;
      { const b = mistGroup.userData.mat.userData.boat.value; b.set(state.botPos.x, state.botPos.z, Math.max(0, Math.min(1, b.z + (state.riding ? 0.04 : -0.04))), 0); }
      if (mistGroup.visible) mistGroup.children.forEach((c, i) => { c.position.x = -18 + i * 12 + Math.sin(t * 0.08 + i) * 4; });
    }

    // Dusk fireflies
    if (fireflies) {
      const dusk = (hr >= 18 || hr <= 5.5) && !raining;
      fireflies.material.opacity += ((dusk ? (0.55 + 0.35 * Math.sin(t * 3.1)) : 0) - fireflies.material.opacity) * 0.06;
      fireflies.visible = fireflies.material.opacity > 0.02;
      if (fireflies.visible) {
        const pos = fireflies.geometry.attributes.position;
        for (let i = 0; i < fireflyData.length; i++) {
          const d = fireflyData[i];
          pos.setXYZ(i, d.bx + Math.sin(t * 0.7 + d.phase) * 0.8, 0.55 + Math.sin(t * 1.4 + d.phase) * 0.35, d.bz + Math.cos(t * 0.6 + d.phase) * 0.8);
        }
        pos.needsUpdate = true;
      }
    }

    // Rain puddles & wet sheen
    if (puddleGroup) {
      // (they fill and dry with the ground, js/weather.js: they went as soon as the rain stopped)
      const wetNow = typeof wetShown === 'number' ? wetShown : raining ? 1 : 0;
      puddleGroup.userData.mat.opacity = Math.min(1, wetNow * 1.4) * 0.6; if (puddleGroup.userData.mat.userData.fill) puddleGroup.userData.mat.userData.fill.value = wetNow;
      puddleGroup.visible = puddleGroup.userData.mat.opacity > 0.01;
    }
    roadMats.forEach(r => {
      // (the shaders wet the road by themselves, js/matterstate.js; at 0.22 with that on top it threw the sun back like glass. Low has only this)
      const wetHere = raining && !(typeof matterWets === 'function' && matterWets());
      const targetR = wetHere ? Math.min(r.baseR, 0.7) : r.baseR;
      const targetEnv = wetHere ? Math.max(r.baseEnv, 1.1) : r.baseEnv;
      r.m.roughness += (targetR - r.m.roughness) * 0.05;
      r.m.envMapIntensity += (targetEnv - (r.m.envMapIntensity || 1)) * 0.05;
    });

    // The running plant's dust
    if (hazeGroup) plantDustFrame(hazeGroup, t, typeof plantBusyWith === 'function' ? plantBusyWith() : null);

    // Seasonal falling leaves (autumn) & snow flurries (winter)
    if (seasonPts) {
      const reduced = typeof window !== 'undefined' && Boolean(window.keloReducedMotion);
      const showSeason = !reduced && (season === 'autumn' || season === 'winter');
      seasonPts.visible = showSeason;
      if (showSeason) {
        seasonPts.material.color.setHex(season === 'winter' ? 0xf8fafc : 0xea580c);
        seasonPts.material.size = season === 'winter' ? 0.14 : 0.2;
        const pos = seasonPts.geometry.attributes.position;
        for (let i = 0; i < seasonData.length; i++) {
          const d = seasonData[i];
          const u = (t * d.spd + d.phase) % 1;
          pos.setXYZ(i, d.bx + Math.sin(t * 0.9 + d.phase * 6) * 1.4, 9.0 * (1 - u), d.bz + Math.cos(t * 0.7 + d.phase * 5) * 1.1);
        }
        pos.needsUpdate = true;
      }
    }
  });
})();
