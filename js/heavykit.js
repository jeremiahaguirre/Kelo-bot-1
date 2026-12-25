// Kelo-bot-1 — js/heavykit.js
// Loaded after roadworks.js, before heavymodels.js. A small kit for building heavy machines in code to a
// modern stylized-realistic standard (js/heavymodels.js uses it for the dozer, grader, excavator and dump
// truck):
//   - parts are authored in METRES and placed at the town's 1.6 units a metre (HV_U), so the machines have
//     their real size next to Kelo-1;
//   - rounded boxes (bevelled edges), bevelled extrusions of side profiles, lathe-turned tyres with tread
//     lugs, track chains laid round their idlers and sprocket, hydraulic rams that follow the parts they join;
//   - every static part of a body is merged per material (hvParts().build), so a machine costs a handful
//     of draw calls; moving parts (blade, boom, bed, wheels) are separate groups built the same way;
//   - materials are physically based: painted metal with a clear coat, dirt that builds up low on the
//     machine and on upward faces, worn paint on the edges (a shader patch over a small noise texture, no
//     UVs needed), rubber, chrome, glass, lamps; decals and grilles come from one canvas atlas.
//   - Low (graphicsLevel 'fast') builds fewer segments, no tread lugs, no hoses, no clear coat.

const HV_U = 1.6;   // world units a metre (RW_UNITS_PER_M)
function hvLow() { return typeof graphicsLevel === 'string' && graphicsLevel === 'fast'; }

// --- Noise for the dirt and wear (tileable value noise in a data texture) ---------------------------
let hvNoiseTex = null;
function hvNoise() {
      if (hvNoiseTex) return hvNoiseTex;
      const N = 128, data = new Uint8Array(N * N * 4);
      let seed = 1234567;
      const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      const grids = [4, 8, 16, 32].map(g => { const a = []; for (let i = 0; i < g * g; i++) a.push(rnd()); return { g, a }; });
      const val = (G, x, y) => {
        const g = G.g, fx = x * g, fy = y * g, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
        const s = t => t * t * (3 - 2 * t), A = (i, j) => G.a[((j % g + g) % g) * g + ((i % g + g) % g)];
        const a = A(ix, iy) + (A(ix + 1, iy) - A(ix, iy)) * s(tx), b = A(ix, iy + 1) + (A(ix + 1, iy + 1) - A(ix, iy + 1)) * s(tx);
        return a + (b - a) * s(ty);
      };
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const u = x / N, v = y / N;
        const lo = val(grids[0], u, v) * 0.55 + val(grids[1], u, v) * 0.3 + val(grids[2], u, v) * 0.15;
        const hi = val(grids[2], u + 0.31, v + 0.17) * 0.5 + val(grids[3], u, v) * 0.5;
        const i = (y * N + x) * 4;
        data[i] = Math.round(lo * 255); data[i + 1] = Math.round(hi * 255); data[i + 2] = Math.round(rnd() * 255); data[i + 3] = 255;
      }
      const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.magFilter = THREE.LinearFilter;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.generateMipmaps = true;
      t.colorSpace = THREE.NoColorSpace;
      t.needsUpdate = true;
      hvNoiseTex = t;
      return t;
    }

// The grime patch: dirt low on the machine (below `top` units in the part's own space) and on upward
// faces, worn paint on rounded edges, a slight mottle; the dirt is matte and takes the clear coat off.
function hvGrime(mat, o = {}) {
      if (mat.userData.floor) return mat; // (a floor has its own dirt and wear, and its boards are drawn in its shader: js/floors.js)
      const U = {
        hvNoise: { value: hvNoise() }, hvDirt: { value: new THREE.Color(o.dirtColor || 0x6e5a44) },
        hvAmt: { value: o.dirt === undefined ? 0.8 : o.dirt }, hvTop: { value: o.top || 2.2 },
        hvWear: { value: o.wear === undefined ? 0.8 : o.wear }, hvWearCol: { value: new THREE.Color(o.wearColor || 0x8a8580) },
        hvScale: { value: o.scale || 0.42 }, hvMottle: { value: o.mottle === undefined ? 0.16 : o.mottle }
      };
      mat.userData.hv = U;
      mat.onBeforeCompile = shader => {
        Object.assign(shader.uniforms, U);
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vHvP;\nvarying vec3 vHvN;')
          .replace('#include <begin_vertex>', o.world
            // (buildings: heights from the ground, whatever each wall panel's own origin is)
            ? '#include <begin_vertex>\nvHvP = (modelMatrix * vec4(position, 1.0)).xyz;\nvHvN = normalize(mat3(modelMatrix) * normal);'
            : '#include <begin_vertex>\nvHvP = position;\nvHvN = normal;');
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', `#include <common>
varying vec3 vHvP;
varying vec3 vHvN;
uniform sampler2D hvNoise;
uniform vec3 hvDirt;
uniform vec3 hvWearCol;
uniform float hvAmt, hvTop, hvWear, hvScale, hvMottle;`)
          .replace('#include <color_fragment>', `#include <color_fragment>
vec3 hvNn = normalize(vHvN);
vec3 hvB = abs(hvNn);
float hvEdge = 1.0 - max(max(hvB.x, hvB.y), hvB.z);
hvB /= (hvB.x + hvB.y + hvB.z);
vec3 hvQ = vHvP * hvScale;
vec4 hvTx = texture2D(hvNoise, hvQ.yz) * hvB.x + texture2D(hvNoise, hvQ.xz) * hvB.y + texture2D(hvNoise, hvQ.xy) * hvB.z;
float hvN = hvTx.r, hvN2 = hvTx.g;
float hvD = clamp((hvTop - vHvP.y) / hvTop, 0.0, 1.0);
hvD = smoothstep(0.35, 0.95, hvD + (hvN - 0.5) * 0.9) * hvAmt;
hvD = max(hvD, smoothstep(0.55, 0.95, hvNn.y) * smoothstep(0.5, 0.78, hvN) * hvAmt * 0.5);
float hvW = smoothstep(0.17, 0.3, hvEdge) * smoothstep(0.42, 0.62, hvN2) * hvWear;
diffuseColor.rgb *= 1.0 - hvMottle * 0.5 + hvMottle * hvN;
diffuseColor.rgb = mix(diffuseColor.rgb, keloToLinear(hvWearCol), hvW);
diffuseColor.rgb = mix(diffuseColor.rgb, keloToLinear(hvDirt) * (0.75 + 0.5 * hvN2), hvD);`)
          .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = clamp(roughnessFactor + hvD * 0.55 + hvW * 0.15 + (hvN - 0.5) * 0.12, 0.04, 1.0);`)
          .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
metalnessFactor = mix(mix(metalnessFactor, 0.85, hvW), 0.0, hvD);`)
          .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
#ifdef USE_CLEARCOAT
material.clearcoat *= 1.0 - min(1.0, hvD * 1.6 + hvW);
#endif`);
      };
      if (!o.world) mat.userData.hvOwn = mat.onBeforeCompile;   // (measured on the thing itself, wherever it stands: js/twins.js)
      mat.customProgramCacheKey = () => 'hvGrime' + (mat.isMeshPhysicalMaterial ? 'P' : 'S') + (o.world ? 'W' : '');
      return mat;
    }

