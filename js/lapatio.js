// Kelo-bot-1 — js/lapatio.js
// What stands before LA's cafes and beach shops (BUG-732): market parasols, slatted bistro chairs and fabric awnings with a scalloped
// valance, from one Blender kit (assets/models/la-kit/patio.glb, tools/blender/buildings/la_patio_kit.py), in metres. They were cones,
// black boxes and flat boards with a wall's plaster on them. All of one place is two drawings, its cloth and its metal, each piece in
// its own colour; to the follow camera each piece is one thing (js/fadelots.js).
// And what stands along the sidewalks and before the bank (street.glb, la_street_kit.py): the cash machine, the string lights' posts and
// bulbs, the boulevard's lamps, benches, bins, bicycle stands, the bank's columns, cornice and windows, the towels on the sand.

const LA_PATIO_KIT = { files: ['assets/models/la-kit/patio.glb', 'assets/models/la-kit/street.glb'], parts: null, loading: null };
function laPatioKitLoad() {
      const K = LA_PATIO_KIT;
      if (K.loading) return K.loading;
      if (typeof window === 'undefined' || typeof THREE.GLTFLoader !== 'function') return (K.loading = Promise.resolve(null));
      const one = file => new Promise(done => {
        try {
          new THREE.GLTFLoader().load(file, gltf => {
            const parts = {};
            gltf.scene.updateMatrixWorld(true);
            gltf.scene.traverse(o => {
              if (!o.isMesh || !o.parent) return;
              o.geometry.applyMatrix4(o.matrixWorld);
              (parts[o.parent.name] = parts[o.parent.name] || []).push({ geo: o.geometry, mat: (/^(?:patio|street)[:_]?(\w+)/.exec(o.material.name) || [])[1] || 'metal', rgb: o.material.color.clone().convertLinearToSRGB().toArray() });
            });
            done(parts);
          }, undefined, () => done(null));
        } catch (e) { done(null); }
      });
      return (K.loading = Promise.all(K.files.map(one)).then(got => {
        if (got.some(q => !q)) K.loading = null;
        return got.some(q => q) ? (K.parts = Object.assign(laPatioPlain(), ...got.filter(Boolean))) : null;
      }));
    }
