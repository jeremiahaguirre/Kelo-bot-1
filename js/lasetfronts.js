// Kelo-bot-1 — js/lasetfronts.js
// The backlot's street sets (BUG-732): eight false fronts after real American street fronts, a saloon of weathered boards, a
// chrome diner, a brick hotel, a general store, a limestone bank, a movie palace, a post office and a bakery (they were flat
// red, blue and green boxes). One Blender model, assets/models/la-kit/setfronts.glb (tools/blender/buildings/la_set_fronts.py),
// in metres; here they are stood up in their places and joined by what they are made of: six drawings for all eight.

const LA_SET_KIT = { file: 'assets/models/la-kit/setfronts.glb', parts: null, loading: null };
// (fetched with the other kits and waited for before the town is built, js/laland.js laKitsReady)
function laSetFrontsLoad() {
      const K = LA_SET_KIT;
      if (K.loading) return K.loading;
      if (typeof window === 'undefined' || typeof THREE.GLTFLoader !== 'function') return (K.loading = Promise.resolve(null));
      return (K.loading = new Promise(done => {
        try {
          new THREE.GLTFLoader().load(K.file, gltf => {
            const parts = {}; gltf.scene.updateMatrixWorld(true);
            gltf.scene.traverse(o => { const q = o.isMesh && /^set[:_]?(\w+?)[:_]([0-9a-f]{6})$/.exec(o.material.name); if (q) (parts[o.parent.name.replace(/_/g, ' ')] = parts[o.parent.name.replace(/_/g, ' ')] || []).push({ geo: o.geometry, at: o.matrixWorld.clone(), what: q[1], colour: parseInt(q[2], 16) }); });
            K.parts = parts; done(parts);
          }, undefined, () => { K.loading = null; done(null); });
        } catch (e) { K.loading = null; done(null); }
      }));
    }
if (typeof laOnReady === 'function') laOnReady(() => { laSetFrontsLoad(); });
function laSetFrontsReady() { return Boolean(LA_SET_KIT.parts); }

// The names over the doors, painted on the fronts: [the middle's height, width, height, how far out, all metres; ground, letters, font]. One picture for all
const LA_SET_SIGNS = {
  'SALOON': [5.72, 5.4, .74, .07, '#3b2417', '#e9c987', '900 92px Rockwell, Georgia, serif'], 'DINER': [6.35, 1.75, .62, .36, '#a93128', '#fff3d9', 'italic 900 92px Georgia, serif'],
  'HOTEL': [3.42, 4.2, .5, 1.62, '#23342a', '#e8cf8e', '900 92px Georgia, serif'], 'GENERAL STORE': [5.72, 8.6, .8, .07, '#e6dcc2', '#2c4032', '900 84px Rockwell, Georgia, serif'],
  'BANK': [6.04, 3.2, .5, .57, '#ddd5c3', '#4a4032', '900 88px Georgia, serif'], 'THEATRE': [3.27, 9.4, .58, 2.14, '#f4ecd8', '#1c1a20', '900 96px "Arial Narrow", Arial, sans-serif'],
  'POST OFFICE': [5.25, 6.2, .6, .05, '#d8cfbd', '#27415f', '900 84px Georgia, serif'], 'BAKERY': [3.74, 3.0, .56, .1, '#7a4e2e', '#f6e3b8', 'italic 900 88px Georgia, serif']
};
// Beside which door the lamp hangs, metres
const LA_SET_LAMPS = { 'SALOON': 1.45, 'DINER': .12, 'HOTEL': 1.6, 'GENERAL STORE': 1.4, 'BANK': 1.35, 'THEATRE': 4.75, 'POST OFFICE': 1.45, 'BAKERY': -1.2 };
function laSetSconce(W, f, name) { laPolSconce(W, f, laM(LA_SET_LAMPS[name] || 1.5), laM(2.1), name === 'BANK' || name === 'POST OFFICE' ? laM(0.2) : 0.1); }