// --- Materials (cached per key and level) -----------------------------------------------------------
const hvMats = {};
function hvMat(key) {
      const low = hvLow(), k = key + (low ? ':low' : '');
      if (hvMats[k]) return hvMats[k];
      const [mk, topS] = key.split('@');
      const [kind, arg] = mk.split(':');
      const col = arg ? parseInt(arg, 16) : null;
      const S = p => new THREE.MeshStandardMaterial(p);
      let m;
      switch (kind) {
        case 'paint':     // painted body panels: clear-coated paint, dirty low down, worn edges
          m = low ? S({ color: col, roughness: 0.42, metalness: 0.15 })
            : new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.42, metalness: 0.15, clearcoat: 0.6, clearcoatRoughness: 0.18 });
          hvGrime(m, { top: 2.4, dirt: 0.5, wear: 0.8 });
          break;
        case 'paintc':    // clean paint high on the machine (cab roof, hood top)
          m = low ? S({ color: col, roughness: 0.4, metalness: 0.15 })
            : new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.4, metalness: 0.15, clearcoat: 0.7, clearcoatRoughness: 0.15 });
          hvGrime(m, { top: 1.2, dirt: 0.3, wear: 0.5 });
          break;
        case 'steel':     // dark frame steel, undercarriage
          m = hvGrime(S({ color: col || 0x2c2e33, roughness: 0.55, metalness: 0.55 }), { top: 2.0, dirt: 0.6, wear: 0.8, wearColor: 0x9a968f });
          break;
        case 'iron':      // bare worn steel: cutting edges, track shoes, teeth
          m = hvGrime(S({ color: col || 0x55575c, roughness: 0.48, metalness: 0.85 }), { top: 1.6, dirt: 0.55, wear: 1, wearColor: 0xb8b6b0, dirtColor: 0x5e4c38 });
          break;
        case 'chrome':    // hydraulic rods, stacks, trim
          m = S({ color: col || 0xe9edf1, roughness: 0.12, metalness: 1 });
          break;
        case 'alu':       // brushed aluminium (fuel tanks, step plates): satin (brighter, the sun lay on a round tank as a white bar that glowed over the ground, on High)
          m = S({ color: col || 0xc9ced4, roughness: 0.6, metalness: 0.9 }); m.userData.madeOf = 'aluminium';
          break;
        case 'rubber':    // tyres and hoses
          m = hvGrime(S({ color: col || 0x1b1c1f, roughness: 0.9, metalness: 0 }), { top: 1.0, dirt: 0.45, wear: 0, dirtColor: 0x73604a, mottle: 0.25 });
          break;
        case 'black':     // plastic trim, seals, grab handles
          m = S({ color: col || 0x16171a, roughness: 0.6, metalness: 0.05 });
          break;
        case 'seat':
          m = S({ color: col || 0x2a2d33, roughness: 0.95, metalness: 0 });
          break;
        case 'interior':  // the cab's inner panels
          m = S({ color: col || 0x3b3f46, roughness: 0.8, metalness: 0.05 });
          break;
        case 'glass':
          m = S({ color: 0xffffff, map: hvGlassDirt(), roughness: 0.05, metalness: 0.1, transparent: true, opacity: 1, envMapIntensity: 1.8, side: THREE.DoubleSide, depthWrite: false });
          break;
        case 'mirror':
          m = S({ color: 0xdfe6ec, roughness: 0.03, metalness: 1 });
          break;
        case 'lamp':      // a lit lens
          m = S({ color: col || 0xfff6dc, roughness: 0.15, metalness: 0, emissive: col || 0xfff2cc, emissiveIntensity: 1.1 });
          break;
        case 'lens':      // an unlit lens with a reflector behind it
          m = S({ color: col || 0xeef2f5, roughness: 0.08, metalness: 0.6, emissive: col || 0xffffff, emissiveIntensity: 0.18 });
          break;
        case 'atlas':     // grilles, hazard stripes, tread plate from the atlas
          m = hvGrime(S({ map: hvAtlas(), roughness: 0.6, metalness: 0.3 }), { top: 2.2, dirt: 0.6, wear: 0.3 });
          break;
        case 'decal':     // lettering and labels from the atlas, on top of the paint
          m = S({ map: hvAtlas(), roughness: 0.45, metalness: 0.1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
          break;
        default:
          m = S({ color: col === null ? 0xffffff : col, roughness: 0.5 });
      }
      if (topS && m.userData.hv) m.userData.hv.hvTop.value = +topS;
      m.name = 'hv-' + key;
      hvMats[k] = m;
      return m;
    }

// Cab glass: a faint blue-grey tint, dust thicker toward the bottom and the corners, a cleaner arc where the
// wiper sweeps (alpha carries the tint and the dirt; the material's opacity is 1)
let hvGlassTex = null;
function hvGlassDirt() {
      if (hvGlassTex) return hvGlassTex;
      const N = 256, c = document.createElement('canvas'); c.width = c.height = N;
      const g = c.getContext('2d');
      g.fillStyle = 'rgba(150,175,192,0.2)'; g.fillRect(0, 0, N, N);
      let seed = 99; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      for (let i = 0; i < 1400; i++) {
        const x = rnd() * N, y = rnd() * N, edge = Math.max(y / N, Math.abs(x / N - 0.5) * 1.6), a = 0.05 + 0.25 * Math.pow(edge, 2.5) * rnd();
        g.fillStyle = `rgba(120,100,78,${a.toFixed(3)})`; g.beginPath(); g.arc(x, y, 1 + rnd() * 4 * edge, 0, Math.PI * 2); g.fill();
      }
      const grad = g.createLinearGradient(0, N * 0.72, 0, N); grad.addColorStop(0, 'rgba(110,92,70,0)'); grad.addColorStop(1, 'rgba(110,92,70,0.45)');
      g.fillStyle = grad; g.fillRect(0, 0, N, N);
      g.globalCompositeOperation = 'destination-out'; g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = N * 0.3;
      g.beginPath(); g.arc(N * 0.5, N * 1.02, N * 0.55, Math.PI * 1.12, Math.PI * 1.88); g.stroke();
      g.globalCompositeOperation = 'source-over';
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      hvGlassTex = t;
      return t;
    }