if (typeof laOnReady === 'function') laOnReady(() => { laPatioKitLoad(); });
// Without the file (a line down): the same pieces, plain
function laPatioPlain() {
      const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), leaf = (a, b, c, d) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); g.computeVertexNormals(); return g; };
      return {
        parasol: [{ geo: new THREE.ConeGeometry(1.3, 0.4, 8, 1, true).translate(0, 2.4, 0), mat: 'cloth' }, { geo: new THREE.CylinderGeometry(0.02, 0.02, 2.6, 6).translate(0, 1.3, 0), mat: 'metal' }],
        chair: [{ geo: box(0.4, 0.03, 0.4, 0, 0.415, 0), mat: 'slat' }, { geo: box(0.4, 0.28, 0.02, 0, 0.68, -0.24), mat: 'slat' }, { geo: box(0.36, 0.4, 0.36, 0, 0.2, 0), mat: 'metal' }],
        awning: [{ geo: leaf([-0.15, 0, 0], [-0.15, -1, 1], [0.15, -1, 1], [0.15, 0, 0]), mat: 'cloth' }], valance: [{ geo: leaf([-0.15, 0, 0], [-0.15, -0.2, 0], [0.15, -0.2, 0], [0.15, 0, 0]), mat: 'cloth' }], rafter: [],
        atm: [{ geo: box(0.7, 1.84, 0.7, 0, 0.92, -0.39), mat: 'trim' }], atmscreen: [], postbase: [{ geo: box(0.23, 0.02, 0.23, 0, 0.01, 0), mat: 'galv' }], postshaft: [{ geo: new THREE.CylinderGeometry(0.03, 0.03, 1, 10).translate(0, 0.5, 0), mat: 'galv' }], postcap: [],
        bulb: [{ geo: new THREE.SphereGeometry(0.0225, 12, 8).translate(0, -0.058, 0), mat: 'glass' }], socket: [], cable: [{ geo: new THREE.CylinderGeometry(0.03, 0.03, 1, 5, 1, true).translate(0, 0.5, 0), mat: 'socket' }], lamp: [{ geo: new THREE.CylinderGeometry(0.04, 0.057, 3.4, 12).translate(0, 1.7, 0), mat: 'black' }], globe: [{ geo: new THREE.SphereGeometry(0.205, 20, 12).translate(0, 3.575, 0), mat: 'glass' }],
        bench: [{ geo: box(1.83, 0.04, 0.42, 0, 0.43, 0.02), mat: 'wood' }, { geo: box(1.83, 0.28, 0.03, 0, 0.68, -0.24), mat: 'wood' }, { geo: box(1.44, 0.41, 0.05, 0, 0.205, 0), mat: 'black' }], bench_far: [], bin_far: [], bin: [{ geo: new THREE.CylinderGeometry(0.28, 0.24, 1.0, 16).translate(0, 0.5, 0), mat: 'black' }],
        hoop: [{ geo: box(0.05, 0.91, 0.05, 0, 0.455, -0.28), mat: 'galv' }, { geo: box(0.05, 0.91, 0.05, 0, 0.455, 0.28), mat: 'galv' }, { geo: box(0.05, 0.05, 0.56, 0, 0.885, 0), mat: 'galv' }], column: [{ geo: new THREE.CylinderGeometry(0.29, 0.35, 6, 20).translate(0, 3, 0), mat: 'stone' }],
        cornice: [{ geo: box(1, 0.62, 0.5, 0, 0.31, 0.25), mat: 'stone' }], bankwin: [], doorcase: [], towel: [{ geo: box(0.86, 0.01, 1.7, 0, 0.01, 0), mat: 'cloth' }]
      };
    }
// Sunbrella, as it is sold: a woven acrylic, and the sun shines through it (seen from below it glows in its own colour)
const LA_CLOTH_THROUGH = 0.3;   // (how much of the sun a dyed awning cloth lets through, est.)
let laPatioMats = null;
function laPatioMaterials() {
      if (laPatioMats) return laPatioMats;
      const cloth = new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, vertexColors: true }), metal = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.5, metalness: 0.15 });
      if (typeof surfaceDress === 'function') surfaceDress(cloth, 'canvas');
      cloth.userData.finish = 'canvas'; metal.userData.finish = 'paint';
      const was = cloth.onBeforeCompile, key = cloth.customProgramCacheKey;
      cloth.onBeforeCompile = function (sh, r) {
        if (was) was.call(this, sh, r);
        // (the sun is the last light the chunk goes through, and there is but one like it: directLight is still the sun's, its shadow on it)
        sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
	#if NUM_DIR_LIGHTS > 0
	reflectedLight.directDiffuse += ${LA_CLOTH_THROUGH.toFixed(2)} * directLight.color * max( 0.0, - dot( geometryNormal, directLight.direction ) ) * BRDF_Lambert( material.diffuseColor );
	#endif`);
      };
      cloth.customProgramCacheKey = function () { return (key ? key.call(this) : '') + '|la-cloth'; };
      for (const m of [cloth, metal]) { m.userData.keepLook = true; m.userData.lookWeather = 'none (not a wall)'; m.userData.surfaceKey = m.userData.surfaceKey || 'paint'; if (typeof matchRendererEncoding === 'function') matchRendererEncoding(m); }
      // (hardwood slats, oiled: the oak's grain where the level has pictures)
      const wood = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.72 }); Object.assign(wood.userData, { finish: 'paint', keepLook: true, lookWeather: 'none (not a wall)', surfaceKey: 'paint' }); if (typeof matchRendererEncoding === 'function') matchRendererEncoding(wood);
      return (laPatioMats = { cloth, metal, wood });
    }
