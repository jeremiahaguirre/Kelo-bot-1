// Kelo-bot-1 — js/laheli.js
// The penthouse's own helicopter after Jeremiah's drawing A-402: LA only, it flies itself, he rides in the cabin (js/lahelitrip.js, its ways
// over the city: js/lahelitour.js). Blender models by script (tools/blender/la-helicopter/): outside.glb, cabin.glb (cockpit, cabin,
// washroom, luggage) and far.glb, in metres, the nose along +x, the origin on the ground under the mast. The home town's helicopter
// (js/gearmodels.js, js/flight.js) is another one and has nothing to do with this file.

const LA_HELI_KIT = { dir: 'assets/models/la-helicopter/', files: ['outside', 'cabin', 'far'], parts: null, loading: null };
function laHeliKitLoad() {
      const K = LA_HELI_KIT;
      if (K.loading) return K.loading;
      if (typeof window === 'undefined' || typeof THREE.GLTFLoader !== 'function') return (K.loading = Promise.resolve(null));
      const one = f => new Promise((done, fail) => new THREE.GLTFLoader().load(K.dir + f + '.glb', g => done(g.scene), undefined, fail));
      return (K.loading = Promise.all(K.files.map(one)).then(s => (K.parts = { outside: s[0], cabin: s[1], far: s[2] }), () => { K.loading = null; return null; }));
    }
if (typeof laOnReady === 'function') laOnReady(() => { laHeliKitLoad(); });

// Its sizes (metres), as the scripts have them: tests/la-helicopter.test.js measures the models against these
const LA_HELI = {
  rotor: 7.65, disc: 4.42, tail: 10.0, nose: 5.9, floor: 0.95,
  hinge: 1.15, strut: { on: [2.42, -0.93], door: [-1.225, -0.46], at: [2.975, -0.69] },   // (its gas struts: on the frame, on the door from its hinge, the hinge: y, z)
  gear: { nose: 1.571, main: 0.475, leg: 0.18, lid: 1.65, flat: 2.8 },   // (hinge: the door swung up, rad: its outer edge hangs below its crest, as drawn; the nose leg folds back into its bay, rad; the main bogies ride straight up on their sliding tubes, and those into the stubs, m; how far the main bays' lids open, and the nose's, which lie flat against the belly, rad)
  step: { out: 0.44, arm: 0.315, down: 2.52 },               // (the tray slides out, the lower tread's arms swing over so far)
  seat: { x: -0.17, z: -0.67, y: 0.44 },                    // (his chair, facing forward: under his hips, the cushion's top over the floor)
  way: [[0.82, 0, -2.9], [0.82, 0, -2.3], [0.82, 0.24, -1.88], [0.82, 0.48, -1.6], [0.82, 0.725, -1.2], [0.80, 0.95, -0.86], [0.32, 0.95, -0.66]],   // (from the pad up its three steps into the cabin)
  drink: { x: 1.06, y: 1.543, z: -0.075 }
};

// --- What it is made of ----------------------------------------------------------------------------------------------------------------
function laHeliCanvas(w, h, draw) {
      const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
    }
// A relief (0..1 at x, y of the tile, which repeats) as a normal map
function laHeliRelief(n, k, f) {
      return laHeliCanvas(n, n, x => {
        const d = x.createImageData(n, n), H = new Float32Array(n * n);
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) H[j * n + i] = f(i / n, j / n);
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
          const dx = (H[j * n + (i + 1) % n] - H[j * n + (i + n - 1) % n]) * k, dy = (H[((j + 1) % n) * n + i] - H[((j + n - 1) % n) * n + i]) * k, l = 1 / Math.hypot(dx, dy, 1), q = (j * n + i) * 4;
          d.data[q] = (-dx * l * 0.5 + 0.5) * 255; d.data[q + 1] = (dy * l * 0.5 + 0.5) * 255; d.data[q + 2] = (l * 0.5 + 0.5) * 255; d.data[q + 3] = 255;
        }
        x.putImageData(d, 0, 0);
      });
    }