// --- The decal atlas: hazard stripes, grilles, tread plate, lettering, labels, reflective tape ---------
const HV_ATLAS = {
  hazard: [0, 0, 512, 128], grille: [512, 0, 256, 256], tread: [768, 0, 256, 256],
  logo: [0, 128, 512, 128], reflect: [0, 256, 512, 64], warn: [0, 320, 128, 128], placard: [128, 320, 256, 128],
  louvre: [512, 256, 256, 256], vent: [768, 256, 256, 256],
  KD5: [0, 448, 256, 96], KG140: [256, 448, 256, 96], KX308: [512, 512, 256, 96], KT12: [768, 512, 256, 96],
  stripe: [0, 544, 512, 48], dark: [384, 320, 64, 64]
};
let hvAtlasTex = null;
function hvAtlas() {
      if (hvAtlasTex) return hvAtlasTex;
      const c = document.createElement('canvas');
      c.width = 1024; c.height = 1024;
      const g = c.getContext('2d');
      const R = HV_ATLAS;
      // hazard stripes (yellow/black at 45°), a little worn
      { const [x, y, w, h] = R.hazard; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = '#f2b705'; g.fillRect(x, y, w, h); g.fillStyle = '#141414'; for (let i = -h; i < w; i += 64) { g.beginPath(); g.moveTo(x + i, y + h); g.lineTo(x + i + 32, y + h); g.lineTo(x + i + 32 + h, y); g.lineTo(x + i + h, y); g.fill(); } g.globalAlpha = 0.18; for (let i = 0; i < 300; i++) { g.fillStyle = i % 2 ? '#fff' : '#5a4630'; g.fillRect(x + Math.random() * w, y + Math.random() * h, 1 + Math.random() * 6, 1 + Math.random() * 2); } g.restore(); }
      // grille: a dark frame with horizontal slots that catch light on their lower lip
      const slots = (x, y, w, h, n, vert) => { g.fillStyle = '#4a4d52'; g.fillRect(x, y, w, h); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; if (vert) { const xx = x + 10 + t * (w - 20); g.fillStyle = '#0a0a0b'; g.fillRect(xx - 6, y + 12, 9, h - 24); g.fillStyle = '#8a8d92'; g.fillRect(xx + 4, y + 12, 2, h - 24); } else { const yy = y + 10 + t * (h - 20); g.fillStyle = '#0a0a0b'; g.fillRect(x + 12, yy - 6, w - 24, 9); g.fillStyle = '#8a8d92'; g.fillRect(x + 12, yy + 4, w - 24, 2); } } g.strokeStyle = '#3c3f45'; g.lineWidth = 6; g.strokeRect(x + 3, y + 3, w - 6, h - 6); };
      slots(...R.grille, 14, false);
      slots(...R.louvre, 9, true);
      // perforated vent
      { const [x, y, w, h] = R.vent; g.fillStyle = '#2b2d31'; g.fillRect(x, y, w, h); for (let j = 0; j < 14; j++) for (let i = 0; i < 14; i++) { g.fillStyle = '#050506'; g.beginPath(); g.arc(x + 12 + i * 17.5 + (j % 2) * 8, y + 12 + j * 17.5, 5.5, 0, Math.PI * 2); g.fill(); } }
      // diamond tread plate
      { const [x, y, w, h] = R.tread; g.fillStyle = '#7d8187'; g.fillRect(x, y, w, h); g.strokeStyle = '#a9adb2'; g.lineWidth = 4; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const cx = x + 16 + i * 32, cy = y + 16 + j * 32, a = (i + j) % 2 ? 0.6 : -0.6; g.beginPath(); g.moveTo(cx - Math.cos(a) * 9, cy - Math.sin(a) * 9); g.lineTo(cx + Math.cos(a) * 9, cy + Math.sin(a) * 9); g.stroke(); } }
      // lettering (transparent background)
      const text = (r, s, font, fill, stroke) => { const [x, y, w, h] = r; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.font = font; g.textAlign = 'left'; g.textBaseline = 'middle'; if (stroke) { g.lineWidth = 6; g.strokeStyle = stroke; g.strokeText(s, x + 8, y + h / 2); } g.fillStyle = fill; g.fillText(s, x + 8, y + h / 2); g.restore(); };
      { const [x, y, w, h] = R.logo; g.fillStyle = '#c81e1e'; g.fillRect(x + 8, y + 30, 20, h - 60); }
      text([R.logo[0] + 30, R.logo[1], R.logo[2] - 30, R.logo[3]], 'KELO', 'italic 900 92px Arial, sans-serif', '#111214');
      text(R.KD5, 'KD5', '900 70px Arial, sans-serif', '#111214');
      text(R.KG140, 'KG140', '900 70px Arial, sans-serif', '#111214');
      text(R.KX308, 'KX308', '900 70px Arial, sans-serif', '#111214');
      text(R.KT12, 'KT12', '900 70px Arial, sans-serif', '#f4f4f5');
      // a thin black pinstripe band
      { const [x, y, w, h] = R.stripe; g.fillStyle = '#111214'; g.fillRect(x, y + 14, w, 10); g.fillStyle = '#c81e1e'; g.fillRect(x, y + 30, w, 5); }
      // DOT conspicuity tape: red and white blocks
      { const [x, y, w, h] = R.reflect; for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f5f5f5' : '#d61f1f'; g.fillRect(x + i * w / 8, y, w / 8, h); } }
      // a warning triangle label and a white instruction placard
      { const [x, y, w, h] = R.warn; g.fillStyle = '#f2c200'; g.beginPath(); g.moveTo(x + w / 2, y + 8); g.lineTo(x + w - 8, y + h - 10); g.lineTo(x + 8, y + h - 10); g.closePath(); g.fill(); g.lineWidth = 7; g.strokeStyle = '#111'; g.stroke(); g.fillStyle = '#111'; g.font = '900 60px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!', x + w / 2, y + h / 2 + 12); }
      { const [x, y, w, h] = R.placard; g.fillStyle = '#f4f4f2'; g.fillRect(x + 4, y + 4, w - 8, h - 8); g.fillStyle = '#111'; g.fillRect(x + 4, y + 4, w - 8, 26); g.fillStyle = '#f2c200'; g.font = '900 20px Arial'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('WARNING', x + 14, y + 18); g.fillStyle = '#555'; for (let i = 0; i < 5; i++) g.fillRect(x + 14, y + 44 + i * 15, w - 30 - (i % 2) * 40, 6); }
      { const [x, y, w, h] = R.dark; g.fillStyle = '#0c0d0f'; g.fillRect(x, y, w, h); }
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      hvAtlasTex = t;
      return t;
    }
