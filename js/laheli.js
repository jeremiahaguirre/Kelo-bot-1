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
        x.fillStyle = '#050914'; x.fillRect(0, 0, w, h);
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
// The pad's four floodlights on its skin by night, reckoned at every corner of the model (no light of its own in the scene, so nothing is slower):
// where they stand (metres, the machine's frame on the pad; tools/blender/la-helicopter/outside.py), how strong they are now
const LA_HELI_FLOODS = [[5.3, 0.12, 4.7], [5.3, 0.12, -4.7], [-5.3, 0.12, 4.7], [-5.3, 0.12, -4.7]];
// (and its own four small lamps, on the tailplane and on the stubs, which light its fin and flanks in the air too)
const LA_HELI_OWN = [[-6.9, 2.52, 0.95], [-6.9, 2.52, -0.95], [-1.95, 1.2, 1.6], [-1.95, 1.2, -1.6]];
const LA_HELI_FLOOD = { at: { value: [...LA_HELI_FLOODS, ...LA_HELI_OWN].map((q, i) => new THREE.Vector4(0, -999, 0, i < 4 ? 1 : 1.8)) }, k: { value: 0 } };   // (w: how strong each is)
function laHeliLit(m) {
      m.onBeforeCompile = sh => {
        sh.uniforms.heliFlood = LA_HELI_FLOOD.at; sh.uniforms.heliFloodK = LA_HELI_FLOOD.k;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 heliFlood[8]; uniform float heliFloodK; varying float vHeliFlood;').replace('#include <project_vertex>', `#include <project_vertex>
          vHeliFlood = 0.; if (heliFloodK > 0.) { vec3 hp = (modelMatrix * vec4(transformed, 1.)).xyz, hn = normalize(mat3(modelMatrix) * objectNormal);
            for (int i = 0; i < 8; i++) { vec3 l = heliFlood[i].xyz - hp; float d = dot(l, l); vHeliFlood += heliFlood[i].w * max(dot(hn, l), 0.) / sqrt(d) * 34. / (d + 14.); } vHeliFlood = heliFloodK * min(vHeliFlood, 1.); }`);
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHeliFlood;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .93, .8) * vHeliFlood;');
      };
      m.customProgramCacheKey = () => 'heliFlood8'; return m;
    }
// name (as the scripts name it) -> material. W: LA's world, for the lamps that light by night
function laHeliMat(name, W) {
      const A = laHeliMat.all || (laHeliMat.all = {});
      if (A[name]) return A[name];
      const std = (o, tile, k = {}) => { const m = new THREE.MeshStandardMaterial(o); m.userData = { finish: 'heli', keepLook: true, lookWeather: 'none (kept clean)', heliTile: tile || 0, ...k }; return m; };
      const dress = (key, color, rough) => { const m = std(rough === undefined ? { color } : { color, roughness: rough }); if (typeof surfaceDress === 'function' && typeof SURFACES !== 'undefined') { surfaceDress(m, key); if (rough !== undefined && !m.roughnessMap) m.roughness = rough; m.userData.heliTile = SURFACES[key].tile; } return m; };
      const metal = (color, roughness, metalness = 0.72) => { const m = std({ color, roughness, metalness }); if (typeof materialReflections === 'function') { m.envMap = materialReflections(); m.envMapIntensity = 1; } return m; };
      const glow = (color, emissive, on, day) => { const m = std({ color, emissive, emissiveIntensity: day, roughness: 0.35 }); if (W) (W.nightMats = W.nightMats || []).push({ mat: m, on, day, prop: 'emissiveIntensity' }); return m; };
      // (the cabin has its own lamps: what they light shines a little of itself, more by night. No light of its own in the scene, so nothing is slower)
      const lit = (m, c, on = 0.6, day = 0.5) => { m.emissive.set(c).multiply(new THREE.Color(0xffd9a4)); m.emissiveIntensity = day; if (W) (W.nightMats = W.nightMats || []).push({ mat: m, on, day, prop: 'emissiveIntensity' }); return m; };
      // (fine smooth leather: only a faint grain in its relief)
      const hide = (c, rough) => { const m = std({ color: c, roughness: rough }, 0.06); m.normalMap = laHeliMat.grain || (laHeliMat.grain = laHeliRelief(128, 1.2, laHeliGrain)); m.normalScale.set(0.22, 0.22); return m; };
      const paint = c => { const m = new THREE.MeshPhysicalMaterial({ color: c, metalness: 0.42, roughness: 0.42, clearcoat: 0.7, clearcoatRoughness: 0.42, envMapIntensity: 1.25 }); m.map = laHeliMat.twill || (laHeliMat.twill = laHeliCanvas(64, 64, x => { for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { x.fillStyle = (i + j) % 4 < 2 ? '#ffffff' : '#d0d7e2'; x.fillRect(i * 8, j * 8, 8, 8); } })); m.userData = { finish: 'heli', keepLook: true, lookWeather: 'none (kept clean)', heliTile: 0.05 }; return laHeliLit(m); };
      const make = {
        // (clear lacquer over carbon: a twill that shows close by, deep sapphire near navy, the sky mirrored in the clear coat; `sapphire` is the lighter tone some facets have)
        lacquer: () => paint(0x1c2a49), sapphire: () => paint(0x3a5479), steelblue: () => paint(0x5876a0), landing: () => std({ color: 0xdfe6ee, emissive: 0xf4f7ff, emissiveIntensity: 0, roughness: 0.18 }), field: () => glow(0x101c58, 0x1b35c8, 0.9, 0.2),
        carbon: () => std({ color: 0x141922, metalness: 0.25, roughness: 0.38 }), gold: () => metal(0xe6d2ab, 0.32), bronze: () => metal(0xd3bb92, 0.42), steel: () => metal(0xa6adb5, 0.35, 0.9), rim: () => metal(0x7c838c, 0.38, 0.85),
        // (it is electrochromic: smoked by day, by night it clears and the cabin's light shows)
        smoked: () => { const m = std({ color: 0x0b0f14, metalness: 0.1, roughness: 0.04, transparent: true, opacity: 0.7, depthWrite: false, envMapIntensity: 1.5 }); if (W) (W.nightMats = W.nightMats || []).push({ mat: m, on: 0.34, day: 0.7, prop: 'opacity' }); return m; },
        farglass: () => std({ color: 0x0b0f14, metalness: 0.3, roughness: 0.08 }),
        clear: () => std({ color: 0xe6eff3, roughness: 0.03, transparent: true, opacity: 0.2, depthWrite: false }), wine: () => std({ color: 0xe8bb52, roughness: 0.08, transparent: true, opacity: 0.8 }),
        dark: () => std({ color: 0x0c0e12, roughness: 0.85 }), blade: () => std({ color: 0x343a43, roughness: 0.5, metalness: 0.15 }), tyre: () => std({ color: 0x18191b, roughness: 0.92 }), panel: () => std({ color: 0x20242b, roughness: 0.75 }),
        leather: () => lit(hide(0xecdcc0, 0.5), 0xe6d3b2), navyleather: () => lit(hide(0x26345a, 0.45), 0x26345a, 0.4, 0.6), case: () => dress('leather', 0x5a3a24, 0.5),
        quilt: () => { const m = lit(std({ color: 0xe8d8ba, roughness: 0.55 }, 0.11), 0xe6d3b2); m.normalMap = laHeliRelief(128, 9, (u, v) => { const a = Math.abs(((u + v) % 1 + 1) % 1 - 0.5) * 2, b = Math.abs(((u - v) % 1 + 1) % 1 - 0.5) * 2, q = Math.min(1 - a, 1 - b); return 1 - Math.pow(1 - Math.min(1, q * 1.6), 3); }); return m; },
        walnut: () => lit(dress('darkwood', 0x6e4c34, 0.4), 0x8a5c3a, 0.6, 0.6), marble: () => std({ color: 0xffffff, map: laHeliMarble(), roughness: 0.22 }, 0.8), carpet: () => lit(dress('carpet', 0x2b395e), 0x2b395e, 0.4, 0.4), lining: () => lit(std({ color: 0xe2cda8, roughness: 0.66 }), 0xe8cf9f, 0.5, 0.26), soffit: () => lit(std({ color: 0x2e3d66, roughness: 0.85 }), 0x2e3d66, 0.4, 0.5), ceramic: () => std({ color: 0xf1f0ec, roughness: 0.15 }),
        starline: () => std({ color: 0xd9b36c, metalness: 0.5, roughness: 0.5 }), strap: () => std({ color: 0xd7a02c, roughness: 0.85 }),
        starlight: () => { const t = laHeliStars(), m = std({ color: 0x1c2c5e, emissive: 0xffffff, emissiveIntensity: 1.1, emissiveMap: t, roughness: 0.9 }, 0, { stars: true }); t.repeat.set(1 / 3.4, 1 / 1.2); if (W) (W.nightMats = W.nightMats || []).push({ mat: m, on: 1.8, day: 1.1, prop: 'emissiveIntensity' }); return m; },
        display: () => { const t = laHeliScreens(); t.repeat.set(1 / 0.7, 1 / 0.2); return std({ color: 0x0a0f16, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.9, roughness: 0.2 }); },
        warm: () => glow(0xffe0ac, 0xffbf6a, 1.7, 1.35), spot: () => glow(0xfff4df, 0xffe2b4, 1.5, 0.6), flood: () => glow(0xe9e6dc, 0xffeccb, 2.2, 0.06), headlamp: () => glow(0xd5dde6, 0xeaf2ff, 1.5, 0.12), glow: () => glow(0xc4d3ff, 0x7f9dff, 2.0, 0.7),
        navred: () => glow(0xb3261c, 0xff2413, 2.0, 0.25), navgreen: () => glow(0x1fae4a, 0x19ff5e, 1.6, 0.25), navwhite: () => glow(0xf4f4f4, 0xffffff, 1.6, 0.15)
      };
      return (A[name] = (make[name] || make.dark)());
    }
// Metals of one kind and plain dark things are drawn together, each corner with its own colour: a part is a few drawings, not a dozen.
// all: the model for afar, everything of a part in one
const LA_HELI_ONE = { metal: { gold: 0xe6d2ab, bronze: 0xd3bb92, steel: 0xa6adb5, rim: 0x7c838c }, plain: { dark: 0x0c0e12, tyre: 0x18191b, rubber: 0x141518, blade: 0x343a43, carbon: 0x141922, panel: 0x20242b, strap: 0xd7a02c },
  afar: { lacquer: 0x1c2a49, sapphire: 0x3a5479, steelblue: 0x5876a0, landing: 0xdfe6ee, headlamp: 0xe8eef6, glow: 0x9db4ff, field: 0x1a2d8c, farglass: 0x10151b, gold: 0xc2a677, bronze: 0xa38a66, steel: 0x8b9198, rim: 0x6c737b, dark: 0x0c0e12, tyre: 0x18191b, rubber: 0x141518, blade: 0x343a43, carbon: 0x141922 } };
function laHeliOne(kind) {
      const A = laHeliMat.all || (laHeliMat.all = {}), k = 'one:' + kind; if (A[k]) return A[k];
      const m = new THREE.MeshStandardMaterial({ vertexColors: true, ...(kind === 'metal' ? { roughness: 0.36, metalness: 0.72 } : kind === 'plain' ? { roughness: 0.62, metalness: 0.1 } : { roughness: 0.42, metalness: 0.35 }) });
      if (kind === 'metal' && typeof materialReflections === 'function') { m.envMap = materialReflections(); m.envMapIntensity = 1; }
      m.userData = { finish: 'heli', keepLook: true, lookWeather: 'none (kept clean)', heliTile: 0 }; return (A[k] = laHeliLit(m));
    }
function laHeliJoin(root, kinds) {
      const nodes = []; root.traverse(o => { if (!o.isMesh) nodes.push(o); });
      for (const n of nodes) for (const kind of kinds) {
        const C = LA_HELI_ONE[kind], L = n.children.filter(o => o.isMesh && C[o.material.name] !== undefined); if (!L.length) continue;
        const cnt = L.reduce((s, o) => s + o.geometry.attributes.position.count, 0), idx = L.reduce((s, o) => s + o.geometry.index.count, 0), P = new Float32Array(cnt * 3), N = new Float32Array(cnt * 3), K = new Float32Array(cnt * 3), I = new Uint32Array(idx), v = new THREE.Vector3(), g = new THREE.BufferGeometry(); let a = 0, b = 0;
        for (const o of L) {
          const G = o.geometry, p = G.attributes.position, q = G.attributes.normal, c = new THREE.Color(C[o.material.name]); if (typeof c.convertSRGBToLinear === 'function') c.convertSRGBToLinear(); o.updateMatrix();
          for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrix).toArray(P, (a + i) * 3); v.fromBufferAttribute(q, i).transformDirection(o.matrix).toArray(N, (a + i) * 3); c.toArray(K, (a + i) * 3); }
          for (let i = 0; i < G.index.count; i++) I[b + i] = G.index.getX(i) + a; a += p.count; b += G.index.count; n.remove(o); G.dispose();
        }
        g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(K, 3)); g.setIndex(new THREE.BufferAttribute(I, 1));
        const m = new THREE.Mesh(g, laHeliOne(kind)); m.name = n.name + '__' + kind; m.userData.one = kind; m.castShadow = m.receiveShadow = true; n.add(m);
      }
      return root;
    }
function laHeliDress(root, W) {
      root.traverse(o => {
        if (!o.isMesh || o.userData.one) return;
        const name = o.material.name, m = laHeliMat(name, W), t = m.userData.heliTile;
        o.material = m; o.castShadow = !/^(smoked|clear|glow|field|headlamp|landing|navred|navgreen|navwhite|flood|spot|warm|starline|starlight|carpet|wine|display)$/.test(name); o.receiveShadow = true;
        if (!o.geometry.userData.laid) { const uv = o.geometry.attributes.uv, k = t || 1; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / k, (1 - uv.getY(i)) / k); o.geometry.userData.laid = true; }
      });
      return root;
    }

// Light that a lamp throws on what is beside it: soft pictures laid over the surface (no light of its own in the scene, so nothing is slower).
// The cabin's hidden lines on ceiling and walls; on the pad, by night, the blue under the sills, the head lamps' beam and the cabin's glow at the door
function laHeliWash(quads, color, soft) {
      const P = [], U = [], I = []; quads.forEach((q, i) => { q.forEach(p => P.push(...p)); U.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
      const t = laHeliCanvas(64, 64, (x, w, h) => { const d = x.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = i / 63 * 2 - 1, v = j / 63 * 2 - 1, k = soft ? Math.pow(Math.max(0, 1 - Math.hypot(u, v)), 1.6) : Math.pow(j / 63, 2.2); d.data.set([255 * k, 255 * k, 255 * k, 255], (j * w + i) * 4); } x.putImageData(d, 0, 0); }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      const m = new THREE.MeshBasicMaterial({ color, map: t, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m.userData = { finish: 'heli', keepLook: true };
      const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = false; o.renderOrder = 2; return o;
    }

// --- On the penthouse's pad ---------------------------------------------------------------------------------------------------------------
const LA_HELI_PAD = { x: 21.3, y: 11.6, z: 9.4, yaw: Math.PI };   // (the pad's middle in the penthouse's frame, metres; its nose to the west, its door to the south, where the stair comes up)
const LA_HELI_NEAR = { on: 84, off: 92, cabin: 46 };              // (units from the lens: the whole model inside this, the cabin's things inside that)
// The parts that move, by their names in the models: near ones and the far model's
function laHeliNodes(root) { const N = {}; root.traverse(o => { if (!o.isMesh && o.name && !N[o.name]) N[o.name] = o; }); return N; }
function laHeliBuild(W, floorY) {
      const K = LA_HELI_KIT.parts;
      if (!K || W.heli) return null;
      const g = new THREE.Group(), body = new THREE.Group(), near = new THREE.Group(), P = LA_HELI_PAD, at = laPhXZ(P.x, P.z);
      g.name = 'la-heli'; body.name = 'la-heli-body'; g.userData.laKeep = true; body.rotation.order = 'YZX';
      const outside = laHeliDress(laHeliJoin(K.outside, ['metal', 'plain']), W), cabin = laHeliDress(laHeliJoin(K.cabin, ['metal', 'plain']), W), far = laHeliDress(laHeliJoin(K.far, ['afar']), W);
      // (the body throws the shadow for what is inside it and for its own small parts)
      cabin.traverse(o => { o.castShadow = false; }); outside.traverse(o => { if (o.isMesh && /^(body|door|step|step_arm|step_low|rings|tie_\d)$/.test(o.parent.name) && !/lacquer|sapphire|steelblue|plain/.test(o.name)) o.castShadow = false; });
      near.add(outside, cabin); near.scale.setScalar(LA_U); far.scale.setScalar(LA_U); body.add(near, far); g.add(body); W.group.add(g);
      const N = laHeliNodes(outside), C = laHeliNodes(cabin), F = laHeliNodes(far), home = { x: at.x, y: floorY + laM(P.y), z: at.z, yaw: P.yaw };
      const H = { g, body, near, far, outside, cabin, N, C, F, home, at: { ...home, pitch: 0, roll: 0 }, door: 0, gear: 1, rpm: 0, spin: 0.66, lean: 0, belted: false, tied: 1, flying: false, aboard: false, blades: [], blur: [] };
      // (the rings are the deck's: they stay when it flies)
      const rings = new THREE.Group(); rings.name = 'la-heli-rings'; rings.scale.setScalar(LA_U); rings.position.set(home.x, home.y, home.z); rings.rotation.y = home.yaw; rings.add(N.rings); for (let i = 1; i < 5; i++) rings.add(N['tie_' + i]); W.group.add(rings); H.rings = rings;
      // the turning blades: they thin out as they get fast, and the swept disc shows
      for (const M of [N, F]) for (let i = 1; i < 6; i++) { const b = M['blade_' + i]; b.userData.yaw = b.rotation.y; b.rotation.order = 'YZX'; H.blades.push(b); b.traverse(o => { if (o.isMesh) { const k = 'blade:' + o.material.uuid; H[k] = H[k] || laHeliLit(Object.assign(o.material.clone(), { userData: o.material.userData })); o.material = H[k]; if (!H.blur.includes(H[k])) H.blur.push(H[k]); } }); }
      H.disc = laHeliDisc(LA_HELI.rotor, 1.0, 0.17); H.disc.position.set(0, laM(LA_HELI.disc + 0.02), 0); H.disc.rotation.x = -Math.PI / 2; H.disc.scale.setScalar(LA_U); body.add(H.disc);
      const fan = N.fan.position; H.fanDisc = laHeliDisc(0.82, 0.2, 0.3, 0xc79a4a); H.fanDisc.position.set(laM(fan.x), laM(fan.y), 0); H.fanDisc.scale.setScalar(LA_U); body.add(H.fanDisc);
      // (the lit lines' wash: down the soffits, out over the stars, down the walnut under the ledge. Each first edge lies at the lamp)
      const x0 = -0.95, x1 = 2.45, W6 = []; for (const s of [-1, 1]) W6.push([[x0, 2.792, s * 0.52], [x1, 2.792, s * 0.52], [x1, 2.792, s * 0.16], [x0, 2.792, s * 0.16]], [[x0, 2.69, s * 0.588], [x1, 2.69, s * 0.588], [x1, 2.612, s * 0.915], [x0, 2.612, s * 0.915]]);
      H.wash = laHeliWash(W6, 0xffb45e); H.wash.scale.setScalar(LA_U); H.wash.name = 'la-heli-wash'; body.add(H.wash);
      const pool = (x, z, a, b) => [[x - a, 0.03, z - b], [x + a, 0.03, z - b], [x + a, 0.03, z + b], [x - a, 0.03, z + b]];
      H.pools = [laHeliWash([pool(3.0, -1.55, 1.5, 0.9), pool(3.0, 1.55, 1.5, 0.9), pool(-0.6, -1.7, 1.5, 0.9), pool(-0.6, 1.7, 1.5, 0.9), pool(5.0, 0, 0.9, 0.9)], 0x2f55ff, true), laHeliWash([pool(7.4, 0, 1.9, 1.7)], 0xdfe8ff, true), laHeliWash([pool(0.7, -2.9, 1.9, 1.7)], 0xffb45e, true)];
      H.pools.push(laHeliWash(LA_HELI_FLOODS.map(([x, , z]) => pool(x * 0.8, z * 0.8, 1.9, 1.7)), 0xffe9c6, true));
      H.pools.forEach(o => { o.name = 'la-heli-pool'; rings.add(o); });
      const lampAt = (i, q) => { const p = laHeliWorld(H, ...q), v = LA_HELI_FLOOD.at.value[i]; v.x = p.x; v.y = p.y; v.z = p.z; };
      LA_HELI_FLOODS.forEach((q, i) => lampAt(i, q)); H.lampAt = lampAt;
      laOnLayers(g); laOnLayers(rings);
      W.heli = H; laHeliPose(H);
      W.ticks.push((t, dt) => laHeliTick(W, H, t, Math.min(0.1, dt || 0)));
      return H;
    }
// What a fast rotor looks like: a faint disc, a little darker where the blades are widest
function laHeliDisc(R, r, k, color = 0x1a1d22) {
      const t = laHeliCanvas(256, 256, x => { const g = x.createRadialGradient(128, 128, 128 * r / R, 128, 128, 127); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.9, 'rgba(255,255,255,.62)'); g.addColorStop(0.985, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(128, 128, 127, 0, 7); x.arc(128, 128, 128 * r / R, 0, 7, true); x.fill(); });
      const m = new THREE.MeshBasicMaterial({ color, map: t, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }); m.userData = { finish: 'heli', keepLook: true, most: k };
      const o = new THREE.Mesh(new THREE.CircleGeometry(R, 48), m); o.name = 'la-heli-disc'; o.castShadow = o.receiveShadow = false; o.visible = false; o.renderOrder = 3; return o;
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
      for (const M of [N, H.F]) {
        // (the lids open in the first fifth, then the legs move; the main bays close again round their legs, the nose's stays open while its leg is down)
        const leg = laHeliEase((1 - H.gear) / 0.8), up = laHeliEase(H.gear / 0.18), part = up * laHeliEase((1 - H.gear) / 0.14);
        M.gear_nose.rotation.z = -S.gear.nose * leg; for (const k of ['left', 'right']) { const w = M['wheel_' + k]; if (w.userData.rest === undefined) w.userData.rest = w.position.y; w.position.y = w.userData.rest + S.gear.main * leg; const l = M['gear_' + k]; if (l.userData.rest === undefined) l.userData.rest = l.position.y; l.position.y = l.userData.rest + S.gear.leg * leg; }
        if (M.lid_nose_left) { M.lid_nose_left.rotation.x = S.gear.flat * up; M.lid_nose_right.rotation.x = -S.gear.flat * up; for (const [k, q] of [['left', 1], ['right', -1]]) { M['lid_' + k + '_in'].rotation.x = -q * S.gear.lid * part; M['lid_' + k + '_out'].rotation.x = q * S.gear.lid * part; } }
        M.rotor.rotation.y = H.spin; M.fan.rotation.z = H.spin * 3.7;
      }
      // (slack blades hang a little, turning ones stand out and up)
      const cone = -0.022 + 0.047 * Math.min(1, H.rpm * 1.6) + (H.flying ? 0.012 : 0);
      for (const b of H.blades) b.rotation.z = cone;
      const fast = laHeliEase((H.rpm - 0.35) / 0.4);
      for (const m of H.blur) { const see = fast > 0.01; if (m.transparent !== see) { m.transparent = see; m.needsUpdate = true; } m.opacity = 1 - 0.72 * fast; }
      for (const o of [H.disc, H.fanDisc]) { o.visible = fast > 0.02; o.material.opacity = o.material.userData.most * fast; }
      for (let i = 1; i < 5; i++) { const q = N['tie_' + i]; q.visible = H.tied > 0.02; q.scale.x = Math.max(0.02, H.tied); } C.belt.visible = H.belted; C.belt_open.visible = !H.belted; C.chair_back.rotation.z = THREE.MathUtils.degToRad(13) + H.lean;
    }
// Full speed is 5.2 turns a second in the real one; eased up over its own twelve seconds and down again (js/lahelitrip.js says when)
// Metal takes the colour of the sun whole, and gold under a low sun turned a hard orange: a part of that is taken back, as the eye does
function laHeliGold() {
      if (typeof sunLight === 'undefined' || !sunLight || !laHeliMat.all) return;
      const c = sunLight.color, top = Math.max(c.r, c.g, c.b, 1e-3), f = [c.r, c.g, c.b].map(v => 1 / (0.76 + 0.24 * v / top)), l = 0.3 * f[0] + 0.55 * f[1] + 0.15 * f[2];
      for (const k of ['gold', 'bronze', 'one:metal']) { const m = laHeliMat.all[k]; if (!m) continue; const b = m.userData.base || (m.userData.base = m.color.clone()); m.color.setRGB(b.r * f[0] / l, b.g * f[1] / l, b.b * f[2] / l); }
    }
const LA_HELI_LAMP = [22, 9, 4.3];   // (by day, by night: by day against the sun outside; how far it reaches, units: not through the floor to the pad)
const LA_HELI_TURN = 2 * Math.PI * 5.2;
function laHeliTick(W, H, t, dt) {
      if (H.rpm > 0) H.spin = (H.spin + H.rpm * LA_HELI_TURN * dt) % (Math.PI * 200);
      // (LA's one lamp for rooms hangs in his cabin while he is in it)
      const L = W.roomLight, dark = typeof skyDarkness === 'function' ? skyDarkness() : 0, mine = !H.lit || Math.abs(L.intensity - H.lampSet) < 1e-3;
      if (L && (H.aboard || (H.cabin.visible && H.near.visible && mine && (H.lit || L.intensity < 0.01)))) { const q = laHeliWorld(H, 0.9, 2.45, 0); L.position.set(q.x - LA_ORIGIN.x, q.y, q.z); if (!H.lit) { H.lampFar = L.distance; L.distance = LA_HELI_LAMP[2]; } H.lampSet = L.intensity = LA_HELI_LAMP[0] + (LA_HELI_LAMP[1] - LA_HELI_LAMP[0]) * dark; H.lit = true; } else if (H.lit && L) { if (mine) L.intensity = 0; L.distance = H.lampFar; H.lit = false; }
      // (the landing lights on the legs: lit in the air while the gear is down, by day too; on the pad only by night)
      laHeliMat('landing', W).emissiveIntensity = H.gear < 0.9 ? 0 : H.flying ? 1.5 : 1.2 * dark;
      H.wash.visible = H.cabin.visible && H.near.visible; H.wash.material.opacity = 0.42 + 0.2 * dark;
      const down = H.flying || H.at.y > H.home.y + 0.2 ? 0 : dark; H.pools.forEach((o, i) => { o.visible = down > 0.05 && H.near.visible; o.material.opacity = down * [0.6, 0.5, 0.55 * H.door, 0.42][i]; });
      LA_HELI_FLOOD.k.value = dark > 0.05 ? dark : 0; if (dark > 0.05) LA_HELI_OWN.forEach((q, i) => H.lampAt(i + 4, q));   // (they stay behind when it flies: their light falls off with the way)
      laHeliGold();
      const p = H.wp || (H.wp = new THREE.Vector3()); H.g.getWorldPosition(p);
      const c = camera.position.distanceTo(p), on = H.aboard || c < (H.near.visible ? LA_HELI_NEAR.off : LA_HELI_NEAR.on);
      H.near.visible = on; H.far.visible = !on; H.cabin.visible = H.aboard || c < LA_HELI_NEAR.cabin;
      if (H.rpm > 0 || H.moved !== false) { laHeliPose(H); H.moved = H.rpm > 0 || H.flying; }
    }