// Leather's grain: an uneven little skin, never a grid
function laHeliGrain(u, v) { const n = 24, h = (i, j) => { const q = Math.sin(((i % n + n) % n) * 127.1 + ((j % n + n) % n) * 311.7) * 43758.5; return q - Math.floor(q); }, x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), e = t => t * t * (3 - 2 * t), a = e(x - i), b = e(y - j); return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; }
// Black marble with gold veins (1.2 m to the picture), a night sky for the cabin's ceiling (3.4 x 1.2 m), twill for the carbon (4 cm)
function laHeliMarble() {
      return laHeliCanvas(1024, 1024, (x, S) => {
        let s = 53; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
        x.fillStyle = '#121110'; x.fillRect(0, 0, S, S);
        for (let i = 0; i < 70; i++) { const px = r() * S, py = r() * S, R = 40 + r() * 150, g = x.createRadialGradient(px, py, 0, px, py, R); g.addColorStop(0, 'rgba(70,64,56,.16)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S); }
        const vein = (px, py, a, w, n, c) => { x.strokeStyle = c; for (let i = 0; i < n; i++) { const qx = px + Math.cos(a) * 14, qy = py + Math.sin(a) * 14; x.lineWidth = w * (0.4 + r()); x.beginPath(); x.moveTo(px, py); x.lineTo(qx, qy); x.stroke(); px = qx; py = qy; a += (r() - 0.5) * 0.36; if (w > 1.2 && r() < 0.06) vein(px, py, a + (r() < 0.5 ? 0.8 : -0.8), w * 0.5, n >> 1, c); } };
        for (let i = 0; i < 20; i++) vein(r() * S, r() * S, -0.95 + (r() - 0.5) * 0.7, i < 9 ? 6 : 2.6, 90, i < 9 ? 'rgba(222,178,98,.95)' : 'rgba(224,206,170,.5)');
      });
    }
function laHeliStars() {
      return laHeliCanvas(1024, 384, (x, w, h) => {
        let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
        x.fillStyle = '#111b3e'; x.fillRect(0, 0, w, h);
        for (let i = 0; i < 520; i++) { const k = r(), R = k > 0.96 ? 2.6 : k > 0.75 ? 1.6 : 0.9; x.fillStyle = `rgba(${225 + r() * 30 | 0},${232 + r() * 20 | 0},255,${0.45 + r() * 0.55})`; x.beginPath(); x.arc(r() * w, r() * h, R, 0, 7); x.fill(); }
      });
    }
function laHeliScreens() {
      return laHeliCanvas(512, 256, (x, w, h) => {
        x.fillStyle = '#04101c'; x.fillRect(0, 0, w, h);
        for (let k = 0; k < 2; k++) {
          const X = k * 256; x.save(); x.beginPath(); x.rect(X + 8, 8, 240, 240); x.clip();
          if (!k) { x.fillStyle = '#2a78c8'; x.fillRect(X, 0, 256, 132); x.fillStyle = '#7a5630'; x.fillRect(X, 132, 256, 130); x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.moveTo(X, 132); x.lineTo(X + 256, 132); x.stroke(); for (let i = -3; i < 4; i++) { x.beginPath(); x.moveTo(X + 100, 132 + i * 24); x.lineTo(X + 156, 132 + i * 24); x.stroke(); } x.strokeStyle = '#ffd23c'; x.lineWidth = 6; x.beginPath(); x.moveTo(X + 66, 132); x.lineTo(X + 104, 132); x.moveTo(X + 152, 132); x.lineTo(X + 190, 132); x.stroke(); }
          else { x.strokeStyle = '#38e0a0'; x.lineWidth = 2; for (let i = 1; i < 4; i++) { x.beginPath(); x.arc(X + 128, 200, i * 54, 0, 7); x.stroke(); } x.strokeStyle = '#ff6ad5'; x.lineWidth = 5; x.beginPath(); x.moveTo(X + 128, 200); x.lineTo(X + 110, 120); x.lineTo(X + 170, 60); x.lineTo(X + 150, 10); x.stroke(); }
          x.restore();
        }
      });
    }
// The cabin's surfaces, one list for Blender and the game (tools/blender/la-helicopter/cabinbake.py reads it out of this file: plain JSON between the marks).
// scan: its pictures in assets/textures/scans, wide: the metres they fill; tone: laid over them in the game (the penthouse's walnut is lighter); tints: the colour of what the scripts call so, over the picture or by itself
const LA_HELI_LOOKS = /*looks*/ {
  "hide": { "scan": "hide", "wide": 0.3, "rough": 0.95, "finish": "leather" }, "quilt": { "scan": "quilt", "wide": [0.3, 0.32], "rough": 0.95, "finish": "leather" }, "suede": { "scan": "suede", "wide": 0.285, "finish": "canvas" },
  "walnut": { "scan": "walnut", "tone": "#bcbdbf", "wide": 0.8, "rough": 0.62, "finish": "darkwood" }, "pile": { "scan": "pile", "wide": 0.5, "bump": 1.3, "finish": "carpet" }, "portoro": { "scan": "portoro", "wide": 0.9, "finish": "marble" },
  "metal": { "rough": 0.27, "metal": 1, "finish": "brass" }, "paint": { "rough": 0.5, "finish": "painted" },
  "tints": { "leather": "#fbf3e6", "navyleather": "#3d4f82", "case": "#9a6a44", "lining": "#f6ead2", "soffit": "#44558c", "gold": "#d9b06a", "bronze": "#b0834a", "steel": "#c3c7cb", "starline": "#d9b06a", "dark": "#17181b", "panel": "#23262c", "ceramic": "#f1f0ec", "warm": "#ffd9a0", "spot": "#ffe6c0", "starlight": "#1c2c5e", "display": "#3b7fd0", "wine": "#e8bb52", "clear": "#ffffff" }
} /*end*/;
// The pad's four floodlights on its skin by night, reckoned at every corner of the model (no light of its own in the scene, so nothing is slower):
// where they stand (metres, the machine's frame on the pad; tools/blender/la-helicopter/outside.py), how strong they are now
const LA_HELI_FLOODS = [[5.3, 0.12, 4.7], [5.3, 0.12, -4.7], [-5.3, 0.12, 4.7], [-5.3, 0.12, -4.7]];
// (and its own four small lamps, on the tailplane and on the stubs, which light its fin and flanks in the air too)
const LA_HELI_OWN = [[-6.9, 2.52, 0.95], [-6.9, 2.52, -0.95], [-1.95, 1.2, 1.6], [-1.95, 1.2, -1.6]];
const LA_HELI_FLOOD = { at: { value: [...LA_HELI_FLOODS, ...LA_HELI_OWN].map((q, i) => new THREE.Vector4(0, -999, 0, i < 4 ? 1.7 : 0.55)) }, aim: { value: LA_HELI_FLOODS.map(() => new THREE.Vector3()) }, k: { value: 0 } };   // (w: how strong each is; aim: which way the pad's four look: at the flank beside them, a third up, so the top, the roof and the middle stay in the dark)
// (sky, pad: what the open sky and the bright deck under it throw on what lies in shade; sun: where it stands; night: how far the lamps are up, as W.nightMats has it; landing: the landing lights; gold: what is taken back of a low sun's orange)
const LA_HELI_NOW = { night: { value: 0 }, landing: { value: 0 }, gold: { value: new THREE.Color(1, 1, 1) }, sky: { value: new THREE.Color(0, 0, 0) }, pad: { value: new THREE.Color(0, 0, 0) }, sun: { value: new THREE.Vector3(0, 1, 0) }, side: { value: new THREE.Vector3(0, 0, 1) } };
// Metal is brushed: fine lines along the machine, a hair's breadth apart, gone where they would be thinner than a pixel
const LA_HELI_BRUSH = `
 if (vHeliMR.y > .6) { vec2 bp = vec2((vHeliP.y * .83 + vHeliP.z * .56) * 3200., vHeliP.x * 5.); float bk = 1. - smoothstep(.35, 1.1, fwidth(bp.x)); if (bk > 0.) { vec2 bi = floor(bp), bf = fract(bp); vec4 bh = fract(sin(vec4(bi.x, bi.x + 1., bi.x, bi.x + 1.) * 12.9898 + vec4(bi.y, bi.y, bi.y + 1., bi.y + 1.) * 78.233) * 43758.5453); float bn = mix(mix(bh.x, bh.y, bf.x), mix(bh.z, bh.w, bf.x), bf.y) - .5; roughnessFactor += bn * .20 * bk; diffuseColor.rgb *= 1. + bn * .05 * bk; } }`;
// Titanium that heat has coloured (.5; rougher: the fan's dark blades): straw, bronze, magenta, violet, deep blue and a touch of teal run into each other from the lip down the duct and along the nozzle,
// uneven round the ring, a step further the flatter one looks at it; a satin grain round the ring.
// Two stuffs known by their share of metal: .2 is bare carbon under clear resin, a 2 x 2 twill of 3 mm tows close by, an even dark grey from where it is finer than a pixel;
// .3 is a lamp: a clear lens over a fluted reflector, dark glass and bright facets that change as one walks past; it is white only when it burns
const LA_HELI_STUFF = `
 float heliLens = 0.;
 if (abs(vHeliMR.y - .2) < .02) { vec3 on_ = abs(normalize(cross(dFdx(vHeliP), dFdy(vHeliP)))); vec2 cp = (on_.y > max(on_.x, on_.z) ? vHeliP.xz : on_.x > on_.z ? vHeliP.zy : vHeliP.xy) * 330.;
  float ck = 1. - smoothstep(.25, .8, max(fwidth(cp.x), fwidth(cp.y))); vec2 ci = floor(cp), cf = fract(cp) - .5; float co = step(mod(ci.x + ci.y, 4.), 1.5), ct = co > .5 ? cf.y : cf.x;
  float cv = mix(.5, (co > .5 ? .78 : .30) * (1. - 1.6 * ct * ct), ck); diffuseColor.rgb = vec3(.020, .023, .029) + vec3(.052, .057, .068) * cv; metalnessFactor = .1; }
 if (abs(vHeliMR.y - .3) < .02) { heliLens = 1.; metalnessFactor = 0.; vec3 lw = normalize(vViewPosition); float la = dot(vHeliP, vec3(230., 30., 230.)) + lw.x * 9., lk = 1. - smoothstep(.8, 2.4, fwidth(la)), lu = (vec4(normalize(vNormal), 0.) * viewMatrix).y;
  float lf = (.42 + .58 * smoothstep(-.3, 1., sin(la)) * lk) * (.30 + .70 * smoothstep(-.35, .75, lu + .55 * sin(dot(vHeliP, vec3(60., 140., 0.)) + lw.y * 8.))); diffuseColor.rgb = vec3(.012, .014, .018) + diffuseColor.rgb * .62 * lf; }
 if (abs(vHeliMR.y - .5) < .02) { vec3 tq = vec3(vHeliP.xy, abs(vHeliP.z)); float tp, tg, ta;
  if (tq.x > -1.3) { vec2 tc = tq.yz - vec2(3.30, .765); float tr = length(tc), tx = -tq.x - tc.x * -.135; ta = atan(tc.x, tc.y); tp = .02 + 1.05 * clamp((tx - .40) / .40, 0., 1.) + max(tr - .262, 0.) * 12. * step(tx, .46); tg = (tx + tr) * 1500.; }
  else { float tx = (-1.86 - tq.x) / .845; vec2 tc = tq.yz - vec2(3.18 - .015 * tx, .57 + .17 * tx); ta = atan(tc.x, tc.y); tp = (tx - .74) * 3.5; tg = tx * 1300.; }
  tp += .085 * sin(ta * 2. + .7) + .045 * sin(ta * 5. + tp * 7.) + .15 * (1. - saturate(dot(normalize(vNormal), normalize(vViewPosition))));
  float tn = fract(sin(floor(tg) * 12.9898 + floor(ta * 6. + sin(floor(tg)) * 9.) * 78.233) * 43758.5453) - .5; tn *= 1. - smoothstep(.35, 1.1, fwidth(tg)); tp = clamp(tp + tn * .03, 0., 1.2) * 5.;
  vec3 tk = mix(vec3(.74, .54, .27), vec3(.58, .29, .12), smoothstep(0., 1., tp)); tk = mix(tk, vec3(.38, .115, .235), smoothstep(1., 2., tp)); tk = mix(tk, vec3(.185, .10, .40), smoothstep(2., 3., tp)); tk = mix(tk, vec3(.045, .145, .48), smoothstep(3., 4., tp)); tk = mix(tk, vec3(.10, .35, .42), smoothstep(4., 5.2, tp));
  metalnessFactor = .92; diffuseColor.rgb = (vHeliMR.x > .36 ? mix(vec3(.12, .115, .13), tk, .22) * .62 : tk) * (1. + tn * .30); roughnessFactor = .36 + tn * .20; }`;
// What mirrors shows sky above and the dark ground below, with a clear line between them (the scene's own picture of its surroundings is only sky, soft all round)
const LA_HELI_ROUND = `
 #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
 { vec3 hr = (vec4(reflect(-geometryViewDir, geometryNormal), 0.) * viewMatrix).xyz; float hh = smoothstep(-.10, .06, hr.y); radiance *= mix(vec3(.34, .31, .27), vec3(1.) + .55 * exp(-pow((hr.y - .10) * 7., 2.)), hh); }
 #endif`;
// In shade it is lit by the sky above and by the deck below, more on the side the sun is on, so every flat plane has its own tone; and a rounded edge between two of them catches the light in a fine line
const LA_HELI_FILL = `
 { vec3 fn = (vec4(geometryNormal, 0.) * viewMatrix).xyz; float fs = .5 + .5 * dot(fn.xz, heliSun.xz);
   vec3 fl = heliSky * (.35 + .65 * smoothstep(-.6, .8, fn.y)) * mix(.55, 1.5, fs) + heliPad * smoothstep(.25, -.75, fn.y) * mix(.7, 1.2, fs);
   vec3 fb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.3, .55, .15))), .28); reflectedLight.indirectDiffuse += fb * fl HELI_EDGE; }`;
const LA_HELI_EDGE = ` * (1. + 2.2 * smoothstep(9., 36., length(fwidth(vNormal)) / max(length(fwidth(vHeliP)), 1e-5)))`;
// The clear coat over the lacquer, polished: the sky, the line of the horizon and the dark ground stand in it sharp, more the flatter one looks along it, and the sun is a small hard point
// (made from the one look at the surroundings the lacquer takes anyway). Under it the metal flake is soft: it never has a line in it. `hf`: how much the coat throws back here
const LA_HELI_COAT = `
 float hf = .04 + .96 * pow(1. - saturate(dot(geometryNormal, geometryViewDir)), 5.);
 #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
 { vec3 hr = (vec4(reflect(-geometryViewDir, geometryNormal), 0.) * viewMatrix).xyz, hc = radiance / (1. + .8 * dot(radiance, vec3(.33))); float hw = max(fwidth(hr.y), .010), hh = smoothstep(-hw, hw, hr.y - .03 - .016 * sin(hr.x * 9.) * cos(hr.z * 6.));
   reflectedLight.indirectSpecular += vec3(.74, .96, 1.36) * hf * hc * mix(vec3(.30, .30, .31) * (.35 + .65 * smoothstep(-.75, -.05, hr.y)), vec3(.75 + .75 * exp(-max(hr.y, 0.) * 5.)), hh);
   radiance = mix(radiance, hc, .7) * mix(vec3(.46, .44, .42), vec3(1.), smoothstep(-.5, .4, hr.y)); }
 #endif
 #if NUM_DIR_LIGHTS > 0
 { vec3 hv = normalize(directLight.direction + geometryViewDir); float nh = saturate(dot(geometryNormal, hv)), ha = .0004 + min(.25 * (dot(dFdx(geometryNormal), dFdx(geometryNormal)) + dot(dFdy(geometryNormal), dFdy(geometryNormal))), .2), hd2 = nh * nh * (ha - 1.) + 1.; reflectedLight.directSpecular += directLight.color * saturate(dot(geometryNormal, directLight.direction)) * hf * min(ha / (PI * hd2 * hd2) * .25, 60.); }
 #endif`;
// The lacquer itself: joints, flush rivets, hatches, soft shade and soot from one picture seen from the side (tools/blender/la-helicopter/skinmap.py; .5: as it is), a fine metal flake that shows close by, and
// the way such paint is bright where one looks straight at it and deep where one looks along it
const LA_HELI_PAINT = `
 #ifdef USE_MAP
 float hs = texture2D(map, vMapUv).r * 2.; diffuseColor.rgb *= hs;
 #endif
 { vec3 fp = vHeliP * 620.; float fk = 1. - smoothstep(.3, .9, max(fwidth(fp.x), max(fwidth(fp.y), fwidth(fp.z)))); if (fk > 0.) { vec3 fi = floor(fp); float fh = fract(sin(dot(fi, vec3(12.9898, 78.233, 37.719))) * 43758.5453); diffuseColor.rgb *= 1. + fk * (1.6 * pow(fh, 9.) - .16); } }`;
// The sun's shadow on polished paint: nine looks in a square, each a dot and a half from the next (five where there is no edge), so its edge has no steps
const LA_HELI_SHADOW = `
 #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
 #if defined( SHADOWMAP_TYPE_PCF )
 float heliShadow(sampler2DShadow m, vec2 size, float k, float bias, float r, vec4 c) {
  if (k < 1.) return getShadow(m, size, k, bias, r, c);
  vec3 q = c.xyz / c.w; if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1. || q.z > 1.) return 1.;
  #ifdef USE_REVERSED_DEPTH_BUFFER
  q.z -= bias;
  #else
  q.z += bias;
  #endif
  vec2 d = 1.5 / size; float s = texture(m, q + vec3(d, 0.)) + texture(m, q - vec3(d, 0.)) + texture(m, q + vec3(d.x, -d.y, 0.)) + texture(m, q + vec3(-d.x, d.y, 0.)) + 4. * texture(m, q);
  if (s > 7.99 || s < .01) return s * .125;      // (all of them lit, or none: no edge here, the other four are not asked)
  return (s + 2. * (texture(m, q + vec3(d.x, 0., 0.)) + texture(m, q - vec3(d.x, 0., 0.)) + texture(m, q + vec3(0., d.y, 0.)) + texture(m, q - vec3(0., d.y, 0.)))) / 16.; }
 #else
 #define heliShadow getShadow
 #endif
 #endif
`;
// own: each corner brings its roughness and metal (heliMR), its glow's colour (heliGlow) and how strong that is by night and by day (heliOn; by day under 0: a landing light; by night under 0: inside the cabin, where no floodlight comes)
function laHeliLit(m, own = false, shine = own, coat = false) {
      m.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, { heliFlood: LA_HELI_FLOOD.at, heliAim: LA_HELI_FLOOD.aim, heliFloodK: LA_HELI_FLOOD.k, heliNight: LA_HELI_NOW.night, heliLanding: LA_HELI_NOW.landing, heliGold: LA_HELI_NOW.gold, heliSky: LA_HELI_NOW.sky, heliPad: LA_HELI_NOW.pad, heliSun: LA_HELI_NOW.sun, heliSide: LA_HELI_NOW.side });
        const vary = 'varying float vHeliFlood;' + (own ? ' varying vec3 vHeliGlow; varying vec2 vHeliOn;' : '') + (shine ? ' varying vec2 vHeliMR;' : '') + (shine || coat ? ' varying vec3 vHeliP;' : '');
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 heliFlood[8]; uniform vec3 heliAim[4]; uniform float heliFloodK; ' + vary + (own ? ' attribute vec3 heliGlow; attribute vec2 heliOn;' : '') + (shine ? ' attribute vec2 heliMR;' : '')).replace('#include <project_vertex>', `#include <project_vertex>
          ${own ? 'vHeliGlow = heliGlow; vHeliOn = heliOn;' : ''} ${shine ? 'vHeliMR = heliMR;' : ''} ${shine || coat ? 'vHeliP = position;' : ''}
          vHeliFlood = 0.; if (heliFloodK > 0.${own ? ' && heliOn.x >= 0. && heliOn.y == 0.' : ''}) { vec3 hp = (modelMatrix * vec4(transformed, 1.)).xyz, hn = normalize(mat3(modelMatrix) * objectNormal);
            for (int i = 0; i < 8; i++) { vec3 l = heliFlood[i].xyz - hp; float d = dot(l, l); float q = sqrt(d), c = i < 4 ? 0.02 + .98 * smoothstep(.72, .97, dot(heliAim[i % 4], l) / -q) : 1.; vHeliFlood += heliFlood[i].w * c * max(dot(hn, l), 0.) / q * 12. / (d + 4.); } vHeliFlood = heliFloodK * vHeliFlood / (1. + .6 * vHeliFlood)${own ? '' : ' * (abs(position.z) > .3 ? smoothstep(-.4, 0., sign(position.z) * normal.z) : 1.)'}; }`);
        let f = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float heliNight, heliLanding; uniform vec3 heliGold, heliSky, heliPad, heliSun, heliSide; ' + vary);
        if (shine) f = f.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= mix(vec3(1.), keloToLinear(heliGold), step(.6, vHeliMR.y));').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = vHeliMR.x;' + LA_HELI_BRUSH).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = vHeliMR.y;' + LA_HELI_STUFF);
        if (coat === 'skin') f = f.replace('#include <map_fragment>', LA_HELI_PAINT).replace('#include <lights_physical_fragment>', 'diffuseColor.rgb *= mix(.55, 1.15, saturate(dot(normal, normalize(vViewPosition))));\n#include <lights_physical_fragment>\n material.specularF90 = .12;');   // (the white of a flat look is the coat's, not the flake's)
        // (a shadow's edge on it is even: on polished paint the shadow map's steps stood like a saw)
        if (coat) f = f.replace('void main() {', LA_HELI_SHADOW + 'void main() {').replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getShadow( directionalShadowMap', 'heliShadow( directionalShadowMap'));
        f = f.replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>' + (coat ? LA_HELI_COAT : LA_HELI_ROUND) + (coat === 'skin' ? LA_HELI_FILL.replace('HELI_EDGE', LA_HELI_EDGE) : own && shine ? LA_HELI_FILL.replace('HELI_EDGE', '* (vHeliOn.x < 0. ? 0. : mix(1., .45, vHeliMR.y))') : own === 'afar' ? LA_HELI_FILL.replace('HELI_EDGE', '') : ''));
        // (glass: what it mirrors is not seen through; long soft streaks of sky run along it, as over a round pane; from inside it is a light tint and nothing else)
        if (coat === 'glass') f = f.replace('#include <opaque_fragment>', `
 if (gl_FrontFacing) { vec3 gr = (vec4(reflect(-geometryViewDir, geometryNormal), 0.) * viewMatrix).xyz; float cab = 1. - smoothstep(1.7, 2.5, vHeliP.x), ga = atan(dot(gr, heliSide), gr.y), gs = exp(-pow((abs(ga) - .62) * 9., 2.)) + .55 * exp(-pow((abs(ga) - .92) * 16., 2.));
  outgoingLight = outgoingLight * mix(1., .22, heliNight) + (heliSky * .55 + vec3(.004)) * gs * smoothstep(-.1, .4, gr.y) + (vec3(.010, .014, .020) * (1. - .8 * heliNight) + heliSky * .035) + (vec3(1., .62, .30) * .016 * cab + vec3(.055, .036, .020) * exp(-pow((gr.y - .02) * 14., 2.))) * heliNight; diffuseColor.a = mix(mix(diffuseColor.a, .985, heliNight * (1. - cab)), 1., saturate(hf * 1.3 - .05 + dot(reflectedLight.directSpecular, vec3(.33)) + gs * .5)); }
 else { outgoingLight = heliSky * vec3(.10, .12, .15); diffuseColor.a = .20 - .10 * heliNight; }
#include <opaque_fragment>`);
        sh.fragmentShader = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .93, .8) * vHeliFlood' + (shine ? ' * mix(1., .55, vHeliMR.y)' : '') + ';' + (own ? '\n totalEmissiveRadiance += keloToLinear(vHeliGlow * (vHeliOn.y < 0. ? vHeliOn.x * heliLanding : mix(vHeliOn.y, vHeliOn.x, heliNight)));' : ''));
      };
      m.customProgramCacheKey = () => 'heliFlood32' + own + shine + coat; return m;
    }