// Map a geometry's 0..1 uvs into one atlas region (repeat = how many times across)
function hvUV(geo, region, ru = 1, rv = 1) {
      const [x, y, w, h] = HV_ATLAS[region], uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        let u = uv.getX(i) * ru, v = uv.getY(i) * rv;
        u = u - Math.floor(u - 1e-6); v = v - Math.floor(v - 1e-6);   // (repeat is approximate: clamps to the tile)
        uv.setXY(i, (x + 2 + u * (w - 4)) / 1024, 1 - (y + 2 + (1 - v) * (h - 4)) / 1024);
      }
      uv.needsUpdate = true;
      return geo;
    }
// A flat decal quad (w x h metres) facing +z
function hvDecalGeo(w, h, region) { return hvUV(new THREE.PlaneGeometry(w, h), region); }

// --- Geometry (metres) ---------------------------------------------------------------------------
// A box with rounded edges and corners (radius r), like three's RoundedBoxGeometry
function hvRBox(w, h, d, r, segs) {
      const s = segs || (hvLow() || Math.min(w, h, d) < 0.22 ? 1 : 2), seg = s * 2 + 1;
      r = Math.max(0.0001, Math.min(r, w / 2, h / 2, d / 2) * 0.999);
      const g = new THREE.BoxGeometry(1, 1, 1, seg, seg, seg);
      const p = g.attributes.position, n = g.attributes.normal, half = [w / 2 - r, h / 2 - r, d / 2 - r];
      const v = [0, 0, 0], o = [0, 0, 0], ic = [0, 0, 0];
      for (let i = 0; i < p.count; i++) {
        v[0] = p.getX(i); v[1] = p.getY(i); v[2] = p.getZ(i);
        for (let a = 0; a < 3; a++) {
          const t = Math.round((v[a] + 0.5) * seg * 1000) / 1000;
          if (t <= s) { ic[a] = -half[a]; o[a] = -(1 - t / s); }
          else if (t >= seg - s) { ic[a] = half[a]; o[a] = (t - (seg - s)) / s; }
          else { ic[a] = -half[a] + (t - s) / (seg - 2 * s) * 2 * half[a]; o[a] = 0; }
        }
        const L = Math.hypot(o[0], o[1], o[2]) || 1;
        p.setXYZ(i, ic[0] + r * o[0] / L, ic[1] + r * o[1] / L, ic[2] + r * o[2] / L);
        n.setXYZ(i, o[0] / L, o[1] / L, o[2] / L);
      }
      return g;
    }
// A side profile [[x, y], ...] extruded `depth` along z (centred), with bevelled edges
function hvExt(points, depth, bevel = 0.03, holes) {
      const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
      if (holes) holes.forEach(h => shape.holes.push(h));
      const b = Math.min(bevel, depth / 2 - 0.001);
      const geo = new THREE.ExtrudeGeometry(shape, { depth: depth - 2 * b, bevelEnabled: b > 0.002, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: hvLow() ? 1 : 2, curveSegments: hvLow() ? 4 : 8 });
      geo.translate(0, 0, -(depth - 2 * b) / 2);
      return geo;
    }
// A profile [[x, y], ...] extruded along x instead (a cross-section in the z-y plane, z first)
function hvExtX(points, len, bevel = 0.03) {
      const g = hvExt(points, len, bevel);
      g.rotateY(-Math.PI / 2);
      return g;
    }
function hvCyl(rt, rb, h, seg, open) { return new THREE.CylinderGeometry(rt, rb, h, seg || (hvLow() ? 10 : 18), 1, !!open); }
// A cylinder from point a to point b ([x, y, z] metres), as a geometry already in place
function hvRodGeo(a, b, r, seg) {
      const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
      const g = hvCyl(r, r, d.length(), seg || (hvLow() ? 8 : 12));
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
      g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
      return g;
    }
// A bent tube (handrails, hoses) through points, as a geometry in place
function hvTubeGeo(points, r, smooth = true, seg) {
      const P = points.map(p => new THREE.Vector3(...p));
      const curve = smooth ? new THREE.CatmullRomCurve3(P, false, 'centripetal') : new THREE.CurvePath();
      if (!smooth) for (let i = 0; i < P.length - 1; i++) curve.add(new THREE.LineCurve3(P[i], P[i + 1]));
      const n = seg || Math.max(8, Math.round(P.length * (hvLow() ? 4 : 10)));
      return new THREE.TubeGeometry(curve, n, r, hvLow() ? 5 : 8, false);
    }
// A handrail: posts down to the deck plus a smooth rail along the tops
function hvRailGeos(points, h, r = 0.022) {
      const gs = [hvTubeGeo(points.map(([x, y, z]) => [x, y + h, z]), r, true)];
      points.forEach(([x, y, z]) => gs.push(hvRodGeo([x, y, z], [x, y + h, z], r * 0.9)));
      return gs;
    }

// --- Collecting parts and merging them per material ------------------------------------------------
const _hvM = new THREE.Matrix4(), _hvQ = new THREE.Quaternion(), _hvE = new THREE.Euler(), _hvS = new THREE.Vector3(), _hvP = new THREE.Vector3();
function hvParts(scale = HV_U) {
      const list = [], U = scale;
      const P = {
        list,
        // add a geometry authored in metres at (x, y, z) metres, rotated (rx, ry, rz), scaled
        add(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
          _hvE.set(rx, ry, rz); _hvQ.setFromEuler(_hvE);
          _hvM.compose(_hvP.set(x * U, y * U, z * U), _hvQ, _hvS.set(sx * U, sy * U, sz * U));
          list.push({ geo, mat, m: _hvM.clone() });
          return P;
        },
        // mirrored copies either side (z and -z)
        both(geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
          P.add(geo, mat, x, y, z, rx, ry, rz, sx, sy, sz);
          P.add(geo, mat, x, y, -z, -rx, -ry, rz, sx, sy, -sz);
          return P;
        },
        // build into `into` (or a new group): one mesh per material
        build(into, opts = {}) {
          const g = into || new THREE.Group();
          const byMat = new Map();
          list.forEach(it => { const k = typeof it.mat === 'string' ? hvMat(it.mat) : it.mat; if (!byMat.has(k)) byMat.set(k, []); byMat.get(k).push(it); });
          byMat.forEach((items, mat) => {
            const geo = hvMerge(items);
            if (!geo) return;
            const mesh = new THREE.Mesh(geo, mat);
            const see = mat.transparent || /lamp|lens|decal/.test(mat.name);
            mesh.castShadow = opts.shadow !== false && !see;
            mesh.receiveShadow = !mat.transparent;
            mesh.name = mat.name;
            g.add(mesh);
          });
          return g;
        }
      };
      return P;
    }