// The cash machine's screen and the sign over it: lit, day and night
let laAtmMat = null;
function laAtmScreen() {
      if (laAtmMat) return laAtmMat;
      const c = document.createElement('canvas'); c.width = 512; c.height = 512; const x = c.getContext('2d'), write = (t, px, py, f, col, al = 'center') => { x.font = f; x.fillStyle = col; x.textAlign = al; x.fillText(t, px, py); };
      x.fillStyle = '#143f33'; x.fillRect(0, 0, 512, 358); x.fillStyle = '#0d2c24'; x.fillRect(0, 0, 512, 74);
      write('PACIFIC SAVINGS BANK', 256, 48, 'bold 31px Georgia, serif', '#ffe7ab'); write('Welcome', 256, 132, 'bold 44px Arial, sans-serif', '#f4f7f5'); write('Please insert your card', 256, 176, '27px Arial, sans-serif', '#cfe2d9');
      [['Balance', 20], ['Deposit', 296]].forEach(([t, px], i) => [0, 1].forEach(k => { x.fillStyle = '#2b6a57'; x.fillRect(px, 214 + k * 66, 196, 50); write(k ? ['Transfer', 'Other'][i] : t, px + 98, 248 + k * 66, 'bold 25px Arial, sans-serif', '#ffffff'); }));
      x.fillStyle = '#16382f'; x.fillRect(0, 358, 512, 154); write('ATM', 190, 474, 'bold 118px Arial, sans-serif', '#ffffff'); write('24', 400, 440, 'bold 62px Arial, sans-serif', '#ffe7ab'); write('HOURS', 400, 478, 'bold 28px Arial, sans-serif', '#ffe7ab');
      const t = new THREE.CanvasTexture(c); if (typeof keloPictureTexture === 'function') keloPictureTexture(t); t.anisotropy = 4;
      const m = laAtmMat = new THREE.MeshStandardMaterial({ color: 0x20242a, map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.62, roughness: 0.22 });
      Object.assign(m.userData, { finish: 'paint', keepLook: true, lookWeather: 'none (not a wall)' }); if (typeof matchRendererEncoding === 'function') matchRendererEncoding(m);
      return m;
    }