// name (as the scripts name it) -> material. W: LA's world, for the lamps that light by night
function laHeliMat(name, W) {
      const A = laHeliMat.all || (laHeliMat.all = {});
      if (A[name]) return A[name];
      const std = (o, tile, k = {}) => { const m = new THREE.MeshStandardMaterial(o); m.userData = { finish: 'heli', keepLook: true, lookWeather: 'none (kept clean)', heliTile: tile || 0, ...k }; return m; };
      const dress = (key, color, rough) => { const m = std(rough === undefined ? { color } : { color, roughness: rough }); if (typeof surfaceDress === 'function' && typeof SURFACES !== 'undefined') { surfaceDress(m, key); if (rough !== undefined && !m.roughnessMap) m.roughness = rough; m.userData.heliTile = SURFACES[key].tile; } return m; };
      // (the cabin has its own lamps: what they light shines a little of itself, more by night. No light of its own in the scene, so nothing is slower)
      const lit = (m, c, on = 0.6, day = 0.5) => { m.emissive.set(c).multiply(new THREE.Color(0xffd9a4)); m.emissiveIntensity = day; if (W) (W.nightMats = W.nightMats || []).push({ mat: m, on, day, prop: 'emissiveIntensity' }); return m; };
      const make = {
        // (smoked: from outside one dark tint, by night a little of the cabin's warm light comes through; from inside, its back, only a light tint)
        smoked: () => { const m = std({ color: 0x0d131b, metalness: 0.1, roughness: 0.04, side: THREE.DoubleSide, forceSinglePass: true, transparent: true, opacity: 0.95, depthWrite: false, envMapIntensity: 1.5 }); if (W) (W.nightMats = W.nightMats || []).push({ mat: m, on: 0.84, day: 0.95, prop: 'opacity' }); laHeliLit(m, false, false, 'glass'); return m; },
        // (crystal: hardly there where one looks through it, bright at its edges, so the thin stem shows on dark marble too)
        clear: () => { const m = std({ color: 0xe6eff3, roughness: 0.03, transparent: true, opacity: 0.2, depthWrite: false }); m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', '{ float e = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition))); outgoingLight *= 1. + 2.5 * e * e; diffuseColor.a += .7 * e * e; }\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'heliClear'; return m; },
        wine: () => std({ color: 0xe8bb52, roughness: 0.08, transparent: true, opacity: 0.8 }),
        // (never seen: it throws the shadow of the belly, the sills and their many small parts)
        shade: () => { const m = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }); m.userData = { finish: 'heli', keepLook: true }; return m; },
        case: () => dress('leather', 0x5a3a24, 0.5),
        quilt: () => { const m = lit(std({ color: 0xe8d8ba, roughness: 0.55 }, 0.11), 0xe6d3b2); m.normalMap = laHeliRelief(128, 9, (u, v) => { const a = Math.abs(((u + v) % 1 + 1) % 1 - 0.5) * 2, b = Math.abs(((u - v) % 1 + 1) % 1 - 0.5) * 2, q = Math.min(1 - a, 1 - b); return 1 - Math.pow(1 - Math.min(1, q * 1.6), 3); }); return m; },
        walnut: () => lit(dress('darkwood', 0x6e4c34, 0.4), 0x8a5c3a, 0.6, 0.6), marble: () => std({ color: 0xffffff, map: laHeliMarble(), roughness: 0.22 }, 0.8), carpet: () => lit(dress('carpet', 0x2b395e), 0x2b395e, 0.4, 0.4),
        starlight: () => { const t = laHeliStars(), m = std({ color: 0x1c2c5e, emissive: 0xffffff, emissiveIntensity: 1.1, emissiveMap: t, roughness: 0.9 }, 0, { stars: true }); t.repeat.set(1 / 3.4, 1 / 1.2); if (W) (W.nightMats = W.nightMats || []).push({ mat: m, on: 0.5, day: 1.1, prop: 'emissiveIntensity' }); return m; },
        display: () => { const t = laHeliScreens(); t.repeat.set(1 / 0.7, 1 / 0.2); return std({ color: 0x0a0f16, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.9, roughness: 0.2 }); },
      };
      return (A[name] = (make[name] || (() => std({ color: 0x0c0e12, roughness: 0.85 })))());
    }