// Merge geometries (each with its matrix) into one: position, normal, uv
function hvMerge(items) {
      let nv = 0, ni = 0;
      const parts = items.map(it => {
        let g = it.geo;
        if (!g.attributes.normal) g.computeVertexNormals();
        const n = g.attributes.position.count, idx = g.index ? g.index.array : null;
        nv += n; ni += idx ? idx.length : n;
        return { g, n, idx, m: it.m };
      });
      if (!nv) return null;
      const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2);
      const index = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
      const nm = new THREE.Matrix3(), v = new THREE.Vector3();
      let vo = 0, io = 0;
      parts.forEach(({ g, n, idx, m }) => {
        nm.getNormalMatrix(m);
        const flip = m.determinant() < 0;
        const P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv;
        for (let i = 0; i < n; i++) {
          v.fromBufferAttribute(P, i).applyMatrix4(m); pos[(vo + i) * 3] = v.x; pos[(vo + i) * 3 + 1] = v.y; pos[(vo + i) * 3 + 2] = v.z;
          v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor[(vo + i) * 3] = v.x; nor[(vo + i) * 3 + 1] = v.y; nor[(vo + i) * 3 + 2] = v.z;
          if (T) { uv[(vo + i) * 2] = T.getX(i); uv[(vo + i) * 2 + 1] = T.getY(i); }
        }
        const cnt = idx ? idx.length : n;
        for (let i = 0; i < cnt; i += 3) {
          const a = idx ? idx[i] : i, b = idx ? idx[i + 1] : i + 1, c = idx ? idx[i + 2] : i + 2;
          index[io++] = vo + a;
          index[io++] = vo + (flip ? c : b);
          index[io++] = vo + (flip ? b : c);
        }
        vo += n;
      });
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      out.setIndex(new THREE.BufferAttribute(index, 1));
      out.computeBoundingSphere();
      return out;
    }
// A group placed at (x, y, z) metres
function hvGroup(x = 0, y = 0, z = 0) { const g = new THREE.Group(); g.position.set(x * HV_U, y * HV_U, z * HV_U); return g; }

// --- Tyres and wheels (axle along z, like gearmodels.js wheel()) -----------------------------------
// The tyre: a lathe-turned carcass with rounded shoulders, plus tread lugs (chevrons for earthmovers,
// blocks for road tyres); returns geometries in metres with the axle along z.
function hvTyreGeos(r, w, kind = 'block') {
      const low = hvLow(), seg = low ? 18 : 36, rr = r * 0.93, ri = r * 0.62;
      const prof = [[ri, -w * 0.42], [rr * 0.9, -w * 0.5], [rr - w * 0.12, -w * 0.5], [rr, -w * 0.36], [rr, w * 0.36], [rr - w * 0.12, w * 0.5], [rr * 0.9, w * 0.5], [ri, w * 0.42]];
      const lathe = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), seg);
      lathe.rotateX(Math.PI / 2);
      const out = [lathe];
      if (low) return out;
      const n = kind === 'chevron' ? 22 : 30, lug = r - rr;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        if (kind === 'chevron') {
          [-1, 1].forEach(s => {
            const g = new THREE.BoxGeometry(lug * 2.2, w * 0.5, lug * 2);
            g.rotateX(s * 0.5);                                         // the chevron's angled bars
            g.translate(0, 0, s * w * 0.24);
            g.translate(rr + lug * 0.3, 0, 0);
            g.rotateZ(a + s * 0.06);
            out.push(g);
          });
        } else {
          [-1, 1].forEach(s => {
            const g = new THREE.BoxGeometry(lug * 2, (Math.PI * 2 * r / n) * 0.62, w * 0.34);
            g.translate(rr + lug * 0.4, 0, s * w * 0.2);
            g.rotateZ(a + (s > 0 ? Math.PI / n : 0));
            out.push(g);
          });
        }
      }
      return out;
    }
// The rim: a dished disc with a hub, a ring of nuts; painted
function hvRimGeos(r, w, dish = 0.12) {
      const low = hvLow(), seg = low ? 14 : 28, ri = r * 0.62;
      const prof = [[ri * 0.98, -w * 0.42], [ri, -w * 0.38], [ri * 0.95, -w * 0.1], [ri * 0.55, dish * w], [ri * 0.3, dish * w + 0.02], [ri * 0.22, dish * w + 0.06], [0.001, dish * w + 0.07]];
      const disc = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), seg);
      disc.rotateX(Math.PI / 2);   // (its dish and its face to +z, as the nuts: turned the other way there was only a hole to see, BUG-255)
      const out = [disc];
      // (the barrel in front of the disc, seen from inside, and its lip over the tyre's bead)
      const barrel = new THREE.LatheGeometry([[ri * 1.05, w * 0.44], [ri * 0.98, w * 0.42], [ri * 0.95, -w * 0.1]].map(([x, y]) => new THREE.Vector2(x, y)), seg);
      barrel.rotateX(Math.PI / 2);
      out.push(barrel);
      if (!low) for (let i = 0; i < 10; i++) {
        const a = i / 10 * Math.PI * 2, g = new THREE.CylinderGeometry(0.018, 0.018, 0.05, 6);
        g.rotateX(Math.PI / 2);
        g.translate(Math.cos(a) * ri * 0.4, Math.sin(a) * ri * 0.4, dish * w + 0.04);
        out.push(g);
      }
      return out;
    }
// A wheel node: tyre (rubber) and rim (paint) merged by material; `side` +1/-1 faces the rim outward
// on that side. userData.wheelRadius (units) lets js/vehicles.js spin it; set noSteer for driven-only.
function hvWheel(r, w, rimMat, kind, side = 1, dual = false) {
      const P = hvParts();
      const tyres = dual ? [-w * 0.55, w * 0.55] : [0];
      tyres.forEach(dz => hvTyreGeos(r, w, kind).forEach(g => P.add(g, 'rubber', 0, 0, dz)));
      hvRimGeos(r, w).forEach(g => P.add(g, rimMat, 0, 0, tyres[tyres.length - 1] * (side > 0 ? 1 : -1), 0, side > 0 ? 0 : Math.PI, 0));
      const node = P.build();
      node.userData.wheelRadius = r * HV_U;
      return node;
    }