// Pieces for the group g, in its own measure (units): put them, then done(). own: { stone, glow } materials of the place itself; one: all of it one drawing, painted
const LA_KIT_KIND = { cloth: 'cloth', stripe: 'cloth', wood: 'wood', stone: 'stone', glass: 'glow', screen: 'screen' };
function laPatioSet(g, name, own = {}) {
      const kit = LA_PATIO_KIT.parts || laPatioPlain(), kinds = ['cloth', 'metal', 'wood', 'stone', 'glow', 'screen'], list = Object.fromEntries(kinds.map(k => [k, []])), at = Object.fromEntries(kinds.map(k => [k, []])), m4 = new THREE.Matrix4(), U = LA_U;
      const put = (part, M, colours) => (kit[part] || []).forEach(({ geo, mat, rgb }) => list[!own.one && LA_KIT_KIND[mat] || 'metal'].push({ geo, m: M.clone(), rgb: colours[mat] !== undefined ? new THREE.Color(colours[mat]).toArray() : rgb || new THREE.Color(0x4a5057).toArray() }));
      const thing = f => { const n = kinds.map(k => list[k].length); f(); kinds.forEach((k, i) => { if (list[k].length > n[i]) at[k].push(n[i]); }); };
      const stand = (x, y, z, ry, s) => m4.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(s, s, s));
      const S = {
        // its foot in the table's (x, z), y the ground there
        parasol(x, y, z, colour, ry = 0) { thing(() => put('parasol', stand(x, y, z, ry, U), { cloth: colour, metal: 0xd9d6cc })); return S; },
        // any pieces of the kit that are one thing, their foot at (x, y, z), turned by ry; s: 1 = real size, or [x, y, z] in units a metre
        piece(parts, x, y, z, ry = 0, colours = {}, s = 1) { thing(() => { m4.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s * U, s * U, s * U)); [].concat(parts).forEach(p => put(p, m4, colours)); }); return S; },
        // the same by matrices of its own: [[part, Matrix4], ...]
        pieces(them, colours = {}) { thing(() => them.forEach(([p, m]) => put(p, m, colours))); return S; },
        chair(x, y, z, ry, slat = 0xe4e2da, metal = 0x3c4248) { thing(() => put('chair', stand(x, y, z, ry, U), { slat, metal })); return S; },
        // w wide, its top on the wall at (x, y, z), going out along +z turned by ry and down; stripes: one or two colours, 0.3 m each
        awning(x, y, z, ry, w, out, drop, stripes) {
          const n = Math.max(1, Math.round(w / laM(0.3))), one = w / n, base = stand(x, y, z, ry, 1), k = one / 0.3, put1 = (part, px, py, pz, sx, sy, sz, c) => put(part, new THREE.Matrix4().multiplyMatrices(base, new THREE.Matrix4().makeScale(sx, sy, sz).setPosition(px, py, pz)), { cloth: c, metal: 0xc9c9c4 });
          thing(() => {
            for (let i = 0; i < n; i++) { const c = stripes[i % stripes.length], X = -w / 2 + (i + 0.5) * one; put1('awning', X, 0, 0, k, drop, out, c); put1('valance', X, -drop, out, k, U, U, c); }
            [-1, 1].forEach(s => put1('rafter', s * (w / 2 - 0.02), 0, 0, s * U, drop, out, stripes[0]));
          });
          return S;
        },
        // the shapes, joined by what they are made of: { cloth, metal, wood, stone, glow, screen }
        shapes() {
          const out = {};
          for (const kind of kinds) {
            const L = list[kind]; if (!L.length) continue;
            const shapes = L.map(q => laPlainShape(q.geo)), count = q => (q.index ? q.index.count : q.attributes.position.count), total = shapes.reduce((t, q) => t + count(q), 0), starts = [];
            const into = { position: new Float32Array(total * 3), normal: new Float32Array(total * 3) }, col = new Float32Array(total * 3), geo = new THREE.BufferGeometry(); let from = 0;
            L.forEach((q, i) => { starts.push(from); const n = count(shapes[i]); laWriteShape(into, from, shapes[i], n, q.m); if (kind === 'screen') { const a = q.geo.attributes.uv, ix = q.geo.index, uv = geo.userData.uv = geo.userData.uv || []; for (let k = 0; k < n; k++) { const v = ix ? ix.getX(k) : k; uv.push(a.getX(v), 1 - a.getY(v)); } } for (let k = from; k < from + n; k++) col.set(q.rgb, k * 3); from += n; });
            for (const k in into) geo.setAttribute(k, new THREE.BufferAttribute(into[k], 3));
            if (kind === 'screen') { geo.setAttribute('uv', new THREE.Float32BufferAttribute(geo.userData.uv, 2)); delete geo.userData.uv; }
            else { geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); laTileUVs(geo, geo.attributes.position, geo.attributes.normal, (typeof SURFACES !== 'undefined' ? SURFACES.canvas.tile : 0.27) * U); }
            geo.computeBoundingSphere(); out[kind] = { geo, starts: at[kind].map(i => starts[i]), n: from };
          }
          return out;
        },
        done() {
          const mats = { ...laPatioMaterials(), ...own }, made = [], all = S.shapes();
          for (const kind in all) {
            const q = all[kind], mesh = new THREE.Mesh(q.geo, kind === 'screen' ? laAtmScreen() : mats[kind] || mats.metal); mesh.name = `la-patio-${kind}-${name}`; mesh.userData.laKeep = true; mesh.layers.enable(LA_LAYER);
            mesh.castShadow = kind === 'cloth' || kind === 'stone' || kind !== 'screen' && kind !== 'glow' && !(typeof laLowShadows === 'function' && laLowShadows()); mesh.receiveShadow = true;
            laNoteLots(mesh, q.starts, q.n); g.add(mesh); made.push(mesh);
          }
          if (typeof fcamLotsNote === 'function') fcamLotsNote(g);
          return made;
        }
      };
      return S;
    }