// What is drawn together, a moving part in one or two drawings and not a dozen: each corner has its own colour, shine and glow.
// skin: the lacquers (over carbon: a twill that shows close by, deep sapphire near navy. A clear coat as a second layer cost the most of the whole machine and showed in no picture: its shine is in this one; `sapphire` is
// the lighter tone some facets have). one: metals, plain things, lamps, linings. hide: fine smooth leather, a faint grain in its relief.
// name: [kind, colour, roughness, metal, its glow's colour, how strong by night, by day (-1: a landing light)]; the linings' and leathers' glow is their colour in the light of laHeliLamplit
const laHeliLamplit = c => new THREE.Color(c).multiply(new THREE.Color(0xffd9a4)).getHex();   // (what the cabin's own lamps light shines a little of itself)
const LA_HELI_ONE = {
  lacquer: ['skin', 0x182c54], sapphire: ['skin', 0x345888], steelblue: ['skin', 0x5a80ae],
  gold: ['one', 0xeadabd, 0.30, 0.9], bronze: ['one', 0xd6c3a4, 0.34, 0.9], steel: ['one', 0xb6bcc3, 0.30, 0.9], rim: ['one', 0x7c838c, 0.36, 0.72], heat1: ['one', 0xdccbaa, 0.32, 0.9], heat2: ['one', 0xc2aab0, 0.32, 0.9], heat3: ['one', 0xa4aeca, 0.32, 0.9],
  titan1: ['one', 0xd9a860, 0.32, 0.5], titan2: ['one', 0x8a4d72, 0.32, 0.5], titan3: ['one', 0x3f52a8, 0.32, 0.5], titan4: ['one', 0x4f9fb0, 0.32, 0.5], titanfan: ['one', 0x4b4a55, 0.4, 0.5],
  chrome: ['one', 0xe9edf1, 0.10, 1], alloy: ['one', 0xa9b0b8, 0.34, 0.85], drl: ['one', 0xdfe6ee, 0.3, 0, 0xeaf2ff, 1.5, 0.55],
  dark: ['one', 0x0c0e12, 0.62, 0.1], tyre: ['one', 0x2b2c2e, 0.82, 0], rubber: ['one', 0x141518, 0.8, 0], blade: ['one', 0x2a2d32, 0.44, 0.2], carbon: ['one', 0x141922, 0.30, 0.2], panel: ['one', 0x20242b, 0.62, 0.1], strap: ['one', 0xd7a02c, 0.62, 0.1],
  landing: ['one', 0xdfe6ee, 0.06, 0.3, 0xf4f7ff, 1, -1], field: ['one', 0x101c58, 0.35, 0, 0x1b35c8, 0.9, 0.2], headlamp: ['one', 0xd5dde6, 0.06, 0.3, 0xeaf2ff, 1.5, 0], glow: ['one', 0x7f98e8, 0.08, 0.3, 0x7f9dff, 2.0, 0.12], flood: ['one', 0xe9e6dc, 0.08, 0.3, 0xffeccb, 2.2, 0],
  navred: ['one', 0xb3261c, 0.35, 0, 0xff2413, 2.0, 0.25], navgreen: ['one', 0x1fae4a, 0.35, 0, 0x19ff5e, 1.6, 0.25], navwhite: ['one', 0xf4f4f4, 0.35, 0, 0xffffff, 1.6, 0.15], warm: ['one', 0xffe0ac, 0.35, 0, 0xffbf6a, 1.7, 1.35], spot: ['one', 0xfff4df, 0.35, 0, 0xffe2b4, 1.5, 0.6],
  starline: ['one', 0xd9b36c, 0.5, 0.5], ceramic: ['one', 0xf1f0ec, 0.15, 0], lining: ['hide', 0xe2cda8, 0.66, 0, 0xe8b066, 0.5, 0.26], soffit: ['one', 0x2e3d66, 0.85, 0, 0x2e3442, 0.4, 0.5],
  leather: ['hide', 0xecdcc0, 0.5, 0, 0xe6b472, 0.6, 0.5], navyleather: ['hide', 0x26345a, 0.45, 0, 0x262c3a, 0.4, 0.6]
};
// (these were joined first, and their tone, which everybody has seen, is the one that comes out when the shader makes it linear once more)
const LA_HELI_DEEP = /^(gold|bronze|steel|rim|heat\d|dark|rubber|blade|carbon|panel|strap)$/;
// The model for afar, everything of it in one (it is only seen standing on its pad: he is never far from it when it moves)
const laHeliAfar = k => { const q = LA_HELI_ONE[k]; return ['afar', k === 'farglass' ? 0x10151b : q ? q[1] : 0x0c0e12, 0, 0, ...(q && !/^(lining|soffit|leather|navyleather)$/.test(k) ? q.slice(4) : [])]; };
// The picture of the outside's joints and shade: metres, from the tail's end (x) and the ground (y), so wide and high; none: a spot of it with nothing in it
const LA_HELI_SKIN = { x: 10.2, y: 0.3, w: 16.384, h: 4.096, none: 0.004 };
function laHeliSkinMap() {
      if (typeof THREE.TextureLoader !== 'function' || typeof document === 'undefined') return null;
      const t = new THREE.TextureLoader().load(LA_HELI_KIT.dir + 'skin.webp'); t.format = THREE.RedFormat; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; return t;
    }
function laHeliOne(kind) {
      const A = laHeliMat.all || (laHeliMat.all = {}), k = 'one:' + kind; if (A[k]) return A[k];
      const m = kind === 'skin' ? new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.82, roughness: 0.42, envMapIntensity: 1.5 }) : new THREE.MeshStandardMaterial({ vertexColors: true, ...(kind === 'afar' ? { roughness: 0.42, metalness: 0.35 } : kind === 'hide' ? { roughness: 0.48 } : {}) });
      if (kind === 'skin') m.map = laHeliSkinMap();
      if (kind === 'hide') { m.normalMap = laHeliRelief(128, 1.2, laHeliGrain); m.normalScale.set(0.22, 0.22); }
      if (kind === 'one' && typeof materialReflections === 'function') { m.envMap = materialReflections(); m.envMapIntensity = 1; }
      const tile = kind === 'skin' ? 1 : kind === 'hide' ? 0.06 : 0; m.userData = { finish: 'heli', keepLook: true, lookWeather: 'none (kept clean)', heliTile: tile }; return (A[k] = laHeliLit(m, kind === 'one' || kind === 'hide' || (kind === 'afar' && 'afar'), kind === 'one', kind === 'skin' && 'skin'));
    }