// Several wheels that turn together on one axle (a rear axle): one node, spinning about its centre
function hvAxle(x, y, r, w, gauge, rimMat, kind, dual) {
      const node = hvGroup(x, y, 0), P = hvParts(), tyres = dual ? [-w * 0.55, w * 0.55] : [0];
      [-1, 1].forEach(s => {
        tyres.forEach(dz => hvTyreGeos(r, w, kind).forEach(g => P.add(g, 'rubber', 0, 0, s * gauge / 2 + dz)));
        hvRimGeos(r, w).forEach(g => P.add(g, rimMat, 0, 0, s * (gauge / 2 + (dual ? w * 0.55 : 0)), 0, s > 0 ? 0 : Math.PI, 0));
      });
      P.add(hvCyl(0.09, 0.09, gauge, 12), 'steel', 0, 0, 0, Math.PI / 2);
      P.build(node);
      node.userData.wheelRadius = r * HV_U;
      node.userData.noSteer = true;
      return node;
    }

// --- Crawler tracks ---------------------------------------------------------------------------------
// The belt round a set of circles [{x, y, r}] in counter-clockwise order (x forward, y up): returns
// { len, at(s) -> { x, y, tx, ty } } with (tx, ty) the direction of travel; outward is (ty, -tx).
function hvBelt(C) {
      const n = C.length, segs = [];
      for (let i = 0; i < n; i++) {
        const A = C[i], B = C[(i + 1) % n], dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy);
        const th = Math.atan2(dy, dx), ph = Math.acos(Math.max(-1, Math.min(1, (A.r - B.r) / L))), na = th - ph;
        segs.push({ na, ax: A.x + A.r * Math.cos(na), ay: A.y + A.r * Math.sin(na), bx: B.x + B.r * Math.cos(na), by: B.y + B.r * Math.sin(na) });
      }
      const pieces = [];
      for (let i = 0; i < n; i++) {
        const c = C[(i + 1) % n], sIn = segs[i], sOut = segs[(i + 1) % n];
        const L = Math.hypot(sIn.bx - sIn.ax, sIn.by - sIn.ay);
        pieces.push({ line: true, x0: sIn.ax, y0: sIn.ay, x1: sIn.bx, y1: sIn.by, len: L });
        let a0 = sIn.na, a1 = sOut.na;
        while (a1 <= a0) a1 += Math.PI * 2;
        pieces.push({ line: false, c, a0, a1, len: c.r * (a1 - a0) });
      }
      const len = pieces.reduce((s, p) => s + p.len, 0);
      return {
        len,
        at(s) {
          s = ((s % len) + len) % len;
          for (const p of pieces) {
            if (s > p.len) { s -= p.len; continue; }
            if (p.line) { const f = s / p.len, tx = (p.x1 - p.x0) / p.len, ty = (p.y1 - p.y0) / p.len; return { x: p.x0 + (p.x1 - p.x0) * f, y: p.y0 + (p.y1 - p.y0) * f, tx, ty }; }
            const a = p.a0 + s / p.c.r;
            return { x: p.c.x + p.c.r * Math.cos(a), y: p.c.y + p.c.r * Math.sin(a), tx: -Math.sin(a), ty: Math.cos(a) };
          }
          return { x: 0, y: 0, tx: 1, ty: 0 };
        }
      };
    }
// The track chain round `circles` on the side at z, shoe width w: shoes with grousers and the rail links
function hvTrackChain(P, circles, z, w, pitch = 0.19) {
      const belt = hvBelt(circles), n = Math.round(belt.len / pitch), low = hvLow();
      const plate = new THREE.BoxGeometry(pitch * 0.9, 0.035, w), grouser = new THREE.BoxGeometry(0.035, 0.05, w), link = new THREE.BoxGeometry(pitch * 1.02, 0.07, 0.07);
      for (let i = 0; i < n; i++) {
        const q = belt.at(i * belt.len / n), ox = q.ty, oy = -q.tx, ang = Math.atan2(q.ty, q.tx);
        P.add(plate, 'iron', q.x + ox * 0.02, q.y + oy * 0.02, z, 0, 0, ang);
        P.add(grouser, 'iron', q.x + ox * 0.055 - q.tx * pitch * 0.25, q.y + oy * 0.055 - q.ty * pitch * 0.25, z, 0, 0, ang);
        if (!low) [-1, 1].forEach(s => P.add(link, 'steel', q.x - ox * 0.035, q.y - oy * 0.035, z + s * w * 0.28, 0, 0, ang));
      }
      return belt;
    }
// A toothed drive sprocket or a plain idler, as a spinning node (axle along z)
function hvSprocket(x, y, z, r, w, teeth, mat = 'steel') {
      const node = hvGroup(x, y, z), P = hvParts();
      if (teeth) {
        const sh = new THREE.Shape(), n = teeth * 2;
        for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, rr = i % 2 ? r : r * 0.86; if (i === 0) sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
        [-1, 1].forEach(s => { const g = new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false }); g.translate(0, 0, s * w * 0.3 - 0.02); P.add(g, 'iron'); });
      } else {
        const g = hvCyl(r, r, w * 0.8, hvLow() ? 14 : 24); g.rotateX(Math.PI / 2); P.add(g, 'iron');
      }
      const hub = hvCyl(r * 0.55, r * 0.55, w * 0.9, 16); hub.rotateX(Math.PI / 2); P.add(hub, mat);
      const cap = hvCyl(r * 0.25, r * 0.3, w, 10); cap.rotateX(Math.PI / 2); P.add(cap, 'iron');
      P.build(node);
      node.userData.wheelRadius = r * HV_U;
      node.userData.noSteer = true;
      return node;
    }

