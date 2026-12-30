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
  rotor: 7.65, disc: 4.42, tail: 9.9, nose: 6.0, floor: 0.95,
  hinge: 1.72, gear: { nose: -1.66, main: -1.43 },          // (rad: the door swung up; the legs swung in, the nose's forward, the main ones back)
  step: { out: 0.44, arm: 0.315, down: 2.52 },               // (the tray slides out, the lower tread's arms swing over so far)
  seat: { x: -0.25, z: -0.67, y: 0.44 },                    // (his chair, facing forward: under his hips, the cushion's top over the floor)
  way: [[0.82, 0, -2.9], [0.82, 0, -2.3], [0.82, 0.24, -1.88], [0.82, 0.48, -1.6], [0.82, 0.725, -1.2], [0.80, 0.95, -0.86], [0.45, 0.95, -0.62]],   // (from the pad up its three steps into the cabin)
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
// Black marble with gold veins (1.2 m to the picture), a night sky for the cabin's ceiling (3.4 x 1.2 m), twill for the carbon (4 cm)
function laHeliMarble() {
      return laHeliCanvas(1024, 1024, (x, S) => {
        let s = 53; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
        x.fillStyle = '#121110'; x.fillRect(0, 0, S, S);
        for (let i = 0; i < 70; i++) { const px = r() * S, py = r() * S, R = 40 + r() * 150, g = x.createRadialGradient(px, py, 0, px, py, R); g.addColorStop(0, 'rgba(70,64,56,.16)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S); }
        const vein = (px, py, a, w, n, c) => { x.strokeStyle = c; for (let i = 0; i < n; i++) { const qx = px + Math.cos(a) * 14, qy = py + Math.sin(a) * 14; x.lineWidth = w * (0.4 + r()); x.beginPath(); x.moveTo(px, py); x.lineTo(qx, qy); x.stroke(); px = qx; py = qy; a += (r() - 0.5) * 0.36; if (w > 1.2 && r() < 0.06) vein(px, py, a + (r() < 0.5 ? 0.8 : -0.8), w * 0.5, n >> 1, c); } };
        for (let i = 0; i < 9; i++) vein(r() * S, r() * S, -0.95 + (r() - 0.5) * 0.5, i < 4 ? 5 : 2.2, 80, i < 4 ? 'rgba(204,160,82,.85)' : 'rgba(214,196,160,.4)');
      });
    }
function laHeliStars() {
      return laHeliCanvas(1024, 384, (x, w, h) => {
        let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
        x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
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
// name (as the scripts name it) -> material. W: LA's world, for the lamps that light by night
function laHeliMat(name, W) {
      const A = laHeliMat.all || (laHeliMat.all = {});
      if (A[name]) return A[name];
      const std = (o, tile, k = {}) => { const m = new THREE.MeshStandardMaterial(o); m.userData = { finish: 'heli', keepLook: true, lookWeather: 'none (kept clean)', heliTile: tile || 0, ...k }; return m; };
      const dress = (key, color, rough) => { const m = std(rough === undefined ? { color } : { color, roughness: rough }); if (typeof surfaceDress === 'function' && typeof SURFACES !== 'undefined') { surfaceDress(m, key); if (rough !== undefined && !m.roughnessMap) m.roughness = rough; m.userData.heliTile = SURFACES[key].tile; } return m; };
      const metal = (color, roughness, metalness = 0.95) => { const m = std({ color, roughness, metalness }); if (typeof materialReflections === 'function') { m.envMap = materialReflections(); m.envMapIntensity = 1; } return m; };
      const glow = (color, emissive, on, day) => { const m = std({ color, emissive, emissiveIntensity: day, roughness: 0.35 }); if (W) (W.nightMats = W.nightMats || []).push({ mat: m, on, day, prop: 'emissiveIntensity' }); return m; };
      const make = {
        lacquer: () => { const m = new THREE.MeshPhysicalMaterial({ color: 0x223c70, metalness: 0.42, roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.05 }); m.map = laHeliCanvas(64, 64, x => { for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { x.fillStyle = (i + j) % 4 < 2 ? '#ffffff' : '#dfe3ea'; x.fillRect(i * 8, j * 8, 8, 8); } }); m.userData = { finish: 'heli', keepLook: true, lookWeather: 'none (kept clean)', heliTile: 0.03 }; return m; },
        carbon: () => std({ color: 0x141922, metalness: 0.25, roughness: 0.38 }), gold: () => metal(0xd0a255, 0.3), bronze: () => metal(0xa97b41, 0.4), steel: () => metal(0xa6adb5, 0.35, 0.9), rim: () => metal(0x7c838c, 0.38, 0.85),
        smoked: () => std({ color: 0x0b0f14, metalness: 0.1, roughness: 0.04, transparent: true, opacity: 0.6, depthWrite: false, envMapIntensity: 1.3 }),
        farglass: () => std({ color: 0x0b0f14, metalness: 0.3, roughness: 0.08 }),
        clear: () => std({ color: 0xe6eff3, roughness: 0.03, transparent: true, opacity: 0.2, depthWrite: false }), wine: () => std({ color: 0xe8bb52, roughness: 0.08, transparent: true, opacity: 0.8 }),
        dark: () => std({ color: 0x0c0e12, roughness: 0.85 }), blade: () => std({ color: 0x20242a, roughness: 0.5, metalness: 0.15 }), tyre: () => std({ color: 0x18191b, roughness: 0.92 }), panel: () => std({ color: 0x20242b, roughness: 0.75 }),
        leather: () => dress('leather', 0xece3d2, 0.55), navyleather: () => dress('leather', 0x1d2c50, 0.5), case: () => dress('leather', 0x5a3a24, 0.5),
        quilt: () => { const m = std({ color: 0xece3d2, roughness: 0.55 }, 0.11); m.normalMap = laHeliRelief(128, 9, (u, v) => { const a = Math.abs(((u + v) % 1 + 1) % 1 - 0.5) * 2, b = Math.abs(((u - v) % 1 + 1) % 1 - 0.5) * 2, q = Math.min(1 - a, 1 - b); return 1 - Math.pow(1 - Math.min(1, q * 1.6), 3); }); return m; },
        walnut: () => dress('darkwood', 0x6b4529, 0.4), marble: () => std({ color: 0xffffff, map: laHeliMarble(), roughness: 0.12 }, 1.2), carpet: () => dress('carpet', 0x24376a), lining: () => dress('leather', 0xf0e9dc, 0.7), soffit: () => dress('suede', 0x1f2d55), ceramic: () => std({ color: 0xf1f0ec, roughness: 0.15 }),
        starline: () => std({ color: 0xc79a4a, metalness: 0.5, roughness: 0.5 }), strap: () => std({ color: 0xd7a02c, roughness: 0.85 }),
        starlight: () => { const t = laHeliStars(), m = std({ color: 0x0b1330, emissive: 0xffffff, emissiveIntensity: 0.6, emissiveMap: t, roughness: 0.9 }, 0, { stars: true }); t.repeat.set(1 / 3.4, 1 / 1.2); if (W) (W.nightMats = W.nightMats || []).push({ mat: m, on: 1.5, day: 0.5, prop: 'emissiveIntensity' }); return m; },
        screen: () => { const t = laHeliScreens(); t.repeat.set(1 / 0.6, 1 / 0.2); return std({ color: 0x0a0f16, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.9, roughness: 0.2 }); },
        warm: () => glow(0xffe9c4, 0xffc983, 1.3, 0.7), spot: () => glow(0xfff4df, 0xffe2b4, 1.5, 0.6), headlamp: () => glow(0xf3f6fb, 0xeaf2ff, 1.5, 0.12), glow: () => glow(0x4a74ff, 0x2f5bff, 2.0, 0.55),
        navred: () => glow(0xb3261c, 0xff2413, 2.0, 0.25), navgreen: () => glow(0x1fae4a, 0x19ff5e, 1.6, 0.25), navwhite: () => glow(0xf4f4f4, 0xffffff, 1.6, 0.15)
      };
      return (A[name] = (make[name] || make.dark)());
    }
function laHeliDress(root, W) {
      root.traverse(o => {
        if (!o.isMesh) return;
        const name = o.material.name, m = laHeliMat(name, W), t = m.userData.heliTile;
        o.material = m; o.castShadow = !/^(smoked|clear|glow|spot|warm|starline|starlight|carpet|wine|screen)$/.test(name); o.receiveShadow = true;
        if (t && !o.geometry.userData.laid) { const uv = o.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / t, uv.getY(i) / t); o.geometry.userData.laid = true; }
      });
      return root;
    }