// L: [mesh, its place in what they are joined to]; at: name -> what LA_HELI_ONE has
// inside: in the cabin, where the metals too shine from its own lamps
// from: the skin's own place in the whole machine, where its picture is read (none: a part that moves away from it)
function laHeliMerge(L, kind, at, inside = false, from = null) {
      const cnt = L.reduce((s, [o]) => s + o.geometry.attributes.position.count, 0), many = o => o.userData.drawn ?? o.geometry.index.count, idx = L.reduce((s, [o]) => s + many(o), 0), fine = L.reduce((s, [o]) => s + (o.userData.near ?? o.geometry.index.count), 0), g = new THREE.BufferGeometry(), own = kind === 'one' || kind === 'hide' || kind === 'afar', tile = laHeliOne(kind).userData.heliTile;
      const A = { position: 3, normal: 3, color: 3, ...(tile ? { uv: 2 } : {}), ...(own ? { heliGlow: 3, heliOn: 2 } : {}), ...(kind === 'one' ? { heliMR: 2 } : {}) }, D = {}, I = new Uint32Array(idx), v = new THREE.Vector3(), q2 = new THREE.Vector3(), seen = L.reduce((s, [o]) => s + (o.userData.seen ?? 0), 0); let a = 0, w = 0, b = seen, e = fine;   // (w: what shows from the cabin, b: the others for close by, e: those for standing off, after them all)
      for (const n in A) D[n] = new Float32Array(cnt * A[n]);
      for (const [o, M] of L) {
        const G = o.geometry, p = G.attributes.position, q = G.attributes.normal, uv = G.attributes.uv, name = o.material.name, [, hex, rough = 0, metal = 0, ...shines] = at(name), [glow = 0, on = 0, day = 0] = inside && metal >= 0.5 ? [laHeliLamplit(hex), 0.5, 0.04] : shines, c = new THREE.Color(hex), gl = new THREE.Color(glow), first = o.userData.near ?? G.index.count; if (LA_HELI_DEEP.test(name)) c.convertSRGBToLinear();
        for (let i = 0; i < p.count; i++) {
          const k = a + i; v.fromBufferAttribute(p, i).applyMatrix4(M).toArray(D.position, k * 3); v.fromBufferAttribute(q, i).transformDirection(M).toArray(D.normal, k * 3); c.toArray(D.color, k * 3);
          if (kind === 'skin') { if (from) { q2.fromBufferAttribute(p, i).applyMatrix4(M).applyMatrix4(from); D.uv[k * 2] = (q2.x + LA_HELI_SKIN.x) / LA_HELI_SKIN.w; D.uv[k * 2 + 1] = (q2.y - LA_HELI_SKIN.y) / LA_HELI_SKIN.h; } else D.uv.fill(LA_HELI_SKIN.none, k * 2, k * 2 + 2); } else if (tile && uv) { D.uv[k * 2] = uv.getX(i) / tile; D.uv[k * 2 + 1] = (1 - uv.getY(i)) / tile; } if (own) { gl.toArray(D.heliGlow, k * 3); D.heliOn[k * 2] = inside && !glow ? -1 : on; D.heliOn[k * 2 + 1] = day; } if (D.heliMR) { D.heliMR[k * 2] = rough; D.heliMR[k * 2 + 1] = metal; }
        }
        for (let i = 0, k = o.userData.seen ?? 0, all = many(o); i < all; i++) I[i < k ? w++ : i < first ? b++ : e++] = G.index.getX(i) + a; a += p.count; o.removeFromParent(); G.dispose();
      }
      for (const n in A) g.setAttribute(n, new THREE.BufferAttribute(D[n], A[n])); g.setIndex(new THREE.BufferAttribute(I, 1));
      const m = new THREE.Mesh(g, laHeliOne(kind)); if (fine < idx) { m.userData.near = fine; m.userData.seen = seen; } m.userData.one = kind; m.castShadow = m.receiveShadow = true; return m;
    }
function laHeliJoin(root, inside) {
      const nodes = []; root.updateMatrixWorld(true); const back = root.matrixWorld.clone().invert(); root.traverse(o => { if (!o.isMesh) nodes.push(o); });
      for (const n of nodes) for (const kind of ['skin', 'one', 'hide']) {
        const L = n.children.filter(o => o.isMesh && (LA_HELI_ONE[o.material.name] || [])[0] === kind); if (!L.length) continue;
        L.forEach(o => o.updateMatrix()); const m = laHeliMerge(L.map(o => [o, o.matrix]), kind, k => LA_HELI_ONE[k], inside, /^(body|door)$/.test(n.name) ? new THREE.Matrix4().multiplyMatrices(back, n.matrixWorld) : null); m.name = n.name + '__' + kind; n.add(m);
      }
      return root;
    }
// The far one as it stands on the pad, its blades hanging a little
function laHeliFar(root) {
      root.traverse(o => { if (/^blade_/.test(o.name) && !o.isMesh) { o.rotation.reorder('YZX'); o.rotation.z = -0.022; } if (o.name === 'rotor' && !o.isMesh) o.rotation.y = 1.288; });
      root.updateMatrixWorld(true); const back = root.matrixWorld.clone().invert(), L = []; root.traverse(o => { if (o.isMesh) L.push([o, new THREE.Matrix4().multiplyMatrices(back, o.matrixWorld)]); });
      const g = new THREE.Group(), m = laHeliMerge(L, 'afar', laHeliAfar); m.name = 'far__afar'; if (m.userData.near) m.geometry.setDrawRange(m.userData.near, m.geometry.index.count - m.userData.near); g.add(m); return g;
    }
// At rest the many small parts that move are one drawing, or two (what throws a shadow, and what does not): the same corners, put together as they stand now.
// into: the node they hang on; parts: their nodes; mat: their material if not their kind's own. Gives the parts and what was made of them: laHeliResting shows the one or the other
function laHeliRest(into, parts, mat = null) {
      into.updateMatrixWorld(true); const back = into.matrixWorld.clone().invert(), all = [], by = new Map();
      for (const n of new Set(parts)) n.children.forEach(o => { if (o.isMesh && o.userData.one && !o.userData.alone) { all.push(o); const k = o.userData.one + (o.castShadow ? 1 : 0); by.set(k, [...(by.get(k) || []), o]); } });
      const made = [...by.values()].map(L => {
        const names = Object.keys(L[0].geometry.attributes), g = new THREE.BufferGeometry(), idx = L.reduce((s, o) => s + o.geometry.index.count, 0), I = new Uint32Array(idx), near = L.reduce((s, o) => s + (o.userData.near ?? o.geometry.index.count), 0), seen = L.reduce((s, o) => s + (o.userData.seen ?? 0), 0);
        const G = L.map(o => { const q = o.geometry.clone(); q.applyMatrix4(new THREE.Matrix4().multiplyMatrices(back, o.matrixWorld)); return q; });
        for (const k of names) { const t = G[0].attributes[k].itemSize, D = new Float32Array(G.reduce((s, q) => s + q.attributes[k].array.length, 0)); let a = 0; for (const q of G) { D.set(q.attributes[k].array, a); a += q.attributes[k].array.length; } g.setAttribute(k, new THREE.BufferAttribute(D, t)); }
        let a = 0, w = 0, b = seen, e = near; G.forEach((q, j) => { const first = L[j].userData.near ?? q.index.count, k = L[j].userData.seen ?? 0; for (let i = 0; i < q.index.count; i++) I[i < k ? w++ : i < first ? b++ : e++] = q.index.getX(i) + a; a += q.attributes.position.count; });
        g.setIndex(new THREE.BufferAttribute(I, 1)); const kind = L[0].userData.one, m = new THREE.Mesh(g, mat || laHeliOne(kind)); m.name = into.name + '__rest_' + kind; m.userData.one = kind; if (near < idx) { m.userData.near = near; m.userData.seen = seen; } m.castShadow = L[0].castShadow; m.receiveShadow = true; m.renderOrder = L[0].renderOrder; m.userData.castLocked = true; into.add(m); return m;
      });
      return { all, made };
    }
// Small stencils on the paint, in our own words: [what it says, X metres back from the nose, y up, how high its letters are], on both sides, each corner laid on the skin under it; gone from a few steps off
const LA_HELI_WORDS = [['FUEL  JET A-1', 7.56, 2.06, 0.028], ['OPEN HERE', 0.92, 1.075, 0.020], ['HOT WHEN RUNNING', 9.18, 2.80, 0.030], ['NO STEP', 6.60, 2.72, 0.032], ['KEEP CLEAR', 12.05, 2.52, 0.040], ['OIL', 8.84, 2.68, 0.024], ['TAIL FAN  STAND BACK', 14.6, 1.56, 0.032], ['BATTERY', 7.64, 2.425, 0.022]];
function laHeliWords(outside) {
      const b = outside.getObjectByName('body__skin'); if (!b || typeof document === 'undefined') return null;
      const p = b.geometry.attributes.position, I = b.geometry.index, n = b.userData.near ?? I.count, P = [], U = [], N = [], X = [], H = 64, tall = LA_HELI_WORDS.length * H;
      const out = (x, y, s) => { let best = 0; for (let i = 0; i < n; i += 3) { const [A, B, C] = [I.getX(i), I.getX(i + 1), I.getX(i + 2)], ax = p.getX(A), ay = p.getY(A), bx = p.getX(B), by = p.getY(B), cx = p.getX(C), cy = p.getY(C), d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(d) < 1e-9) continue; const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d, v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d; if (u < 0 || v < 0 || u + v > 1) continue; best = Math.max(best, s * (u * p.getZ(A) + v * p.getZ(B) + (1 - u - v) * p.getZ(C))); } return best; };
      const map = laHeliCanvas(1024, tall, (x, w) => { x.clearRect(0, 0, w, tall); x.fillStyle = '#e9e4d6'; x.font = '600 46px Arial, sans-serif'; x.textBaseline = 'middle'; LA_HELI_WORDS.forEach(([t], i) => { x.fillText(t, 4, (i + 0.5) * H); X.push(Math.min(1016, x.measureText(t).width + 8)); }); });
      const idx = []; LA_HELI_WORDS.forEach(([, back, y, h], i) => { for (const s of [1, -1]) {
        const hh = h * H / 34, w = hh * X[i] / H, x = 6 - back, k = P.length / 3, q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => { const a = x + s * u * w / 2, e = y + v * hh / 2, z = out(a, e, s); return z && [a, e, s * (z + 0.004)]; });
        if (q.some(c => !c) || Math.max(...q.map(c => Math.abs(c[2]))) - Math.min(...q.map(c => Math.abs(c[2]))) > 0.3) continue;
        const m = new THREE.Vector3().subVectors(new THREE.Vector3(...q[1]), new THREE.Vector3(...q[0])).cross(new THREE.Vector3().subVectors(new THREE.Vector3(...q[3]), new THREE.Vector3(...q[0]))).normalize();
        q.forEach((c, j) => { P.push(...c); m.toArray(N, N.length); U.push(j === 1 || j === 2 ? X[i] / 1024 : 0, 1 - (i + (j < 2 ? 1 : 0)) * H / tall); }); idx.push(k, k + 1, k + 2, k, k + 2, k + 3); } });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(idx);
      map.colorSpace = THREE.SRGBColorSpace; const mat = new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); mat.userData = { finish: 'heli', keepLook: true, lookWeather: 'none (kept clean)' };
      const o = new THREE.Mesh(g, mat); o.name = 'body__words'; o.userData.near = idx.length; o.castShadow = false; o.receiveShadow = true; b.parent.add(o); return o;
    }