// --- Hydraulic rams that follow the parts they join --------------------------------------------------
// A ram from a pin on body A to a pin on body B ([x, y, z] metres in each body's own space). The barrel
// (painted) stays on A's pin, the chrome rod reaches B's pin, re-aimed each frame while it is near.
// Rams live in `host` (a common ancestor) and are listed per machine body in hvRamsOf (a WeakMap, so
// userData stays plain data that three can clone).
const hvRamsOf = new WeakMap(), hvRamsFound = new WeakMap();
function hvRam(root, host, A, a, B, b, rb = 0.07, rr = 0.04, barrelMat = 'steel', frac = 0.58) {
      const pa = new THREE.Object3D(), pb = new THREE.Object3D();
      pa.position.set(a[0] * HV_U, a[1] * HV_U, a[2] * HV_U); A.add(pa);
      pb.position.set(b[0] * HV_U, b[1] * HV_U, b[2] * HV_U); B.add(pb);
      const g = new THREE.Group();
      const seg = hvLow() ? 8 : 14;
      const RB = rb * HV_U, RR = rr * HV_U;
      const barrel = new THREE.Mesh(hvMerge([{ geo: (() => { const c = hvCyl(RB, RB, 1, seg); c.translate(0, 0.5, 0); return c; })(), m: new THREE.Matrix4() }, { geo: (() => { const c = hvCyl(RB * 1.25, RB * 1.25, 0.06, seg); c.translate(0, 0.97, 0); return c; })(), m: new THREE.Matrix4() }]), hvMat(barrelMat));
      const rodG = hvCyl(RR, RR, 1, seg); rodG.translate(0, 0.5, 0);
      const rod = new THREE.Mesh(rodG, hvMat('chrome'));
      barrel.castShadow = rod.castShadow = true;
      g.add(barrel, rod);
      host.add(g);
      const ram = { g, barrel, rod, pa, pb, host, frac, rb };
      if (!hvRamsOf.has(root)) hvRamsOf.set(root, []);
      hvRamsOf.get(root).push(ram);
      hvRamUpdate(ram);
      return ram;
    }
const _hvA = new THREE.Vector3(), _hvB = new THREE.Vector3(), _hvY = new THREE.Vector3(0, 1, 0), _hvInv = new THREE.Matrix4();
function hvRamUpdate(ram) {
      const root = ram.host;
      root.updateWorldMatrix(true, true);
      _hvInv.copy(root.matrixWorld).invert();
      ram.pa.getWorldPosition(_hvA).applyMatrix4(_hvInv);
      ram.pb.getWorldPosition(_hvB).applyMatrix4(_hvInv);
      const d = _hvB.clone().sub(_hvA), L = d.length();
      if (L < 1e-4) return;
      ram.g.position.copy(_hvA);
      ram.g.quaternion.setFromUnitVectors(_hvY, d.multiplyScalar(1 / L));
      const lb = L * ram.frac;
      ram.barrel.scale.set(1, lb, 1);
      ram.rod.position.y = lb * 0.85;
      ram.rod.scale.set(1, L - lb * 0.85, 1);
    }