function laSetSignSheet() {
      const N = Object.keys(LA_SET_SIGNS), c = document.createElement('canvas'); c.width = 1024; c.height = 128 * N.length; const x = c.getContext('2d');
      N.forEach((n, i) => {
        const [, w, h, , bg, fg, font] = LA_SET_SIGNS[n], y = i * 128; x.fillStyle = bg; x.fillRect(0, y, 1024, 128);
        // (painted by hand: a line round it, letters as wide as the board is, a little worn)
        x.save(); x.translate(512, y + 66); x.scale(1024 / w / (128 / h), 1); x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = fg;
        const room = 1024 / (1024 / w / (128 / h)) * 0.88, wide = x.measureText(n).width; if (wide > room) x.scale(room / wide, 1); x.fillText(n, 0, 0); x.restore();
        x.strokeStyle = fg; x.globalAlpha = 0.7; x.lineWidth = 4; x.strokeRect(10, y + 9, 1004, 110); x.globalAlpha = 1;
        let s = 7 + i; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let k = 0; k < 260; k++) { x.fillStyle = bg; x.globalAlpha = 0.12 + r() * 0.3; x.fillRect(r() * 1024, y + r() * 128, 1 + r() * 7, 1 + r() * 2); } x.globalAlpha = 1;
      });
      const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (typeof keloPictureTexture === 'function') keloPictureTexture(t); return t;
    }
// What they are made of; the colours are on the corners. brick and stucco are LA's own pictures with their mean taken out (js/lamap.js LA_PBR)
function laSetMaterials(W) {
      const M = laMaterials(), std = (rough, metal, extra) => new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: rough, metalness: metal, ...extra });
      const paint = std(0.72, 0), glass = std(0.12, 0.82, { envMapIntensity: 1.2 }), bulb = std(0.4, 0, { emissive: 0xffffff, emissiveIntensity: 0 });
      if (typeof finishMaterial === 'function') finishMaterial(paint, 'paintedwood');
      Object.assign(glass.userData, { finish: 'set glass', lookWeather: 'none (glass)' }); Object.assign(paint.userData, { lookWeather: 'none (a set)' }); Object.assign(bulb.userData, { finish: 'lamp', lookWeather: 'none (lamps)' });
      bulb.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance *= vColor.rgb;'); }; bulb.customProgramCacheKey = () => 'la-set-bulb';
      (W.nightMats = W.nightMats || []).push({ mat: bulb, on: 1.7, day: 0.12 });
      return { brick: [M.setBrick, 3], stucco: [M.setStucco, 5], paint: [paint, 1.6], glass: [glass, 3], bulb: [bulb, 1] };
    }
// Where a front stands out more than a hand from its wall, up to his height: [x from, to, y from, to, how far out], metres, from its own triangles
function laSetStandsOut(parts) {
      const list = [], v = new THREE.Vector3();
      for (const q of parts) {
        const p = q.geo.attributes.position, I = q.geo.index, P = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(q.at).toArray(P, i * 3);
        for (let t = 0; t < I.count; t += 3) {
          const a = I.getX(t) * 3, b = I.getX(t + 1) * 3, c = I.getX(t + 2) * 3, y = Math.min(P[a + 1], P[b + 1], P[c + 1]), z = Math.max(P[a + 2], P[b + 2], P[c + 2]);
          if (y < 1.9 && z > 0.2 && Math.min(P[a + 2], P[b + 2], P[c + 2]) > -0.3) list.push([Math.min(P[a], P[b], P[c]), Math.max(P[a], P[b], P[c]), y, Math.min(2.1, Math.max(P[a + 1], P[b + 1], P[c + 1])), z]);
        }
      }
      list.sort((a, b) => a[0] - b[0]); const out = [];
      for (const q of list) { const l = out[out.length - 1]; if (l && q[0] <= l[1] + 0.02) { l[1] = Math.max(l[1], q[1]); l[2] = Math.min(l[2], q[2]); l[3] = Math.max(l[3], q[3]); l[4] = Math.max(l[4], q[4]); } else out.push(q); }
      return out.filter(q => q[3] - q[2] > 0.15);   // (not a doorstep: he steps on that)
    }