function laHeliDress(root, W) {
      root.traverse(o => {
        if (!o.isMesh || o.userData.one) return;
        const name = o.material.name, m = laHeliMat(name, W), t = m.userData.heliTile;
        o.material = m; o.castShadow = !/^(smoked|clear|starlight|carpet|wine|display)$/.test(name); o.receiveShadow = true;
        if (o.geometry.attributes.uv && !o.geometry.userData.laid) { const uv = o.geometry.attributes.uv, k = t || 1; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / k, (1 - uv.getY(i)) / k); o.geometry.userData.laid = true; }
      });
      return root;
    }

// The cabin's surfaces in the cabin's own light, worked out beforehand (js/labaked.js; tools/blender/la-helicopter/cabinbake.py). That was made for rooms that stand still:
// here every place and every mirrored ray is first turned into the machine's own frame (H.to), so the light and what is mirrored go with it
const LA_HELI_LIGHT = { day: 4.8, night: 1.7, lamps: 0.95 };   // (how strong each picture shines; by day some of its lamps burn too)
// (no glare: what the bright windows throw on the reveals beside them, what of them stands in the marble and the sun's or the moon's point on gold is held back softly from `t` on and never passes twice that)
const LA_HELI_SOFT = `vec3 heliSoft( vec3 c, float t ) { float l = max( c.r, max( c.g, c.b ) ); return l > t ? c * ( t + t * ( l - t ) / ( l ) ) / l : c; }
`;
function laHeliCabin(root, W) {
      const note = JSON.parse(root.userData.kelo), L = LA_HELI_LOOKS, to = { value: new THREE.Matrix4() }, room = laBakedRoom(W, { id: 'cabin', dir: LA_HELI_KIT.dir, day: note.day, night: note.night, round: note.round, box: note.box, eye: note.eye }), own = {};
      const baked = k => {
        const q = L[k], m = laBakedMat(W, room, k, { scan: q.scan, wide: q.wide, bump: q.bump, finish: q.finish, color: q.tone || '#ffffff', roughness: q.rough ?? 1, metalness: q.metal || 0, vertexColors: true }), was = m.onBeforeCompile, key = 'heli' + m.customProgramCacheKey(); const top = m.userData.lbTop = { value: new THREE.Vector2(2, k === 'portoro' ? 0.9 : 4) };
        m.onBeforeCompile = sh => {
          was(sh); sh.uniforms.lbTo = to; sh.uniforms.lbTop = top; const v = sh.vertexShader, f = sh.fragmentShader;
          sh.vertexShader = 'uniform mat4 lbTo;\n' + v.replace('lbPos = ( modelMatrix *', 'lbPos = ( lbTo * modelMatrix *'); sh.fragmentShader = 'uniform mat4 lbTo; uniform vec2 lbTop;\n' + LA_HELI_SOFT + f.replace('#ifdef LB_MATT', 'irradiance = heliSoft( irradiance, lbTop.x );\n$&').replace('smoothstep( 0.0, 0.22, lit / max( envMapIntensity, 0.02 ) );', '$& radiance = heliSoft( radiance, lbTop.y ); reflectedLight.directSpecular = heliSoft( reflectedLight.directSpecular, 0.04 );').replace('r = transformDirectionByInverseViewMatrix( r, viewMatrix );', '$& r = normalize( mat3( lbTo ) * r );').replace('envMapRotation * normalize( r )', 'envMapRotation * ( normalize( r ).zyx * vec3( - 1.0, 1.0, 1.0 ) )');   // (the middle of the cabin's round picture is its door, where three takes it for the nose)
        };
        m.customProgramCacheKey = () => key; return m;
      };
      const lamp = () => { const m = new THREE.MeshBasicMaterial({ color: 0xffd9a6 }); m.userData = { finish: 'heli', keepLook: true }; return m; };
      root.traverse(o => {
        if (!o.isMesh) return; const k = o.material.name.replace('k:', ''), g = o.geometry;
        o.material = own[k] || (own[k] = k === 'glow' ? lamp() : L[k] ? baked(k) : laHeliMat(k, W)); o.castShadow = false; o.receiveShadow = true;
        if (/^(starlight|display)$/.test(k)) { const u = g.attributes.uv, a = new Float32Array(u.count * 2); for (let i = 0; i < u.count; i++) { a[i * 2] = u.getX(i) * 32; a[i * 2 + 1] = 1 - u.getY(i) * 32; } g.setAttribute('uv', new THREE.BufferAttribute(a, 2)); }
      });
      return { room, to, glow: own.glow };
    }
function laHeliCabinLight(H, dark) {
      const L = LA_HELI_LIGHT, S = SKY_STATE, k = S.dusk * (1 - S.night), d = L.day * (0.05 + 0.95 * Math.min(1, S.day)) * (1 - 0.92 * S.night), n = L.night * Math.max(L.lamps, dark);
      H.in.to.value.copy(H.cabin.matrixWorld).invert(); laBakedLight(H.in.room, [d * (1 + 0.10 * k), d * (1 - 0.10 * k), d * (1 - 0.28 * k)], [n, n, n]); if (H.in.glow) H.in.glow.color.set(0xffd9a6).multiplyScalar(0.9 + 0.1 * dark);
    }