// Re-aim the rams of machines near the camera (their parts move with the work)
const hvRamKeys = new WeakMap();
function hvFrame() {
      if (typeof vehicleMeshes === 'undefined' || typeof camera === 'undefined' || !camera) return;
      for (const id in vehicleMeshes) {
        const m = vehicleMeshes[id];
        if (!m || !m.parent) continue;
        let rams = hvRamsFound.get(m);
        if (!rams) { rams = []; m.traverse(o => { const r = hvRamsOf.get(o); if (r) rams.push(...r); }); hvRamsFound.set(m, rams); }
        if (!rams.length) continue;
        if (m.position.distanceToSquared(camera.position) > 90 * 90) continue;
        const key = rams.map(r => { const a = r.pa.parent, b = r.pb.parent; return a.rotation.x + a.rotation.y + a.rotation.z + a.position.y + b.rotation.x + b.rotation.y + b.rotation.z + b.position.y; }).join();
        if (hvRamKeys.get(m) === key) continue;
        hvRamKeys.set(m, key);
        rams.forEach(hvRamUpdate);
      }
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(hvFrame);

// --- Small fittings -----------------------------------------------------------------------------------
// A work light: a black housing with a lit lens facing `dir` (+1 forward, -1 back) along x
function hvWorkLight(P, x, y, z, dir = 1, s = 1) {
      P.add(hvRBox(0.09 * s, 0.12 * s, 0.16 * s, 0.025 * s), 'black', x, y, z);
      P.add(new THREE.PlaneGeometry(0.13 * s, 0.09 * s), 'lens', x + dir * 0.047 * s, y, z, 0, dir * Math.PI / 2, 0);
    }
// A round beacon on a stalk
function hvBeacon(P, x, y, z) {
      P.add(hvCyl(0.06, 0.07, 0.04, 14), 'black', x, y + 0.02, z);
      P.add(hvCyl(0.05, 0.06, 0.11, 14), 'lamp:ffa31a', x, y + 0.095, z);
      P.add(hvCyl(0.02, 0.05, 0.03, 14), 'lamp:ffa31a', x, y + 0.165, z);
    }
// A mirror on an arm: head at (x, y, z), arm back to (ax, ay, az)
function hvMirror(P, x, y, z, ax, ay, az, w = 0.16, h = 0.26) {
      P.add(hvRodGeo([ax, ay, az], [x, y, z], 0.014), 'black');
      P.add(hvRBox(0.05, h, w, 0.02), 'black', x, y, z);
      P.add(new THREE.PlaneGeometry(w * 0.86, h * 0.86), 'mirror', x - 0.026, y, z, 0, -Math.PI / 2, 0);
    }
// A stack of steps: n treads (atlas tread plate) from (x, y0, z) going up by dy, each w wide, d deep
function hvSteps(P, x, y0, z, n, dy, w = 0.36, d = 0.2, side = 1) {
      for (let i = 0; i < n; i++) {
        P.add(hvUV(new THREE.BoxGeometry(w, 0.03, d), 'tread'), 'atlas', x, y0 + i * dy, z);
      }
      [-1, 1].forEach(s => P.add(new THREE.BoxGeometry(0.025, dy * (n - 0.5) + 0.06, d), 'steel', x + s * w / 2, y0 + dy * (n - 1) / 2, z));
    }
// A dished exhaust stack with a rain cap, from (x, y, z) up h metres
function hvExhaust(P, x, y, z, h, r = 0.06, mat = 'chrome') {
      P.add(hvCyl(r, r * 1.08, h, 14), mat, x, y + h / 2, z);
      P.add(hvCyl(r * 1.25, r * 1.25, 0.05, 14), 'black', x, y + 0.12, z);
      P.add(hvCyl(r * 1.05, r * 0.95, 0.08, 14), 'black', x, y + h + 0.03, z, 0, 0, 0.25);
    }

// --- A ROPS cab: glass between slim pillars, a roof with an overhang, the seat and side consoles ------
// x0..x1 back to front, z0..z1 left to right (metres), floor at y0, roof underside at y1. frontTilt leans
// the front glass forward at the bottom (metres); door on the -z side. `seat` [x, y, z] is the cushion top.
function hvCab(P, o) {
      const { x0, x1, z0, z1, y0, y1 } = o, paint = o.paint, roof = o.roof || paint, pil = o.pillar || 'black';
      const ft = o.frontTilt || 0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = z1 - z0, L = x1 - x0, H = y1 - y0;
      const r = 0.045;
      // floor pan and the lower body skirt
      P.add(hvRBox(L, 0.08, W, 0.03), 'steel', cx, y0 - 0.04, cz);
      P.add(hvRBox(L + 0.04, o.skirt || 0.12, W + 0.04, 0.03), paint, cx, y0 - (o.skirt || 0.12) / 2 - 0.02, cz);
      // pillars: four corners (the front pair lean with the glass)
      const pillar = (xa, xb, z) => P.add(hvRodGeo([xa, y0, z], [xb, y1, z], r, 8), pil);
      pillar(x1 + ft, x1, z0 + r); pillar(x1 + ft, x1, z1 - r);
      pillar(x0, x0, z0 + r); pillar(x0, x0, z1 - r);
      if (o.midPillar) { pillar(x0 + L * o.midPillar, x0 + L * o.midPillar, z0 + r); pillar(x0 + L * o.midPillar, x0 + L * o.midPillar, z1 - r); }
      // roof: a rounded slab with an overhang and a crowned top, work lights and a beacon
      P.add(hvRBox(L + 0.22, 0.12, W + 0.18, 0.05), roof, cx + 0.04, y1 + 0.06, cz);
      P.add(hvRBox(L - 0.1, 0.05, W - 0.12, 0.03), roof, cx, y1 + 0.135, cz);
      if (o.lights !== false) {
        [z0 + 0.12, z1 - 0.12].forEach(z => { hvWorkLight(P, x1 + 0.13, y1 + 0.04, z, 1); hvWorkLight(P, x0 - 0.09, y1 + 0.04, z, -1); });
        hvBeacon(P, x0 + 0.15, y1 + 0.16, z1 - 0.18);
      }
      // glass: front (tilted), back, both sides (the door side has a frame and a handle)
      const front = new THREE.PlaneGeometry(W - 2 * r, H);
      const tilt = Math.atan2(ft, H);
      P.add(front, 'glass', x1 + ft / 2, y0 + H / 2, cz, 0, Math.PI / 2, 0);
      if (tilt) P.list[P.list.length - 1].m = new THREE.Matrix4().compose(new THREE.Vector3((x1 + ft / 2) * HV_U, (y0 + H / 2) * HV_U, cz * HV_U), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0)).premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), tilt)), new THREE.Vector3(HV_U, HV_U / Math.cos(tilt), HV_U));
      P.add(new THREE.PlaneGeometry(W - 2 * r, H * (o.backGlass || 0.55)), 'glass', x0, y1 - H * (o.backGlass || 0.55) / 2, cz, 0, Math.PI / 2, 0);
      P.add(hvRBox(0.05, H * (1 - (o.backGlass || 0.55)), W - 0.04, 0.02), o.backPanel || paint, x0, y0 + H * (1 - (o.backGlass || 0.55)) / 2, cz);
      P.add(new THREE.PlaneGeometry(L, H), 'glass', cx + ft / 4, y0 + H / 2, z1);
      // the door on the -z side: its own node hinged at the back pillar (a glass door in a black frame,
      // a handle outside and in); o.door receives it so the model can open it
      const fh = o.frontHinge, w = fh ? -1 : 1, door = hvGroup(fh ? fh[0] : x0 + 0.05, 0, z0 - 0.01), D = hvParts(), dl = fh ? fh[0] - fh[1] : L * 0.82, df = fh ? 0 : ft * 0.3;   // (frontHinge [hinge, free edge]: hinged at the front, a fixed pane behind it)
      D.add(new THREE.PlaneGeometry(dl, H - 0.06), 'glass', w * dl / 2, y0 + H / 2, 0);
      D.add(hvTubeGeo([[0, y0 + 0.03, 0], [0, y1 - 0.03, 0], [w * dl, y1 - 0.03, 0], [w * dl + df, y0 + 0.05, 0], [0, y0 + 0.03, 0]], 0.018, false), 'black');
      D.add(hvRBox(0.12, 0.035, 0.05, 0.01), 'chrome', fh ? 0.12 - dl : 0.18, y0 + H * 0.45, -0.035);
      D.add(hvRBox(0.12, 0.035, 0.05, 0.01), 'chrome', fh ? 0.12 - dl : 0.18, y0 + H * 0.45, 0.035);
      D.build(door);
      if (fh) P.add(new THREE.PlaneGeometry(fh[1] - x0, H - 0.06), 'glass', (fh[1] + x0) / 2, y0 + H / 2, z0);
      if (o.doorInto) o.doorInto.door = door;
      // wiper on the front glass
      P.add(new THREE.BoxGeometry(0.012, H * 0.55, 0.012), 'black', x1 + ft * 0.6 + 0.02, y0 + H * 0.3, cz + W * 0.12, 0.35, 0, -tilt);
      // inside: a padded suspension seat, armrest consoles, floor mat, a dash pod and the rear trim
      if (o.seat) {
        const [sx, sy, sz] = o.seat;
        P.add(hvRBox(0.5, 0.13, 0.5, 0.06), 'seat', sx, sy - 0.065, sz);
        P.add(hvRBox(0.12, 0.62, 0.5, 0.06), 'seat', sx - 0.27, sy + 0.3, sz, 0, 0, 0.12);
        P.add(hvRBox(0.1, 0.18, 0.3, 0.05), 'seat', sx - 0.3, sy + 0.72, sz, 0, 0, 0.12);
        P.add(hvRBox(0.3, 0.2, 0.3, 0.05), 'black', sx - 0.02, sy - 0.24, sz);              // suspension
        P.add(hvCyl(0.05, 0.08, Math.max(0.05, sy - 0.24 - y0), 10), 'steel', sx - 0.02, (sy - 0.24 + y0) / 2, sz);
        if (o.consoles) [-1, 1].forEach(s => {
          P.add(hvRBox(0.5, 0.34, 0.16, 0.05), 'interior', sx + 0.1, sy + 0.02, sz + s * 0.37);
          P.add(hvRBox(0.34, 0.06, 0.13, 0.03), 'seat', sx + 0.02, sy + 0.22, sz + s * 0.37);
        });
        P.add(new THREE.BoxGeometry(L - 0.1, 0.012, W - 0.1), 'black', cx, y0 + 0.006, cz);
      }
      if (o.dash) {
        const [dx, dy] = o.dash;
        P.add(hvRBox(0.28, 0.24, W - 0.2, 0.06), 'interior', dx, dy, cz, 0, 0, 0.25);
      }
      return P;
    }