// places: name -> { x, z, dir } (dir -1: it looks north), LA-local
function laSetFronts(W, places) {
      const mats = laSetMaterials(W), sets = {}, v = new THREE.Vector3(), m = new THREE.Matrix4(), nm = new THREE.Matrix3(), G = new THREE.Group(), box = new THREE.BoxGeometry(1, 1, 1); G.name = 'la-set-fronts';
      for (const [name, P] of Object.entries(places)) for (const q of LA_SET_KIT.parts[name] || []) {
        const S = sets[q.what] || (sets[q.what] = { n: 0, i: 0, list: [] }); S.n += q.geo.attributes.position.count; S.i += q.geo.index.count; S.list.push([P, q]);
      }
      for (const what in sets) {
        const S = sets[what], [mat, tile] = mats[what], pos = new Float32Array(S.n * 3), nor = new Float32Array(S.n * 3), col = new Float32Array(S.n * 3), uv = new Float32Array(S.n * 2), ix = new Uint32Array(S.i); let at = 0, k = 0;
        for (const [P, q] of S.list) {
          const d = P.dir, p = q.geo.attributes.position, n = q.geo.attributes.normal, I = q.geo.index, c = [(q.colour >> 16) / 255, (q.colour >> 8 & 255) / 255, (q.colour & 255) / 255]; m.makeScale(LA_U, LA_U, LA_U).multiply(q.at); nm.getNormalMatrix(q.at);
          for (let i = 0; i < p.count; i++) {
            const o = at + i; v.fromBufferAttribute(p, i).applyMatrix4(m); const x = v.x, y = v.y, z = v.z; pos[o * 3] = P.x + d * x; pos[o * 3 + 1] = y + 0.1; pos[o * 3 + 2] = P.z + d * z;
            v.fromBufferAttribute(n, i).normalize(); nor[o * 3] = d * v.x; nor[o * 3 + 1] = v.y; nor[o * 3 + 2] = d * v.z; col.set(c, o * 3);
            const ax = Math.abs(v.x), ay = Math.abs(v.y), az = Math.abs(v.z); uv[o * 2] = (ay > 0.75 || az >= ax ? x : z) / tile; uv[o * 2 + 1] = (ay > 0.75 ? z : y) / tile;
          }
          for (let i = 0; i < I.count; i++) ix[k++] = at + I.getX(i);
          at += p.count;
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.userData.worldUVs = tile;
        const o = new THREE.Mesh(g, mat); o.name = 'la-set-' + what; o.castShadow = what !== 'bulb' && what !== 'glass'; o.receiveShadow = true; o.userData.laKeep = true; o.userData.solidPass = 'its plain wall keeps him out (below)'; G.add(o);
      }
      // the names, one picture
      const names = Object.keys(LA_SET_SIGNS), P = [], T = [], N = [], I = [];
      names.forEach((n, i) => { const q = places[n]; if (!q) return; const [y, w, h, out] = LA_SET_SIGNS[n], d = q.dir, b = P.length / 3; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, c]) => { P.push(q.x + d * a * laM(w / 2), 0.1 + laM(y + c * h / 2), q.z + d * laM(out)); N.push(0, 0, d); T.push((a + 1) / 2, 1 - (i + 0.5 - c * 0.49) / names.length); }); I.push(b, b + 1, b + 2, b, b + 2, b + 3); });
      const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); s.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); s.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); s.setIndex(I);
      const sm = new THREE.Mesh(s, new THREE.MeshStandardMaterial({ map: laSetSignSheet(), roughness: 0.75 })); Object.assign(sm.material.userData, { finish: 'sign', lookWeather: 'none (a sign)' }); sm.name = 'la-set-signs'; sm.userData.laKeep = true; sm.receiveShadow = true; sm.userData.solidPass = 'paint on the wall'; G.add(sm);
      // what he bumps into: the flat itself and its braces, a plain box each, never drawn (js/solid.js: solidKept)
      const wall = (w, h, d, x, y, z) => { const o = new THREE.Mesh(box, laMaterials().dark); o.name = 'la-set-wall'; o.scale.set(w, h, d); o.position.set(x, y, z); o.visible = false; o.userData = { solidKept: true, laKeep: true, noShadow: true, keloStandIn: true }; G.add(o); };
      for (const [name, q] of Object.entries(places)) {
        wall(q.w, q.h, 0.5, q.x, q.h / 2, q.z - q.dir * 0.2);
        // (and what stands out from it lower than his head: the ticket booth, columns, posts, benches)
        for (const [x0, x1, y0, y1, z1] of laSetStandsOut(LA_SET_KIT.parts[name] || [])) wall(laM(x1 - x0), laM(y1 - y0), laM(z1), q.x + q.dir * laM((x0 + x1) / 2), 0.1 + laM((y0 + y1) / 2), q.z + q.dir * laM(z1 / 2));
      }
      W.group.add(G);
      return G;
    }