// Light that a lamp throws on what is beside it: soft pictures laid over the surface (no light of its own in the scene, so nothing is slower).
// On the pad, by night, the blue under the sills, the head lamps' beam and the cabin's glow at the door
function laHeliWash(quads, color, soft) {
      const P = [], U = [], I = []; quads.forEach((q, i) => { q.forEach(p => P.push(...p)); U.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
      const t = laHeliCanvas(64, 64, (x, w, h) => { const d = x.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = i / 63 * 2 - 1, v = j / 63 * 2 - 1, k = soft ? Math.pow(Math.max(0, 1 - Math.hypot(u, v)), 1.6) : Math.pow(j / 63, 2.2); d.data.set([255 * k, 255 * k, 255 * k, 255], (j * w + i) * 4); } x.putImageData(d, 0, 0); }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      const m = new THREE.MeshBasicMaterial({ color, map: t, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m.userData = { finish: 'heli', keepLook: true };
      const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = false; o.renderOrder = 2; return o;
    }

// --- On the penthouse's pad ---------------------------------------------------------------------------------------------------------------
const LA_HELI_PAD = { x: 21.3, y: 11.6, z: 9.4, yaw: Math.PI };   // (the pad's middle in the penthouse's frame, metres; its nose to the west, its door to the south, where the stair comes up)
// Units from the lens: the whole model inside `on`, the cabin's things inside `cabin`. The models bring two sets of triangles over the same corners (tools/blender/la-helicopter/lod.mjs): the coarser
// lies at most `slack` metres off the finer, and is taken once that is under `px` of a real pixel on this screen, never closer than `fine`
const LA_HELI_NEAR = { on: 84, off: 92, cabin: 46, fine: 14, slack: 0.008, px: 0.8 };
function laHeliFineTo() { const h = renderer.domElement.height || 1080; return Math.max(LA_HELI_NEAR.fine, laM(LA_HELI_NEAR.slack) * h / (2 * Math.tan(camera.fov * Math.PI / 360)) / LA_HELI_NEAR.px); }
// fine: true, false, or 'in': the lens is in the cabin and only what shows from there is drawn (tools/blender/la-helicopter/unseen.mjs sorted the triangles so). The cabin's things seen from outside, through dark glass, are fewer too; 'open': the coarser ones, but the door stands open
function laHeliFine(roots, fine) { for (const r of roots) r.traverse(o => { const n = o.isMesh && o.userData.near; if (!n) return; if (fine && fine !== 'open') o.geometry.setDrawRange(0, fine === 'in' ? o.userData.seen ?? n : n); else o.geometry.setDrawRange(n, (fine === 'open' ? null : o.userData.peek) ?? (o.userData.drawn ?? o.geometry.index.count) - n); }); }
// Its shadow is always thrown by the coarser triangles, all that show from anywhere outside: whole from every place of the lens (what is drawn for a lens in the cabin has holes the sun would come in by), and fewer
function laHeliThrow(root) {
      root.traverse(o => { const U = o.userData; if (!o.isMesh || !o.castShadow || !U.near) return; const d = o.geometry.drawRange; let a, c; o.onBeforeShadow = () => { a = d.start; c = d.count; d.start = U.near; d.count = (U.drawn ?? o.geometry.index.count) - U.near; }; o.onAfterShadow = () => { d.start = a; d.count = c; }; });
    }
// (glasses, belts, screens, the bits of metal on a chair: each a drawing of its own; behind the shut dark glass, from a few steps off, nobody can make them out)
const LA_HELI_SMALL = /^(belt|belt_open|flute|book|book_cover|book_leaf)__|^cabin__(display|clear|wine)$|^(chair_back|aftdoor)__metal$/;
const LA_HELI_ROOM = [[-0.92, 1.0, -1.05], [3.6, 2.72, 1.05]];   // (where the lens counts as in the cabin, metres of its own; a little inside of unseen.mjs ROOM)
function laHeliInside(H) { if (H.door > 0) return false; const q = H.near.worldToLocal((H.lens || (H.lens = new THREE.Vector3())).copy(camera.position)), [a, b] = LA_HELI_ROOM; return q.x > a[0] && q.x < b[0] && q.y > a[1] && q.y < b[1] && q.z > a[2] && q.z < b[2]; }
// The parts that move, by their names in the models: near ones and the far model's
function laHeliNodes(root) { const N = {}; root.traverse(o => { if (!o.isMesh && o.name && !N[o.name]) N[o.name] = o; }); return N; }
function laHeliBuild(W, floorY) {
      const K = LA_HELI_KIT.parts;
      if (!K || W.heli) return null;
      const g = new THREE.Group(), body = new THREE.Group(), near = new THREE.Group(), P = LA_HELI_PAD, at = laPhXZ(P.x, P.z);
      g.name = 'la-heli'; body.name = 'la-heli-body'; g.userData.laKeep = true; body.rotation.order = 'YZX';
      const outside = laHeliDress(laHeliJoin(K.outside), W), cabin = K.cabin, within = laHeliCabin(cabin, W), far = laHeliFar(K.far);
      // (the body throws the shadow for what is inside it and for its own small parts)
      outside.traverse(o => { if (o.isMesh && o.parent.name !== 'shade' && !(/^(body|door)$/.test(o.parent.name) ? o.userData.one === 'skin' : /^(blade|gear|wheel|tie|step)_|^(rotor|fan|step|rings)$/.test(o.parent.name))) o.castShadow = false; });
      // (its skin is drawn before anything else, then its trim, then the cabin, then the world: what lies behind it is not worked out for nothing. The same picture)
      const first = (r, k) => r.traverse(o => { if (o.isMesh && !o.material.transparent) o.renderOrder = o.userData.one === 'skin' ? -4 : k; }); first(outside, -3); first(cabin, -2);
      const words = laHeliWords(outside);
      // (chosen here, and told so: updateShadowCasters, js/realism.js, otherwise lets every part of it throw one again, the whole cabin and all the trim a second time in each frame. The dark glass throws one too, and the door's lining for the door)
      for (const r of [outside, cabin, far]) r.traverse(o => { if (!o.isMesh) return; if (/smoked/.test(o.name) || /^door_in/.test(o.parent.name)) o.castShadow = true; o.userData.castLocked = true; });
      near.add(outside, cabin); near.scale.setScalar(LA_U); far.scale.setScalar(LA_U); body.add(near, far); g.add(body); W.group.add(g);
      const C_ = laHeliNodes(cabin);
      const N = laHeliNodes(outside), C = C_, home = { x: at.x, y: floorY + laM(P.y), z: at.z, yaw: P.yaw };
      if (C_.book) for (const k of ['book_cover', 'book_leaf']) { C_[k].position.sub(C_.book.position); C_.book.add(C_[k]); }      // (his book opens about its back)
      const small = []; cabin.traverse(o => { if (o.isMesh && LA_HELI_SMALL.test(o.name)) small.push(o); });
      const H = { words, small, in: within, g, body, near, far, outside, cabin, N, C, home, at: { ...home, pitch: 0, roll: 0 }, door: 0, gear: 1, rpm: 0, spin: 1.288, lean: 0, belted: false, tied: 1, flying: false, aboard: false, blades: [], blur: laHeliLit(Object.assign(laHeliOne('one').clone(), { userData: laHeliOne('one').userData }), true) };
      // (the rings are the deck's: they stay when it flies)
      const rings = new THREE.Group(); rings.name = 'la-heli-rings'; rings.scale.setScalar(LA_U); rings.position.set(home.x, home.y, home.z); rings.rotation.y = home.yaw; rings.add(N.rings); for (let i = 1; i < 5; i++) rings.add(N['tie_' + i]); W.group.add(rings); H.rings = rings;
      // the turning blades: they thin out as they get fast, and the swept disc shows
      for (let i = 1; i < 6; i++) { const b = N['blade_' + i]; b.rotation.reorder('YZX'); b.userData.yaw = b.rotation.y; H.blades.push(b); b.traverse(o => { if (o.isMesh) o.material = H.blur; }); }
      H.disc = laHeliDisc(LA_HELI.rotor, 1.0, 0.17); H.disc.position.set(0, laM(LA_HELI.disc + 0.02), 0); H.disc.rotation.x = -Math.PI / 2; H.disc.scale.setScalar(LA_U); body.add(H.disc);
      const fan = N.fan.position; H.fanDisc = laHeliDisc(0.82, 0.2, 0.3, 0xc79a4a); H.fanDisc.position.set(laM(fan.x), laM(fan.y), 0); H.fanDisc.scale.setScalar(LA_U); body.add(H.fanDisc);
      // (the door's lining is lit with the cabin; the plain one shows when the cabin's things do not)
      if (C.door_in) { C.door_in.position.set(0, 0, 0); N.door.add(C.door_in); H.lining = N.door.children.find(o => o.isMesh && o.userData.one === 'hide'); if (H.lining) H.lining.userData.alone = true; }
      const pool = (x, z, a, b) => [[x - a, 0.03, z - b], [x + a, 0.03, z - b], [x + a, 0.03, z + b], [x - a, 0.03, z + b]];
      H.pools = [laHeliWash([pool(3.0, -1.55, 1.5, 0.9), pool(3.0, 1.55, 1.5, 0.9), pool(-0.6, -1.7, 1.5, 0.9), pool(-0.6, 1.7, 1.5, 0.9), pool(5.0, 0, 0.9, 0.9)], 0x2f55ff, true), laHeliWash([pool(7.4, 0, 1.9, 1.7)], 0xdfe8ff, true), laHeliWash([pool(0.7, -2.9, 1.9, 1.7)], 0xffb45e, true)];
      H.pools.push(laHeliWash(LA_HELI_FLOODS.map(([x, , z]) => pool(x * 0.8, z * 0.8, 1.9, 1.7)), 0xffe9c6, true));
      H.pools.forEach(o => { o.name = 'la-heli-pool'; rings.add(o); });
      const lampAt = (i, q) => { const p = laHeliWorld(H, ...q), v = LA_HELI_FLOOD.at.value[i]; v.x = p.x; v.y = p.y; v.z = p.z; };
      LA_HELI_FLOODS.forEach((q, i) => { lampAt(i, q); const p = laHeliWorld(H, q[0] * 0.62, 1.35, 0), v = LA_HELI_FLOOD.at.value[i]; LA_HELI_FLOOD.aim.value[i].set(p.x - v.x, p.y - v.y, p.z - v.z).normalize(); }); H.lampAt = lampAt;
      (W.nightMats = W.nightMats || []).push({ mat: LA_HELI_NOW.night, on: 1, day: 0, prop: 'value' });
      W.heli = H; laHeliPose(H);
      // (standing, gear up in the air, rotor still, rotor at full speed, straps on: each is put together as it then stands)
      const moving = Object.keys(N).filter(k => /^(gear|wheel|lid|strut|rod|step|door)/.test(k)), nodes = k => k.map(n => N[n]), R = H.rest = { still: { pad: laHeliRest(outside, nodes(moving)) }, rotor: { slack: laHeliRest(N.rotor, [N.rotor, ...H.blades]) }, deck: { tied: laHeliRest(N.rings.parent, [N.rings, ...nodes([1, 2, 3, 4].map(i => 'tie_' + i))]) } };
      const was = { gear: H.gear, rpm: H.rpm, flying: H.flying }; H.rest = null; Object.assign(H, { gear: 0, rpm: 1, flying: true }); laHeliPose(H);
      R.still.air = laHeliRest(outside, nodes(moving.filter(k => !/^(gear|wheel)/.test(k)))); R.still.air.all.push(...R.still.pad.all.filter(o => !R.still.air.all.includes(o)));   // (the folded legs are behind their lids)
      R.rotor.fast = laHeliRest(N.rotor, H.blades, H.blur); Object.assign(H, was); H.rest = R; H.restAs = {}; laHeliPose(H);   // (the far one stands high over the streets: from below its deck its shadow cannot be seen, laHeliTick)
      laOnLayers(g); laOnLayers(rings); laHeliThrow(g); laHeliThrow(rings); laHeliFine([outside, cabin, rings], (H.fine = true));
      W.ticks.push((t, dt) => laHeliTick(W, H, t, Math.min(0.1, dt || 0)));
      return H;
    }
// What a fast rotor looks like: a faint disc, a little darker where the blades are widest
function laHeliDisc(R, r, k, color = 0x1a1d22) {
      const t = laHeliCanvas(256, 256, x => { const g = x.createRadialGradient(128, 128, 128 * r / R, 128, 128, 127); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.9, 'rgba(255,255,255,.62)'); g.addColorStop(0.985, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(128, 128, 127, 0, 7); x.arc(128, 128, 128 * r / R, 0, 7, true); x.fill(); });
      const m = new THREE.MeshBasicMaterial({ color, map: t, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }); m.userData = { finish: 'heli', keepLook: true, most: k };
      const o = new THREE.Mesh(new THREE.CircleGeometry(R, 48), m); o.name = 'la-heli-disc'; o.castShadow = o.receiveShadow = false; o.visible = false; o.renderOrder = 3; return o;
    }
function laHeliResting(H) {
      if (!H.rest) return; const as = { still: H.door > 0 ? '' : H.gear === 1 ? 'pad' : H.gear === 0 ? 'air' : '', rotor: !(H.rpm > 0) ? 'slack' : H.flying && H.rpm * 1.6 >= 1 ? 'fast' : '', deck: H.tied === 1 && H.near.visible ? 'tied' : '' };
      for (const k in as) { if (as[k] === H.restAs[k]) continue; H.restAs[k] = as[k]; const L = Object.values(H.rest[k]), now = H.rest[k][as[k]]; for (const q of L) { for (const o of q.all) o.visible = true; for (const m of q.made) m.visible = q === now; } if (now) for (const o of now.all) o.visible = false; }
    }
const laHeliEase = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
// Everything that moves, from the few numbers that say how it stands
function laHeliPose(H) {
      const S = LA_HELI, N = H.N, C = H.C, A = H.at;
      H.g.position.set(A.x, A.y, A.z); H.body.rotation.set(A.roll, A.yaw, A.pitch);
      // the door swings up in the first half, then the treads slide out and swing down (and the other way round)
      const d = laHeliEase(H.door / 0.6), out = laHeliEase((H.door - 0.45) / 0.3), arm = laHeliEase((H.door - 0.7) / 0.3) * S.step.down;
      N.door.rotation.x = S.hinge * d; const cs = Math.cos(S.hinge * d), sn = Math.sin(S.hinge * d), T = S.strut, ty = T.at[0] + T.door[0] * cs - T.door[1] * sn - T.on[0], tz = T.at[1] + T.door[0] * sn + T.door[1] * cs - T.on[1];
      for (const i of [1, 2]) { N['strut_' + i].rotation.x = Math.atan2(-tz, -ty); N['rod_' + i].position.y = -Math.hypot(ty, tz); }
      N.step.position.z = -1.10 - S.step.out * out; N.step_arm.rotation.x = arm;
      N.step_low.position.set(0, -0.016 - 0.034 * Math.cos(arm) - S.step.arm * Math.sin(arm), -0.15 + S.step.arm * Math.cos(arm));
      { const M = N;
        // (the lids open in the first fifth, then the legs move; the main bays close again round their legs, the nose's stays open while its leg is down)
        const leg = laHeliEase((1 - H.gear) / 0.8), up = laHeliEase(H.gear / 0.18), part = up * laHeliEase((1 - H.gear) / 0.14);
        M.gear_nose.rotation.z = -S.gear.nose * leg; for (const k of ['left', 'right']) { const w = M['wheel_' + k]; if (w.userData.rest === undefined) w.userData.rest = w.position.y; w.position.y = w.userData.rest + S.gear.main * leg; const l = M['gear_' + k]; if (l.userData.rest === undefined) l.userData.rest = l.position.y; l.position.y = l.userData.rest + S.gear.leg * leg; }
        if (M.lid_nose_left) { M.lid_nose_left.rotation.x = S.gear.flat * up; M.lid_nose_right.rotation.x = -S.gear.flat * up; for (const [k, q] of [['left', 1], ['right', -1]]) { M['lid_' + k + '_in'].rotation.x = -q * S.gear.lid * part; M['lid_' + k + '_out'].rotation.x = q * S.gear.lid * part; } }
        M.rotor.rotation.y = H.spin; M.fan.rotation.z = H.spin * 3.7;
      }
      // (slack blades hang a little, turning ones stand out and up)
      laHeliResting(H);
      const cone = -0.022 + 0.047 * Math.min(1, H.rpm * 1.6) + (H.flying ? 0.012 : 0);
      for (const b of H.blades) b.rotation.z = cone;
      const fast = laHeliEase((H.rpm - 0.35) / 0.4);
      { const m = H.blur, see = fast > 0.01; if (m.transparent !== see) { m.transparent = see; m.needsUpdate = true; } m.opacity = 1 - 0.72 * fast; }
      for (const o of [H.disc, H.fanDisc]) { o.visible = fast > 0.02; o.material.opacity = o.material.userData.most * fast; }
      for (let i = 1; i < 5; i++) { const q = N['tie_' + i]; q.visible = H.tied > 0.02; q.scale.x = Math.max(0.02, H.tied); } C.belt.visible = H.belted; C.belt_open.visible = !H.belted; C.chair_back.rotation.z = THREE.MathUtils.degToRad(13) + H.lean;
    }
// Full speed is 5.2 turns a second in the real one; eased up over its own twelve seconds and down again (js/lahelitrip.js says when)
// Metal takes the colour of the sun whole, and gold under a low sun turned a hard orange: a part of that is taken back, as the eye does
function laHeliGold() {
      if (typeof sunLight === 'undefined' || !sunLight) return;
      const c = sunLight.color, top = Math.max(c.r, c.g, c.b, 1e-3), f = [c.r, c.g, c.b].map(v => 1 / (0.76 + 0.24 * v / top)), l = 0.3 * f[0] + 0.55 * f[1] + 0.15 * f[2];
      LA_HELI_NOW.gold.value.setRGB(f[0] / l, f[1] / l, f[2] / l);
    }
// What reaches its shaded planes: the sky's own light, and off the deck (in the air off the city far below, a little)
function laHeliFill(air) {
      if (typeof SKY_STATE === 'undefined') return;
      const S = SKY_STATE, d = Math.min(1, S.day) * (1 - S.night), k = S.dusk * (1 - S.night), N = LA_HELI_NOW, b = air ? 0.35 : 1;
      N.sky.value.setRGB(0.33 * d + 0.20 * k + 0.008, 0.38 * d + 0.14 * k + 0.010, 0.44 * d + 0.15 * k + 0.016); N.pad.value.setRGB((0.62 * d + 0.20 * k) * b + 0.008, (0.59 * d + 0.13 * k) * b + 0.008, (0.54 * d + 0.10 * k) * b + 0.010); if (S.sunDir) { const l = Math.hypot(S.sunDir.x, S.sunDir.z) || 1; N.sun.value.set(S.sunDir.x / l, 0, S.sunDir.z / l); }
    }
const LA_HELI_LAMP = [22, 9, 4.3];   // (by day, by night: by day against the sun outside; how far it reaches, units: not through the floor to the pad)
const LA_HELI_TURN = 2 * Math.PI * 5.2;
function laHeliTick(W, H, t, dt) {
      if (H.rpm > 0) H.spin = (H.spin + H.rpm * LA_HELI_TURN * dt) % (Math.PI * 200);
      // (LA's one lamp for rooms hangs in his cabin while he is in it)
      const L = W.roomLight, dark = typeof skyDarkness === 'function' ? skyDarkness() : 0, mine = !H.lit || Math.abs(L.intensity - H.lampSet) < 1e-3;
      if (L && (H.aboard || (H.cabin.visible && H.near.visible && mine && (H.lit || L.intensity < 0.01)))) { const q = laHeliWorld(H, 0.9, 2.45, 0); L.position.set(q.x - LA_ORIGIN.x, q.y, q.z); if (!H.lit) { H.lampFar = L.distance; L.distance = LA_HELI_LAMP[2]; } H.lampSet = L.intensity = LA_HELI_LAMP[0] + (LA_HELI_LAMP[1] - LA_HELI_LAMP[0]) * dark; H.lit = true; } else if (H.lit && L) { if (mine) L.intensity = 0; L.distance = H.lampFar; H.lit = false; }
      // (the landing lights on the legs: lit in the air while the gear is down, by day too; on the pad only by night)
      LA_HELI_NOW.landing.value = H.gear < 0.9 ? 0 : H.flying ? 1.5 : 1.2 * dark;
      const down = H.flying || H.at.y > H.home.y + 0.2 ? 0 : dark; H.pools.forEach((o, i) => { o.visible = down > 0.05; o.material.opacity = down * [0.6, 0.5, 0.55 * H.door, 0.42][i]; });
      LA_HELI_FLOOD.k.value = dark > 0.05 ? dark : 0; if (dark > 0.05) LA_HELI_OWN.forEach((q, i) => H.lampAt(i + 4, q));   // (they stay behind when it flies: their light falls off with the way)
      laHeliGold(); laHeliFill(H.flying); LA_HELI_NOW.side.value.set(Math.sin(H.at.yaw), 0, Math.cos(H.at.yaw));
      const p = H.wp || (H.wp = new THREE.Vector3()); H.g.getWorldPosition(p);
      const c = camera.position.distanceTo(p), on = H.aboard || c < (H.near.visible ? LA_HELI_NEAR.off : LA_HELI_NEAR.on);
      if (on !== H.near.visible) { H.near.visible = on; laHeliResting(H); } H.far.visible = !on; { const cast = H.flying || camera.position.y > H.home.y; if (cast !== H.farCast) { H.farCast = cast; H.far.traverse(o => { if (o.isMesh) o.castShadow = cast; }); } } for (let i = 1; i < 5; i++) H.N['tie_' + i].visible = on && H.tied > 0.02; H.cabin.visible = H.aboard || c < LA_HELI_NEAR.cabin; if (H.lining) { H.N.door.getObjectByName('door_in').visible = H.cabin.visible; H.lining.visible = !H.cabin.visible; }
      if (H.cabin.visible && on) { if (!laPictures.on) laPicturesOn(); laHeliCabinLight(H, dark); }
      const fine = laHeliInside(H) ? 'in' : c < laHeliFineTo() * (H.fine ? 1.06 : 1); if (fine !== H.fine) { laHeliFine([H.outside, H.rings], (H.fine = fine)); if (H.words) H.words.visible = !!fine; }
      const within = fine === 'in' ? 'in' : c < 6 || (fine && H.door > 0) ? true : H.door > 0 && 'open'; if (within !== H.within) { laHeliFine([H.cabin], (H.within = within)); H.small.forEach(o => { o.visible = !!within; }); }   // (behind the closed dark glass the cabin is only guessed: its coarser triangles do)
      if (H.rpm > 0 || H.moved !== false) { laHeliPose(H); H.moved = H.rpm > 0 || H.flying; }
    }
